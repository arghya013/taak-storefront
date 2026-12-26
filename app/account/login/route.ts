import { cookies } from "next/headers";
import { ATTEMPT, ATTEMPT_SECONDS, cookieOptions, goTo, origin, startLogin } from "@/lib/login";

export async function GET(request: Request) {
  const { url, secure } = origin(request.headers);
  try {
    const start = await startLogin(`${url}/account/done`);
    if (!start) return goTo("/account");
    (await cookies()).set(ATTEMPT, start.cookie, cookieOptions(secure, ATTEMPT_SECONDS));
    return goTo(start.url);
  } catch (error) {
    console.error("Sign-in could not start:", error instanceof Error ? error.message : error);
    return goTo("/account?problem=away");
  }
}
