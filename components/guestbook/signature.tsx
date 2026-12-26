"use client";

import { motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import Image from "next/image";
import type { PointerEvent } from "react";

/** Bouncy, like the icons above the home page's links. */
const SPRING = { stiffness: 300, damping: 15 };
const MAX_TILT_DEGREES = 5;
const MAX_SHIFT_PX = 5;

/** Leans from side to side after the mouse, and springs back when it leaves. */
export function Signature({ src, author }: { src: string; author: string }) {
    const reducedMotion = useReducedMotion();
    // -1 with the mouse at the left edge, 1 at the right.
    const lean = useSpring(0, SPRING);
    const rotate = useTransform(lean, (value) => value * MAX_TILT_DEGREES);
    const x = useTransform(lean, (value) => value * MAX_SHIFT_PX);

    const follow = (event: PointerEvent<HTMLElement>) => {
        // A finger has no hover, and would leave the signature leaning.
        if (reducedMotion || event.pointerType !== "mouse") return;
        const { left, width } = event.currentTarget.getBoundingClientRect();
        lean.set(((event.clientX - left) / width) * 2 - 1);
    };

    return (
        // The frame stays still, so the moving signature can't slip out from under the mouse.
        <span className="block max-w-[60%]" onPointerMove={follow} onPointerLeave={() => lean.set(0)}>
            <motion.span className="block" style={{ rotate, x }}>
                <Image
                    unoptimized
                    src={src}
                    alt={`Signature of ${author}`}
                    width={180}
                    height={64}
                    className="h-16 w-auto object-contain opacity-80 select-none dark:invert"
                />
            </motion.span>
        </span>
    );
}
