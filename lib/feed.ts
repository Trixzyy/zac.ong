import type { Post } from "@/lib/content";
import { absoluteUrl, site } from "@/lib/site";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (character) => ENTITIES[character]);

type FeedPost = Pick<Post, "slug" | "title" | "description" | "date" | "tags">;

export function renderFeed(posts: FeedPost[]): string {
    const items = posts.map((post) => {
        const url = escapeXml(absoluteUrl(`/posts/${post.slug}`));
        return [
            "<item>",
            `<title>${escapeXml(post.title)}</title>`,
            `<link>${url}</link>`,
            `<guid>${url}</guid>`,
            `<pubDate>${post.date.toUTCString()}</pubDate>`,
            post.description && `<description>${escapeXml(post.description)}</description>`,
            ...post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`),
            "</item>",
        ]
            .filter(Boolean)
            .join("\n");
    });

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escapeXml(site.name)}</title>
<link>${site.url}</link>
<description>${escapeXml(site.description)}</description>
<language>en-gb</language>
<atom:link href="${absoluteUrl("/feed.xml")}" rel="self" type="application/rss+xml"/>
${items.join("\n")}
</channel>
</rss>
`;
}
