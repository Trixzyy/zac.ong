import "server-only";

import { timingSafeEqual } from "node:crypto";
import { Discord, generateState, GitHub } from "arctic";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { fetchJson } from "@/lib/http";

import type { LoginError } from "./login-errors";
import { startSession } from "./session";
import { EmailInUseError, type OAuthProfile, resolveDiscordUser, resolveGitHubUser } from "./users";

const STATE_LIFETIME_SECONDS = 60 * 10;
const TOKEN_TIMEOUT_MS = 8_000;

const discordClient = () =>
    new Discord(
        requireEnv("DISCORD_CLIENT_ID"),
        requireEnv("DISCORD_CLIENT_SECRET"),
        process.env.DISCORD_REDIRECT_URI ||
            (process.env.NODE_ENV === "production"
                ? "https://zac.ong/login/discord/callback"
                : "http://localhost:3000/login/discord/callback"),
    );

const githubClient = () => new GitHub(requireEnv("GITHUB_CLIENT_ID"), requireEnv("GITHUB_CLIENT_SECRET"), null);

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
        authorizationUrl: (state: string) => discordClient().createAuthorizationURL(state, null, ["identify", "email"]),
        exchange: (code: string) => discordClient().validateAuthorizationCode(code, null),
        fetchProfile: fetchDiscordProfile,
        resolveUser: resolveDiscordUser,
    },
    github: {
        authorizationUrl: (state: string) => githubClient().createAuthorizationURL(state, ["read:user", "user:email"]),
        exchange: (code: string) => githubClient().validateAuthorizationCode(code),
        fetchProfile: fetchGitHubProfile,
        resolveUser: resolveGitHubUser,
    },
};

export type Provider = keyof typeof providers;

const stateCookie = (provider: Provider) => `${provider}_oauth_state`;

function sameState(received: string | null, stored: string | undefined): boolean {
    if (!received || !stored) return false;
    const a = Buffer.from(received);
    const b = Buffer.from(stored);
    return a.length === b.length && timingSafeEqual(a, b);
}

function withTimeout<T>(promise: Promise<T>): Promise<T> {
    return Promise.race([
        promise,
        new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("Token exchange timed out")), TOKEN_TIMEOUT_MS),
        ),
    ]);
}

export async function beginSignIn(provider: Provider): Promise<never> {
    const state = generateState();
    const url = providers[provider].authorizationUrl(state);

    (await cookies()).set(stateCookie(provider), state, {
        httpOnly: true,
        maxAge: STATE_LIFETIME_SECONDS,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
    });
    redirect(url.toString());
}

export async function completeSignIn(provider: Provider, request: Request): Promise<never> {
    const { searchParams } = new URL(request.url);
    const store = await cookies();
    const stored = store.get(stateCookie(provider))?.value;
    store.delete(stateCookie(provider));

    const code = searchParams.get("code");
    if (!code || !sameState(searchParams.get("state"), stored)) {
        const cancelled = searchParams.get("error") === "access_denied";
        redirect(cancelled ? "/guestbook" : loginErrorPath("expired"));
    }

    const { exchange, fetchProfile, resolveUser } = providers[provider];
    try {
        const tokens = await withTimeout(exchange(code));
        const profile = await fetchProfile(tokens.accessToken());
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
