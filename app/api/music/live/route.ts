import { isMusicConfigured } from "@/lib/music/listenbrainz";
import { RECENT_TRACKS } from "@/lib/music/live";
import { getLiveMusic } from "@/lib/music/now";

export const dynamic = "force-dynamic";

// Vercel answers everyone from one copy, so the music services see a few requests a minute at most.
const headers = { "Cache-Control": "public, max-age=0, s-maxage=10" };

/** The current song and latest plays, for keeping an open music page up to date. */
export async function GET() {
    if (!isMusicConfigured()) return new Response(null, { status: 404 });

    try {
        return Response.json(await getLiveMusic(RECENT_TRACKS), { headers });
    } catch (error) {
        console.error("Loading live music failed:", error);
        return new Response(null, { status: 503, headers });
    }
}
