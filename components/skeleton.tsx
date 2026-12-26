import { cn } from "@/lib/cn";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("animate-pulse rounded-md bg-grey-200/60 dark:bg-grey-800/60", className)} {...props} />;
}

export { Skeleton };
