/** ListenBrainz has no page visitors would want to land on, so songs and albums open as a Spotify search. */
export const spotifySearchUrl = (...terms: string[]) =>
    `https://open.spotify.com/search/${encodeURIComponent(terms.join(" "))}`;
