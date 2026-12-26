import type { ReactNode } from "react";

import { StaggerItem } from "@/components/motion";

interface PageHeaderProps {
    title: string;
    children?: ReactNode;
}

export function PageHeader({ title, children }: PageHeaderProps) {
    return (
        <StaggerItem as="header">
            <h1 className="font-medium text-2xl tracking-tight">{title}</h1>
            {children && <p className="mt-1 text-grey-500 dark:text-grey-300">{children}</p>}
        </StaggerItem>
    );
}
