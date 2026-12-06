import { z } from "zod";

const envSchema = z.object({
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  ADMIN_PASSWORD: z.string().min(1, "ADMIN_PASSWORD is required"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long"),
  SYNC_TOKEN: z.string().min(1, "SYNC_TOKEN is required"),
  BOOTCAMP_NAME: z.string().min(1, "BOOTCAMP_NAME is required"),
  BOOTCAMP_TIMEZONE: z.string().default("UTC"),
  NEXT_PUBLIC_BOOTCAMP_NAME: z
    .string()
    .min(1, "NEXT_PUBLIC_BOOTCAMP_NAME is required"),
  NEXT_PUBLIC_ACCENT: z
    .string()
    .regex(
      /^#[0-9A-Fa-f]{6}$/,
      "NEXT_PUBLIC_ACCENT must be a 6-digit hex color (e.g. #1D4ED8)"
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
