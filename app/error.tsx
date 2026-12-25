"use client";

import { Button } from "@/components/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="space-y-5">
            <h1 className="font-medium text-2xl tracking-tight">Something went wrong</h1>
            <p>This page can&apos;t be shown right now. Please try again in a moment.</p>
            <Button type="button" onClick={reset}>
                Try again
            </Button>
        </div>
    );
}
