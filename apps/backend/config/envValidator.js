const { z } = require('zod');

const envSchema = z.object({
  PORT: z.string().optional(),
  MONGODB_URI: z.string(),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters long for cryptographic security"),
  GOOGLE_CLIENT_ID: z.string().optional(),
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  KHALTI_SECRET_KEY: z.string({ required_error: "KHALTI_SECRET_KEY is required to verify payments securely" }),
  FONEPAY_SECRET_KEY: z.string({ required_error: "FONEPAY_SECRET_KEY is required to verify payments securely" })
});

function validateEnv() {
  const parsed = envSchema.safeParse(process.env);
  
  if (!parsed.success) {
    console.error("❌ Invalid environment variables:", parsed.error.format());
    process.exit(1);
  }
}

module.exports = validateEnv;
