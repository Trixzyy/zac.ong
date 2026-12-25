import { MotionDiv } from "@/components/motion";
import { format } from "date-fns";
import Link from "next/link";

import { getThoughts } from "@/lib/content";

const variant = {
    hidden: { opacity: 0, y: -5 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

export default function ThoughtsPage() {
    return (
        <MotionDiv initial="hidden" animate="visible" variants={variant} className="space-y-4">
            {getThoughts().map((thought) => (
                    <article key={thought.slug} className="">
                        <Link href={`/thoughts/${thought.slug}`} className="flex gap-8 items-center">
                            <span className="text-base">{format(thought.date, "yyyy-MM-dd")}</span>

                            <h2 className="t hover:underline decoration-grey-100 hover:decoration-1 mb-1">
                                {thought.title}
                            </h2>
                        </Link>
                    </article>
                ))}
        </MotionDiv>
    );
}
