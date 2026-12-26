import { Button } from "@/components/button";
import { EntryList } from "@/components/guestbook/entry-list";
import { SignDialog } from "@/components/guestbook/sign-dialog";
import { Stagger } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { SignInButtons } from "@/components/sign-in-buttons";
import { SignOutIcon } from "@/components/ui/SignoutIcon";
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

    const actions = user ? (
        <div className="flex items-center gap-4">
            {!signed && <SignDialog maxLength={MAX_MESSAGE_LENGTH} />}
            <form action={signOut}>
                <Button plain type="submit">
                    <SignOutIcon />
                    Sign out
                </Button>
            </form>
        </div>
    ) : (
        <SignInButtons />
    );

    return (
        <Stagger>
            <PageHeader title="Guestbook" actions={actions}>
                Leave your mark, share your thoughts.
            </PageHeader>
            {/* The entries come in one at a time by themselves. */}
            <div className="mt-10">
                <EntryList {...page} />
            </div>
        </Stagger>
    );
}
