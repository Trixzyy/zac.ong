import type { Transition, Variants } from "motion/react";

/** The home page's entrance: children drop in one after another. Every page uses these. */
export const containerVariants = {
    hidden: {},
    visible: {
        transition: {
            staggerChildren: 0.1,
        },
    },
} satisfies Variants;

export const itemVariants = {
    hidden: { opacity: 0, y: -20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
} satisfies Variants;

/** The same entrance for items that touch. Each stays inside its own space, so it never covers the one above. */
export const clippedItemVariants = {
    hidden: { ...itemVariants.hidden, clipPath: "inset(20px 0px 0px 0px)" },
    visible: {
        ...itemVariants.visible,
        clipPath: "inset(0px 0px 0px 0px)",
        // Afterwards nothing is cut off, such as a focus outline.
        transitionEnd: { clipPath: "none" },
    },
} satisfies Variants;

/** Quick, with a slight overshoot, for things that move because of a tap. `--spring` in globals.css matches it. */
export const spring = { type: "spring", bounce: 0.2, visualDuration: 0.35 } satisfies Transition;

/** The guestbook's own entrance: cards spring up. The entry list starts them one by one. */
export const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { type: "spring", stiffness: 100, damping: 12 },
    },
} satisfies Variants;
