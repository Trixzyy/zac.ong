import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";

import type { SessionUser } from "@/lib/auth/session";
import { applyBaseSchema, applyDiscordSchema } from "@/db/migrate";

/** A fresh database with the real schema. */
export async function createTestDb() {
    const db = createClient({ url: `file:${path.join(mkdtempSync(path.join(tmpdir(), "zac-ong-")), "test.db")}` });
    await applyBaseSchema(db);
    await applyDiscordSchema(db);
    return db;
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

export async function addUser(db: TestDb, id: string, discordId: string | null = null): Promise<SessionUser> {
    await db.execute({
        sql: "INSERT INTO user (id, discord_id, username, name, email, provider) VALUES (?, ?, ?, ?, ?, ?)",
        args: [id, discordId, id, `${id} name`, `${id}@example.com`, discordId ? "discord" : "github"],
    });
    return { id, discordId, username: id, name: `${id} name` };
}
