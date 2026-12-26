import type { ReactNode } from "react";

import { Artwork } from "@/components/music/artwork";
import { SpotifyIcon } from "@/components/ui/SpotifyIcon";
import { spotifySearchUrl } from "@/lib/music/links";

interface TrackRowProps {
    name: string;
    artist: string;
    artwork: string | null;
    spotifyUrl?: string;
    /** When it was played, or that it is playing now. */
    children: ReactNode;
}

export function TrackRow({ name, artist, artwork, spotifyUrl, children }: TrackRowProps) {
    return (
        <a
            href={spotifyUrl ?? spotifySearchUrl(name, artist)}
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
            <span className="flex shrink-0 items-center gap-3 text-sm text-grey-500 dark:text-grey-300">
                {children}
                {/* Spotify asks for its logo beside details that come from it. */}
                {spotifyUrl && <SpotifyIcon />}
            </span>
        </a>
    );
}
