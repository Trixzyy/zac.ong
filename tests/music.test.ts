import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getRecentTracks, getTopAlbums, getTopArtists, isMusicConfigured } from "@/lib/music/listenbrainz";
import { parsePeriod, periodHref } from "@/lib/music/periods";
import { relativeTime } from "@/lib/music/relative-time";

const fetchMock = vi.fn<typeof fetch>();
const respondWith = (body: unknown) => fetchMock.mockResolvedValue(Response.json(body));

beforeEach(() => {
    vi.stubEnv("LISTENBRAINZ_USERNAME", "some user");
    vi.stubEnv("LISTENBRAINZ_TOKEN", "");
    vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    fetchMock.mockReset();
});

describe("ListenBrainz", () => {
    it("reads top albums and builds cover art addresses", async () => {
        respondWith({
            payload: {
                release_groups: [
                    {
                        release_group_name: "After Hours",
                        artist_name: "The Weeknd",
                        listen_count: 381,
                        caa_id: 25720993837,
                        caa_release_mbid: "19e4f6cc",
                    },
                    { release_group_name: "Unmatched", artist_name: "Someone", listen_count: 1, caa_id: null },
                ],
            },
        });

        expect(await getTopAlbums("this_month")).toEqual([
            {
                name: "After Hours",
                artist: "The Weeknd",
                plays: 381,
                artwork: "https://coverartarchive.org/release/19e4f6cc/25720993837-500.jpg",
            },
            { name: "Unmatched", artist: "Someone", plays: 1, artwork: null },
        ]);
        expect(fetchMock.mock.calls[0][0]).toBe(
            "https://api.listenbrainz.org/1/stats/user/some%20user/release-groups?range=this_month&count=5",
        );
    });

    it("reads recent tracks, matched to MusicBrainz or not", async () => {
        const track = { track_name: "Song", artist_name: "Artist" };
        respondWith({
            payload: {
                listens: [
                    {
                        listened_at: 1771414109,
                        track_metadata: { ...track, mbid_mapping: { caa_id: 1, caa_release_mbid: "abc" } },
                    },
                    { listened_at: 1771414000, track_metadata: track },
                ],
            },
        });

        const tracks = await getRecentTracks();
        expect(tracks[0]).toMatchObject({ name: "Song", artwork: "https://coverartarchive.org/release/abc/1-250.jpg" });
        expect(tracks[0].playedAt.toISOString()).toBe("2026-02-18T11:28:29.000Z");
        expect(tracks[1].artwork).toBeNull();
    });

    it("treats 204 as no statistics yet", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
        expect(await getTopArtists("this_week")).toEqual([]);
    });

    it("rejects on an error status or an unexpected shape", async () => {
        fetchMock.mockResolvedValueOnce(new Response("busy", { status: 503 }));
        await expect(getTopArtists("this_week")).rejects.toThrow("503");
        respondWith({ payload: { artists: [{ artist_name: 1 }] } });
        await expect(getTopArtists("this_week")).rejects.toThrow();
    });

    it("sends the token only when there is one", async () => {
        const artists = { payload: { artists: [] } };
        fetchMock.mockImplementation(async () => Response.json(artists));
        await getTopArtists("this_week");
        vi.stubEnv("LISTENBRAINZ_TOKEN", "test-token");
        await getTopArtists("this_week");

        expect(fetchMock.mock.calls[0][1]?.headers).toBeUndefined();
        expect(fetchMock.mock.calls[1][1]?.headers).toEqual({ Authorization: "Token test-token" });
    });

    it("is off without a username", () => {
        vi.stubEnv("LISTENBRAINZ_USERNAME", "");
        expect(isMusicConfigured()).toBe(false);
    });
});

describe("periods", () => {
    it("falls back to the default for unknown values", () => {
        expect(parsePeriod("all_time")).toBe("all_time");
        for (const value of [undefined, "", "toString", "7day", ["all_time"]]) {
            expect(parsePeriod(value)).toBe("this_month");
        }
    });

    it("keeps the default period out of the address", () => {
        expect(periodHref("this_month")).toBe("/music");
        expect(periodHref("this_year")).toBe("/music?period=this_year");
    });
});

it("describes how long ago something was", () => {
    const now = new Date("2026-01-10T12:00:00Z");
    const ago = (seconds: number) => relativeTime(new Date(now.getTime() - seconds * 1000), now);
    expect([ago(-5), ago(59), ago(60), ago(7_300), ago(200_000)]).toEqual([
        "just now",
        "just now",
        "1 minute ago",
        "2 hours ago",
        "2 days ago",
    ]);
});
