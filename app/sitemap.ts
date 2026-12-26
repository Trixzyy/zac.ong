import type { MetadataRoute } from "next";

import { getPosts } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";

const PAGES = ["/", "/blog", "/music", "/guestbook", "/archive", "/privacy-policy", "/terms-of-service"];

export default function sitemap(): MetadataRoute.Sitemap {
    return [
        ...PAGES.map((path) => ({ url: absoluteUrl(path) })),
        ...getPosts().map((post) => ({ url: absoluteUrl(`/posts/${post.slug}`), lastModified: post.date })),
    ];
}
