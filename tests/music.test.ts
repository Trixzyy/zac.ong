import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getNowPlaying, getRecentTracks, getTopMusic, isMusicConfigured } from "@/lib/music/listenbrainz";
import { parsePeriod, periodHref, periodRange } from "@/lib/music/periods";
import { relativeTime } from "@/lib/music/relative-time";

const fetchMock = vi.fn<typeof fetch>();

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

const NOW = new Date("2026-12-25T22:00:00Z");
const url = (call: number) => String(fetchMock.mock.calls[call][0]);
const noStatistics = async () => new Response(null, { status: 204 });
const listen = (at: string, track: object = {}) => ({
    listened_at: Date.parse(at) / 1000,
    track_metadata: { track_name: "Song", artist_name: "Artist", release_name: "Album", ...track },
});

/** Answers statistics requests with one handler and listens with another. */
function serve(statistics: (url: string) => Promise<Response>, listens: (url: string) => object[] = () => []) {
    fetchMock.mockImplementation(async (input) => {
        const address = String(input);
        if (address.includes("/stats/")) return statistics(address);
        return Response.json({ payload: { listens: listens(address) } });
    });
}

describe("ListenBrainz", () => {
    it("reads statistics and builds cover art addresses", async () => {
        serve(async (address) =>
            Response.json({
                payload: address.includes("release-groups")
                    ? {
                          release_groups: [
                              {
                                  release_group_name: "After Hours",
                                  artist_name: "The Weeknd",
                                  listen_count: 381,
                                  caa_id: 25720993837,
                                  caa_release_mbid: "19e4f6cc",
                              },
                              {
                                  release_group_name: "Unmatched",
                                  artist_name: "Someone",
                                  listen_count: 1,
                                  caa_id: null,
                              },
                          ],
                      }
                    : { artists: [{ artist_name: "The Weeknd", listen_count: 400 }] },
            }),
        );

        expect(await getTopMusic("this_month", 5, NOW)).toEqual({
            albums: [
                {
                    name: "After Hours",
                    artist: "The Weeknd",
                    plays: 381,
                    artwork: "https://coverartarchive.org/release/19e4f6cc/25720993837-500.jpg",
                },
                { name: "Unmatched", artist: "Someone", plays: 1, artwork: null },
            ],
            artists: [{ name: "The Weeknd", plays: 400 }],
        });
        expect(url(0)).toBe(
            "https://api.listenbrainz.org/1/stats/user/some%20user/release-groups?range=this_month&count=5",
        );
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it.each([
        ["are missing", noStatistics],
        ["fail", async () => new Response("busy", { status: 503 })],
    ])("counts a month's listens when statistics %s", async (_, statistics) => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const matched = (artwork: number | null, release_name: string) => ({
            artist_name: "A feat. B",
            release_name,
            mbid_mapping: {
                release_group_mbid: "group",
                caa_id: artwork,
                caa_release_mbid: "r",
                artists: [{ artist_credit_name: "A" }, { artist_credit_name: "B" }],
            },
        });
        serve(statistics, () => [
            listen("2026-12-20T00:00:00Z", matched(null, "Album")),
            listen("2026-12-19T00:00:00Z", matched(7, "Album (Deluxe)")),
            listen("2026-12-01T00:00:00Z", { artist_name: "C", release_name: null }),
            listen("2026-11-30T23:59:59Z", { artist_name: "Too old" }),
        ]);

        expect(await getTopMusic("this_month", 5, NOW)).toEqual({
            albums: [
                { name: "Album", artist: "A", plays: 2, artwork: "https://coverartarchive.org/release/r/7-500.jpg" },
            ],
            artists: [
                { name: "A", plays: 2 },
                { name: "B", plays: 2 },
                { name: "C", plays: 1 },
            ],
        });
        warn.mockRestore();
    });

    it("reads further pages, and gives up on a period with too many listens", async () => {
        const pageOf = (address: string) => {
            const before = Number(new URL(address).searchParams.get("max_ts"));
            return Array.from({ length: 1000 }, (_, index) => ({
                ...listen("2026-12-01T00:00:00Z"),
                listened_at: before - index - 1,
            }));
        };
        serve(noStatistics, pageOf);

        expect(await getTopMusic("this_month", 5, NOW)).toBeNull();
        expect(fetchMock).toHaveBeenCalledTimes(2 + 3);
        expect(new Set(fetchMock.mock.calls.map(([address]) => address)).size).toBe(5);
    });

    it("doesn't count longer periods", async () => {
        serve(noStatistics);
        expect(await getTopMusic("all_time", 5, NOW)).toBeNull();
        expect(fetchMock).toHaveBeenCalledTimes(2);

        serve(async () => new Response("busy", { status: 503 }));
        await expect(getTopMusic("all_time", 5, NOW)).rejects.toThrow("503");
    });

    it("reads recent tracks, matched to MusicBrainz or not", async () => {
        serve(noStatistics, () => [
            listen("2026-02-18T11:28:29Z", { mbid_mapping: { caa_id: 1, caa_release_mbid: "abc" } }),
            listen("2026-02-18T11:20:00Z"),
        ]);

        const tracks = await getRecentTracks();
        expect(tracks[0]).toEqual({
            name: "Song",
            album: "Album",
            artist: "Artist",
            artwork: "https://coverartarchive.org/release/abc/1-250.jpg",
            playedAt: Date.parse("2026-02-18T11:28:29Z"),
        });
        expect(tracks[1].artwork).toBeNull();
    });

    it("reads the song playing now, if any", async () => {
        const { track_metadata } = listen("2026-02-18T11:20:00Z");
        serve(noStatistics, () => [{ playing_now: true, track_metadata }]);
        expect(await getNowPlaying()).toEqual({ name: "Song", artist: "Artist", artwork: null, album: "Album" });
        serve(noStatistics);
        expect(await getNowPlaying()).toBeNull();
    });

    it("rejects an unexpected shape", async () => {
        fetchMock.mockImplementation(async () => Response.json({ payload: { listens: [{ listened_at: "x" }] } }));
        await expect(getRecentTracks()).rejects.toThrow();
    });

    it("sends the token only when there is one", async () => {
        serve(noStatistics);
        await getRecentTracks();
        vi.stubEnv("LISTENBRAINZ_TOKEN", "test-token");
        await getRecentTracks();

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

    it("starts weeks on Monday and handles the turn of the year", () => {
        const range = (period: "this_week" | "month", now: string) => {
            const { from, to } = periodRange(period, new Date(now))!;
            return [from, to].map((time) => new Date(time * 1000).toISOString());
        };
        expect(range("this_week", "2026-12-27T10:00:00Z")[0]).toBe("2026-12-21T00:00:00.000Z");
        expect(range("this_week", "2026-12-28T10:00:00Z")[0]).toBe("2026-12-28T00:00:00.000Z");
        expect(range("month", "2027-01-05T10:00:00Z")).toEqual([
            "2026-12-01T00:00:00.000Z",
            "2027-01-01T00:00:00.000Z",
        ]);
        expect(periodRange("this_year", new Date())).toBeNull();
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
