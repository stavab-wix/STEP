// Local auth: email + PIN with a signed session cookie. Uses Web Crypto only, so it also runs on
// Workers. On the Wix deploy, Wix Members replaces the PIN (PLAN.md 14.1, 16.1).
import { env } from './env';

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const secret = () => {
  const s = env('SESSION_SECRET');
  if (s.length < 16) throw new Error('SESSION_SECRET is missing or too short. Set it in .env');
  return s;
};

export function randomId() { return crypto.randomUUID(); }
export function randomSalt() { return hex(crypto.getRandomValues(new Uint8Array(16)).buffer); }

export async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100_000 }, key, 256));
}
async function hmac(data: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret()), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
export const pinMatches = async (pin: string, salt: string, expected: string) => safeEqual(await hashPin(pin, salt), expected);
export const secretMatches = (given: string, expected: string) => expected.length > 0 && safeEqual(given, expected);

const DAYS_30 = 30 * 86400;
export async function makeToken(subject: string, role: 'student' | 'mentor') {
  const exp = Math.floor(Date.now() / 1000) + DAYS_30;
  const body = `${role}.${subject}.${exp}`;
  return `${body}.${await hmac(body)}`;
}
export async function readToken(token: string | undefined, role: 'student' | 'mentor'): Promise<string | null> {
  if (!token) return null;
  const i = token.lastIndexOf('.');
  if (i < 0) return null;
  const body = token.slice(0, i), sig = token.slice(i + 1);
  if (!safeEqual(sig, await hmac(body))) return null;
  const [r, subject, exp] = body.split('.');
  if (r !== role || !subject || Number(exp) < Date.now() / 1000) return null;
  return subject;
}
export const COOKIE = { student: 'step_sid', mentor: 'step_mid' } as const;
export function cookieOpts(url: URL) {
  return { httpOnly: true, sameSite: 'lax' as const, path: '/', secure: url.protocol === 'https:', maxAge: DAYS_30 };
}
