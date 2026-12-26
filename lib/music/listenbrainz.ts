import "server-only";

import { z } from "zod";

import { HttpError } from "@/lib/http";
import { countListens, type Listen } from "@/lib/music/count-listens";
import { type Period, periodRange } from "@/lib/music/periods";

const API = "https://api.listenbrainz.org/1";
const TIMEOUT_MS = 8_000;

/** The most listens ListenBrainz returns at once. */
const LISTENS_PAGE = 1_000;
const MAX_LISTENS_PAGES = 3;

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

const trackSchema = z.object({
    track_name: z.string(),
    artist_name: z.string(),
    release_name: z.string().nullish(),
    additional_info: z
        .object({ music_service: z.string().nullish(), spotify_album_id: z.string().nullish() })
        .nullish(),
    mbid_mapping: z
        .object({
            ...coverArt,
            release_group_mbid: z.string().nullish(),
            artists: z.array(z.object({ artist_credit_name: z.string() })).nullish(),
        })
        .nullish(),
});

const listensSchema = z.object({
    payload: z.object({ listens: z.array(z.object({ listened_at: z.number(), track_metadata: trackSchema })) }),
});

const playingNowSchema = z.object({
    payload: z.object({ listens: z.array(z.object({ track_metadata: trackSchema })) }),
});

type ListenResponse = z.infer<typeof listensSchema>["payload"]["listens"][number];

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

export interface Song {
    name: string;
    artist: string;
    artwork: string | null;
    /** The song's page on Spotify, when the details came from there. */
    spotifyUrl?: string;
    album?: string;
    spotifyAlbumId?: string;
}

export interface Track extends Song {
    /** Milliseconds since 1970. */
    playedAt: number;
}

export interface TopMusic {
    albums: Album[];
    artists: Artist[];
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
async function request<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
    const username = process.env.LISTENBRAINZ_USERNAME ?? "";
    const token = process.env.LISTENBRAINZ_TOKEN;
    const url = `${API}${path.replace(":user", encodeURIComponent(username))}`;

    const response = await fetch(url, {
        headers: token ? { Authorization: `Token ${token}` } : undefined,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        // Results are cached after they have been reduced, in cache.ts.
        cache: "no-store",
    });

    if (response.status === 204) return null;
    if (!response.ok) throw new HttpError(response.status, "ListenBrainz");
    return schema.parse(await response.json());
}

async function getStatistics(period: Period, limit: number): Promise<TopMusic | null> {
    const query = `range=${period}&count=${limit}`;
    const [albums, artists] = await Promise.all([
        request(`/stats/user/:user/release-groups?${query}`, albumsSchema),
        request(`/stats/user/:user/artists?${query}`, artistsSchema),
    ]);
    if (!albums || !artists) return null;

    return {
        albums: albums.payload.release_groups.slice(0, limit).map((album) => ({
            name: album.release_group_name,
            artist: album.artist_name,
            plays: album.listen_count,
            artwork: artworkUrl(album, 500),
        })),
        artists: artists.payload.artists.slice(0, limit).map((artist) => ({
            name: artist.artist_name,
            plays: artist.listen_count,
        })),
    };
}

const toListen = ({ track_metadata: track }: ListenResponse): Listen => ({
    artist: track.artist_name,
    creditedArtists: track.mbid_mapping?.artists?.map((artist) => artist.artist_credit_name) ?? [track.artist_name],
    album: track.release_name ?? null,
    albumId: track.mbid_mapping?.release_group_mbid ?? null,
    artwork: artworkUrl(track.mbid_mapping, 500),
});

/** Reads every listen in a period. Returns null when there are too many to read. */
async function getListensBetween(from: number, to: number): Promise<Listen[] | null> {
    const listens: Listen[] = [];
    let before = to;

    for (let page = 0; page < MAX_LISTENS_PAGES; page++) {
        const data = await request(`/user/:user/listens?max_ts=${before}&count=${LISTENS_PAGE}`, listensSchema);
        const batch = data?.payload.listens ?? [];
        listens.push(...batch.filter((listen) => listen.listened_at >= from).map(toListen));

        const oldest = batch.at(-1)?.listened_at;
        if (oldest === undefined || oldest < from || batch.length < LISTENS_PAGE) return listens;
        before = oldest;
    }

    return null;
}

/**
 * ListenBrainz works statistics out in batches, which run late or fail when it is busy. Weeks and months are
 * short enough to count here instead. Returns null when a longer period has no statistics yet.
 */
export async function getTopMusic(period: Period, limit = 5, now = new Date()): Promise<TopMusic | null> {
    const range = periodRange(period, now);
    const statistics = await getStatistics(period, limit).catch((error: unknown) => {
        if (!range) throw error;
        console.warn("ListenBrainz statistics failed, counting listens instead:", error);
        return null;
    });
    if (statistics || !range) return statistics;

    const listens = await getListensBetween(range.from, range.to);
    return listens && countListens(listens, limit);
}

const toSong = (track: z.infer<typeof trackSchema>): Song => ({
    name: track.track_name,
    artist: track.artist_name,
    artwork: artworkUrl(track.mbid_mapping),
    album: track.release_name ?? undefined,
    // ListenBrainz stores the album's address, which ends with the id.
    spotifyAlbumId: /\/album\/(\w+)$/.exec(track.additional_info?.spotify_album_id ?? "")?.[1],
});

export async function getRecentTracks(limit = 10): Promise<Track[]> {
    const data = await request(`/user/:user/listens?count=${limit}`, listensSchema);

    return (data?.payload.listens ?? [])
        .slice(0, limit)
        .map(({ listened_at, track_metadata }) => ({ ...toSong(track_metadata), playedAt: listened_at * 1000 }));
}

interface NowPlayingOptions {
    /** Skips songs from ListenBrainz's own Spotify connection, which go on showing after the music is paused. */
    ignoreSpotify?: boolean;
}

/** The song playing at this moment. Only scrobblers that write to ListenBrainz directly report one. */
export async function getNowPlaying({ ignoreSpotify = false }: NowPlayingOptions = {}): Promise<Song | null> {
    const data = await request("/user/:user/playing-now", playingNowSchema);
    const track = data?.payload.listens[0]?.track_metadata;
    if (!track || (ignoreSpotify && track.additional_info?.music_service === "spotify.com")) return null;
    return toSong(track);
}
