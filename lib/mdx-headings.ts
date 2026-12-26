import type { Element, Root } from "hast";
import { toString } from "hast-util-to-string";
import { visit } from "unist-util-visit";

export interface Heading {
    id: string;
    text: string;
    depth: number;
}

const HEADING = /^h([1-6])$/;
const TOP_DEPTH = 2;
const TOC_MAX_DEPTH = 3;

const depthOf = (node: Element) => Number(HEADING.exec(node.tagName)?.[1] ?? 0);

/**
 * Moves the headings so that the highest one is an h2, directly below the page title, whatever level the
 * author started from. Collects them for the table of contents. Must run after rehype-slug.
 */
export function rehypeHeadings({ headings }: { headings: Heading[] }) {
    return (tree: Root) => {
        const nodes: Element[] = [];
        visit(tree, "element", (node) => {
            if (depthOf(node)) nodes.push(node);
        });

        const shift = TOP_DEPTH - Math.min(...nodes.map(depthOf));

        for (const node of nodes) {
            const depth = Math.min(6, depthOf(node) + shift);
            node.tagName = `h${depth}`;
            if (depth <= TOC_MAX_DEPTH) {
                headings.push({ id: String(node.properties.id), text: toString(node), depth });
            }
        }
    };
}
