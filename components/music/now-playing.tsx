"use client";

import { AnimatePresence, motion } from "motion/react";

import { useLiveMusic } from "@/components/music/live-music";
import { TrackRow } from "@/components/music/track-row";

/** The song playing at this moment, on whichever service the scrobbler reports. */
export function NowPlaying() {
    const song = useLiveMusic()?.nowPlaying;

    return (
        <AnimatePresence initial={false}>
            {song && (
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
                            key={`${song.name}-${song.artist}`}
                            name={song.name}
                            artist={song.artist}
                            artwork={song.artwork}
                            spotifyUrl={song.spotifyUrl}
                            showSource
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
