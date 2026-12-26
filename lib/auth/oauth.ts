import "server-only";

import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { fetchJson } from "@/lib/http";

import type { LoginError } from "./login-errors";
import { generateState, OAuthClient } from "./oauth-client";
import { consumeState, rememberState } from "./oauth-state";
import { startSession } from "./session";
import { EmailInUseError, type OAuthProfile, resolveDiscordUser, resolveGitHubUser } from "./users";

const discordClient = () =>
    new OAuthClient({
        authorizationEndpoint: "https://discord.com/oauth2/authorize",
        tokenEndpoint: "https://discord.com/api/oauth2/token",
        clientId: requireEnv("DISCORD_CLIENT_ID"),
        clientSecret: requireEnv("DISCORD_CLIENT_SECRET"),
        redirectUri:
            process.env.DISCORD_REDIRECT_URI ||
            (process.env.NODE_ENV === "production"
                ? "https://zac.ong/login/discord/callback"
                : "http://localhost:3000/login/discord/callback"),
        scopes: ["identify", "email"],
    });

const githubClient = () =>
    new OAuthClient({
        authorizationEndpoint: "https://github.com/login/oauth/authorize",
        tokenEndpoint: "https://github.com/login/oauth/access_token",
        clientId: requireEnv("GITHUB_CLIENT_ID"),
        clientSecret: requireEnv("GITHUB_CLIENT_SECRET"),
        scopes: ["read:user", "user:email"],
    });

const discordUserSchema = z.object({
    id: z.string().regex(/^\d+$/),
    username: z.string().min(1),
    global_name: z.string().nullish(),
    email: z.string().nullish(),
    verified: z.boolean().optional(),
});

const githubUserSchema = z.object({ id: z.number().int().positive(), login: z.string(), name: z.string().nullish() });
const githubEmailsSchema = z.array(z.object({ email: z.string(), primary: z.boolean(), verified: z.boolean() }));

class UnverifiedEmailError extends Error {}

async function fetchDiscordProfile(accessToken: string): Promise<OAuthProfile> {
    const user = await fetchJson("https://discord.com/api/v10/users/@me", discordUserSchema, {
        headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!user.email || !user.verified) throw new UnverifiedEmailError();
    return { id: user.id, username: user.username, name: user.global_name || user.username, email: user.email };
}

async function fetchGitHubProfile(accessToken: string): Promise<OAuthProfile> {
    const headers = { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json" };
    const [user, emails] = await Promise.all([
        fetchJson("https://api.github.com/user", githubUserSchema, { headers }),
        fetchJson("https://api.github.com/user/emails", githubEmailsSchema, { headers }),
    ]);
    const primary = emails.find((entry) => entry.primary && entry.verified);
    if (!primary) throw new UnverifiedEmailError();
    return { id: String(user.id), username: user.login, name: user.name || user.login, email: primary.email };
}

const providers = {
    discord: {
        client: discordClient,
        fetchProfile: fetchDiscordProfile,
        resolveUser: resolveDiscordUser,
    },
    github: {
        client: githubClient,
        fetchProfile: fetchGitHubProfile,
        resolveUser: resolveGitHubUser,
    },
};

export type Provider = keyof typeof providers;

export async function beginSignIn(provider: Provider): Promise<never> {
    const state = generateState();
    const url = providers[provider].client().authorizationUrl(state);

    await rememberState(provider, state);
    redirect(url);
}

export async function completeSignIn(provider: Provider, request: Request): Promise<never> {
    const { searchParams } = new URL(request.url);
    const validState = await consumeState(provider, searchParams.get("state"));

    const code = searchParams.get("code");
    if (!code || !validState) {
        const cancelled = searchParams.get("error") === "access_denied";
        redirect(cancelled ? "/guestbook" : loginErrorPath("expired"));
    }

    const { client, fetchProfile, resolveUser } = providers[provider];
    try {
        const tokens = await client().exchangeCode(code);
        const profile = await fetchProfile(tokens.access_token);
        await startSession(await resolveUser(getDb(), profile));
    } catch (error) {
        if (error instanceof UnverifiedEmailError) redirect(loginErrorPath("unverified"));
        if (error instanceof EmailInUseError) redirect(loginErrorPath("email_in_use"));
        console.error(`[auth] ${provider} sign-in failed:`, error);
        redirect(loginErrorPath("failed"));
    }

    redirect("/guestbook");
}

const loginErrorPath = (error: LoginError) => `/login?error=${error}`;
