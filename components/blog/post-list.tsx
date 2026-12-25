"use client";

import { AnimatePresence, motion, useMotionValue } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { type PointerEvent, useState } from "react";

import { PostDate } from "@/components/blog/post-date";
import { StaggerItem, StaggerList } from "@/components/motion";
import type { Post } from "@/lib/content";

export type PostSummary = Pick<Post, "slug" | "title" | "description" | "date" | "tags" | "image">;

const THUMBNAIL = { width: 240, height: 135 };
const CURSOR_GAP = 20;

/** Keeps the thumbnail beside the cursor, and inside the window. */
function thumbnailPosition({ clientX, clientY }: PointerEvent) {
    const fitsOnRight = clientX + CURSOR_GAP + THUMBNAIL.width < window.innerWidth;
    return {
        x: fitsOnRight ? clientX + CURSOR_GAP : Math.max(0, clientX - CURSOR_GAP - THUMBNAIL.width),
        y: Math.min(Math.max(0, clientY - 60), window.innerHeight - THUMBNAIL.height),
    };
}

export function PostList({ posts }: { posts: PostSummary[] }) {
    const [hovered, setHovered] = useState<PostSummary | null>(null);
    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const followPointer = (event: PointerEvent) => {
        const position = thumbnailPosition(event);
        x.set(position.x);
        y.set(position.y);
    };

    return (
        <>
            <StaggerList className="group/list mt-10 space-y-6">
                {posts.map((post) => (
                    <StaggerItem as="li" key={post.slug}>
                        <Link
                            href={`/posts/${post.slug}`}
                            onPointerEnter={(event) => {
                                // Touch has no hover, so a thumbnail there would only flash before the page changes.
                                if (event.pointerType !== "mouse") return;
                                followPointer(event);
                                setHovered(post);
                            }}
                            onPointerMove={followPointer}
                            onPointerLeave={() => setHovered(null)}
                            className="group block transition-opacity duration-300 hover:opacity-100! group-has-[a:hover]/list:opacity-30"
                        >
                            <div className="flex items-baseline justify-between gap-4">
                                <h2 className="font-medium decoration-1 underline-offset-2 group-hover:underline">
                                    {post.title}
                                </h2>
                                <span className="shrink-0 text-sm text-grey-500 tabular-nums dark:text-grey-300">
                                    <PostDate date={post.date} />
                                </span>
                            </div>
                            {post.description && (
                                <p className="mt-1 line-clamp-2 text-sm text-grey-500 dark:text-grey-300">
                                    {post.description}
                                </p>
                            )}
                            {post.tags.length > 0 && (
                                <ul aria-label="Tags" className="mt-2 flex flex-wrap gap-2">
                                    {post.tags.map((tag) => (
                                        <li
                                            key={tag}
                                            className="rounded-full bg-grey-100 px-2 py-0.5 text-xs text-grey-600 dark:bg-grey-800 dark:text-grey-200"
                                        >
                                            {tag}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Link>
                    </StaggerItem>
                ))}
            </StaggerList>

            <AnimatePresence>
                {hovered?.image && (
                    <motion.div
                        key={hovered.slug}
                        aria-hidden
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="pointer-events-none fixed left-0 top-0 z-10 overflow-hidden rounded-md"
                        style={{ x, y, ...THUMBNAIL }}
                    >
                        <Image
                            src={hovered.image}
                            alt=""
                            fill
                            sizes={`${THUMBNAIL.width}px`}
                            className="object-cover"
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
