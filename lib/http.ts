import "server-only";

import type { z } from "zod";

const DEFAULT_TIMEOUT_MS = 8_000;

export class HttpError extends Error {
    constructor(
        readonly status: number,
        host: string,
    ) {
        super(`${host} responded with ${status}`);
        this.name = "HttpError";
    }
}

type FetchJsonOptions = RequestInit & { timeoutMs?: number; next?: { revalidate?: number; tags?: string[] } };

/** Fetches JSON with a timeout, a status check and a validated shape. */
export async function fetchJson<T>(
    url: string,
    schema: z.ZodType<T>,
    { timeoutMs = DEFAULT_TIMEOUT_MS, ...init }: FetchJsonOptions = {},
): Promise<T> {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) throw new HttpError(response.status, new URL(url).host);
    return schema.parse(await response.json());
}
