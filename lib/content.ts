import "server-only";

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { VFile } from "vfile";
import { matter } from "vfile-matter";
import { z } from "zod";

const CONTENT_DIR = path.join(process.cwd(), "content");
const WORDS_PER_MINUTE = 200;

const pageSchema = z.object({
    title: z.string(),
    description: z.string().trim().optional(),
});

const postSchema = z.object({
    title: z.string(),
    description: z.string().trim().optional(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),
    draft: z.boolean().default(false),
    archived: z.boolean().default(false),
});

type Entry<T> = T & {
    /** File name without its extension, as used in the URL. */
    slug: string;
    /** MDX source without the front matter. */
    body: string;
    readingMinutes: number;
};

export type Page = Entry<z.infer<typeof pageSchema>>;
export type Post = Entry<z.infer<typeof postSchema>>;

function readCollection<T extends object>(directory: string, schema: z.ZodType<T>): Entry<T>[] {
    const root = path.join(CONTENT_DIR, directory);

    return readdirSync(root)
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => {
            const vfile = new VFile({ value: readFileSync(path.join(root, file), "utf8") });
            matter(vfile, { strip: true });

            const parsed = schema.safeParse(vfile.data.matter);
            if (!parsed.success) {
                throw new Error(
                    `Invalid front matter in content/${directory}/${file}:\n${z.prettifyError(parsed.error)}`,
                );
            }

            const body = String(vfile);
            const words = body.trim().split(/\s+/).length;

            return {
                ...parsed.data,
                slug: file.replace(/\.mdx$/, ""),
                body,
                readingMinutes: Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)),
            };
        });
}

const byNewest = (a: { date: Date }, b: { date: Date }) => b.date.getTime() - a.date.getTime();

export const getPages = cache(() => readCollection("pages", pageSchema));

/** Every published post, newest first. Drafts are only visible in development. */
export const getPosts = cache(() =>
    readCollection("posts", postSchema)
        .filter((post) => !post.draft || process.env.NODE_ENV === "development")
        .sort(byNewest),
);

/** The fields a list of posts needs, so post bodies are never sent to the browser. */
export const summarise = ({ slug, title, description, date, tags, image }: Post) => ({
    slug,
    title,
    description,
    date,
    tags,
    image,
});
