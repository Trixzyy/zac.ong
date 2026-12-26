"use client";

import { Button } from "@/components/button";

export default function GuestbookError({ reset }: { error: Error; reset: () => void }) {
    return (
        <div className="mt-10 space-y-5">
            <p>The guestbook can&apos;t be loaded right now. Your entries are safe, so please try again in a moment.</p>
            <Button type="button" onClick={reset}>
                Try again
            </Button>
        </div>
    );
}
