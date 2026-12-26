import type { ReactNode } from "react";

/** Long-form text in the home page's colours and type sizes. */
export function Prose({ children }: { children: ReactNode }) {
    return (
        <div className="prose max-w-none prose-headings:font-medium prose-headings:tracking-tight prose-headings:scroll-mt-6 prose-h2:text-xl prose-h3:text-lg prose-h4:text-base prose-a:decoration-1 prose-img:rounded-md">
            {children}
        </div>
    );
}
