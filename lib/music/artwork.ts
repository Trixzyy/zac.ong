import "server-only";

import { unstable_cache } from "next/cache";

import { getDb } from "@/lib/db";
import type { Song } from "@/lib/music/listenbrainz";
import { type AlbumQuery, findAlbumCover } from "@/lib/music/spotify";
import { getSpotifyAccessToken, isSpotifyConfigured } from "@/lib/music/spotify-token";

const WEEK_SECONDS = 60 * 60 * 24 * 7;

export type CoverSize = "small" | "large";

const isFromSpotify = (artwork: string | null) => artwork?.startsWith("https://i.scdn.co/") ?? false;

/** Remembers each album for a week, including that Spotify has no cover for it. Failures aren't remembered. */
const getCover = (query: AlbumQuery, accessToken: string) =>
    unstable_cache(
        () => findAlbumCover(query, accessToken),
        ["album-cover", query.spotifyAlbumId ?? "", query.album, query.artist],
        { revalidate: WEEK_SECONDS },
    )();

/**
 * Swaps in covers from Spotify, which load far faster than the Cover Art Archive's and exist for more music.
 * Anything Spotify can't help with keeps the cover it had.
 */
export async function withSpotifyCovers<T extends Pick<Song, "artist" | "artwork" | "spotifyAlbumId">>(
    items: T[],
    albumOf: (item: T) => string | undefined,
    size: CoverSize,
): Promise<T[]> {
    if (!isSpotifyConfigured()) return items;

    try {
        const accessToken = await getSpotifyAccessToken(getDb());
        if (!accessToken) return items;

        // Several songs in a row often come from one album.
        const lookups = new Map<string, ReturnType<typeof getCover>>();
        const coverOf = (query: AlbumQuery) => {
            const key = JSON.stringify(query);
            const lookup = lookups.get(key) ?? getCover(query, accessToken);
            lookups.set(key, lookup);
            return lookup.catch((error: unknown) => {
                console.warn("Finding an album cover failed:", error);
                return null;
            });
        };

        return await Promise.all(
            items.map(async (item) => {
                const album = albumOf(item);
                if (!album || isFromSpotify(item.artwork)) return item;
                const cover = await coverOf({ album, artist: item.artist, spotifyAlbumId: item.spotifyAlbumId });
                return cover ? { ...item, artwork: cover[size] } : item;
            }),
        );
    } catch (error) {
        console.error("Loading covers from Spotify failed:", error);
        return items;
    }
}
