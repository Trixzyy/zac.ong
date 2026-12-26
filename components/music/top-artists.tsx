import { load, NotCountedYet, Notice } from "@/components/music/section";
import { Stagger, StaggerItem, StaggerList } from "@/components/motion";
import { Skeleton } from "@/components/skeleton";
import { spotifySearchUrl } from "@/lib/music/links";
import { getCachedTopMusic } from "@/lib/music/cache";
import type { Period } from "@/lib/music/periods";

const LIMIT = 5;
const ROW = "flex items-center gap-4 border-b border-grey-200 py-3 last:border-b-0 dark:border-grey-800";

export async function TopArtists({ period }: { period: Period }) {
    const top = await load("top artists", getCachedTopMusic(period));

    if (top === undefined)
        return <Notice>Artists can&apos;t be loaded right now. Please try again in a few minutes.</Notice>;
    if (top === null) return <NotCountedYet />;

    const { artists } = top;
    if (artists.length === 0) return <Notice>Nothing here for this period yet. Try a longer one.</Notice>;

    const mostPlays = Math.max(...artists.map((artist) => artist.plays), 1);

    return (
        <Stagger>
            <StaggerList>
                {artists.map((artist, index) => (
                    <StaggerItem as="li" clipped key={artist.name} className={ROW}>
                        <span aria-hidden className="w-4 text-sm text-grey-500 tabular-nums dark:text-grey-300">
                            {index + 1}
                        </span>
                        <a
                            href={spotifySearchUrl(artist.name)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-w-0 grow truncate decoration-1 underline-offset-2 hover:underline"
                        >
                            {artist.name}
                        </a>
                        <span className="relative flex w-28 shrink-0 justify-end py-1">
                            <span
                                aria-hidden
                                className="absolute inset-y-0 right-0 rounded-sm bg-grey-100 dark:bg-grey-800"
                                style={{ width: `${(artist.plays / mostPlays) * 100}%` }}
                            />
                            <span className="relative px-2 text-sm tabular-nums">
                                {artist.plays.toLocaleString("en-GB")}
                                <span className="sr-only"> plays</span>
                            </span>
                        </span>
                    </StaggerItem>
                ))}
            </StaggerList>
        </Stagger>
    );
}

export function TopArtistsSkeleton() {
    return (
        <div aria-hidden>
            {Array.from({ length: LIMIT }, (_, index) => (
                <div key={index} className={ROW}>
                    <Skeleton className="my-1 h-5 w-full" />
                </div>
            ))}
        </div>
    );
}
