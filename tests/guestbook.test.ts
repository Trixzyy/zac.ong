import { beforeEach, describe, expect, it, vi } from "vitest";

import { isAdmin } from "@/lib/auth/admin";
import { createEntry, deleteEntry, listEntries } from "@/lib/guestbook/entries";
import { decodeSignature, entrySchema } from "@/lib/guestbook/schema";
import { withinRateLimit } from "@/lib/rate-limit";

import { addUser, createTestDb, type TestDb } from "./database";

const PNG =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

let db: TestDb;

beforeEach(async () => {
    db = await createTestDb();
});

describe("creating entries", () => {
    it("allows one entry per person, even when requests race", async () => {
        const user = await addUser(db, "ann");
        const results = await Promise.all(
            ["one", "two", "three"].map((message) => createEntry(db, user.id, { message, signature: "" })),
        );
        expect(results.filter(Boolean)).toHaveLength(1);
        expect((await listEntries(db, null)).entries).toHaveLength(1);
    });
});

describe("deleting entries", () => {
    it("lets people delete only their own", async () => {
        const [ann, bob] = [await addUser(db, "ann"), await addUser(db, "bob", "222")];
        const entry = await createEntry(db, ann.id, { message: "hi", signature: "" });

        expect(await deleteEntry(db, bob, entry!.id)).toBe(false);
        expect((await listEntries(db, bob)).entries[0].canDelete).toBe(false);
        expect((await listEntries(db, null)).entries[0].canDelete).toBe(false);

        expect((await listEntries(db, ann)).entries[0].canDelete).toBe(true);
        expect(await deleteEntry(db, ann, entry!.id)).toBe(true);
        expect((await listEntries(db, null)).entries).toHaveLength(0);
    });

    it("lets an admin delete any entry", async () => {
        const [ann, admin] = [await addUser(db, "ann"), await addUser(db, "zac", "999")];
        const entry = await createEntry(db, ann.id, { message: "hi", signature: "" });

        vi.stubEnv("ADMIN_USER_IDS", "123, 999");
        expect(await deleteEntry(db, admin, entry!.id)).toBe(true);
    });

    it("treats nobody as admin when the variable is empty", async () => {
        vi.stubEnv("ADMIN_USER_IDS", "");
        expect(isAdmin(await addUser(db, "ann"))).toBe(false);
        expect(isAdmin(await addUser(db, "bob", "222"))).toBe(false);
        expect(isAdmin(null)).toBe(false);
    });
});

describe("listing entries", () => {
    it("pages through every entry once and exposes no private fields", async () => {
        for (let index = 0; index < 45; index++) {
            const user = await addUser(db, `user${index}`);
            // Several share a timestamp, which is where a plain date cursor would skip rows.
            await db.execute({
                sql: "INSERT INTO post (id, created_at, message, user_id, signature) VALUES (?, ?, 'hi', ?, '')",
                args: [`post${index}`, 1000 + Math.floor(index / 10), user.id],
            });
        }

        const seen: string[] = [];
        let page = await listEntries(db, null);
        seen.push(...page.entries.map((entry) => entry.id));
        while (page.nextCursor) {
            page = await listEntries(db, null, page.nextCursor);
            seen.push(...page.entries.map((entry) => entry.id));
        }

        expect(seen).toHaveLength(45);
        expect(new Set(seen).size).toBe(45);
        expect(JSON.stringify(page)).not.toMatch(/user_id|email|example\.com/);
    });
});

describe("validation", () => {
    const parse = (message: unknown, signature: unknown = "") => entrySchema.safeParse({ message, signature }).success;

    it("accepts ordinary messages in any language", () => {
        for (const message of ["Nice site!", "Great work… really", "素敵なサイト", "👋🏽 hello", "line one\nline two"]) {
            expect(parse(message), message).toBe(true);
        }
    });

    it("rejects empty, long, spammy and malformed input", () => {
        const bad = [
            null,
            "",
            "   ",
            "a".repeat(151),
            "aaaaaaa",
            "buy buy buy buy buy",
            "https://spam.example",
            "a\u202Eb",
        ];
        for (const message of bad) expect(parse(message), String(message)).toBe(false);
    });

    it("accepts only small, genuine PNG signatures", () => {
        expect(parse("hi", PNG)).toBe(true);
        expect(decodeSignature(PNG)).not.toBeNull();

        const huge = Buffer.from(PNG.split(",")[1], "base64");
        huge.writeUInt32BE(50_000, 16);
        const bad = [
            "https://evil.example/pixel.png",
            "javascript:alert(1)",
            "data:image/svg+xml;base64,PHN2Zz4=",
            "data:image/png;base64,PHN2Zz48L3N2Zz4=",
            `data:image/png;base64,${"A".repeat(300_000)}`,
            `data:image/png;base64,${huge.toString("base64")}`,
        ];
        for (const signature of bad) expect(parse("hi", signature), signature.slice(0, 50)).toBe(false);
    });
});

describe("rate limiting", () => {
    it("blocks after the limit, per key, and resets in the next window", async () => {
        vi.useFakeTimers({ toFake: ["Date"], now: 1_000_000_000 });
        const attempt = (key: string) => withinRateLimit(db, key, { max: 2, windowSeconds: 60 });

        expect([await attempt("a"), await attempt("a"), await attempt("a")]).toEqual([true, true, false]);
        expect(await attempt("b")).toBe(true);
        vi.setSystemTime(1_000_060_000);
        expect(await attempt("a")).toBe(true);
        vi.useRealTimers();
    });
});
