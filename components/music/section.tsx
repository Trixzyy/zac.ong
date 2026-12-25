import { type ReactNode, Suspense } from "react";

interface SectionProps {
    title: string;
    /** Changing this shows the skeleton again while the new data loads. */
    suspenseKey?: string;
    skeleton: ReactNode;
    children: ReactNode;
}

export function Section({ title, suspenseKey, skeleton, children }: SectionProps) {
    return (
        <>
            <h2 className="mb-4 font-medium text-lg tracking-tight">{title}</h2>
            <Suspense key={suspenseKey} fallback={skeleton}>
                {children}
            </Suspense>
        </>
    );
}

export function Notice({ children }: { children: ReactNode }) {
    return <p className="text-grey-500 dark:text-grey-300">{children}</p>;
}

/** Loads one section's data. A failure is logged and only affects that section. */
export async function load<T>(what: string, request: Promise<T>): Promise<T | null> {
    try {
        return await request;
    } catch (error) {
        console.error(`Loading ${what} failed:`, error);
        return null;
    }
}
