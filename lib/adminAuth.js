import crypto from "crypto";
import { cookies } from "next/headers";

// One shared password for the blog editor, set as BLOG_ADMIN_PASSWORD in Vercel.
//
// This is deliberately small. The site has one person who writes posts, so a full user
// system would be more to look after than the thing it protects. Signing in sets a
// cookie that's signed with the server's secret, so it can't be forged, can't be read by
// scripts on the page (httpOnly) and isn't sent from other sites (sameSite strict). That
// last part is also what stops another website from making your browser post for you.

const COOKIE = "mcon_admin";
const DAYS = 30;

const password = () => process.env.BLOG_ADMIN_PASSWORD || "";
const secret = () => process.env.BLOG_SESSION_SECRET || password();

// An eight-character minimum, so the editor can't be switched on with something trivial.
export const adminConfigured = () => password().length >= 8;

const sign = (value) => crypto.createHmac("sha256", secret()).update(value).digest("hex");

export function passwordOk(input) {
  if (!adminConfigured()) return false;
  // Hashed first so the comparison is constant-length and constant-time.
  const a = crypto.createHash("sha256").update(String(input || "")).digest();
  const b = crypto.createHash("sha256").update(password()).digest();
  return crypto.timingSafeEqual(a, b);
}

export function isAdmin() {
  if (!adminConfigured()) return false;
  const token = cookies().get(COOKIE)?.value;
  if (!token) return false;
  const [expires, sig] = token.split(".");
  if (!expires || !sig) return false;
  const want = sign(expires);
  if (sig.length !== want.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return false;
  return Number(expires) > Date.now();
}

export function startSession() {
  const expires = String(Date.now() + DAYS * 24 * 60 * 60 * 1000);
  cookies().set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DAYS * 24 * 60 * 60,
  });
}

export function endSession() {
  cookies().set(COOKIE, "", { path: "/", maxAge: 0 });
}
