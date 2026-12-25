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
    return post ? { title: post.title, description: post.description } : {};
}

export default async function PostPage({ params }: PageProps) {
    const post = await getPost(params);

    if (!post) {
        notFound();
    }

    const { content, headings } = await renderMdx(post.body);

    return (
        <Stagger>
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
