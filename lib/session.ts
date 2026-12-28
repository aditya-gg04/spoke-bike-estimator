import { createHmac, timingSafeEqual } from "node:crypto";
export const cookieName = "spoke";
export const lifetime = 60 * 60;

export function settings() {
  const {
    DEMO_USERNAME: username,
    DEMO_PASSWORD: password,
    SESSION_SECRET: secret,
  } = process.env;
  if (!username || !password || !secret) throw Error("Missing demo settings");
  return { username, password, secret };
}
function sign(secret: string, body: string) {
  return createHmac("sha256", secret).update(body).digest("hex");
}
export function issue(secret: string, expires = Date.now() + lifetime * 1000) {
  const body = expires + "." + crypto.randomUUID();
  return body + "." + sign(secret, body);
}
export function sessionScope(token?: string) {
  const { secret } = settings();
  if (!token) return;
  const [expires, scope, signature, ...extra] = token.split(".");
  if (
    extra.length ||
    !scope ||
    !signature ||
    !Number.isSafeInteger(Number(expires)) ||
    Number(expires) <= Date.now()
  )
    return;
  const expected = Buffer.from(sign(secret, expires + "." + scope));
  const actual = Buffer.from(signature);
  if (actual.length === expected.length && timingSafeEqual(actual, expected))
    return scope;
}
export function valid(token?: string) {
  return Boolean(sessionScope(token));
}
