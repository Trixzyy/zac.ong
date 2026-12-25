import type { ReactNode } from "react";

import { StaggerItem } from "@/components/motion";

interface PageHeaderProps {
    title: string;
    children?: ReactNode;
    /** Buttons or controls shown beside the title. */
    actions?: ReactNode;
}

export function PageHeader({ title, children, actions }: PageHeaderProps) {
    return (
        <StaggerItem as="header" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="font-medium text-2xl tracking-tight">{title}</h1>
                {children && <p className="mt-1 text-grey-500 dark:text-grey-300">{children}</p>}
            </div>
            {actions}
        </StaggerItem>
    );
}
