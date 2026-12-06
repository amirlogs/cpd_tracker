import { z } from "zod";

const envSchema = z.object({
  MONGO_URI: z.string().trim().min(1, "MONGO_URI (or MONGODB_URI) is required"),
  ADMIN_PASSWORD: z.string().min(1, "ADMIN_PASSWORD is required"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long"),
  SYNC_TOKEN: z.string().min(1, "SYNC_TOKEN is required"),
  BOOTCAMP_NAME: z.string().trim().min(1, "BOOTCAMP_NAME is required"),
  BOOTCAMP_TZ: z.string().trim().default("UTC"),
  NEXT_PUBLIC_BOOTCAMP_NAME: z
    .string()
    .trim()
    .min(1, "NEXT_PUBLIC_BOOTCAMP_NAME is required"),
  NEXT_PUBLIC_BRAND_COLOR: z
    .string()
    .trim()
    .regex(
      /^#[0-9A-Fa-f]{6}$/,
      "NEXT_PUBLIC_BRAND_COLOR must be a 6-digit hex color (e.g. #0F766E)"
    ),
});

let cachedEnv = null;

/**
 * Validates environment variables on first runtime access and fails fast
 * with a clear error message. Lazy evaluation prevents `next build` from
 * crashing when collecting static routes like `/_not-found`.
 * @returns {z.infer<typeof envSchema>}
 */
export function getEnv() {
  if (cachedEnv) {
    return cachedEnv;
  }

  const rawUri = (process.env.MONGO_URI || process.env.MONGODB_URI || "")
    .trim()
    .replace(/^["']|["']$/g, "");

  const raw = {
    ...process.env,
    MONGO_URI: rawUri,
  };

  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${details}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export const env = new Proxy(
  {},
  {
    get(_target, prop) {
      return getEnv()[prop];
    },
  }
);
