import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Mdx } from "@/components/mdx/mdx";
import * as motion from "motion/react-client";
import { getThoughts } from "@/lib/content";

export const dynamicParams = false;

interface PageProps {
    params: Promise<{ slug: string }>;
}

const variant = {
    hidden: { opacity: 0, y: -10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

async function getThought(params: PageProps["params"]) {
    const { slug } = await params;
    return getThoughts().find((thought) => thought.slug === slug);
}

export function generateStaticParams() {
    return getThoughts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const thought = await getThought(params);
    return thought ? { title: thought.title } : {};
}

export default async function ThoughtPage({ params }: PageProps) {
    const thought = await getThought(params);

    if (!thought) {
        notFound();
    }

    return (
        <motion.div initial="hidden" animate="visible" variants={variant}>
            <article className="prose dark:prose-invert leading-8">
                <h1 className="mb-2 font-medium text-2xl">{thought.title}</h1>

                <div className="flex gap-x-2">
                    <p className="text-base mt-0 text-slate-700 dark:text-slate-200">
                        {thought.date.toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                        })}
                    </p>
                    <p className="text-base mt-0 text-slate-700 dark:text-slate-200">•</p>

                    <p className="text-base mt-0 text-slate-700 dark:text-slate-200">
                        {thought.readingMinutes} min read
                    </p>
                </div>

                <Mdx source={thought.body} />
            </article>
        </motion.div>
    );
}
