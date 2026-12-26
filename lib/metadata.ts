import type { Metadata } from "next";

import { ogImageSize, site } from "@/lib/site";

interface PageMetadata {
    title?: string;
    description?: string;
    article?: { publishedTime: string; tags: string[] };
}

/** Next.js replaces nested metadata instead of merging it, so every page builds its Open Graph data here. */
export function pageMetadata({ title, description = site.description, article }: PageMetadata = {}): Metadata {
    return {
        title,
        description,
        openGraph: {
            title: title ?? site.name,
            description,
            siteName: site.name,
            locale: "en_GB",
            url: "./",
            // Posts have an image of their own, which Next.js adds from posts/[slug]/opengraph-image.tsx.
            ...(article
                ? { type: "article", authors: [site.url], ...article }
                : { type: "website", images: [{ url: "/opengraph-image", ...ogImageSize }] }),
        },
        twitter: { card: "summary_large_image", creator: "@trixzydev" },
    };
}
