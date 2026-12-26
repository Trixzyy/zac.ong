import { beforeEach, describe, expect, it, vi } from "vitest";

import { generateState, OAuthClient, OAuthError } from "@/lib/auth/oauth-client";

const fetchMock = vi.fn<typeof fetch>();
const client = new OAuthClient({
    authorizationEndpoint: "https://provider.example/authorize",
    tokenEndpoint: "https://provider.example/token",
    clientId: "id",
    clientSecret: "secret",
    redirectUri: "https://site.example/callback",
    scopes: ["one", "two"],
});

beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
});

describe("OAuth", () => {
    it("sends people to the provider with everything it needs", () => {
        const url = new URL(client.authorizationUrl("state"));
        expect(url.origin + url.pathname).toBe("https://provider.example/authorize");
        expect(Object.fromEntries(url.searchParams)).toEqual({
            response_type: "code",
            client_id: "id",
            redirect_uri: "https://site.example/callback",
            state: "state",
            scope: "one two",
        });
    });

    it("exchanges a code, with the secret in the header and not in the address", async () => {
        fetchMock.mockResolvedValue(Response.json({ access_token: "access", token_type: "bearer" }));
        expect(await client.exchangeCode("a+b")).toEqual({ access_token: "access" });

        const [address, init] = fetchMock.mock.calls[0];
        expect(address).toBe("https://provider.example/token");
        expect(new Headers(init?.headers).get("Authorization")).toBe(`Basic ${btoa("id:secret")}`);
        expect(String(init?.body)).toBe(
            "grant_type=authorization_code&code=a%2Bb&redirect_uri=https%3A%2F%2Fsite.example%2Fcallback",
        );
    });

    it("reports a refusal, whatever the status", async () => {
        for (const status of [200, 400]) {
            fetchMock.mockResolvedValueOnce(Response.json({ error: "invalid_grant" }, { status }));
            const error = await client.refresh("old").catch((reason: unknown) => reason);
            expect(error).toBeInstanceOf(OAuthError);
            expect(error).toHaveProperty("code", "invalid_grant");
        }
    });

    it("rejects other answers without repeating them", async () => {
        fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }));
        await expect(client.refresh("old")).rejects.toThrow("provider.example responded with 502");
        fetchMock.mockResolvedValueOnce(Response.json({ access_token: 1, refresh_token: "private" }));
        await expect(client.refresh("old")).rejects.toThrow(/^provider\.example sent an unexpected answer$/);
    });

    it("never repeats a state", () => {
        expect(generateState()).toHaveLength(43);
        expect(generateState()).not.toBe(generateState());
    });
});
