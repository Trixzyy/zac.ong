import BlogIndex from "@/components/blog/BlogIndex";
import { getPosts } from "@/lib/content";

export default function BlogPage() {
    const posts = getPosts()
        .filter((post) => !post.archived)
        .map(({ slug, title, description, date, tags, image }) => ({ slug, title, description, date, tags, image }));

    return <BlogIndex posts={posts} />;
}
