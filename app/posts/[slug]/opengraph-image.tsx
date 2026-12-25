import { notFound } from "next/navigation";

import { getPosts } from "@/lib/content";
import { formatDate } from "@/lib/dates";
import { ogImage } from "@/lib/og-image";
import { ogImageSize } from "@/lib/site";

export const alt = "The post's title and date";
export const size = ogImageSize;
export const contentType = "image/png";

export function generateStaticParams() {
    return getPosts().map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const post = getPosts().find((candidate) => candidate.slug === slug);
    if (!post) notFound();

    return ogImage({ title: post.title, detail: `${formatDate(post.date)} · ${post.readingMinutes} min read` });
}
