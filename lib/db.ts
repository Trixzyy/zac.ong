import "server-only";

import { type Client, createClient } from "@libsql/client";

import { requireEnv } from "@/lib/env";

const TIMEOUT_MS = 8_000;

let client: Client | undefined;

/** Connects on first use, so pages that never touch the database do not need its credentials. */
export function getDb(): Client {
    client ??= createClient({
        url: requireEnv("TURSO_DATABASE_URL"),
        authToken: process.env.TURSO_AUTH_TOKEN,
        fetch: (input: RequestInfo | URL, init?: RequestInit) =>
            fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) }),
    });
    return client;
}
