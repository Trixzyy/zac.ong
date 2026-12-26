import type { NextConfig } from "next";

import { securityHeaders } from "./lib/security-headers";

const nextConfig: NextConfig = {
    reactStrictMode: true,
    poweredByHeader: false,
    async headers() {
        return [{ source: "/:path*", headers: securityHeaders }];
    },
    async redirects() {
        return [
            // Signing out is a POST action, so another site can no longer trigger it with a link.
            { source: "/logout", destination: "/guestbook", permanent: false },
            { source: "/privacy", destination: "/privacy-policy", permanent: true },
            { source: "/thoughts/:slug*", destination: "/blog", permanent: true },
        ];
    },
    images: {
        remotePatterns: [
            { protocol: "https", hostname: "cdn.discordapp.com" },
            { protocol: "https", hostname: "coverartarchive.org", pathname: "/release/**" },
            { protocol: "https", hostname: "i.scdn.co", pathname: "/image/**" },
        ],
    },
};

export default nextConfig;
