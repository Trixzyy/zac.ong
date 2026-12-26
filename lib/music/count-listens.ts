import type { Album, Artist } from "@/lib/music/listenbrainz";

export interface Listen {
    artist: string;
    creditedArtists: string[];
    album: string | null;
    /** The same for every edition of an album. Missing when ListenBrainz couldn't match the track. */
    albumId: string | null;
    artwork: string | null;
}

const top = <T extends { plays: number }>(items: Iterable<T>, limit: number) =>
    [...items].sort((a, b) => b.plays - a.plays).slice(0, limit);

/** Counts the most played albums and artists, for when ListenBrainz has no statistics. */
export function countListens(listens: Listen[], limit: number): { albums: Album[]; artists: Artist[] } {
    const albums = new Map<string, Album>();
    const artists = new Map<string, Artist>();

    for (const { artist, creditedArtists, album, albumId, artwork } of listens) {
        for (const name of creditedArtists) {
            const entry = artists.get(name) ?? { name, plays: 0 };
            entry.plays++;
            artists.set(name, entry);
        }

        if (!album) continue;
        const key = albumId ?? `${album}\n${artist}`.toLowerCase();
        const entry = albums.get(key) ?? { name: album, artist: creditedArtists[0] ?? artist, plays: 0, artwork };
        entry.plays++;
        entry.artwork ??= artwork;
        albums.set(key, entry);
    }

    return { albums: top(albums.values(), limit), artists: top(artists.values(), limit) };
}
