import "server-only";

import { absoluteUrl } from "@/lib/site";

const TIMEOUT_MS = 5_000;
const EMBED_COLOUR = 0xe6e2e1;

export interface NewEntry {
    author: string;
    message: string;
    createdAt: number;
}

/** Shows text literally: no formatting, and no working mentions. */
export function escapeDiscord(text: string): string {
    return text.replace(/[\\*_~`|>#[\]()<-]/g, "\\$&").replace(/@/g, "@\u200b");
}

export function buildPayload({ author, message, createdAt }: NewEntry) {
    return {
        allowed_mentions: { parse: [] },
        embeds: [
            {
                title: "New guestbook entry",
                url: absoluteUrl("/guestbook"),
                description: escapeDiscord(message),
                color: EMBED_COLOUR,
                author: { name: author.replace(/@/g, "@\u200b").slice(0, 256) },
                timestamp: new Date(createdAt * 1000).toISOString(),
            },
        ],
    };
}

/** Never throws. A failed notification must not affect the person signing the guestbook. */
export async function notifyDiscord(entry: NewEntry): Promise<void> {
    const url = process.env.DISCORD_WEBHOOK_URL;
    if (!url) return;

    try {
        const { protocol, hostname, pathname } = new URL(url);
        const isDiscord = /^(?:(?:canary|ptb)\.)?discord(?:app)?\.com$/.test(hostname);
        if (protocol !== "https:" || !isDiscord || !pathname.startsWith("/api/webhooks/")) {
            throw new Error("DISCORD_WEBHOOK_URL is not a Discord webhook address");
        }

        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(buildPayload(entry)),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) throw new Error(`Discord responded with ${response.status}`);
    } catch (error) {
        // The address itself is a secret, so only the message is logged.
        console.error("[guestbook] Discord notification failed:", error instanceof Error ? error.message : "unknown");
    }
}
