import { completeSpotifyConnection } from "@/lib/auth/connect-spotify";

export const GET = (request: Request) => completeSpotifyConnection(request);
