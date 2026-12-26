import "server-only";

import type { Client } from "@libsql/client";
import { OAuth2RequestError, type OAuth2Tokens, Spotify } from "arctic";

import { requireEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/site";
import { withTimeout } from "@/lib/with-timeout";

const SERVICE = "spotify";
const SCOPES = ["user-read-currently-playing", "user-read-recently-played"];
/** Renews a little early, so a token never runs out on the way to Spotify. */
const EXPIRY_MARGIN_MS = 60_000;

export const isSpotifyConfigured = () => Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);

const spotifyClient = () =>
    new Spotify(
        requireEnv("SPOTIFY_CLIENT_ID"),
        requireEnv("SPOTIFY_CLIENT_SECRET"),
        process.env.NODE_ENV === "production"
            ? absoluteUrl("/login/spotify/callback")
            : "http://127.0.0.1:3000/login/spotify/callback",
    );

export const spotifyAuthorizationUrl = (state: string) => spotifyClient().createAuthorizationURL(state, null, SCOPES);

/** One access token per server instance, until shortly before it runs out. */
let current: { accessToken: string; expiresAt: number } | null = null;

function remember(tokens: OAuth2Tokens): string {
    const accessToken = tokens.accessToken();
    current = { accessToken, expiresAt: tokens.accessTokenExpiresAt().getTime() - EXPIRY_MARGIN_MS };
    return accessToken;
}

/** Additive, and touches no existing data. */
const prepare = (db: Client) =>
    db.execute(
        "CREATE TABLE IF NOT EXISTS owner_connection (service TEXT NOT NULL PRIMARY KEY, refresh_token TEXT NOT NULL, connected_at INTEGER NOT NULL)",
    );

/** Finishes the connection. Connecting again replaces the previous one. */
export async function connectSpotify(db: Client, code: string): Promise<void> {
    const tokens = await withTimeout(spotifyClient().validateAuthorizationCode(code, null));
    await prepare(db);
    await db.execute({
        sql: `INSERT INTO owner_connection (service, refresh_token, connected_at) VALUES (?, ?, ?)
              ON CONFLICT (service) DO UPDATE SET
                  refresh_token = excluded.refresh_token, connected_at = excluded.connected_at`,
        args: [SERVICE, tokens.refreshToken(), Math.floor(Date.now() / 1000)],
    });
    remember(tokens);
}

/** Null when Spotify was never connected, or when the six months are over and it has to be connected again. */
export async function getSpotifyAccessToken(db: Client): Promise<string | null> {
    if (current && current.expiresAt > Date.now()) return current.accessToken;

    await prepare(db);
    const { rows } = await db.execute({
        sql: "SELECT refresh_token FROM owner_connection WHERE service = ?",
        args: [SERVICE],
    });
    if (!rows[0]) return null;
    const refreshToken = String(rows[0].refresh_token);

    try {
        const tokens = await withTimeout(spotifyClient().refreshAccessToken(refreshToken));
        if (!tokens.hasRefreshToken() || tokens.refreshToken() === refreshToken) return remember(tokens);

        // Only replaces the token that was used, so a new connection made in the meantime stays.
        await db.execute({
            sql: "UPDATE owner_connection SET refresh_token = ? WHERE service = ? AND refresh_token = ?",
            args: [tokens.refreshToken(), SERVICE, refreshToken],
        });
        return remember(tokens);
    } catch (error) {
        if (!(error instanceof OAuth2RequestError) || error.code !== "invalid_grant") throw error;
        console.warn("[music] The Spotify connection has ended. Open /login/spotify to connect it again.");
        return null;
    }
}

/** Drops a token that Spotify refused, for example after access was removed. */
export function forgetSpotifyAccessToken(): void {
    current = null;
}
