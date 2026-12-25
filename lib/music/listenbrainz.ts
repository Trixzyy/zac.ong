import "server-only";

import { z } from "zod";

import { HttpError } from "@/lib/http";
import type { Period } from "@/lib/music/periods";

const API = "https://api.listenbrainz.org/1";
const TIMEOUT_MS = 8_000;

// ListenBrainz recalculates statistics about once a day. Listens arrive as they happen.
const STATS_MAX_AGE = 60 * 60;
const LISTENS_MAX_AGE = 60;

const count = z.number().int().nonnegative();
const coverArt = {
    caa_id: z.number().nullish(),
    caa_release_mbid: z.string().nullish(),
};

const albumsSchema = z.object({
    payload: z.object({
        release_groups: z.array(
            z.object({ release_group_name: z.string(), artist_name: z.string(), listen_count: count, ...coverArt }),
        ),
    }),
});

const artistsSchema = z.object({
    payload: z.object({ artists: z.array(z.object({ artist_name: z.string(), listen_count: count })) }),
});

const listensSchema = z.object({
    payload: z.object({
        listens: z.array(
            z.object({
                listened_at: z.number(),
                track_metadata: z.object({
                    track_name: z.string(),
                    artist_name: z.string(),
                    mbid_mapping: z.object(coverArt).nullish(),
                }),
            }),
        ),
    }),
});

export interface Album {
    name: string;
    artist: string;
    plays: number;
    artwork: string | null;
}

export interface Artist {
    name: string;
    plays: number;
}

export interface Track {
    name: string;
    artist: string;
    artwork: string | null;
    playedAt: Date;
}

export const isMusicConfigured = () => Boolean(process.env.LISTENBRAINZ_USERNAME);

function artworkUrl(
    source: { caa_id?: number | null; caa_release_mbid?: string | null } | null | undefined,
    size = 250,
) {
    if (!source?.caa_id || !source.caa_release_mbid) return null;
    return `https://coverartarchive.org/release/${source.caa_release_mbid}/${source.caa_id}-${size}.jpg`;
}

/** Returns null when ListenBrainz has no statistics for the period yet, which it reports as 204. */
async function request<T>(path: string, schema: z.ZodType<T>, revalidate: number): Promise<T | null> {
    const username = process.env.LISTENBRAINZ_USERNAME ?? "";
    const token = process.env.LISTENBRAINZ_TOKEN;
    const url = `${API}${path.replace(":user", encodeURIComponent(username))}`;

    const response = await fetch(url, {
        headers: token ? { Authorization: `Token ${token}` } : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        next: { revalidate },
    });

    if (response.status === 204) return null;
    if (!response.ok) throw new HttpError(response.status, "ListenBrainz");
    return schema.parse(await response.json());
}

export async function getTopAlbums(period: Period, limit = 5): Promise<Album[]> {
    const data = await request(
        `/stats/user/:user/release-groups?range=${period}&count=${limit}`,
        albumsSchema,
        STATS_MAX_AGE,
    );

    return (data?.payload.release_groups ?? []).slice(0, limit).map((album) => ({
        name: album.release_group_name,
        artist: album.artist_name,
        plays: album.listen_count,
        artwork: artworkUrl(album, 500),
    }));
}

export async function getTopArtists(period: Period, limit = 5): Promise<Artist[]> {
    const data = await request(
        `/stats/user/:user/artists?range=${period}&count=${limit}`,
        artistsSchema,
        STATS_MAX_AGE,
    );

    return (data?.payload.artists ?? []).slice(0, limit).map((artist) => ({
        name: artist.artist_name,
        plays: artist.listen_count,
    }));
}

export async function getRecentTracks(limit = 10): Promise<Track[]> {
    const data = await request(`/user/:user/listens?count=${limit}`, listensSchema, LISTENS_MAX_AGE);

    return (data?.payload.listens ?? []).slice(0, limit).map(({ listened_at, track_metadata: track }) => ({
        name: track.track_name,
        artist: track.artist_name,
        artwork: artworkUrl(track.mbid_mapping),
        playedAt: new Date(listened_at * 1000),
    }));
}
