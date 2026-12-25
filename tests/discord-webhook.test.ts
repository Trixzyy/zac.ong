import { afterEach, describe, expect, it, vi } from "vitest";

import { buildPayload, notifyDiscord } from "@/lib/guestbook/discord-webhook";

const entry = { author: "@everyone Ann", message: "hi @here <@123> **bold**", createdAt: 1_700_000_000 };
const WEBHOOK = "https://discord.com/api/webhooks/1/secret";

afterEach(() => vi.restoreAllMocks());

describe("Discord notification", () => {
    it("cannot mention anyone and links to the guestbook", () => {
        const payload = buildPayload(entry);
        expect(payload.allowed_mentions).toEqual({ parse: [] });
        expect(JSON.stringify(payload)).not.toMatch(/@everyone|@here|<@123>/);
        expect(payload.embeds[0]).toMatchObject({
            url: "https://www.zac.ong/guestbook",
            timestamp: "2023-11-14T22:13:20.000Z",
        });
    });

    it("sends the embed", async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
        vi.stubGlobal("fetch", fetchMock);
        vi.stubEnv("DISCORD_WEBHOOK_URL", WEBHOOK);
        await notifyDiscord(entry);
        expect(fetchMock).toHaveBeenCalledOnce();
        expect(fetchMock.mock.calls[0][0]).toBe(WEBHOOK);
    });

    it("never throws and never logs the address", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {});
        const failures = [
            vi.fn().mockRejectedValue(new Error("network down")),
            vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
        ];
        vi.stubEnv("DISCORD_WEBHOOK_URL", WEBHOOK);
        for (const fetchMock of failures) {
            vi.stubGlobal("fetch", fetchMock);
            await expect(notifyDiscord(entry)).resolves.toBeUndefined();
        }
        expect(log).toHaveBeenCalledTimes(2);
        expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
    });

    it("does nothing when unset and refuses other hosts", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const fetchMock = vi.fn();
        vi.stubGlobal("fetch", fetchMock);
        for (const url of ["", "https://evil.example/api/webhooks/1/x", "http://discord.com/api/webhooks/1/x"]) {
            vi.stubEnv("DISCORD_WEBHOOK_URL", url);
            await notifyDiscord(entry);
        }
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
