/**
 * Bots probe URLs like `/seasons\` (sent as `/seasons%5C`). Next's router
 * treats the backslash as part of a page name, fails to load a module that
 * does not exist, and answers 500 instead of 404 — which shows up as a
 * runtime error in Vercel and drowns out real ones during a live season.
 *
 * Returns the path with trailing backslashes stripped, or null when the path
 * has none (the common case, so the proxy can pass straight through).
 */
const TRAILING_BACKSLASH = /(?:%5C|\\)+$/i;

export function stripTrailingBackslash(pathname: string): string | null {
  if (!TRAILING_BACKSLASH.test(pathname)) return null;
  return pathname.replace(TRAILING_BACKSLASH, "") || "/";
}
