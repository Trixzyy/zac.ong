import type { Metadata } from "next";
import Link from "next/link";

import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
    return (
        <Stagger>
            <PageHeader title="Page not found">There&apos;s nothing at this address.</PageHeader>
            <StaggerItem className="mt-10">
                <p>
                    You can go back{" "}
                    <Link href="/" className="inline-link">
                        home
                    </Link>{" "}
                    or read the{" "}
                    <Link href="/blog" className="inline-link">
                        blog
                    </Link>
                    .
                </p>
            </StaggerItem>
        </Stagger>
    );
}
