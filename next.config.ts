import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    reactStrictMode: true,
    async redirects() {
        return [
            // Signing out is a POST action, so another site can no longer trigger it with a link.
            { source: "/logout", destination: "/guestbook", permanent: false },
            { source: "/thoughts/:slug*", destination: "/blog", permanent: true },
        ];
    },
    images: {
        remotePatterns: [{ protocol: "https", hostname: "cdn.discordapp.com" }],
    },
};

export default nextConfig;
