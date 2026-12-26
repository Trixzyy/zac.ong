"use client";

import { Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { type ReactNode, type Ref, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/button";
import { deleteGuestbookEntry, loadMoreEntries } from "@/lib/actions/guestbook";
import type { EntryPage, GuestbookEntry } from "@/lib/guestbook/entries";
import { createEntranceQueue, type EntranceQueue } from "@/lib/guestbook/entrance-queue";
import { cardVariants } from "@/lib/motion";

import { DeleteDialog } from "./delete-dialog";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
});

/** Newest first, with the server's latest copy of an entry winning over one loaded earlier. */
function mergeEntries(latest: GuestbookEntry[], loaded: GuestbookEntry[]): GuestbookEntry[] {
    const byId = new Map([...loaded, ...latest].map((entry) => [entry.id, entry]));
    return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1));
}

export function EntryList({ entries: latest, nextCursor }: EntryPage) {
    const [loaded, setLoaded] = useState(latest);
    const [cursor, setCursor] = useState(nextCursor);
    const [deletedIds, setDeletedIds] = useState<ReadonlySet<string>>(new Set());
    const [confirmingId, setConfirmingId] = useState<string | null>(null);
    const [deleteButton, setDeleteButton] = useState<Element | null>(null);
    const [entrances] = useState(createEntranceQueue);
    const [isLoading, startLoading] = useTransition();
    const loadMoreRef = useRef<HTMLDivElement>(null);

    const entries = mergeEntries(latest, loaded).filter((entry) => !deletedIds.has(entry.id));

    const loadMore = useCallback(() => {
        if (!cursor) return;
        startLoading(async () => {
            const page = await loadMoreEntries(cursor).catch(() => null);
            if (!page) {
                toast.error("Couldn't load more entries. Please try again.");
                return;
            }
            setLoaded((current) => mergeEntries(page.entries, current));
            setCursor(page.nextCursor);
        });
    }, [cursor]);

    useEffect(() => {
        const element = loadMoreRef.current;
        if (!element) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            // One automatic attempt per page. After a failure the button is still there.
            observer.disconnect();
            loadMore();
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, [loadMore]);

    const confirmDelete = async () => {
        const id = confirmingId;
        if (!id) return;
        setConfirmingId(null);
        setDeletedIds((current) => new Set(current).add(id));

        const result = await deleteGuestbookEntry(id).catch(() => ({
            ok: false as const,
            error: "Couldn't reach the server. Please try again.",
        }));
        if (result.ok) {
            toast.success("Entry deleted.");
            return;
        }
        toast.error(result.error);
        setDeletedIds((current) => new Set([...current].filter((deletedId) => deletedId !== id)));
    };

    if (entries.length === 0) {
        return <p className="text-grey-500 dark:text-grey-300">No entries yet. Be the first to sign.</p>;
    }

    return (
        <>
            <ul className="grid gap-6 sm:grid-cols-2">
                <AnimatePresence mode="popLayout">
                    {entries.map((entry) => (
                        <Card key={entry.id} entrances={entrances}>
                            <Entry
                                entry={entry}
                                onDelete={(button) => {
                                    setDeleteButton(button);
                                    setConfirmingId(entry.id);
                                }}
                            />
                        </Card>
                    ))}
                </AnimatePresence>
            </ul>

            {cursor && (
                <div ref={loadMoreRef} className="mt-10 flex justify-center">
                    <Button type="button" disabled={isLoading} onClick={loadMore}>
                        {isLoading ? "Loading…" : "Load more"}
                    </Button>
                </div>
            )}

            <DeleteDialog
                open={confirmingId !== null}
                openedFrom={deleteButton}
                onCancel={() => setConfirmingId(null)}
                onConfirm={confirmDelete}
            />
        </>
    );
}

/** Waits hidden until it is this card's turn to spring in. */
function Card({
    entrances,
    ref,
    children,
}: {
    entrances: EntranceQueue;
    /** AnimatePresence uses this to lift a deleted card out of the layout. */
    ref?: Ref<HTMLLIElement>;
    children: ReactNode;
}) {
    const [entered, setEntered] = useState(false);
    const content = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (content.current) return entrances.add(content.current, () => setEntered(true));
    }, [entrances]);

    return (
        <motion.li
            ref={ref}
            layout="position"
            variants={cardVariants}
            initial="hidden"
            animate={entered ? "visible" : "hidden"}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
            <div ref={content} className="h-full">
                {children}
            </div>
        </motion.li>
    );
}

function Entry({ entry, onDelete }: { entry: GuestbookEntry; onDelete: (button: Element) => void }) {
    const date = new Date(entry.createdAt * 1000);

    return (
        <article className="group/card flex h-full flex-col justify-between gap-4 rounded-xl border border-grey-200/60 p-6 transition-colors duration-300 hover:border-grey-300 dark:border-grey-800 dark:hover:border-grey-600">
            <p className="leading-relaxed break-words">{entry.message}</p>

            <div className="flex items-end justify-between gap-4">
                <div className="min-w-0 text-sm">
                    <p className="truncate font-medium">{entry.author}</p>
                    <time dateTime={date.toISOString()} className="text-grey-500 dark:text-grey-300">
                        {dateFormat.format(date)}
                    </time>
                    {entry.canDelete && (
                        <button
                            type="button"
                            onClick={(event) => onDelete(event.currentTarget)}
                            aria-label={`Delete the entry by ${entry.author}`}
                            className="mt-2 flex items-center gap-1 text-grey-500 transition-colors duration-300 hover:text-red-600 dark:text-grey-300 dark:hover:text-red-400"
                        >
                            <Trash2 size={14} aria-hidden />
                            Delete
                        </button>
                    )}
                </div>
                {entry.hasSignature && (
                    <Image
                        unoptimized
                        src={`/guestbook/signatures/${entry.id}`}
                        alt={`Signature of ${entry.author}`}
                        width={180}
                        height={64}
                        className="h-16 w-auto max-w-[60%] object-contain opacity-80 transition-opacity duration-300 select-none group-hover/card:opacity-100 motion-safe:group-hover/card:animate-sign dark:invert"
                    />
                )}
            </div>
        </article>
    );
}
