"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

import type { LiveMusic } from "@/lib/music/live";

const POLL_MS = 15_000;

const LiveMusicContext = createContext<LiveMusic | null>(null);

/** Null until the first answer. After a failed request, the previous answer stays. */
export const useLiveMusic = () => useContext(LiveMusicContext);

/** Fetches the current song when the page opens and keeps it fresh while the tab is visible. */
export function LiveMusicProvider({ children }: { children: ReactNode }) {
    const [music, setMusic] = useState<LiveMusic | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        const refresh = async () => {
            if (document.hidden) return;
            try {
                const response = await fetch("/api/music/live", { signal: controller.signal });
                if (!response.ok) return;
                const latest: LiveMusic = await response.json();
                setMusic((previous) => ({ ...latest, recent: latest.recent ?? previous?.recent ?? null }));
            } catch {
                // Offline, or the page is closing. The next round tries again.
            }
        };

        void refresh();
        const interval = setInterval(refresh, POLL_MS);
        document.addEventListener("visibilitychange", refresh, { signal: controller.signal });

        return () => {
            controller.abort();
            clearInterval(interval);
        };
    }, []);

    return <LiveMusicContext value={music}>{children}</LiveMusicContext>;
}
