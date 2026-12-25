import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Mdx } from "@/components/mdx/mdx";
import { getPages } from "@/lib/content";

export const dynamicParams = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

async function getPage(params: PageProps["params"]) {
    const { slug } = await params;
    return getPages().find((page) => page.slug === slug);
}

export function generateStaticParams() {
    return getPages().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const page = await getPage(params);
    return page ? { title: page.title, description: page.description } : {};
}

export default async function ContentPage({ params }: PageProps) {
    const page = await getPage(params);
    if (!page) notFound();

    return (
        <article className="py-6 prose dark:prose-invert">
            <h1>{page.title}</h1>
            {page.description && <p className="text-xl">{page.description}</p>}
            <hr />
            <Mdx source={page.body} />
        </article>
    );
}
