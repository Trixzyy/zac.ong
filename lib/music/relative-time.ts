const UNITS = [
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
] as const;

const formatter = new Intl.RelativeTimeFormat("en-GB", { numeric: "always" });

/** For example "3 hours ago". */
export function relativeTime(date: Date, now = new Date()): string {
    const seconds = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 1000));
    for (const [unit, size] of UNITS) {
        if (seconds >= size) return formatter.format(-Math.floor(seconds / size), unit);
    }
    return "just now";
}
