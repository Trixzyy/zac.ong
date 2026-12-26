import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Button } from "@/components/button";
import { Stagger, StaggerItem } from "@/components/motion";
import { PageHeader } from "@/components/page-header";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { loginErrorMessage } from "@/lib/auth/login-errors";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

interface LoginPageProps {
    searchParams: Promise<{ error?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
    const error = loginErrorMessage((await searchParams).error);
    if (!error && (await getCurrentUser())) redirect("/guestbook");

    return (
        <Stagger>
            <PageHeader title="Sign in">Sign in to leave a message in the guestbook.</PageHeader>
            <StaggerItem className="mt-10 space-y-5">
                {error && (
                    <p role="alert" className="text-red-600 dark:text-red-400">
                        {error}
                    </p>
                )}
                <div className="flex flex-wrap gap-4">
                    <Button href="/login/discord">
                        <DiscordIcon />
                        Sign in with Discord
                    </Button>
                    <Button href="/login/github">Sign in with GitHub</Button>
                </div>
            </StaggerItem>
        </Stagger>
    );
}
