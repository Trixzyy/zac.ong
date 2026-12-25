import { getPosts } from "@/lib/content";
import { renderFeed } from "@/lib/feed";

export const dynamic = "force-static";

export function GET() {
    return new Response(renderFeed(getPosts().filter((post) => !post.archived)), {
        headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
    });
}
