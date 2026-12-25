import "server-only";

import { randomUUID } from "node:crypto";
import type { Client } from "@libsql/client";

export interface OAuthProfile {
    id: string;
    username: string;
    name: string;
    /** Must already be verified by the provider. */
    email: string;
}

/** The address belongs to an account that this sign-in method cannot safely claim. */
export class EmailInUseError extends Error {
    constructor() {
        super("Email already belongs to another account");
        this.name = "EmailInUseError";
    }
}

async function findByEmail(db: Client, email: string) {
    const { rows } = await db.execute({
        sql: "SELECT id, provider, discord_id FROM user WHERE lower(email) = lower(?) LIMIT 1",
        args: [email],
    });
    return rows[0];
}

/**
 * Older production databases declare github_id as NOT NULL UNIQUE, so Discord accounts need a stand-in.
 * Real GitHub ids are positive. These are always negative.
 */
function githubPlaceholder(discordId: string): number {
    let hash = 5381;
    for (const character of discordId) hash = (hash * 33) ^ character.charCodeAt(0);
    return -Math.abs(hash | 0) || -1;
}

export async function resolveDiscordUser(db: Client, profile: OAuthProfile): Promise<string> {
    const existing = await db.execute({
        sql: "SELECT id FROM user WHERE discord_id = ? LIMIT 1",
        args: [profile.id],
    });
    if (existing.rows[0]) return String(existing.rows[0].id);

    const sameEmail = await findByEmail(db, profile.email);
    if (sameEmail) {
        // GitHub addresses were always verified before being stored, so both sides are proven to match.
        if (sameEmail.provider !== "github" || sameEmail.discord_id !== null) throw new EmailInUseError();
        await db.execute({
            sql: "UPDATE user SET discord_id = ? WHERE id = ? AND discord_id IS NULL",
            args: [profile.id, sameEmail.id],
        });
        return String(sameEmail.id);
    }

    const id = randomUUID();
    await db.execute({
        sql: `INSERT INTO user (id, github_id, discord_id, username, name, email, provider)
              VALUES (?, ?, ?, ?, ?, ?, 'discord')`,
        args: [id, githubPlaceholder(profile.id), profile.id, profile.username, profile.name, profile.email],
    });
    return id;
}

export async function resolveGitHubUser(db: Client, profile: OAuthProfile): Promise<string> {
    const existing = await db.execute({
        sql: "SELECT id FROM user WHERE github_id = ? LIMIT 1",
        args: [Number(profile.id)],
    });
    if (existing.rows[0]) return String(existing.rows[0].id);

    // Discord addresses saved before verification was enforced cannot be trusted, so never link in this direction.
    if (await findByEmail(db, profile.email)) throw new EmailInUseError();

    const id = randomUUID();
    await db.execute({
        sql: "INSERT INTO user (id, github_id, username, name, email, provider) VALUES (?, ?, ?, ?, ?, 'github')",
        args: [id, Number(profile.id), profile.username, profile.name, profile.email],
    });
    return id;
}
