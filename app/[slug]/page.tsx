import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { renderMdx } from "@/components/mdx/mdx";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { Prose } from "@/components/prose";
import { getPages } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";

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
    return page ? pageMetadata(page) : {};
}

export default async function ContentPage({ params }: PageProps) {
    const page = await getPage(params);
    if (!page) notFound();

    const { content } = await renderMdx(page.body);

    return (
        <Stagger>
            <PageHeader title={page.title}>{page.description}</PageHeader>
            <StaggerItem className="mt-10">
                <Prose>{content}</Prose>
            </StaggerItem>
        </Stagger>
    );
}
