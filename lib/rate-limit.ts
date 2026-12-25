import "server-only";

import type { Client } from "@libsql/client";

const prepared = new WeakMap<Client, Promise<unknown>>();

/** Creates the counter table once per server instance. It is additive and touches no existing data. */
function prepare(db: Client) {
    let ready = prepared.get(db);
    if (!ready) {
        ready = db.execute(
            "CREATE TABLE IF NOT EXISTS rate_limit (key TEXT NOT NULL PRIMARY KEY, window INTEGER NOT NULL, count INTEGER NOT NULL)",
        );
        prepared.set(db, ready);
        ready.catch(() => prepared.delete(db));
    }
    return ready;
}

interface Limit {
    max: number;
    windowSeconds: number;
}

/** Counts one attempt and reports whether it is within the limit. Shared by every server instance. */
export async function withinRateLimit(db: Client, key: string, { max, windowSeconds }: Limit): Promise<boolean> {
    await prepare(db);
    const window = Math.floor(Date.now() / 1000 / windowSeconds);
    const { rows } = await db.execute({
        sql: `INSERT INTO rate_limit (key, window, count) VALUES (?, ?, 1)
              ON CONFLICT (key) DO UPDATE SET
                  count = CASE WHEN window = excluded.window THEN count + 1 ELSE 1 END,
                  window = excluded.window
              RETURNING count`,
        args: [key, window],
    });
    return Number(rows[0]?.count) <= max;
}
