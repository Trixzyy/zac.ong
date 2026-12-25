import { Skeleton } from "@/components/skeleton";

export default function Loading() {
    return (
        <div role="status">
            <span className="sr-only">Loading the guestbook…</span>
            <h1 className="font-medium text-2xl tracking-tight">Guestbook</h1>
            <p className="mt-1 text-grey-500 dark:text-grey-300">Leave your mark, share your thoughts.</p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
                {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className="h-44 rounded-xl" />
                ))}
            </div>
        </div>
    );
}
