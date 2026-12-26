const isDevelopment = process.env.NODE_ENV === "development";
const isPreview = process.env.VERCEL_ENV === "preview";

// Vercel's comment toolbar only loads on preview deployments.
const vercelToolbar = isPreview ? ["https://vercel.live"] : [];

// React's debugging tools use eval, and Vercel Analytics loads a debug script from its own host.
const developmentScripts = isDevelopment ? ["'unsafe-eval'", "https://va.vercel-scripts.com"] : [];

const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Pages are static, so there is no request in which to create a nonce for Next.js and theme scripts.
    // React escapes everything visitors write, and no other script host is allowed.
    "script-src": ["'self'", "'unsafe-inline'", ...developmentScripts, ...vercelToolbar],
    "style-src": ["'self'", "'unsafe-inline'", ...vercelToolbar],
    "font-src": ["'self'", ...vercelToolbar],
    "img-src": [
        "'self'",
        "data:",
        "https://cdn.discordapp.com",
        // Album covers. The Cover Art Archive redirects to a storage server at the Internet Archive.
        "https://coverartarchive.org",
        "https://archive.org",
        "https://*.archive.org",
        // Album covers from Spotify.
        "https://i.scdn.co",
        ...vercelToolbar,
    ],
    // The video in the post "AGI isn't coming ... soon".
    "media-src": ["'self'", "https://cdn.builder.io"],
    "connect-src": [
        "'self'",
        // Discord presence.
        "wss://api.zac.ong",
        ...(isDevelopment ? ["ws:"] : []),
        ...vercelToolbar,
        ...(isPreview ? ["wss://ws-us3.pusher.com"] : []),
    ],
    "frame-src": vercelToolbar.length > 0 ? vercelToolbar : ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
};

export const securityHeaders = [
    {
        key: "Content-Security-Policy",
        value: Object.entries(directives)
            .map(([name, sources]) => `${name} ${sources.join(" ")}`)
            .join("; "),
    },
    { key: "Strict-Transport-Security", value: "max-age=63072000" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=(), payment=(), usb=()" },
];
