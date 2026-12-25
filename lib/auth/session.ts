import "server-only";

import { createHash, randomBytes } from "node:crypto";
import type { Client } from "@libsql/client";
import { cookies } from "next/headers";
import { cache } from "react";

import { getDb } from "@/lib/db";

const COOKIE_NAME = "auth_session";
const LIFETIME_SECONDS = 60 * 60 * 24 * 30;

export interface SessionUser {
    id: string;
    username: string;
    name: string | null;
    discordId: string | null;
}

const now = () => Math.floor(Date.now() / 1000);

/** Only the hash is stored, so a leaked database cannot be used to sign in. */
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function insertSession(db: Client, userId: string): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await db.batch(
        [
            { sql: "DELETE FROM session WHERE expires_at < ?", args: [now()] },
            {
                sql: "INSERT INTO session (id, expires_at, user_id) VALUES (?, ?, ?)",
                args: [hashToken(token), now() + LIFETIME_SECONDS, userId],
            },
        ],
        "write",
    );
    return token;
}

export async function findSessionUser(db: Client, token: string): Promise<SessionUser | null> {
    const { rows } = await db.execute({
        sql: `SELECT user.id, user.username, user.name, user.discord_id
              FROM session JOIN user ON user.id = session.user_id
              WHERE session.id = ? AND session.expires_at > ?`,
        args: [hashToken(token), now()],
    });
    const row = rows[0];
    if (!row) return null;

    return {
        id: String(row.id),
        username: String(row.username),
        name: row.name === null ? null : String(row.name),
        discordId: row.discord_id === null ? null : String(row.discord_id),
    };
}

export async function deleteSession(db: Client, token: string): Promise<void> {
    await db.execute({ sql: "DELETE FROM session WHERE id = ?", args: [hashToken(token)] });
}

/** The signed-in user, or null. Looked up once per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
    const token = (await cookies()).get(COOKIE_NAME)?.value;
    return token ? findSessionUser(getDb(), token) : null;
});

/** Call from a route handler or server action, where cookies can be written. */
export async function startSession(userId: string): Promise<void> {
    const token = await insertSession(getDb(), userId);
    (await cookies()).set(COOKIE_NAME, token, {
        httpOnly: true,
        maxAge: LIFETIME_SECONDS,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
    });
}

export async function endSession(): Promise<void> {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    if (token) await deleteSession(getDb(), token);
    store.delete(COOKIE_NAME);
}
