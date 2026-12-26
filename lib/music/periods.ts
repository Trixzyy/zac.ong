/** The time ranges offered on the music page, named as ListenBrainz names them. */
export const PERIODS = {
    this_week: "This week",
    this_month: "This month",
    month: "Last month",
    this_year: "This year",
    all_time: "All time",
} as const;

export type Period = keyof typeof PERIODS;

export const DEFAULT_PERIOD: Period = "this_month";

export const periodHref = (period: Period) => (period === DEFAULT_PERIOD ? "/music" : `/music?period=${period}`);

/** Falls back to the default for anything that isn't a known period. */
export function parsePeriod(value: string | string[] | undefined): Period {
    return typeof value === "string" && Object.hasOwn(PERIODS, value) ? (value as Period) : DEFAULT_PERIOD;
}

const DAY_SECONDS = 86_400;

/**
 * The start and end of a week or month in Unix seconds, in UTC and starting on a Monday as ListenBrainz does.
 * Longer periods hold too many listens to count, so they have none.
 */
export function periodRange(period: Period, now: Date): { from: number; to: number } | null {
    const midnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 1000;
    const monthStart = (offset: number) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset) / 1000;
    const end = Math.floor(now.getTime() / 1000) + 1;

    switch (period) {
        case "this_week":
            return { from: midnight - ((now.getUTCDay() + 6) % 7) * DAY_SECONDS, to: end };
        case "this_month":
            return { from: monthStart(0), to: end };
        case "month":
            return { from: monthStart(-1), to: monthStart(0) };
        default:
            return null;
    }
}
