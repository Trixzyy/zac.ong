import "server-only";

import { z } from "zod";

import { getDb } from "@/lib/db";
import { HttpError } from "@/lib/http";
import type { Song, Track } from "@/lib/music/listenbrainz";
import { forgetSpotifyAccessToken, getSpotifyAccessToken, isSpotifyConfigured } from "@/lib/music/spotify-token";

const API = "https://api.spotify.com/v1/me/player";
const TIMEOUT_MS = 5_000;

const trackSchema = z.object({
    name: z.string(),
    artists: z.array(z.object({ name: z.string() })),
    album: z.object({ images: z.array(z.object({ url: z.url(), width: z.number().nullish() })) }),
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

export interface SpotifyMusic {
    nowPlaying: Song | null;
    /** Newest first. Spotify records when a song ended, not when it started. */
    recent: Track[];
}

function toSong(track: z.infer<typeof trackSchema>): Song {
    // Ordered from large to small. The smallest is too coarse for the sizes shown on dense screens.
    const { images } = track.album;
    const image = images.findLast(({ width }) => (width ?? 0) >= 150) ?? images[0];
    return {
        name: track.name,
        artist: track.artists.map(({ name }) => name).join(", "),
        artwork: image?.url ?? null,
        spotifyUrl: track.external_urls.spotify,
    };
}

/** Returns null when Spotify answers 204, which means that nothing is open. */
async function request<T>(path: string, schema: z.ZodType<T>, accessToken: string): Promise<T | null> {
    const response = await fetch(`${API}${path}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
    });
    if (response.status === 401) forgetSpotifyAccessToken();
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
        request("/currently-playing", currentSchema, accessToken),
        request("/recently-played?limit=20", recentSchema, accessToken),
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
