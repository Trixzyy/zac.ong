import type { ReactNode } from "react";

import { Stagger } from "@/components/motion";
import { PageHeader } from "@/components/page-header";

/** The heading lives here so it comes in at once and stays put while the entries load. */
export default function GuestbookLayout({ children }: { children: ReactNode }) {
    return (
        <>
            <Stagger>
                <PageHeader title="Guestbook">Leave your mark, share your thoughts.</PageHeader>
            </Stagger>
            {children}
        </>
    );
}
