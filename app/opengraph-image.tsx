import { ogImage } from "@/lib/og-image";
import { ogImageSize, site } from "@/lib/site";

export const alt = `${site.name}. ${site.description}`;
export const size = ogImageSize;
export const contentType = "image/png";

export default function Image() {
    return ogImage({ title: "Hi I'm Zac", detail: site.description });
}
