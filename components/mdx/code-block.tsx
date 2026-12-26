"use client";

import { Check, Copy } from "lucide-react";
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";

export function CodeBlock({ children, ...props }: ComponentPropsWithoutRef<"pre">) {
    const ref = useRef<HTMLPreElement>(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timeout = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(timeout);
    }, [copied]);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(ref.current?.textContent ?? "");
            setCopied(true);
        } catch {
            // Clipboard access can be refused by the browser. The code stays selectable.
        }
    };

    return (
        <div className="group relative">
            <pre {...props} ref={ref}>
                {children}
            </pre>
            <button
                type="button"
                onClick={copy}
                aria-label={copied ? "Copied" : "Copy code"}
                className="absolute right-2 top-2 rounded-md border border-grey-200 bg-grey-50 p-1.5 text-grey-600 opacity-0 transition-opacity duration-300 focus-visible:opacity-100 group-hover:opacity-100 dark:border-grey-700 dark:bg-grey-900 dark:text-grey-300"
            >
                {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            </button>
        </div>
    );
}
