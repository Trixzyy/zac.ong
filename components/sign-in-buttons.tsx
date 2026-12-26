import { Button } from "@/components/button";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { GitHubIcon } from "@/components/ui/GitHubIcon";

export const SignInButtons = () => (
    <div className="flex flex-col gap-3 sm:shrink-0 sm:flex-row">
        <Button href="/login/discord" className="whitespace-nowrap">
            <DiscordIcon />
            Sign in with Discord
        </Button>
        <Button href="/login/github" className="whitespace-nowrap">
            <GitHubIcon />
            Sign in with GitHub
        </Button>
    </div>
);
