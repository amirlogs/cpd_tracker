import { cookies } from "next/headers";

export const IDENTITY_COOKIE_NAME = "me";
export const IDENTITY_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

/**
 * Reads the non-sensitive `"me"` student ID cookie on the server so
 * Server Components can highlight the chosen student on first paint.
 * Never use this for authorization.
 * @returns {Promise<string | null>}
 */
export async function getSelectedStudentId() {
  const cookieStore = await cookies();
  const val = cookieStore.get(IDENTITY_COOKIE_NAME)?.value;
  if (!val || !/^[0-9a-fA-F]{24}$/.test(val)) {
    return null;
  }
  return val;
}
