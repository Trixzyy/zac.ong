import "server-only";

import type { SessionUser } from "@/lib/auth/session";

/** ADMIN_USER_IDS holds comma-separated Discord user ids. */
export function isAdmin(user: SessionUser | null): boolean {
    const ids = (process.env.ADMIN_USER_IDS ?? "").split(",").map((id) => id.trim());
    return Boolean(user?.discordId && ids.includes(user.discordId));
}
