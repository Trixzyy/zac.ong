import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Page() {
    const { user } = await auth();

    if (user) {
        return redirect("/");
    }
    return (
        <>
            <h1>Sign in</h1>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a route handler that must not be prefetched */}
            <a href="/login/github">Sign in with GitHub</a>
        </>
    );
}
