import { ImageResponse } from "next/og";

import { ogImageSize, site } from "@/lib/site";

/** The preview image shown when a page is shared, in the site's dark colours. */
export function ogImage({ title, detail }: { title: string; detail: string }) {
    return new ImageResponse(
        <div
            style={{
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: 80,
                background: "#1c1917",
                color: "#e6e2e1",
            }}
        >
            <div style={{ display: "flex", fontSize: 32, color: "#aca19c" }}>{site.name}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                <div style={{ display: "block", fontSize: 76, letterSpacing: "-0.03em", lineClamp: 3 }}>{title}</div>
                <div style={{ display: "block", fontSize: 34, color: "#aca19c", lineClamp: 2 }}>{detail}</div>
            </div>
        </div>,
        ogImageSize,
    );
}
