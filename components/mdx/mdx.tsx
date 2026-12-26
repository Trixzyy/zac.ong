import "server-only";

import { evaluate, type EvaluateOptions } from "@mdx-js/mdx";
import rehypeShiki from "@shikijs/rehype";
import * as runtime from "react/jsx-runtime";
import rehypeSlug from "rehype-slug";

import { type Heading, rehypeHeadings } from "@/lib/mdx-headings";

import { CodeBlock } from "./code-block";
import { ContentImage } from "./content-image";

const components = { img: ContentImage, pre: CodeBlock };

/** Compiles MDX on the server, so no MDX runtime reaches the browser. */
export async function renderMdx(source: string) {
    const headings: Heading[] = [];
    const { default: Content } = await evaluate(source, {
        ...runtime,
        rehypePlugins: [
            rehypeSlug,
            [rehypeHeadings, { headings }],
            [rehypeShiki, { themes: { light: "github-light", dark: "github-dark" }, defaultColor: false }],
        ],
    } as EvaluateOptions);

    return { content: <Content components={components} />, headings };
}
