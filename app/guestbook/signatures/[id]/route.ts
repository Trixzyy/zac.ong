import { getDb } from "@/lib/db";
import { getSignature } from "@/lib/guestbook/entries";
import { decodeSignature, entryIdSchema } from "@/lib/guestbook/schema";

/** Serves signatures as images, so the page itself stays small and browsers can cache them. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const id = entryIdSchema.safeParse((await params).id);
    if (!id.success) return new Response(null, { status: 404 });

    try {
        const signature = await getSignature(getDb(), id.data);
        const png = signature && decodeSignature(signature);
        if (!png) return new Response(null, { status: 404 });

        return new Response(new Uint8Array(png), {
            headers: {
                "Content-Type": "image/png",
                // A deleted entry's signature drops out of shared caches within a day.
                "Cache-Control": "public, max-age=86400, s-maxage=86400",
            },
        });
    } catch (error) {
        console.error("[guestbook] Loading a signature failed:", error);
        return new Response(null, { status: 503 });
    }
}
