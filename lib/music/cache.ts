import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";

import { getTopMusic } from "@/lib/music/listenbrainz";
import { getRecentTracks } from "@/lib/music/now";

/*
 * Visitors get the cached copy at once, and a refresh happens behind it. When ListenBrainz is down the refresh
 * fails and the last good copy stays, however old it is.
 */

// Part of every key, so switching accounts never shows the previous one's music.
const account = process.env.LISTENBRAINZ_USERNAME ?? "";

// The albums and artists sections share one lookup per page view.
export const getCachedTopMusic = cache(unstable_cache(getTopMusic, ["top-music", account], { revalidate: 60 * 60 }));

export const getCachedRecentTracks = unstable_cache(getRecentTracks, ["recent-tracks", account], { revalidate: 60 });
