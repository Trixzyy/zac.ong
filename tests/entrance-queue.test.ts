import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createEntranceQueue } from "@/lib/guestbook/entrance-queue";

const card = (bottom: number) => ({ getBoundingClientRect: () => ({ bottom }) }) as Element;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("a second batch waits until the first has come in", () => {
    const queue = createEntranceQueue();
    const entered: string[] = [];
    const add = (name: string) => queue.add(card(100), () => entered.push(name));

    add("first 1");
    add("first 2");
    vi.advanceTimersByTime(150);
    add("second 1");
    expect(entered).toEqual(["first 1"]);
    vi.advanceTimersByTime(150);
    expect(entered).toEqual(["first 1", "first 2"]);
    vi.advanceTimersByTime(150);
    expect(entered).toEqual(["first 1", "first 2", "second 1"]);
});

test("cards already scrolled past don't hold up the ones on screen", () => {
    const queue = createEntranceQueue();
    const entered: number[] = [];
    [-300, -100, 100, 300].forEach((bottom) => queue.add(card(bottom), () => entered.push(bottom)));

    vi.advanceTimersByTime(150);
    expect(entered).toEqual([-300, -100, 100]);
});

test("a removed card never enters", () => {
    const queue = createEntranceQueue();
    const enter = vi.fn();
    queue.add(card(100), enter)();
    vi.advanceTimersByTime(1000);
    expect(enter).not.toHaveBeenCalled();
});
