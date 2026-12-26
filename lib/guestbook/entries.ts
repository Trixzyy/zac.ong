import "server-only";

import { randomUUID } from "node:crypto";
import type { Client } from "@libsql/client";

import { isAdmin } from "@/lib/auth/admin";
import type { SessionUser } from "@/lib/auth/session";

import { ENTRIES_PER_PAGE } from "./page-size";
import type { Cursor, EntryInput } from "./schema";

/** What the browser is allowed to see. It never includes email addresses or user ids. */
export interface GuestbookEntry {
    id: string;
    message: string;
    createdAt: number;
    author: string;
    hasSignature: boolean;
    canDelete: boolean;
}

export interface EntryPage {
    entries: GuestbookEntry[];
    nextCursor: Cursor | null;
}

export async function listEntries(db: Client, viewer: SessionUser | null, cursor?: Cursor): Promise<EntryPage> {
    const { rows } = await db.execute({
        sql: `SELECT post.id, post.message, post.created_at, post.user_id, length(post.signature) > 0 AS has_signature,
                     COALESCE(NULLIF(user.name, ''), user.username) AS author
              FROM post JOIN user ON user.id = post.user_id
              WHERE ? IS NULL OR (post.created_at, post.id) < (?, ?)
              ORDER BY post.created_at DESC, post.id DESC
              LIMIT ?`,
        args: [cursor?.id ?? null, cursor?.createdAt ?? null, cursor?.id ?? null, ENTRIES_PER_PAGE + 1],
    });

    const admin = isAdmin(viewer);
    const entries = rows.slice(0, ENTRIES_PER_PAGE).map((row) => ({
        id: String(row.id),
        message: String(row.message),
        createdAt: Number(row.created_at),
        author: String(row.author),
        hasSignature: Boolean(row.has_signature),
        canDelete: admin || (viewer !== null && row.user_id === viewer.id),
    }));
    const last = entries.at(-1);

    return {
        entries,
        nextCursor: rows.length > ENTRIES_PER_PAGE && last ? { createdAt: last.createdAt, id: last.id } : null,
    };
}

export async function hasSigned(db: Client, userId: string): Promise<boolean> {
    const { rows } = await db.execute({ sql: "SELECT 1 FROM post WHERE user_id = ? LIMIT 1", args: [userId] });
    return rows.length > 0;
}

/** Inserts in one statement, so two simultaneous requests cannot both pass the one-entry rule. */
export async function createEntry(
    db: Client,
    userId: string,
    { message, signature }: EntryInput,
): Promise<{ id: string; createdAt: number } | null> {
    const id = randomUUID();
    const createdAt = Math.floor(Date.now() / 1000);
    const { rowsAffected } = await db.execute({
        sql: `INSERT INTO post (id, created_at, message, user_id, signature)
              SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM post WHERE user_id = ?)`,
        args: [id, createdAt, message, userId, signature, userId],
    });
    return rowsAffected === 1 ? { id, createdAt } : null;
}

/** Ownership is part of the query, so an entry can only go if this user may delete it. */
export async function deleteEntry(db: Client, user: SessionUser, entryId: string): Promise<boolean> {
    const { rowsAffected } = await db.execute(
        isAdmin(user)
            ? { sql: "DELETE FROM post WHERE id = ?", args: [entryId] }
            : { sql: "DELETE FROM post WHERE id = ? AND user_id = ?", args: [entryId, user.id] },
    );
    return rowsAffected === 1;
}

export async function getSignature(db: Client, entryId: string): Promise<string | null> {
    const { rows } = await db.execute({ sql: "SELECT signature FROM post WHERE id = ?", args: [entryId] });
    return rows[0]?.signature ? String(rows[0].signature) : null;
}
