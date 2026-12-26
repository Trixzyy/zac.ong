import "server-only";

import { withSpotifyCovers } from "@/lib/music/artwork";
import * as listenBrainz from "@/lib/music/listenbrainz";
import type { Song, Track } from "@/lib/music/listenbrainz";
import type { LiveMusic } from "@/lib/music/live";
import { getSpotifyMusic, type SpotifyMusic } from "@/lib/music/spotify";

/** Spotify times a play by its end and other services by its start, so one play can differ by a song's length. */
const SAME_PLAY_MS = 12 * 60 * 1000;

const isSamePlay = (a: Track, b: Track) =>
    a.name.toLowerCase() === b.name.toLowerCase() && Math.abs(a.playedAt - b.playedAt) < SAME_PLAY_MS;

/**
 * Adds the plays that ListenBrainz hasn't heard about yet. Each listed play accounts for one play on Spotify,
 * so a song on repeat still shows every time.
 */
export function mergeRecent(history: Track[], spotify: Track[], limit: number): Track[] {
    const unmatched = [...history];
    const missing = spotify.filter((play) => {
        const match = unmatched.findIndex((track) => isSamePlay(track, play));
        if (match !== -1) unmatched.splice(match, 1);
        return match === -1;
    });

    // Older plays that are missing were left out of the history, not delayed.
    const newest = history[0]?.playedAt ?? 0;
    return [...missing.filter((play) => play.playedAt > newest), ...history]
        .sort((a, b) => b.playedAt - a.playedAt)
        .slice(0, limit);
}

/** Spotify only makes the page fresher, so a problem there never hides the history. */
const tryGetSpotifyMusic = (): Promise<SpotifyMusic | null> =>
    getSpotifyMusic().catch((error: unknown) => {
        console.error("Loading music from Spotify failed:", error);
        return null;
    });

const withCovers = <T extends Song>(songs: T[]) => withSpotifyCovers(songs, ({ album }) => album, "small");

export async function getRecentTracks(limit: number): Promise<Track[]> {
    const [spotify, history] = await Promise.all([tryGetSpotifyMusic(), listenBrainz.getRecentTracks(limit)]);
    return withCovers(mergeRecent(history, spotify?.recent ?? [], limit));
}

/** Throws only when there is nothing to show from either service. */
export async function getLiveMusic(limit: number): Promise<LiveMusic> {
    const [spotify, history] = await Promise.all([
        tryGetSpotifyMusic(),
        listenBrainz.getRecentTracks(limit).catch((error: unknown) => {
            console.error("Loading recent tracks failed:", error);
            return null;
        }),
    ]);

    // Something else, such as Apple Music, can be playing while Spotify is quiet.
    const nowPlaying =
        spotify?.nowPlaying ??
        (await listenBrainz.getNowPlaying({ ignoreSpotify: spotify !== null }).catch((error: unknown) => {
            if (!spotify && !history) throw error;
            console.error("Loading the current song failed:", error);
            return null;
        }));

    const [songs, recent] = await Promise.all([
        withCovers(nowPlaying ? [nowPlaying] : []),
        history && withCovers(mergeRecent(history, spotify?.recent ?? [], limit)),
    ]);
    return { nowPlaying: songs[0] ?? null, recent };
}
