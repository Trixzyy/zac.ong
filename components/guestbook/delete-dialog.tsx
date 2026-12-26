"use client";

import { Button } from "@/components/button";
import { Dialog, DialogActions, DialogDescription, DialogTitle } from "@/components/dialog";

interface DeleteDialogProps {
    open: boolean;
    openedFrom: Element | null;
    onCancel: () => void;
    onConfirm: () => void;
}

export function DeleteDialog({ open, openedFrom, onCancel, onConfirm }: DeleteDialogProps) {
    return (
        <Dialog open={open} onClose={onCancel} openedFrom={openedFrom} size="sm">
            <DialogTitle>Delete this entry?</DialogTitle>
            <DialogDescription>It will be removed from the guestbook for good.</DialogDescription>
            <DialogActions>
                <Button plain type="button" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="button" onClick={onConfirm}>
                    Delete
                </Button>
            </DialogActions>
        </Dialog>
    );
}
