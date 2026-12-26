import { Artwork } from "@/components/music/artwork";
import { load, NotCountedYet, Notice } from "@/components/music/section";
import { Stagger, StaggerItem } from "@/components/motion";
import { Skeleton } from "@/components/skeleton";
import { cn } from "@/lib/cn";
import { spotifySearchUrl } from "@/lib/music/links";
import { getCachedTopMusic } from "@/lib/music/cache";
import type { Album } from "@/lib/music/listenbrainz";
import type { Period } from "@/lib/music/periods";

const LIMIT = 5;
const GRID = "grid grid-cols-2 overflow-hidden rounded-md md:grid-cols-4 md:grid-rows-2";
const FEATURED = "col-span-2 md:row-span-2";

const plays = (count: number) => `${count.toLocaleString("en-GB")} ${count === 1 ? "play" : "plays"}`;

function AlbumTile({ album, featured }: { album: Album; featured: boolean }) {
    return (
        <a
            href={spotifySearchUrl(album.name, album.artist)}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative block aspect-square overflow-hidden text-white"
        >
            <Artwork
                src={album.artwork}
                sizes={featured ? "(max-width: 768px) 100vw, 340px" : "(max-width: 768px) 50vw, 170px"}
                eager
                className="size-full transition-transform duration-300 group-hover:scale-105"
            />
            <span aria-hidden className="absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-3">
                <span className={cn("block truncate font-medium", featured ? "text-base" : "text-sm")}>
                    {album.name}
                </span>
                <span className="block truncate text-xs">{album.artist}</span>
                <span className="block text-xs">{plays(album.plays)}</span>
            </span>
        </a>
    );
}

export async function TopAlbums({ period }: { period: Period }) {
    const top = await load("top albums", getCachedTopMusic(period));

    if (top === undefined)
        return <Notice>Albums can&apos;t be loaded right now. Please try again in a few minutes.</Notice>;
    if (top === null) return <NotCountedYet />;

    const { albums } = top;
    if (albums.length === 0) return <Notice>Nothing here for this period yet. Try a longer one.</Notice>;

    return (
        <Stagger className={GRID}>
            {albums.map((album, index) => (
                <StaggerItem
                    clipped
                    key={`${album.name}-${album.artist}`}
                    className={index === 0 ? FEATURED : undefined}
                >
                    <AlbumTile album={album} featured={index === 0} />
                </StaggerItem>
            ))}
        </Stagger>
    );
}

export function TopAlbumsSkeleton() {
    return (
        <div aria-hidden className={GRID}>
            {Array.from({ length: LIMIT }, (_, index) => (
                <Skeleton key={index} className={cn("aspect-square rounded-none", index === 0 && FEATURED)} />
            ))}
        </div>
    );
}
