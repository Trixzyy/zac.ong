import { load, Notice } from "@/components/music/section";
import { TrackRow } from "@/components/music/track-row";
import { Stagger, StaggerItem, StaggerList } from "@/components/motion";
import { Skeleton } from "@/components/skeleton";
import { getCachedRecentTracks } from "@/lib/music/cache";
import { relativeTime } from "@/lib/music/relative-time";

const LIMIT = 10;
const ROW = "border-b border-grey-200 last:border-b-0 dark:border-grey-800";

export async function RecentTracks() {
    const tracks = await load("recent tracks", getCachedRecentTracks(LIMIT));

    if (!tracks)
        return <Notice>Recent tracks can&apos;t be loaded right now. Please try again in a few minutes.</Notice>;
    if (tracks.length === 0) return <Notice>Nothing played recently.</Notice>;

    return (
        <Stagger>
            <StaggerList>
                {tracks.map((track) => {
                    const playedAt = new Date(track.playedAt);
                    return (
                        <StaggerItem as="li" key={`${track.playedAt}-${track.name}`} className={ROW}>
                            <TrackRow name={track.name} artist={track.artist} artwork={track.artwork}>
                                <time dateTime={playedAt.toISOString()}>{relativeTime(playedAt)}</time>
                            </TrackRow>
                        </StaggerItem>
                    );
                })}
            </StaggerList>
        </Stagger>
    );
}

export function RecentTracksSkeleton() {
    return (
        <div aria-hidden>
            {Array.from({ length: LIMIT }, (_, index) => (
                <div key={index} className={`flex items-center gap-4 py-3 ${ROW}`}>
                    <Skeleton className="size-12 shrink-0" />
                    <Skeleton className="h-10 w-full" />
                </div>
            ))}
        </div>
    );
}
