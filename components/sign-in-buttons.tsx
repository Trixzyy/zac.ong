import { Button } from "@/components/button";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { GitHubIcon } from "@/components/ui/GitHubIcon";

export const SignInButtons = () => (
    <div className="flex gap-3 max-sm:*:grow">
        <Button href="/login/discord">
            <DiscordIcon />
            <span className="sr-only">Sign in with </span>Discord
        </Button>
        <Button href="/login/github">
            <GitHubIcon />
            <span className="sr-only">Sign in with </span>GitHub
        </Button>
    </div>
);
