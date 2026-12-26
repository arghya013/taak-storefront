import { generateKeyPairSync, sign } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ATTEMPT, SESSION, checkToken, finishLogin, loginConfig, logoutUrl, origin, readSession, seal, startLogin, unseal } from "../lib/login";

const issuer = "https://login.example/realms/shop";
const expected = { issuer, clientId: "shop", nonce: "n1" };
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const keys = [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }];
const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function token(change: object = {}, head: object = {}) {
  const text = `${part({ alg: "RS256", kid: "k1", ...head })}.${part({ iss: issuer, aud: "shop", nonce: "n1", exp: Date.now() / 1000 + 60, sub: "c1", given_name: "Asha", email: "a@example.com", ...change })}`;
  return `${text}.${sign("RSA-SHA256", Buffer.from(text), privateKey).toString("base64url")}`;
}

beforeEach(() => { vi.stubEnv("LOGIN_ISSUER", issuer); vi.stubEnv("LOGIN_CLIENT_ID", "shop"); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("sign-in is off without settings and refuses an unsafe address", async () => {
  vi.stubEnv("LOGIN_ISSUER", "http://login.example/realms/shop");
  expect(() => loginConfig()).toThrow("https");
  vi.stubEnv("LOGIN_ISSUER", "");
  expect(loginConfig()).toBeNull();
  expect(await startLogin("http://localhost/account/done")).toBeNull();
});

test("a genuine token gives the customer", () => {
  expect(checkToken(token(), keys, expected)).toEqual({ id: "c1", name: "Asha", email: "a@example.com" });
});

test("every wrong token is refused", () => {
  for (const wrong of [{ iss: "https://evil.example" }, { aud: "other" }, { nonce: "n2" }, { exp: 1 }, { exp: undefined }, { sub: "" }]) {
    expect(() => checkToken(token(wrong), keys, expected)).toThrow();
  }
  expect(() => checkToken(token({}, { alg: "none" }), keys, expected)).toThrow("signing key");
  expect(() => checkToken(token({}, { kid: "k2" }), keys, expected)).toThrow("signing key");
  const [head, , mark] = token().split(".");
  expect(() => checkToken(`${head}.${part({ iss: issuer, aud: "shop", nonce: "n1", exp: 9e9, sub: "someone else" })}.${mark}`, keys, expected)).toThrow("signature");
});

test("a cookie that was changed, is too old or is of another kind counts for nothing", () => {
  const good = seal(SESSION, { id: "c1" }, 60);
  expect(readSession(good)).toEqual({ id: "c1" });
  expect(readSession(`${part({ value: { id: "c2" }, until: 9e15 })}.${good.split(".")[1]}`)).toBeNull();
  expect(unseal(SESSION, good, Date.now() + 61_000)).toBeNull();
  expect(unseal(ATTEMPT, good)).toBeNull();
  for (const bad of [undefined, "", "a", "a.b", `${good}.x`]) expect(readSession(bad)).toBeNull();
});

test("the whole sign-in works once and only in the browser that started it", async () => {
  let nonce = "";
  const asked: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    asked.push(String(init?.body ?? ""));
    if (url.endsWith("openid-configuration")) return Response.json({ issuer, authorization_endpoint: `${issuer}/auth`, token_endpoint: `${issuer}/token`, jwks_uri: `${issuer}/keys`, end_session_endpoint: `${issuer}/logout` });
    return Response.json(url.endsWith("/keys") ? { keys } : { id_token: token({ nonce }) });
  }));
  const back = "http://localhost:3000/account/done";
  const start = (await startLogin(back))!;
  const query = new URL(start.url).searchParams;
  nonce = query.get("nonce")!;
  expect(query.get("redirect_uri")).toBe(back);
  expect(query.get("code_challenge_method")).toBe("S256");
  const answer = new URLSearchParams({ code: "abc", state: query.get("state")! });
  const session = readSession(await finishLogin(answer, start.cookie, back));
  expect(session).toMatchObject({ id: "c1", name: "Asha" });
  expect(asked.join()).toContain("code_verifier=");
  expect(await logoutUrl(session, "http://localhost:3000/")).toContain(`${issuer}/logout?client_id=shop&id_token_hint=`);
  expect(await logoutUrl(null, "http://localhost:3000/")).toBe("/");
  await expect(finishLogin(answer, undefined, back)).rejects.toThrow("not started here");
  await expect(finishLogin(new URLSearchParams({ code: "abc", state: "other" }), start.cookie, back)).rejects.toThrow("not started here");
});

test("the return address is the one in the browser", () => {
  expect(origin(new Headers({ host: "localhost:3000" }))).toEqual({ secure: false, url: "http://localhost:3000" });
  expect(origin(new Headers({ host: "10.0.0.1", "x-forwarded-host": "shop.example", "x-forwarded-proto": "https" }))).toEqual({ secure: true, url: "https://shop.example" });
});
