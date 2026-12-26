import "server-only";

import { z } from "zod";

import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";
import type { Song, Track } from "@/lib/music/listenbrainz";
import { forgetSpotifyAccessToken, getSpotifyAccessToken, isSpotifyConfigured } from "@/lib/music/spotify-token";

const API = "https://api.spotify.com/v1";
const TIMEOUT_MS = 5_000;

const imagesSchema = z.array(z.object({ url: z.url(), width: z.number().nullish() }));

const trackSchema = z.object({
    name: z.string(),
    artists: z.array(z.object({ name: z.string() })),
    album: z.object({ images: imagesSchema }),
    // Missing for files played from the listener's own device.
    external_urls: z.object({ spotify: z.url().optional() }),
});

// Podcasts and adverts have another type, and no track to show.
const currentSchema = z.object({
    is_playing: z.boolean(),
    currently_playing_type: z.string(),
    item: z.unknown(),
});

const recentSchema = z.object({ items: z.array(z.object({ track: trackSchema, played_at: z.iso.datetime() })) });

const searchSchema = z.object({
    albums: z.object({
        // Spotify leaves gaps in the list for albums that aren't available.
        items: z.array(
            z
                .object({ name: z.string(), artists: z.array(z.object({ name: z.string() })), images: imagesSchema })
                .nullable(),
        ),
    }),
});

export interface SpotifyMusic {
    nowPlaying: Song | null;
    /** Newest first. Spotify records when a song ended, not when it started. */
    recent: Track[];
}

export interface AlbumCover {
    small: string;
    large: string;
}

export interface AlbumQuery {
    album: string;
    artist: string;
    /** Known for songs that were played on Spotify, which makes a search unnecessary. */
    spotifyAlbumId?: string;
}

/** Spotify orders images from large to small. The smallest is too coarse for dense screens. */
function toCover(images: z.infer<typeof imagesSchema>): AlbumCover | null {
    if (images.length === 0) return null;
    const small = images.findLast(({ width }) => (width ?? 0) >= 150) ?? images[0];
    return { small: small.url, large: images[0].url };
}

function toSong(track: z.infer<typeof trackSchema>): Song {
    return {
        name: track.name,
        artist: track.artists.map(({ name }) => name).join(", "),
        artwork: toCover(track.album.images)?.small ?? null,
        spotifyUrl: track.external_urls.spotify,
    };
}

/** Spotify asks clients that sent too much to stay away for a while. */
let pausedUntil = 0;

/** Returns null when Spotify answers 204, which means that nothing is open. */
async function request<T>(path: string, schema: z.ZodType<T>, accessToken: string): Promise<T | null> {
    if (Date.now() < pausedUntil) throw new HttpError(429, "Spotify");

    const response = await fetch(`${API}${path}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
    });
    if (response.status === 401) forgetSpotifyAccessToken();
    if (response.status === 429) {
        pausedUntil = Date.now() + (Number(response.headers.get("Retry-After")) || 30) * 1000;
    }
    if (response.status === 204) return null;
    if (!response.ok) throw new HttpError(response.status, "Spotify");
    return schema.parse(await response.json());
}

/** Returns null when Spotify isn't connected. */
export async function getSpotifyMusic(): Promise<SpotifyMusic | null> {
    if (!isSpotifyConfigured()) return null;
    const accessToken = await getSpotifyAccessToken(getDb());
    if (!accessToken) return null;

    const [current, recent] = await Promise.all([
        request("/me/player/currently-playing", currentSchema, accessToken),
        request("/me/player/recently-played?limit=20", recentSchema, accessToken),
    ]);
    const playing = current?.is_playing && current.currently_playing_type === "track" && current.item;

    return {
        nowPlaying: playing ? toSong(trackSchema.parse(current.item)) : null,
        recent: (recent?.items ?? []).map(({ track, played_at }) => ({
            ...toSong(track),
            playedAt: Date.parse(played_at),
        })),
    };
}

/** Leaves out accents, case, punctuation and notes such as "(Deluxe)", which differ between services. */
function simplify(name: string): string {
    const simple = (text: string) =>
        text
            .normalize("NFKD")
            .toLowerCase()
            .replace(/[^\p{L}\p{N}]/gu, "");
    return simple(name.replace(/\s*[([].*$|\s+-\s.*$/, "")) || simple(name);
}

/** Finds an album's cover, or null when Spotify doesn't have the album. */
export async function findAlbumCover(query: AlbumQuery, accessToken: string): Promise<AlbumCover | null> {
    if (query.spotifyAlbumId) {
        const album = await request(
            `/albums/${encodeURIComponent(query.spotifyAlbumId)}`,
            z.object({ images: imagesSchema }),
            accessToken,
        );
        return toCover(album?.images ?? []);
    }

    const search = new URLSearchParams({ type: "album", limit: "5", q: `${query.album} ${query.artist}` });
    const result = await request(`/search?${search}`, searchSchema, accessToken);

    // A search always finds something, so a wrong album has to be told apart from the right one.
    const wanted = simplify(query.album);
    const credit = simplify(query.artist);
    const match = result?.albums.items.find(
        (album) =>
            album &&
            simplify(album.name) === wanted &&
            album.artists.some(({ name }) => {
                const artist = simplify(name);
                return credit.includes(artist) || artist.includes(credit);
            }),
    );
    return toCover(match?.images ?? []);
}
