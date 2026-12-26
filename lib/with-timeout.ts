/** Gives up waiting after a while, for libraries that don't take an AbortSignal. */
export function withTimeout<T>(promise: Promise<T>, milliseconds = 8_000): Promise<T> {
    return Promise.race([
        promise,
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Timed out")), milliseconds)),
    ]);
}
