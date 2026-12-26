"use client";

import { useLiveMusic } from "@/components/music/live-music";
import { TrackRow } from "@/components/music/track-row";
import { Stagger, StaggerItem, StaggerList } from "@/components/motion";
import type { Track } from "@/lib/music/listenbrainz";
import { relativeTime } from "@/lib/music/relative-time";

/** Shows the server's tracks first, then the live ones as they arrive. */
export function RecentTrackList({ initial }: { initial: Track[] }) {
    const tracks = useLiveMusic()?.recent ?? initial;

    return (
        <Stagger>
            <StaggerList>
                {tracks.map((track) => {
                    const playedAt = new Date(track.playedAt);
                    return (
                        <StaggerItem
                            as="li"
                            clipped
                            key={`${track.playedAt}-${track.name}`}
                            className="border-b border-grey-200 last:border-b-0 dark:border-grey-800"
                        >
                            <TrackRow
                                name={track.name}
                                artist={track.artist}
                                artwork={track.artwork}
                                spotifyUrl={track.spotifyUrl}
                            >
                                {/* A minute can pass between the server's render and the browser's. */}
                                <time dateTime={playedAt.toISOString()} suppressHydrationWarning>
                                    {relativeTime(playedAt)}
                                </time>
                            </TrackRow>
                        </StaggerItem>
                    );
                })}
            </StaggerList>
        </Stagger>
    );
}
