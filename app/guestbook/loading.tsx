import { Skeleton } from "@/components/skeleton";

export default function Loading() {
    return (
        <div role="status" className="animate-appear-late">
            <span className="sr-only">Loading the guestbook…</span>
            <Skeleton className="mt-6 h-9 w-36" />
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className="h-44 rounded-xl" />
                ))}
            </div>
        </div>
    );
}
