import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
    return {
        // The OAuth routes set a cookie and redirect, so crawlers have no business there.
        rules: { userAgent: "*", allow: "/", disallow: ["/login/"] },
        sitemap: absoluteUrl("/sitemap.xml"),
    };
}
