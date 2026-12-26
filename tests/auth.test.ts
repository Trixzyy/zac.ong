import { beforeEach, describe, expect, it } from "vitest";

import { deleteSession, findSessionUser, insertSession } from "@/lib/auth/session";
import { EmailInUseError, resolveDiscordUser, resolveGitHubUser } from "@/lib/auth/users";

import { addUser, createTestDb, type TestDb } from "./database";

let db: TestDb;
const discord = { id: "111", username: "ann", name: "Ann", email: "ann@example.com" };
const github = { ...discord, id: "42" };

beforeEach(async () => {
    db = await createTestDb();
});

describe("sessions", () => {
    it("stores only a hash of the token", async () => {
        const user = await addUser(db, "ann", "111");
        const token = await insertSession(db, user.id);
        const { rows } = await db.execute("SELECT id FROM session");
        expect(rows[0].id).not.toBe(token);

        expect(await findSessionUser(db, token)).toEqual(user);
        expect(await findSessionUser(db, String(rows[0].id))).toBeNull();
        await deleteSession(db, token);
        expect(await findSessionUser(db, token)).toBeNull();
    });

    it("rejects expired sessions", async () => {
        const token = await insertSession(db, (await addUser(db, "ann")).id);
        await db.execute("UPDATE session SET expires_at = 1");
        expect(await findSessionUser(db, token)).toBeNull();
    });
});

describe("accounts", () => {
    it("creates a user once per Discord account", async () => {
        const id = await resolveDiscordUser(db, discord);
        expect(await resolveDiscordUser(db, discord)).toBe(id);
    });

    it("links Discord to an existing GitHub account with the same email", async () => {
        const id = await resolveGitHubUser(db, github);
        expect(await resolveDiscordUser(db, { ...discord, email: "Ann@Example.com" })).toBe(id);
        expect(await resolveGitHubUser(db, github)).toBe(id);
    });

    it("never links GitHub onto a Discord account, or a second Discord account onto the first", async () => {
        await resolveDiscordUser(db, discord);
        await expect(resolveGitHubUser(db, github)).rejects.toBeInstanceOf(EmailInUseError);
        await expect(resolveDiscordUser(db, { ...discord, id: "222" })).rejects.toBeInstanceOf(EmailInUseError);
    });
});
