"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Only on the guestbook, the one page where visitors leave personal details. */
export function FooterPrivacyLink() {
    const isGuestbook = usePathname() === "/guestbook";

    return (
        <AnimatePresence initial={false}>
            {isGuestbook && (
                <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                >
                    <Link
                        href="/privacy-policy"
                        className="text-sm text-grey-500 transition-colors duration-300 hover:text-grey-800 dark:text-grey-400 dark:hover:text-grey-100"
                    >
                        privacy
                    </Link>
                </motion.span>
            )}
        </AnimatePresence>
    );
}
