import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PostDate } from "@/components/blog/post-date";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { renderMdx } from "@/components/mdx/mdx";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { Prose } from "@/components/prose";
import { getPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import { absoluteUrl, site } from "@/lib/site";

export const dynamicParams = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

async function getPost(params: PageProps["params"]) {
    const { slug } = await params;
    return getPosts().find((post) => post.slug === slug);
}

export function generateStaticParams() {
    return getPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const post = await getPost(params);
    if (!post) return {};

    const { title, description, date, tags } = post;
    return pageMetadata({ title, description, article: { publishedTime: date.toISOString(), tags } });
}

export default async function PostPage({ params }: PageProps) {
    const post = await getPost(params);

    if (!post) {
        notFound();
    }

    const { content, headings } = await renderMdx(post.body);

    const structuredData = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        datePublished: post.date.toISOString(),
        url: absoluteUrl(`/posts/${post.slug}`),
        author: { "@type": "Person", name: site.author, url: site.url },
    };

    return (
        <Stagger>
            <script
                type="application/ld+json"
                // Escaping "<" keeps a title from ever closing the script element.
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
            />
            <article>
                <PageHeader title={post.title}>
                    <PostDate date={post.date} /> · {post.readingMinutes} min read
                </PageHeader>
                {headings.length > 0 && (
                    <StaggerItem className="mt-6">
                        <TableOfContents headings={headings} />
                    </StaggerItem>
                )}
                <StaggerItem className="mt-10">
                    <Prose>{content}</Prose>
                </StaggerItem>
            </article>
            <StaggerItem className="mt-10">
                <Link href={post.archived ? "/archive" : "/blog"} className="inline-link">
                    {post.archived ? "Back to the archive" : "Back to the blog"}
                </Link>
            </StaggerItem>
        </Stagger>
    );
}
