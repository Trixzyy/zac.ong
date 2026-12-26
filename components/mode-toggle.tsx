"use client";

import { useTheme } from "next-themes";
import { flushSync } from "react-dom";

const MOON =
    "M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z";
const SUN =
    "M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z";

export function ModeToggle() {
    const { setTheme, resolvedTheme } = useTheme();

    const toggle = () => {
        const change = () => setTheme(resolvedTheme === "light" ? "dark" : "light");
        // The browser fades the whole page from one theme to the other. Older browsers switch at once.
        if (document.startViewTransition) document.startViewTransition(() => flushSync(change));
        else change();
    };

    return (
        <button
            type="button"
            onClick={toggle}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-grey-200 transition-colors duration-300 hover:border-grey-300 dark:border-slate-600 dark:hover:border-grey-700"
        >
            <span className="sr-only">Toggle theme</span>
            {/* CSS picks the icon, so the server and browser always render the same markup. */}
            <svg
                aria-hidden
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4 text-grey-800 dark:text-grey-100"
            >
                <path strokeLinecap="round" strokeLinejoin="round" d={MOON} className="dark:hidden" />
                <path strokeLinecap="round" strokeLinejoin="round" d={SUN} className="hidden dark:block" />
            </svg>
        </button>
    );
}
