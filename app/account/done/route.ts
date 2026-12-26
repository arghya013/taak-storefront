import { cookies } from "next/headers";
import { ATTEMPT, SESSION, SESSION_SECONDS, cookieOptions, finishLogin, goTo, loginConfig, origin } from "@/lib/login";

export async function GET(request: Request) {
  if (!loginConfig()) return goTo("/account");
  const { url, secure } = origin(request.headers);
  const jar = await cookies();
  const attempt = jar.get(ATTEMPT)?.value;
  jar.delete(ATTEMPT);
  try {
    jar.set(SESSION, await finishLogin(new URL(request.url).searchParams, attempt, `${url}/account/done`), cookieOptions(secure, SESSION_SECONDS));
    return goTo("/account");
  } catch (error) {
    console.error("Sign-in failed:", error instanceof Error ? error.message : error);
    return goTo("/account?problem=failed");
  }
}
