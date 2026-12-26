import Link from "next/link";

import { PostList } from "@/components/blog/post-list";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { getPosts, summarise } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
    title: "Archive",
    description: "Older posts, kept for the record.",
});

export default function ArchivePage() {
    const posts = getPosts().filter((post) => post.archived);

    return (
        <Stagger>
            <PageHeader title="Archive">Older posts, kept for the record.</PageHeader>
            {posts.length > 0 ? (
                <PostList posts={posts.map(summarise)} />
            ) : (
                <StaggerItem className="mt-10">
                    <p>There are no archived posts.</p>
                </StaggerItem>
            )}
            <StaggerItem className="mt-10">
                <Link href="/blog" className="inline-link">
                    Back to the blog
                </Link>
            </StaggerItem>
        </Stagger>
    );
}
