import "server-only";

/** Reads a required server variable when it is needed, so builds work without production secrets. */
export function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`Missing environment variable: ${name}`);
    return value;
}
