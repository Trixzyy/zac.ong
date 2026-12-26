import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Track } from "@/lib/music/listenbrainz";
import { getLiveMusic, mergeRecent } from "@/lib/music/now";
import { connectSpotify, forgetSpotifyAccessToken, getSpotifyAccessToken } from "@/lib/music/spotify-token";
import { createTestDb, type TestDb } from "./database";

let db: TestDb;
vi.mock("@/lib/db", () => ({ getDb: () => db }));
vi.mock("next/cache", () => ({ unstable_cache: (load: () => unknown) => load }));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(async () => {
    db = await createTestDb();
    forgetSpotifyAccessToken();
    vi.stubEnv("LISTENBRAINZ_USERNAME", "someone");
    vi.stubEnv("SPOTIFY_CLIENT_ID", "id");
    vi.stubEnv("SPOTIFY_CLIENT_SECRET", "secret");
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
});

const minutes = (count: number) => count * 60_000;
const NOW = Date.parse("2026-12-26T01:00:00Z");
const play = (name: string, minutesAgo: number): Track => ({
    name,
    artist: "Artist",
    artwork: null,
    playedAt: NOW - minutes(minutesAgo),
});

const spotifyTrack = (name: string) => ({
    name,
    artists: [{ name: "One" }, { name: "Two" }],
    album: { images: [640, 300, 64].map((width) => ({ url: `https://i.scdn.co/image/${width}`, width })) },
    external_urls: { spotify: "https://open.spotify.com/track/1" },
});
const playing = (item: object | null, type = "track") => ({ is_playing: true, currently_playing_type: type, item });
const listenBrainzSong = (name: string, service?: string) => ({
    track_metadata: { track_name: name, artist_name: "Artist", additional_info: { music_service: service } },
});

type Answer = () => Response;
const tokens = (extra: object = {}) => Response.json({ access_token: "access", expires_in: 3600, ...extra });
const json = (body: unknown) => () => Response.json(body);

/** Answers by the end of the address. ListenBrainz and Spotify are both quiet unless told otherwise. */
function serve(answers: Record<string, Answer>) {
    const all: Record<string, Answer> = {
        "/api/token": () => tokens(),
        "/currently-playing": () => new Response(null, { status: 204 }),
        "/recently-played": json({ items: [] }),
        "/playing-now": json({ payload: { listens: [] } }),
        "/listens": json({ payload: { listens: [] } }),
        "/search": json({ albums: { items: [] } }),
        ...answers,
    };
    fetchMock.mockImplementation(async (input) => {
        const { pathname } = new URL(input instanceof Request ? input.url : String(input));
        const path = Object.keys(all).find((end) => pathname.endsWith(end));
        if (!path) throw new Error(`Unexpected request: ${pathname}`);
        return all[path]();
    });
}

async function connect() {
    serve({ "/api/token": () => tokens({ refresh_token: "refresh-1" }) });
    await connectSpotify(db, "code");
}

const storedToken = async () =>
    (await db.execute("SELECT refresh_token FROM owner_connection")).rows.map((row) => row.refresh_token);

describe("the Spotify connection", () => {
    it("is replaced when connecting again", async () => {
        await connect();
        serve({ "/api/token": () => tokens({ refresh_token: "refresh-2" }) });
        await connectSpotify(db, "code");
        expect(await storedToken()).toEqual(["refresh-2"]);
    });

    it("reuses an access token, and saves a new refresh token when Spotify sends one", async () => {
        await connect();
        fetchMock.mockClear();
        expect(await getSpotifyAccessToken(db)).toBe("access");
        expect(fetchMock).not.toHaveBeenCalled();

        forgetSpotifyAccessToken();
        serve({ "/api/token": () => tokens({ refresh_token: "refresh-3" }) });
        await getSpotifyAccessToken(db);
        expect(await storedToken()).toEqual(["refresh-3"]);
    });

    it("is off when it was never made or has ended", async () => {
        expect(await getSpotifyAccessToken(db)).toBeNull();
        await connect();
        forgetSpotifyAccessToken();
        serve({ "/api/token": () => Response.json({ error: "invalid_grant" }, { status: 400 }) });
        expect(await getSpotifyAccessToken(db)).toBeNull();
    });
});

describe("live music", () => {
    it("prefers the song on Spotify", async () => {
        await connect();
        serve({
            "/currently-playing": json(playing(spotifyTrack("Live"))),
            "/playing-now": json({ payload: { listens: [listenBrainzSong("Old")] } }),
        });
        expect((await getLiveMusic(10)).nowPlaying).toEqual({
            name: "Live",
            artist: "One, Two",
            artwork: "https://i.scdn.co/image/300",
            spotifyUrl: "https://open.spotify.com/track/1",
        });
    });

    it("shows other players while Spotify is quiet, but not ListenBrainz's own copy of Spotify", async () => {
        await connect();
        for (const quiet of [{ ...playing(spotifyTrack("Paused")), is_playing: false }, playing(null, "episode")]) {
            serve({
                "/currently-playing": json(quiet),
                "/playing-now": json({ payload: { listens: [listenBrainzSong("Apple", "music.apple.com")] } }),
            });
            expect((await getLiveMusic(10)).nowPlaying?.name).toBe("Apple");
        }
        serve({ "/playing-now": json({ payload: { listens: [listenBrainzSong("Paused", "spotify.com")] } }) });
        expect((await getLiveMusic(10)).nowPlaying).toBeNull();
    });

    it("works without Spotify", async () => {
        const answers = { "/playing-now": json({ payload: { listens: [listenBrainzSong("Song", "spotify.com")] } }) };
        serve(answers);
        expect((await getLiveMusic(10)).nowPlaying?.name).toBe("Song");

        await connect();
        serve({ ...answers, "/currently-playing": () => new Response(null, { status: 500 }) });
        expect((await getLiveMusic(10)).nowPlaying?.name).toBe("Song");
    });

    it("works without ListenBrainz, and fails only when both do", async () => {
        const down = () => new Response(null, { status: 503 });
        await connect();
        serve({ "/currently-playing": json(playing(spotifyTrack("Live"))), "/playing-now": down, "/listens": down });
        expect(await getLiveMusic(10)).toMatchObject({ nowPlaying: { name: "Live" }, recent: null });

        serve({ "/currently-playing": down, "/playing-now": down, "/listens": down });
        await expect(getLiveMusic(10)).rejects.toThrow();
    });
});

describe("covers", () => {
    const images = [640, 300, 64].map((width) => ({ url: `https://i.scdn.co/image/${width}`, width }));
    const album = (name: string, artist: string) => ({ name, artists: [{ name: artist }], images });
    const listens = (...tracks: object[]) =>
        json({
            payload: {
                listens: tracks.map((track, index) => ({
                    listened_at: NOW / 1000 - index * 300,
                    track_metadata: { track_name: `Song ${index}`, artist_name: "Beyoncé", ...track },
                })),
            },
        });
    const covers = async () => (await getLiveMusic(10)).recent?.map((track) => track.artwork);
    const requested = (part: string) => fetchMock.mock.calls.filter(([input]) => String(input).includes(part)).length;

    it("come from Spotify, with one search for songs from the same album", async () => {
        await connect();
        serve({
            "/listens": listens({ release_name: "Album (Deluxe)" }, { release_name: "Album (Deluxe)" }),
            "/search": json({ albums: { items: [null, album("Album II", "Beyonce"), album("Album", "Beyonce")] } }),
        });
        expect(await covers()).toEqual(Array(2).fill("https://i.scdn.co/image/300"));
        expect(requested("/search")).toBe(1);
    });

    it("are read directly when ListenBrainz knows the album on Spotify", async () => {
        await connect();
        const info = { spotify_album_id: "https://open.spotify.com/album/abc123" };
        serve({ "/listens": listens({ release_name: "A", additional_info: info }), "/abc123": json({ images }) });
        expect(await covers()).toEqual(["https://i.scdn.co/image/300"]);
        expect(requested("/search")).toBe(0);
    });

    it("never belong to another album or artist", async () => {
        await connect();
        serve({
            "/listens": listens({ release_name: "Album" }),
            "/search": json({ albums: { items: [album("Album", "Someone"), album("Albumen", "Beyoncé")] } }),
        });
        expect(await covers()).toEqual([null]);
    });

    it("leave the old cover when Spotify asks to slow down, and stop asking", async () => {
        await connect();
        const mapping = { caa_id: 1, caa_release_mbid: "id" };
        serve({
            "/listens": listens({ release_name: "Album", mbid_mapping: mapping }),
            "/search": () => new Response(null, { status: 429, headers: { "Retry-After": "60" } }),
        });
        expect(await covers()).toEqual(["https://coverartarchive.org/release/id/1-250.jpg"]);
        await covers();
        expect(requested("/search")).toBe(1);
    });
});

describe("recent tracks", () => {
    const names = (tracks: Track[]) => tracks.map((track) => track.name);

    it("adds plays ListenBrainz hasn't heard about yet, and lists each play once", () => {
        const history = [play("B", 24), play("A", 28)];
        // The same two plays, timed by their end, after two newer ones.
        const spotify = [play("D", 2), play("C", 10), play("b", 20), play("A", 24)];
        expect(names(mergeRecent(history, spotify, 10))).toEqual(["D", "C", "B", "A"]);
        expect(names(mergeRecent(history, spotify, 3))).toEqual(["D", "C", "B"]);
    });

    it("keeps every play of a song on repeat", () => {
        expect(names(mergeRecent([play("A", 12)], [play("A", 0), play("A", 4), play("A", 8)], 10))).toHaveLength(3);
    });

    it("leaves gaps in older history alone", () => {
        expect(names(mergeRecent([play("B", 5)], [play("X", 30)], 10))).toEqual(["B"]);
    });
});
