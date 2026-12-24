import { headers } from "next/headers";
import { auth } from "@/lib/auth";

/**
 * Resolves the authenticated Better Auth user inside a Server Action
 * or throws `"Unauthorized"` when no valid session cookie exists.
 */
export async function requireUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user?.id) throw new Error("Unauthorized");
  return session.user;
}
