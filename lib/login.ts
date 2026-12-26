import { createHash, createHmac, createPublicKey, randomBytes, timingSafeEqual, verify } from "node:crypto";

/**
 * Customer sign-in with a login server such as Keycloak. The shop never sees a password.
 * It is off until LOGIN_ISSUER and LOGIN_CLIENT_ID are set. See docs/login.md.
 */
export type Customer = { id: string; name: string; email: string };
type Session = Customer & { idToken: string };
type Attempt = { state: string; nonce: string; verifier: string };
type Server = { issuer: string; authorization_endpoint: string; token_endpoint: string; jwks_uri: string; end_session_endpoint?: string };

export const SESSION = "login_session";
export const ATTEMPT = "login_attempt";
export const SESSION_SECONDS = 7 * 24 * 3600;
export const ATTEMPT_SECONDS = 600;

export function loginConfig() {
  const issuer = process.env.LOGIN_ISSUER?.trim().replace(/\/$/, "");
  const clientId = process.env.LOGIN_CLIENT_ID?.trim();
  if (!issuer || !clientId) return null;
  const { protocol, hostname } = new URL(issuer);
  if (protocol !== "https:" && hostname !== "localhost") throw new Error("LOGIN_ISSUER must start with https://");
  // A shop in a container reaches a login server on the same computer under another address than the browser does.
  return { issuer, clientId, inside: process.env.LOGIN_INTERNAL_URL?.trim().replace(/\/$/, "") || issuer };
}

const random = () => randomBytes(32).toString("base64url");
const keep = globalThis as typeof globalThis & { loginSecret?: string };

/** Without SESSION_SECRET everyone is signed out when the shop restarts. */
function secret() {
  const set = process.env.SESSION_SECRET?.trim();
  if (set && set.length < 32) throw new Error("SESSION_SECRET needs at least 32 characters");
  return set || (keep.loginSecret ??= random());
}

const sign = (text: string) => createHmac("sha256", secret()).update(text).digest();

/** A signed value for a cookie. The kind is signed too, so one cookie cannot be used as the other. */
export function seal(kind: string, value: object, seconds: number, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ value, until: now + seconds * 1000 })).toString("base64url");
  return `${body}.${sign(`${kind}.${body}`).toString("base64url")}`;
}

export function unseal<T>(kind: string, sealed: string | undefined, now = Date.now()): T | null {
  const [body, mark, more] = (sealed ?? "").split(".");
  if (!body || !mark || more !== undefined) return null;
  const given = Buffer.from(mark, "base64url"), real = sign(`${kind}.${body}`);
  if (given.length !== real.length || !timingSafeEqual(given, real)) return null;
  const { value, until } = JSON.parse(Buffer.from(body, "base64url").toString());
  return until > now ? value : null;
}

export const readSession = (cookie: string | undefined) => unseal<Session>(SESSION, cookie);

async function ask<T>(url: string, init?: RequestInit): Promise<T> {
  const answer = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(8000) });
  if (!answer.ok) throw new Error(`The login server answered ${answer.status}`);
  return answer.json();
}

async function server(config: NonNullable<ReturnType<typeof loginConfig>>) {
  const found = await ask<Server>(`${config.inside}/.well-known/openid-configuration`);
  if (found.issuer !== config.issuer) throw new Error("The login server is not the one in LOGIN_ISSUER");
  return found;
}

/** Where to send the browser, and what to remember until it comes back. */
export async function startLogin(returnTo: string) {
  const config = loginConfig();
  if (!config) return null;
  const { authorization_endpoint } = await server(config);
  const attempt: Attempt = { state: random(), nonce: random(), verifier: random() };
  const url = new URL(authorization_endpoint);
  url.search = new URLSearchParams({
    response_type: "code", scope: "openid profile email", client_id: config.clientId, redirect_uri: returnTo,
    state: attempt.state, nonce: attempt.nonce, code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(attempt.verifier).digest("base64url"),
  }).toString();
  return { url: url.toString(), cookie: seal(ATTEMPT, attempt, ATTEMPT_SECONDS) };
}

/** Checks the signature and every claim. Anything unexpected throws. */
export function checkToken(token: string, keys: (JsonWebKey & { kid?: string })[], expect: { issuer: string; clientId: string; nonce: string }, now = Date.now()): Customer {
  const [head, body, mark, more] = token.split(".");
  if (!head || !body || !mark || more !== undefined) throw new Error("Not a token");
  const { alg, kid } = JSON.parse(Buffer.from(head, "base64url").toString());
  const key = keys.find((k) => k.kid === kid && k.kty === "RSA");
  if (alg !== "RS256" || !kid || !key) throw new Error("Unknown signing key");
  if (!verify("RSA-SHA256", Buffer.from(`${head}.${body}`), createPublicKey({ key, format: "jwk" }), Buffer.from(mark, "base64url"))) throw new Error("Wrong signature");
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  if (claims.iss !== expect.issuer) throw new Error("Wrong issuer");
  if (claims.aud !== expect.clientId) throw new Error("Meant for another app");
  if (claims.nonce !== expect.nonce) throw new Error("Not from this sign-in");
  if (!(claims.exp * 1000 > now)) throw new Error("Too old");
  if (typeof claims.sub !== "string" || !claims.sub) throw new Error("No customer in the token");
  return { id: claims.sub, name: String(claims.given_name || claims.name || ""), email: String(claims.email ?? "") };
}

/** Turns the code from the login server into a session cookie. */
export async function finishLogin(query: URLSearchParams, attemptCookie: string | undefined, returnTo: string) {
  const config = loginConfig();
  const attempt = unseal<Attempt>(ATTEMPT, attemptCookie);
  const code = query.get("code");
  if (!config || !attempt || !code || query.get("state") !== attempt.state) throw new Error("This sign-in was not started here or took too long");
  const { token_endpoint, jwks_uri } = await server(config);
  const { id_token } = await ask<{ id_token: string }>(token_endpoint, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "authorization_code", client_id: config.clientId, code, redirect_uri: returnTo, code_verifier: attempt.verifier }),
  });
  const { keys } = await ask<{ keys: (JsonWebKey & { kid?: string })[] }>(jwks_uri);
  const customer = checkToken(id_token, keys, { ...config, nonce: attempt.nonce });
  return seal(SESSION, { ...customer, idToken: id_token } satisfies Session, SESSION_SECONDS);
}

/** The login server keeps its own session, so signing out has to end that one too. */
export async function logoutUrl(session: Session | null, home: string) {
  const config = loginConfig();
  if (!config || !session) return "/";
  try {
    const { end_session_endpoint } = await server(config);
    if (!end_session_endpoint) return "/";
    return `${end_session_endpoint}?${new URLSearchParams({ client_id: config.clientId, id_token_hint: session.idToken, post_logout_redirect_uri: home })}`;
  } catch {
    return "/";
  }
}

/** The address the browser uses. The login server only accepts addresses on its own list. */
export function origin(headers: Headers) {
  const secure = headers.get("x-forwarded-proto")?.split(",")[0].trim() === "https";
  return { secure, url: `${secure ? "https" : "http"}://${headers.get("x-forwarded-host") ?? headers.get("host")}` };
}

export const cookieOptions = (secure: boolean, maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure, path: "/", maxAge });
export const goTo = (url: string) => new Response(null, { status: 303, headers: { Location: url, "Cache-Control": "no-store" } });
