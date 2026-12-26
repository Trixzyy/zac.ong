import type { Heading } from "@/lib/mdx-headings";

const MIN_HEADINGS = 3;

export function TableOfContents({ headings }: { headings: Heading[] }) {
    if (headings.length < MIN_HEADINGS) return null;

    return (
        <nav aria-label="On this page">
            <details className="text-sm text-grey-500 dark:text-grey-300">
                <summary className="w-fit cursor-pointer transition-colors duration-300 hover:text-grey-800 dark:hover:text-grey-100">
                    On this page
                </summary>
                <ol className="mt-3 space-y-2 border-l border-grey-200 pl-4 dark:border-grey-700">
                    {headings.map(({ id, text, depth }) => (
                        <li key={id} className={depth > 2 ? "pl-4" : undefined}>
                            <a href={`#${id}`} className="decoration-1 underline-offset-2 hover:underline">
                                {text}
                            </a>
                        </li>
                    ))}
                </ol>
            </details>
        </nav>
    );
}
