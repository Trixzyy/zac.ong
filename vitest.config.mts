import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname),
            // Next.js provides this marker module at build time. It has nothing to run in tests.
            "server-only": path.resolve(import.meta.dirname, "tests/empty.ts"),
        },
    },
    test: { include: ["tests/**/*.test.ts"], unstubEnvs: true, unstubGlobals: true },
});
