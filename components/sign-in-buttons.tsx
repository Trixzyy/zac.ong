import { Button } from "@/components/button";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { GitHubIcon } from "@/components/ui/GitHubIcon";

/** Phones only have room for the names, so a page that needs more context there adds its own line. */
export const SignInButtons = () => (
    <div className="flex gap-3 max-sm:*:grow">
        <Button href="/login/discord">
            <DiscordIcon />
            <span>
                <span className="max-sm:sr-only">Sign in with </span>
                Discord
            </span>
        </Button>
        <Button href="/login/github">
            <GitHubIcon />
            <span>
                <span className="max-sm:sr-only">Sign in with </span>
                GitHub
            </span>
        </Button>
    </div>
);
