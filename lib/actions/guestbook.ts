"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { notifyDiscord } from "@/lib/guestbook/discord-webhook";
import { createEntry, deleteEntry, type EntryPage, listEntries } from "@/lib/guestbook/entries";
import { type Cursor, cursorSchema, entryIdSchema, entrySchema } from "@/lib/guestbook/schema";
import { withinRateLimit } from "@/lib/rate-limit";

export type ActionResult = { ok: true } | { ok: false; error: string };

const HOUR = 60 * 60;
const SIGN_LIMIT = { max: 5, windowSeconds: HOUR };
const DELETE_LIMIT = { max: 30, windowSeconds: HOUR };

const failure = (error: string): ActionResult => ({ ok: false, error });

export async function signGuestbook(formData: FormData): Promise<ActionResult> {
    try {
        const user = await getCurrentUser();
        if (!user) return failure("Please sign in first.");

        const parsed = entrySchema.safeParse({
            message: formData.get("message"),
            signature: formData.get("signature") ?? "",
        });
        if (!parsed.success) return failure(parsed.error.issues[0].message);

        const db = getDb();
        if (!(await withinRateLimit(db, `guestbook:sign:${user.id}`, SIGN_LIMIT))) {
            return failure("You're doing that too often. Please try again later.");
        }

        const entry = await createEntry(db, user.id, parsed.data);
        if (!entry) return failure("You've already signed the guestbook.");

        after(() =>
            notifyDiscord({
                author: user.name || user.username,
                message: parsed.data.message,
                createdAt: entry.createdAt,
            }),
        );
        revalidatePath("/guestbook");
        return { ok: true };
    } catch (error) {
        console.error("[guestbook] Signing failed:", error);
        return failure("Something went wrong. Please try again.");
    }
}

export async function deleteGuestbookEntry(entryId: string): Promise<ActionResult> {
    try {
        const user = await getCurrentUser();
        if (!user) return failure("Please sign in first.");

        const parsed = entryIdSchema.safeParse(entryId);
        if (!parsed.success) return failure("That entry doesn't exist.");

        const db = getDb();
        if (!(await withinRateLimit(db, `guestbook:delete:${user.id}`, DELETE_LIMIT))) {
            return failure("You're doing that too often. Please try again later.");
        }
        if (!(await deleteEntry(db, user, parsed.data))) return failure("You can only delete your own entry.");

        revalidatePath("/guestbook");
        return { ok: true };
    } catch (error) {
        console.error("[guestbook] Deleting failed:", error);
        return failure("Something went wrong. Please try again.");
    }
}

/** Public, like the page itself. Returns null when the entries cannot be loaded. */
export async function loadMoreEntries(cursor: Cursor): Promise<EntryPage | null> {
    const parsed = cursorSchema.safeParse(cursor);
    if (!parsed.success) return null;

    try {
        return await listEntries(getDb(), await getCurrentUser(), parsed.data);
    } catch (error) {
        console.error("[guestbook] Loading more entries failed:", error);
        return null;
    }
}
