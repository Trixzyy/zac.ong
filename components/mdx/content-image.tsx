import { readFileSync } from "node:fs";
import path from "node:path";
import { imageSize } from "image-size";
import Image from "next/image";
import type { ComponentPropsWithoutRef } from "react";

const PUBLIC_DIR = path.join(process.cwd(), "public");

/** Renders a Markdown image. Files in /public get real dimensions, so the page never shifts as they load. */
export function ContentImage({ src, alt = "" }: ComponentPropsWithoutRef<"img">) {
    if (typeof src !== "string") return null;

    if (!src.startsWith("/")) {
        // eslint-disable-next-line @next/next/no-img-element -- remote images have no known size at build time
        return <img src={src} alt={alt} loading="lazy" />;
    }

    const { width, height } = imageSize(readFileSync(path.join(PUBLIC_DIR, src)));

    return <Image src={src} alt={alt} width={width} height={height} sizes="(max-width: 712px) 100vw, 680px" />;
}
