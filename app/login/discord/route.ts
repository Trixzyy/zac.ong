import { beginSignIn } from "@/lib/auth/oauth";

export const GET = () => beginSignIn("discord");
