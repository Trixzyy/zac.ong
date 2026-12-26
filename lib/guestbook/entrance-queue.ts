const STEP_MS = 150;

interface Waiting {
    element: Element;
    enter: () => void;
}

export type EntranceQueue = ReturnType<typeof createEntranceQueue>;

/**
 * Brings guestbook cards in one at a time, in the order they were added, however fast more are loaded.
 * Cards already scrolled past don't hold up the ones on screen.
 */
export function createEntranceQueue() {
    const waiting: Waiting[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;

    const next = () => {
        timer = undefined;
        while (waiting.length > 0) {
            const { element, enter } = waiting.shift()!;
            enter();
            if (element.getBoundingClientRect().bottom > 0) break;
        }
        if (waiting.length > 0) timer = setTimeout(next, STEP_MS);
    };

    return {
        /** Returns a function that takes the card out of the queue again. */
        add(element: Element, enter: () => void) {
            const card = { element, enter };
            waiting.push(card);
            timer ??= setTimeout(next, STEP_MS);

            return () => {
                const index = waiting.indexOf(card);
                if (index !== -1) waiting.splice(index, 1);
            };
        },
    };
}
