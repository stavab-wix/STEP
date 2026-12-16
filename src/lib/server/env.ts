// Server-side configuration. Values come from .env in local development and from Wix environment
// variables (`wix env set`) on the deploy. Read at runtime only, so no value is baked into the build.
import { getSecret } from 'astro:env/server';

export function env(name: string, fallback = ''): string {
  let v: string | undefined;
  try { v = getSecret(name); } catch { /* not available outside the Astro runtime */ }
  if (v == null && typeof process !== 'undefined') v = process.env?.[name];
  return v == null || v === '' ? fallback : String(v);
}
export const simSpeed = () => Math.max(0.1, Number(env('SIM_SPEED', '1')) || 1);
