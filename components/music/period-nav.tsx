"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/cn";
import { spring } from "@/lib/motion";
import { PERIODS, type Period, periodHref } from "@/lib/music/periods";

const THIS = "This ";

/** On phones "This week" shows as "Week", so every period fits on one line. Screen readers get the full name. */
function PeriodLabel({ period }: { period: Period }) {
    const label = PERIODS[period];
    if (!label.startsWith(THIS)) return label;
    return (
        <>
            <span className="max-sm:sr-only">{THIS}</span>
            <span className="inline-block max-sm:first-letter:uppercase">{label.slice(THIS.length)}</span>
        </>
    );
}

/** Plain links, so a period can be shared, bookmarked and reached with the keyboard. */
export function PeriodNav({ current }: { current: Period }) {
    // The highlight moves on the tap, without waiting for the server's answer.
    const [selected, setSelected] = useState(current);
    const [shown, setShown] = useState(current);
    if (shown !== current) {
        setShown(current);
        setSelected(current);
    }

    return (
        <nav aria-label="Time period">
            {/* Isolated so the highlight slides behind every label. */}
            <ul className="isolate -mx-2 flex text-sm whitespace-nowrap min-[360px]:-mx-3">
                {(Object.keys(PERIODS) as Period[]).map((period) => (
                    <li key={period} className="relative">
                        {period === selected && (
                            <motion.span
                                aria-hidden
                                layoutId="period"
                                transition={spring}
                                style={{ borderRadius: 9999 }}
                                className="absolute inset-0 -z-10 bg-grey-100 dark:bg-grey-800"
                            />
                        )}
                        <Link
                            href={periodHref(period)}
                            scroll={false}
                            prefetch={false}
                            onNavigate={() => setSelected(period)}
                            aria-current={period === current ? "page" : undefined}
                            className={cn(
                                "block px-2 py-1 min-[360px]:px-3 transition-colors duration-300",
                                period !== selected &&
                                    "text-grey-500 hover:text-grey-800 dark:text-grey-300 dark:hover:text-grey-100",
                            )}
                        >
                            <PeriodLabel period={period} />
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
