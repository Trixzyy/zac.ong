import { z } from "zod";

export const MAX_MESSAGE_LENGTH = 150;

const MAX_SIGNATURE_BYTES = 150_000;
const MAX_SIGNATURE_WIDTH = 2_000;
const MAX_SIGNATURE_HEIGHT = 1_000;
const PNG_PREFIX = "data:image/png;base64,";
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/** Decodes a canvas data URL, or returns null unless it is a small, genuine PNG. */
export function decodeSignature(value: string): Buffer | null {
    if (!value.startsWith(PNG_PREFIX)) return null;

    const encoded = value.slice(PNG_PREFIX.length);
    if (encoded.length > Math.ceil(MAX_SIGNATURE_BYTES / 3) * 4) return null;
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null;

    const png = Buffer.from(encoded, "base64");
    if (png.length < 33 || !png.subarray(0, 8).equals(PNG_MAGIC)) return null;
    if (png.toString("latin1", 12, 16) !== "IHDR") return null;

    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    const fits = width > 0 && height > 0 && width <= MAX_SIGNATURE_WIDTH && height <= MAX_SIGNATURE_HEIGHT;
    return fits ? png : null;
}

const looksLikeSpam = (message: string) =>
    /(.)\1{4,}/u.test(message) || // aaaaa
    /(.{2,})\1{2,}/u.test(message) || // hahaha
    /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]{5,}/.test(message) ||
    /https?:\/\/|www\.|discord\.gg\//i.test(message);

export const entrySchema = z.object({
    message: z
        .string({ error: "Please enter a message." })
        .trim()
        .min(1, "Please enter a message.")
        .max(MAX_MESSAGE_LENGTH, `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.`)
        // Control and direction-override characters can disguise or break up text.
        .refine((message) => !/[\p{Cc}\u202A-\u202E\u2066-\u2069]/u.test(message.replace(/[\r\n\t]/g, " ")), {
            error: "Your message contains characters that aren't allowed.",
        })
        .refine((message) => !looksLikeSpam(message), { error: "Links and repeated characters aren't allowed." }),
    signature: z
        .string()
        .refine((value) => value === "" || decodeSignature(value) !== null, {
            error: "That signature couldn't be read. Clear it and try again.",
        })
        .default(""),
});

export const entryIdSchema = z.string().min(1).max(64);

export const cursorSchema = z.object({ createdAt: z.number().int().nonnegative(), id: entryIdSchema });

export type EntryInput = z.infer<typeof entrySchema>;
export type Cursor = z.infer<typeof cursorSchema>;
