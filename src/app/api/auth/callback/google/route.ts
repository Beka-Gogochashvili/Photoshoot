import { auth } from "@/lib/auth";

/** Google sends people back here. Only this Better Auth endpoint is public; everything else goes through Server Actions. */
export const GET = (request: Request) => auth.handler(request);
