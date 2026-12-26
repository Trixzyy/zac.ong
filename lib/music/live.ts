import type { Song, Track } from "@/lib/music/listenbrainz";

export const RECENT_TRACKS = 10;

/** What /api/music/live returns. */
export interface LiveMusic {
    nowPlaying: Song | null;
    /** Null when the history can't be read right now. */
    recent: Track[] | null;
}
