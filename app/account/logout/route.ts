import { cookies } from "next/headers";
import { SESSION, goTo, logoutUrl, origin, readSession } from "@/lib/login";

export async function POST(request: Request) {
  const { url } = origin(request.headers);
  const from = request.headers.get("origin");
  if (from && from !== url) return new Response("Refused", { status: 403 });
  const jar = await cookies();
  const session = readSession(jar.get(SESSION)?.value);
  jar.delete(SESSION);
  return goTo(await logoutUrl(session, `${url}/`));
}
