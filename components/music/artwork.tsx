"use client";

import { Music } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { cn } from "@/lib/cn";

interface ArtworkProps {
    src: string | null;
    sizes: string;
    className?: string;
}

/** Decorative, because the names always sit beside or over it. A missing or broken cover shows a music note. */
export function Artwork({ src, sizes, className }: ArtworkProps) {
    const [status, setStatus] = useState<"loading" | "loaded" | "failed">("loading");

    return (
        <div
            className={cn(
                "relative flex items-center justify-center overflow-hidden bg-grey-100 text-grey-400 dark:bg-grey-900 dark:text-grey-500",
                className,
            )}
        >
            {src && status !== "failed" ? (
                <Image
                    src={src}
                    alt=""
                    fill
                    // The Cover Art Archive and Spotify already serve resized files.
                    unoptimized
                    sizes={sizes}
                    // A cached image can finish before React attaches onLoad.
                    ref={(image) => {
                        if (image?.complete && image.naturalWidth > 0) setStatus("loaded");
                    }}
                    onLoad={() => setStatus("loaded")}
                    onError={() => setStatus("failed")}
                    className={cn(
                        "object-cover transition-opacity duration-300",
                        status === "loaded" ? "opacity-100" : "opacity-0",
                    )}
                />
            ) : (
                <Music aria-hidden className="size-1/3 max-h-12" strokeWidth={1.5} />
            )}
        </div>
    );
}
