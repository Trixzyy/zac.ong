export const loginErrors = {
    expired: "That sign-in link expired. Please try again.",
    unverified: "Your account needs a verified email address before you can sign in.",
    email_in_use: "That email is already used with a different sign-in method. Please use the other option.",
    failed: "Sign-in didn't work. Please try again in a moment.",
    spotify: "Connecting Spotify didn't work. Please open /login/spotify to try again.",
} as const;

export type LoginError = keyof typeof loginErrors;

export function loginErrorMessage(error: string | string[] | undefined): string | null {
    return typeof error === "string" && Object.hasOwn(loginErrors, error) ? loginErrors[error as LoginError] : null;
}
