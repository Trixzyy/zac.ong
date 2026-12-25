import { completeSignIn } from "@/lib/auth/oauth";

export const GET = (request: Request) => completeSignIn("github", request);
