"use client";

import { AnimatePresence, motion } from "motion/react";

import { TrackRow } from "@/components/music/track-row";
import { useDiscordStatus } from "@/lib/hooks/use-discord-status";

/** The song playing on Spotify at this moment, from the live connection the home page also uses. */
export function NowPlaying() {
    const { music } = useDiscordStatus();

    return (
        <AnimatePresence initial={false}>
            {music && (
                <motion.section
                    aria-label="Listening now"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                >
                    <div className="mt-6 rounded-md border border-grey-200 px-3 dark:border-grey-700">
                        {/* A new key per song resets the artwork's loading state. */}
                        <TrackRow
                            key={`${music.song}-${music.artist}`}
                            name={music.song}
                            // Lanyard separates several artists with semicolons.
                            artist={music.artist.replaceAll("; ", ", ")}
                            artwork={music.album_art_url}
                        >
                            <span className="flex items-center gap-2">
                                <span aria-hidden className="size-2 rounded-full bg-green-500" />
                                Listening now
                            </span>
                        </TrackRow>
                    </div>
                </motion.section>
            )}
        </AnimatePresence>
    );
}
