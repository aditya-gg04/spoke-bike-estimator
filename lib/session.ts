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
export function issue(secret: string, expires = Date.now() + lifetime * 1000) {
  const signature = createHmac("sha256", secret)
    .update(String(expires))
    .digest("hex");
  return expires + "." + signature;
}
export function valid(token?: string) {
  const { secret } = settings();
  if (!token) return false;
  const expires = Number(token.split(".")[0]);
  if (!Number.isSafeInteger(expires) || expires <= Date.now()) return false;
  const expected = Buffer.from(issue(secret, expires));
  const actual = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
