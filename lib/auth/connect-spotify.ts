import "server-only";

import { notFound, redirect } from "next/navigation";

import { isAdmin } from "@/lib/auth/admin";
import type { LoginError } from "@/lib/auth/login-errors";
import { generateState } from "@/lib/auth/oauth-client";
import { consumeState, rememberState } from "@/lib/auth/oauth-state";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { connectSpotify, isSpotifyConfigured, spotifyAuthorizationUrl } from "@/lib/music/spotify-token";

const PROVIDER = "spotify";

/** The music page shows one person's Spotify, so nobody else may connect theirs. */
async function requireAdmin(): Promise<void> {
    if (!isSpotifyConfigured()) notFound();
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    if (!isAdmin(user)) notFound();
}

export async function beginSpotifyConnection(): Promise<never> {
    await requireAdmin();
    const state = generateState();
    await rememberState(PROVIDER, state);
    redirect(spotifyAuthorizationUrl(state));
}

export async function completeSpotifyConnection(request: Request): Promise<never> {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const validState = await consumeState(PROVIDER, searchParams.get("state"));
    const code = searchParams.get("code");
    if (!code || !validState) redirect(ERROR_PATH);

    try {
        await connectSpotify(getDb(), code);
    } catch (error) {
        console.error("[music] Connecting Spotify failed:", error);
        redirect(ERROR_PATH);
    }
    redirect("/music");
}

const ERROR_PATH = `/login?error=${"spotify" satisfies LoginError}`;
