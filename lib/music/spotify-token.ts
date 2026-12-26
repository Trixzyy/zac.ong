import "server-only";

import type { Client } from "@libsql/client";

import { OAuthClient, OAuthError, type OAuthTokens } from "@/lib/auth/oauth-client";
import { requireEnv } from "@/lib/env";
import { absoluteUrl } from "@/lib/site";

const SERVICE = "spotify";
const SCOPES = ["user-read-currently-playing", "user-read-recently-played"];
/** Renews a little early, so a token never runs out on the way to Spotify. */
const EXPIRY_MARGIN_MS = 60_000;

export const isSpotifyConfigured = () => Boolean(process.env.SPOTIFY_CLIENT_ID && process.env.SPOTIFY_CLIENT_SECRET);

const spotifyClient = () =>
    new OAuthClient({
        authorizationEndpoint: "https://accounts.spotify.com/authorize",
        tokenEndpoint: "https://accounts.spotify.com/api/token",
        clientId: requireEnv("SPOTIFY_CLIENT_ID"),
        clientSecret: requireEnv("SPOTIFY_CLIENT_SECRET"),
        redirectUri:
            process.env.NODE_ENV === "production"
                ? absoluteUrl("/login/spotify/callback")
                : "http://127.0.0.1:3000/login/spotify/callback",
        scopes: SCOPES,
    });

export const spotifyAuthorizationUrl = (state: string) => spotifyClient().authorizationUrl(state);

/** One access token per server instance, until shortly before it runs out. */
let current: { accessToken: string; expiresAt: number } | null = null;

function remember({ access_token: accessToken, expires_in: seconds = 0 }: OAuthTokens): string {
    current = { accessToken, expiresAt: Date.now() + seconds * 1000 - EXPIRY_MARGIN_MS };
    return accessToken;
}

/** Additive, and touches no existing data. */
const prepare = (db: Client) =>
    db.execute(
        "CREATE TABLE IF NOT EXISTS owner_connection (service TEXT NOT NULL PRIMARY KEY, refresh_token TEXT NOT NULL, connected_at INTEGER NOT NULL)",
    );

/** Finishes the connection. Connecting again replaces the previous one. */
export async function connectSpotify(db: Client, code: string): Promise<void> {
    const tokens = await spotifyClient().exchangeCode(code);
    if (!tokens.refresh_token) throw new Error("Spotify sent no refresh token");

    await prepare(db);
    await db.execute({
        sql: `INSERT INTO owner_connection (service, refresh_token, connected_at) VALUES (?, ?, ?)
              ON CONFLICT (service) DO UPDATE SET
                  refresh_token = excluded.refresh_token, connected_at = excluded.connected_at`,
        args: [SERVICE, tokens.refresh_token, Math.floor(Date.now() / 1000)],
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
        const tokens = await spotifyClient().refresh(refreshToken);
        if (!tokens.refresh_token || tokens.refresh_token === refreshToken) return remember(tokens);

        // Only replaces the token that was used, so a new connection made in the meantime stays.
        await db.execute({
            sql: "UPDATE owner_connection SET refresh_token = ? WHERE service = ? AND refresh_token = ?",
            args: [tokens.refresh_token, SERVICE, refreshToken],
        });
        return remember(tokens);
    } catch (error) {
        if (!(error instanceof OAuthError) || error.code !== "invalid_grant") throw error;
        console.warn("[music] The Spotify connection has ended. Open /login/spotify to connect it again.");
        return null;
    }
}

/** Drops a token that Spotify refused, for example after access was removed. */
export function forgetSpotifyAccessToken(): void {
    current = null;
}
