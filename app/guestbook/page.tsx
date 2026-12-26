import { EntryList } from "@/components/guestbook/entry-list";
import { SignDialog } from "@/components/guestbook/sign-dialog";
import { Stagger, StaggerItem } from "@/components/motion";
import { SignInButtons } from "@/components/sign-in-buttons";
import { signOut } from "@/lib/actions/sign-out";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { hasSigned, listEntries } from "@/lib/guestbook/entries";
import { pageMetadata } from "@/lib/metadata";
import { MAX_MESSAGE_LENGTH } from "@/lib/guestbook/schema";

export const metadata = pageMetadata({ title: "Guestbook", description: "Leave your mark, share your thoughts." });

export const dynamic = "force-dynamic";

export default async function GuestbookPage() {
    const db = getDb();
    const user = await getCurrentUser();
    const [page, signed] = await Promise.all([listEntries(db, user), user ? hasSigned(db, user.id) : false]);

    const signedInAs = user && `Signed in as ${user.name || user.username}`;

    const actions = user ? (
        <div className="flex items-center justify-between gap-4">
            {signed ? <p className="min-w-0 truncate">{signedInAs}</p> : <SignDialog maxLength={MAX_MESSAGE_LENGTH} />}
            <form action={signOut} className="flex min-w-0 items-center gap-3">
                {!signed && <span className="truncate max-sm:sr-only">{signedInAs}</span>}
                <button
                    type="submit"
                    className="shrink-0 py-1.5 underline-offset-2 transition-colors duration-300 hover:text-grey-800 hover:underline dark:hover:text-grey-100"
                >
                    Sign out
                </button>
            </form>
        </div>
    ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <p>Sign in to leave a message</p>
            <SignInButtons />
        </div>
    );

    return (
        <Stagger>
            <StaggerItem className="mt-6 text-sm text-grey-500 dark:text-grey-300">{actions}</StaggerItem>
            {/* The entries come in one at a time by themselves. */}
            <div className="mt-10">
                <EntryList {...page} />
            </div>
        </Stagger>
    );
}
