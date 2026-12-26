"use client";

import { type FormEvent, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/button";
import { Dialog, DialogActions, DialogBody, DialogTitle } from "@/components/dialog";
import { Field, Label } from "@/components/fieldset";
import { SignaturePad } from "@/components/signature-pad";
import { Textarea } from "@/components/textarea";
import { signGuestbook } from "@/lib/actions/guestbook";

export function SignDialog({ maxLength }: { maxLength: number }) {
    const [isOpen, setIsOpen] = useState(false);
    const [signature, setSignature] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isPending, startTransition] = useTransition();
    const [button, setButton] = useState<HTMLElement | null>(null);

    const open = () => {
        setSignature("");
        setError(null);
        setIsOpen(true);
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        formData.set("signature", signature);
        setError(null);

        startTransition(async () => {
            try {
                const result = await signGuestbook(formData);
                if (result.ok) {
                    setIsOpen(false);
                    toast.success("Thanks for signing!");
                } else {
                    setError(result.error);
                }
            } catch {
                setError("Couldn't reach the server. Please try again.");
            }
        });
    };

    return (
        <>
            <Button ref={setButton} type="button" onClick={open}>
                Sign guestbook
            </Button>
            <Dialog open={isOpen} onClose={setIsOpen} openedFrom={button}>
                <form onSubmit={handleSubmit}>
                    <DialogTitle>Sign my guestbook</DialogTitle>
                    <DialogBody className="space-y-4">
                        <Field>
                            <Label>Leave a message</Label>
                            <Textarea
                                name="message"
                                rows={3}
                                maxLength={maxLength}
                                required
                                invalid={error !== null}
                                aria-describedby={error ? "sign-error" : undefined}
                            />
                        </Field>
                        <div>
                            <p className="text-base/6 font-medium select-none text-grey-950 sm:text-sm/6 dark:text-white">
                                Sign here (optional)
                            </p>
                            <SignaturePad
                                aria-label="Signature drawing area"
                                className="mt-2 h-40 w-full rounded-lg border border-grey-950/10 bg-transparent shadow-sm dark:border-black/10 dark:bg-black/5 dark:shadow-none"
                                onChange={(value) => setSignature(value ?? "")}
                            />
                        </div>
                        {error && (
                            <p id="sign-error" role="alert" className="text-sm text-red-600 dark:text-red-400">
                                {error}
                            </p>
                        )}
                    </DialogBody>
                    <DialogActions>
                        <Button plain type="button" onClick={() => setIsOpen(false)}>
                            Cancel
                        </Button>
                        <Button disabled={isPending} type="submit">
                            {isPending ? "Signing…" : "Sign"}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>
        </>
    );
}
