import { z } from "zod/v4";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  NEXTAUTH_SECRET: z.string().min(1),
  NEXTAUTH_URL: z.url().optional(),
  INVITE_SECRET: z.string().min(32), // SEC-003: minimum 32 chars
  RESEND_API_KEY: z.string().startsWith("re_"),
  STRIPE_SECRET_KEY: z.string().startsWith("sk_"),
  STRIPE_WEBHOOK_SECRET: z.string().startsWith("whsec_"),
  STRIPE_INDIE_PRICE_ID: z.string().startsWith("price_"),
  STRIPE_PRO_PRICE_ID: z.string().startsWith("price_"),
  NEXT_PUBLIC_APP_URL: z.url(),
});

function validateEnv(): z.infer<typeof envSchema> {
  // SEC-003: allow skipping validation during build/test
  if (process.env.SKIP_ENV_VALIDATION) {
    return process.env as unknown as z.infer<typeof envSchema>;
  }
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Missing or invalid environment variables:\n${formatted}`);
  }
  return parsed.data;
}

export const env = validateEnv();
