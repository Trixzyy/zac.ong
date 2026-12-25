import type { ReactNode } from "react";

import { Artwork } from "@/components/music/artwork";
import { spotifySearchUrl } from "@/lib/music/links";

interface TrackRowProps {
    name: string;
    artist: string;
    artwork: string | null;
    /** When it was played, or that it is playing now. */
    children: ReactNode;
}

export function TrackRow({ name, artist, artwork, children }: TrackRowProps) {
    return (
        <a
            href={spotifySearchUrl(name, artist)}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex items-center gap-4 py-3"
        >
            <Artwork src={artwork} sizes="48px" className="size-12 shrink-0 rounded-md" />
            <span className="min-w-0 grow">
                <span className="block truncate font-medium decoration-1 underline-offset-2 group-hover:underline">
                    {name}
                </span>
                <span className="block truncate text-sm text-grey-500 dark:text-grey-300">{artist}</span>
            </span>
            <span className="shrink-0 text-sm text-grey-500 dark:text-grey-300">{children}</span>
        </a>
    );
}
