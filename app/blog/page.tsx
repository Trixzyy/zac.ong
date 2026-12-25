import Link from "next/link";

import { PostList } from "@/components/blog/post-list";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { getPosts, summarise } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
    title: "Blog",
    description: "Notes on technology, the internet and personal growth.",
});

export default function BlogPage() {
    const posts = getPosts().filter((post) => !post.archived);

    return (
        <Stagger>
            <PageHeader title="Blog">Notes on technology, the internet and personal growth.</PageHeader>
            <PostList posts={posts.map(summarise)} />
            <StaggerItem className="mt-10">
                <Link href="/archive" className="inline-link">
                    View archived posts
                </Link>
            </StaggerItem>
        </Stagger>
    );
}
