import { formatDate } from "@/lib/dates";

export function PostDate({ date }: { date: Date }) {
    return <time dateTime={date.toISOString().slice(0, 10)}>{formatDate(date)}</time>;
}
