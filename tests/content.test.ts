import type { Element, Root } from "hast";
import { describe, expect, it } from "vitest";

import { getPages, getPosts } from "@/lib/content";
import { renderFeed } from "@/lib/feed";
import { type Heading, rehypeHeadings } from "@/lib/mdx-headings";

describe("content", () => {
    it("reads every post, newest first", () => {
        const posts = getPosts();
        expect(posts.length).toBeGreaterThan(0);
        expect(posts.map((post) => post.date.getTime())).toEqual(
            posts.map((post) => post.date.getTime()).sort((a, b) => b - a),
        );
        expect(posts.every((post) => post.title && !post.draft && !post.body.startsWith("---"))).toBe(true);
    });

    it("gives the current contact address in the privacy policy", () => {
        const policy = getPages().find((page) => page.slug === "privacy-policy");
        expect(policy?.body).toContain("(mailto:info@zac.ong)");
    });
});

describe("feed", () => {
    it("escapes text", () => {
        const feed = renderFeed([
            { slug: "a", title: "Q&A <b>", description: "it's", date: new Date("2026-01-02"), tags: [] },
        ]);
        expect(feed).toContain("<title>Q&amp;A &lt;b&gt;</title>");
        expect(feed).toContain("<description>it&apos;s</description>");
        expect(feed).toContain("<pubDate>Fri, 02 Jan 2026 00:00:00 GMT</pubDate>");
    });
});

describe("headings", () => {
    const heading = (tagName: string, id: string): Element => ({
        type: "element",
        tagName,
        properties: { id },
        children: [{ type: "text", value: id }],
    });

    it("starts at h2 and collects two levels", () => {
        const tree: Root = {
            type: "root",
            children: [heading("h3", "a"), heading("h4", "b"), heading("h5", "c")],
        };
        const headings: Heading[] = [];
        rehypeHeadings({ headings })(tree);

        expect(tree.children.map((node) => node.type === "element" && node.tagName)).toEqual(["h2", "h3", "h4"]);
        expect(headings).toEqual([
            { id: "a", text: "a", depth: 2 },
            { id: "b", text: "b", depth: 3 },
        ]);
    });

    it("accepts a page without headings", () => {
        expect(() => rehypeHeadings({ headings: [] })({ type: "root", children: [] })).not.toThrow();
    });
});
