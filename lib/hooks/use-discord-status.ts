// Adapted from https://github.com/Trixzyy/terminal-site/blob/main/src/hooks/useDiscordStatus.ts
import { useEffect, useState } from "react";

import { site } from "@/lib/site";

const SOCKET_URL = "wss://api.zac.ong/socket/";
const HEARTBEAT_MS = 30_000;
const MAX_RETRY_MS = 60_000;

/** https://github.com/Phineas/lanyard#websocket-docs */
const Op = { Event: 0, Hello: 1, Initialize: 2, Heartbeat: 3 } as const;
const CUSTOM_STATUS_ACTIVITY = 4;

interface Emoji {
    name: string;
    id?: string;
    animated?: boolean;
}

interface Activity {
    type: number;
    state?: string;
    emoji?: Emoji;
}

interface Spotify {
    song: string;
    artist: string;
    album: string;
    album_art_url: string | null;
}

interface Presence {
    discord_status: "online" | "idle" | "dnd" | "offline";
    discord_user: { id: string; username: string; avatar: string | null };
    activities: Activity[];
    spotify: Spotify | null;
}

interface CustomStatus {
    state?: string;
    emoji?: Emoji & { type: "custom" | "unicode" };
}

function customStatusOf(presence: Presence | null): CustomStatus | null {
    const activity = presence?.activities.find(({ type }) => type === CUSTOM_STATUS_ACTIVITY);
    if (!activity) return null;

    const { state, emoji } = activity;
    return { state, emoji: emoji && { ...emoji, type: emoji.id ? "custom" : "unicode" } };
}

/** Keeps a live connection to Discord presence, and reconnects with growing delays when it drops. */
export function useDiscordStatus() {
    const [presence, setPresence] = useState<Presence | null>(null);

    useEffect(() => {
        let socket: WebSocket;
        let heartbeat: ReturnType<typeof setInterval> | undefined;
        let retry: ReturnType<typeof setTimeout> | undefined;
        let attempts = 0;
        const listeners = new AbortController();
        const { signal } = listeners;

        const connect = () => {
            socket = new WebSocket(SOCKET_URL);
            const send = (message: object) => socket.send(JSON.stringify(message));

            const startHeartbeat = (interval: number) => {
                clearInterval(heartbeat);
                heartbeat = setInterval(() => send({ op: Op.Heartbeat }), interval);
            };

            socket.addEventListener(
                "open",
                () => {
                    send({ op: Op.Initialize, d: { subscribe_to_id: site.discordUserId } });
                    startHeartbeat(HEARTBEAT_MS);
                },
                { signal },
            );

            socket.addEventListener(
                "message",
                (event: MessageEvent<string>) => {
                    const message = JSON.parse(event.data);
                    if (message.op === Op.Hello && message.d?.heartbeat_interval) {
                        startHeartbeat(message.d.heartbeat_interval);
                    } else if (message.t === "INIT_STATE" || message.t === "PRESENCE_UPDATE") {
                        attempts = 0;
                        setPresence(message.d);
                    }
                },
                { signal },
            );

            // Fires after a failed connection too, so this covers every way the socket can end.
            socket.addEventListener(
                "close",
                () => {
                    clearInterval(heartbeat);
                    retry = setTimeout(connect, Math.min(MAX_RETRY_MS, 1_000 * 2 ** attempts++));
                },
                { signal },
            );
        };

        connect();

        return () => {
            listeners.abort();
            clearInterval(heartbeat);
            clearTimeout(retry);
            socket.close();
        };
    }, []);

    const avatar = presence?.discord_user.avatar;

    return {
        discordStatus: presence,
        customStatus: customStatusOf(presence),
        music: presence?.spotify ?? null,
        avatar: avatar ? `https://cdn.discordapp.com/avatars/${site.discordUserId}/${avatar}?size=256` : null,
    };
}
