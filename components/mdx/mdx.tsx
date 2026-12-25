import "server-only";

import { evaluate, type EvaluateOptions } from "@mdx-js/mdx";
import rehypeShiki from "@shikijs/rehype";
import type { ComponentPropsWithoutRef } from "react";
import * as runtime from "react/jsx-runtime";
import rehypeSlug from "rehype-slug";

import { CodeBlock } from "./code-block";
import { ContentImage } from "./content-image";

const options = {
    ...runtime,
    rehypePlugins: [
        rehypeSlug,
        [rehypeShiki, { themes: { light: "github-light", dark: "github-dark" }, defaultColor: false }],
    ],
} as EvaluateOptions;

const components = {
    img: ContentImage,
    pre: CodeBlock,
    h1: (props: ComponentPropsWithoutRef<"h1">) => <h1 {...props} className="text-2xl" />,
    h2: (props: ComponentPropsWithoutRef<"h2">) => <h2 {...props} className="text-xl" />,
    h3: (props: ComponentPropsWithoutRef<"h3">) => <h3 {...props} className="text-lg" />,
};

/** Compiles MDX on the server, so no MDX runtime reaches the browser. */
export async function Mdx({ source }: { source: string }) {
    const { default: Content } = await evaluate(source, options);

    return <Content components={components} />;
}
