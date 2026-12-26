"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner } from "sonner";

export function Toaster() {
    const { resolvedTheme } = useTheme();
    // The offset keeps toasts clear of the fixed footer.
    return <Sonner richColors theme={resolvedTheme === "light" ? "light" : "dark"} offset={{ bottom: 72 }} />;
}
