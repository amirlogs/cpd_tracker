import { z } from "zod";

const envSchema = z.object({
  MONGO_URI: z.string().trim().min(1, "MONGO_URI is required"),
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

/**
 * Validates environment variables once and fails fast with a clear error message.
 * @returns {z.infer<typeof envSchema>}
 */
function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${details}`);
  }
  return parsed.data;
}

export const env = loadEnv();
