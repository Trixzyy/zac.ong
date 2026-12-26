import "server-only";

import { randomBytes } from "node:crypto";
import { z } from "zod";

const TIMEOUT_MS = 8_000;

const tokensSchema = z.object({
    access_token: z.string().min(1),
    refresh_token: z.string().min(1).optional(),
    /** Seconds. GitHub's tokens don't run out, so it sends none. */
    expires_in: z.number().positive().optional(),
});

export type OAuthTokens = z.infer<typeof tokensSchema>;

/** The provider refused the request, and `code` says why, for example "invalid_grant". */
export class OAuthError extends Error {
    constructor(
        host: string,
        readonly code: string,
    ) {
        super(`${host} refused the request: ${code}`);
        this.name = "OAuthError";
    }
}

interface OAuthClientOptions {
    authorizationEndpoint: string;
    tokenEndpoint: string;
    clientId: string;
    clientSecret: string;
    /** Left out when the provider already knows the only address to return to. */
    redirectUri?: string;
    scopes: string[];
}

/** An unguessable value that ties a provider's answer to the browser that asked. */
export const generateState = () => randomBytes(32).toString("base64url");

/** The authorisation code flow of OAuth 2.0, for a server that can keep a secret. */
export class OAuthClient {
    constructor(private readonly options: OAuthClientOptions) {}

    authorizationUrl(state: string): string {
        const { authorizationEndpoint, clientId, redirectUri, scopes } = this.options;
        const url = new URL(authorizationEndpoint);
        url.searchParams.set("response_type", "code");
        url.searchParams.set("client_id", clientId);
        if (redirectUri) url.searchParams.set("redirect_uri", redirectUri);
        url.searchParams.set("state", state);
        url.searchParams.set("scope", scopes.join(" "));
        return url.toString();
    }

    exchangeCode(code: string): Promise<OAuthTokens> {
        const { redirectUri } = this.options;
        return this.requestTokens({
            grant_type: "authorization_code",
            code,
            ...(redirectUri && { redirect_uri: redirectUri }),
        });
    }

    refresh(refreshToken: string): Promise<OAuthTokens> {
        return this.requestTokens({ grant_type: "refresh_token", refresh_token: refreshToken });
    }

    private async requestTokens(body: Record<string, string>): Promise<OAuthTokens> {
        const { tokenEndpoint, clientId, clientSecret } = this.options;
        const { host } = new URL(tokenEndpoint);

        const response = await fetch(tokenEndpoint, {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
            },
            body: new URLSearchParams(body),
            cache: "no-store",
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        // GitHub reports errors with status 200, so the body decides.
        const data: unknown = await response.json().catch(() => null);
        const refusal = z.object({ error: z.string() }).safeParse(data);
        if (refusal.success) throw new OAuthError(host, refusal.data.error);
        if (!response.ok) throw new Error(`${host} responded with ${response.status}`);

        const tokens = tokensSchema.safeParse(data);
        // The details would hold parts of the answer, which has secrets in it.
        if (!tokens.success) throw new Error(`${host} sent an unexpected answer`);
        return tokens.data;
    }
}
