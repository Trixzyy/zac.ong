import { getNowPlaying, getRecentTracks, isMusicConfigured } from "@/lib/music/listenbrainz";
import { type LiveMusic, RECENT_TRACKS } from "@/lib/music/live";

export const dynamic = "force-dynamic";

/** The current song and latest plays, for keeping an open music page up to date. */
export async function GET() {
    if (!isMusicConfigured()) return new Response(null, { status: 404 });

    try {
        const [nowPlaying, recent] = await Promise.all([getNowPlaying(), getRecentTracks(RECENT_TRACKS)]);
        return Response.json({ nowPlaying, recent } satisfies LiveMusic, {
            // Vercel answers everyone from one copy, so ListenBrainz sees a few requests a minute at most.
            headers: { "Cache-Control": "public, max-age=0, s-maxage=15" },
        });
    } catch (error) {
        console.error("Loading live music failed:", error);
        return new Response(null, { status: 503, headers: { "Cache-Control": "public, max-age=0, s-maxage=15" } });
    }
}
