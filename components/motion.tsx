"use client";

import { MotionConfig, motion } from "motion/react";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { clippedItemVariants, containerVariants, itemVariants } from "@/lib/motion";

/** Honours the visitor's reduced motion setting for every animation on the site. */
export function MotionProvider({ children }: { children: ReactNode }) {
    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Wraps a page. Each StaggerItem inside enters in turn. */
export function Stagger(props: ComponentPropsWithoutRef<typeof motion.div>) {
    return <motion.div initial="hidden" animate="visible" variants={containerVariants} {...props} />;
}

const elements = {
    div: motion.div,
    header: motion.header,
    li: motion.li,
    section: motion.section,
};

type StaggerItemProps = ComponentPropsWithoutRef<typeof motion.div> & {
    as?: keyof typeof elements;
    /** For items that touch the one above, which would otherwise be covered while this one drops in. */
    clipped?: boolean;
};

export function StaggerItem({ as = "div", clipped = false, ...props }: StaggerItemProps) {
    const Element = elements[as] as typeof motion.div;
    return <Element variants={clipped ? clippedItemVariants : itemVariants} {...props} />;
}

export const StaggerList = (props: ComponentPropsWithoutRef<typeof motion.ul>) => (
    <motion.ul variants={containerVariants} {...props} />
);
