import "server-only";

import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const LIFETIME_SECONDS = 60 * 10;

const cookieName = (provider: string) => `${provider}_oauth_state`;

/** Remembers the state sent to a provider, to prove that the answer belongs to this browser. */
export async function rememberState(provider: string, state: string): Promise<void> {
    (await cookies()).set(cookieName(provider), state, {
        httpOnly: true,
        maxAge: LIFETIME_SECONDS,
        path: "/",
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
    });
}

/** Checks the returned state against the remembered one, which works only once. */
export async function consumeState(provider: string, received: string | null): Promise<boolean> {
    const store = await cookies();
    const stored = store.get(cookieName(provider))?.value;
    store.delete(cookieName(provider));

    if (!received || !stored) return false;
    const a = Buffer.from(received);
    const b = Buffer.from(stored);
    return a.length === b.length && timingSafeEqual(a, b);
}
