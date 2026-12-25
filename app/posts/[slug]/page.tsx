import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Mdx } from "@/components/mdx/mdx";
import { MotionDiv } from "@/components/motion";
import { getPosts } from "@/lib/content";

export const dynamicParams = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

const variant = {
    hidden: { opacity: 0, y: -50 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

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

    return (
        <div>
            <MotionDiv initial="hidden" animate="visible" variants={variant}>
                <article className="py-6 prose dark:prose-invert">
                    <div className="mb-10">
                        <h1 className="mb-2 text-2xl">{post.title}</h1>

                        <div className="flex gap-x-2">
                            <p className="text-base mt-0 text-slate-700 dark:text-slate-200">
                                {post.date.toLocaleDateString("en-US", {
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                })}
                            </p>
                            <p className="text-base mt-0 text-slate-700 dark:text-slate-200">•</p>

                            <p className="text-base mt-0 text-slate-700 dark:text-slate-200">
                                {post.readingMinutes} min read
                            </p>
                        </div>
                    </div>
                    <Mdx source={post.body} />
                </article>
            </MotionDiv>
        </div>
    );
}
