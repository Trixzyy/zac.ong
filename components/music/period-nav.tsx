import Link from "next/link";

import { cn } from "@/lib/cn";
import { PERIODS, type Period, periodHref } from "@/lib/music/periods";

/** Plain links, so a period can be shared, bookmarked and reached with the keyboard. */
export function PeriodNav({ current }: { current: Period }) {
    return (
        <nav aria-label="Time period">
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {(Object.keys(PERIODS) as Period[]).map((period) => (
                    <li key={period}>
                        <Link
                            href={periodHref(period)}
                            scroll={false}
                            prefetch={false}
                            aria-current={period === current ? "page" : undefined}
                            className={cn(
                                "decoration-1 underline-offset-4 transition-colors duration-300",
                                period === current
                                    ? "underline"
                                    : "text-grey-500 hover:text-grey-800 dark:text-grey-300 dark:hover:text-grey-100",
                            )}
                        >
                            {PERIODS[period]}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
