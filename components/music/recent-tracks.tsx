import { load, Notice } from "@/components/music/section";
import { RecentTrackList } from "@/components/music/recent-track-list";
import { Skeleton } from "@/components/skeleton";
import { getCachedRecentTracks } from "@/lib/music/cache";
import { RECENT_TRACKS } from "@/lib/music/live";

export async function RecentTracks() {
    const tracks = await load("recent tracks", getCachedRecentTracks(RECENT_TRACKS));

    if (!tracks)
        return <Notice>Recent tracks can&apos;t be loaded right now. Please try again in a few minutes.</Notice>;
    if (tracks.length === 0) return <Notice>Nothing played recently.</Notice>;

    return <RecentTrackList initial={tracks} />;
}

export function RecentTracksSkeleton() {
    return (
        <div aria-hidden>
            {Array.from({ length: RECENT_TRACKS }, (_, index) => (
                <div
                    key={index}
                    className={`flex items-center gap-4 border-b border-grey-200 py-3 last:border-b-0 dark:border-grey-800`}
                >
                    <Skeleton className="size-12 shrink-0" />
                    <Skeleton className="h-10 w-full" />
                </div>
            ))}
        </div>
    );
}
