"use client";

import { Button } from "@/components/button";

export default function GuestbookError({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="space-y-5">
            <h1 className="font-medium text-2xl tracking-tight">Guestbook</h1>
            <p>The guestbook can&apos;t be loaded right now. Your entries are safe, so please try again in a moment.</p>
            <Button type="button" onClick={reset}>
                Try again
            </Button>
        </div>
    );
}
