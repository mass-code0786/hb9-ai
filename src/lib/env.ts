import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().optional(),
  CALL_PROVIDER: z.enum(["mock", "twilio", "exotel"]).default("mock"),
  USE_REAL_AI: z.enum(["true", "false"]).default("false"),
  USE_REAL_CALLING: z.enum(["true", "false"]).default("false"),
  PAYMENT_PROVIDER: z.enum(["nowpayments"]).default("nowpayments"),
  NOWPAYMENTS_API_KEY: z.string().optional(),
  NOWPAYMENTS_IPN_SECRET: z.string().optional()
});

export function validateEnv() {
  return envSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL || "not-configured-for-build",
    JWT_SECRET: process.env.JWT_SECRET,
    CALL_PROVIDER: process.env.CALL_PROVIDER || "mock",
    USE_REAL_AI: process.env.USE_REAL_AI || "false",
    USE_REAL_CALLING: process.env.USE_REAL_CALLING || "false",
    PAYMENT_PROVIDER: process.env.PAYMENT_PROVIDER || "nowpayments",
    NOWPAYMENTS_API_KEY: process.env.NOWPAYMENTS_API_KEY,
    NOWPAYMENTS_IPN_SECRET: process.env.NOWPAYMENTS_IPN_SECRET
  });
}
