"use server";

import { cookies } from "next/headers";
import { auth, lucia } from "../auth";
import { redirect } from "next/navigation";

export async function logout(): Promise<void> {
    const { session } = await auth();

    if (!session) {
        redirect("/guestbook");
    }

    await lucia.invalidateSession(session.id);

    const sessionCookie = lucia.createBlankSessionCookie();
    const cookieStore = await cookies();
    cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    redirect("/");
}
