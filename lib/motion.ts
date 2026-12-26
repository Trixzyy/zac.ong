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

/** Quick, with a slight overshoot, for things that move because of a tap. `--spring` in globals.css matches it. */
export const spring = { type: "spring", bounce: 0.2, visualDuration: 0.35 } satisfies Transition;

/** The guestbook's own entrance: cards spring up one by one. `custom` is the card's place in its batch. */
export const cardVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: (place: number) => ({
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { type: "spring", stiffness: 100, damping: 12, delay: place * 0.15 },
    }),
} satisfies Variants;
