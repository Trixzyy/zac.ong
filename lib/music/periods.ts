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
