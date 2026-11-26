// Secrets are not visible to `wrangler types`; declared here via interface merging.
// Set with `wrangler secret put NAME` (deployed) or .dev.vars (local). Never commit values.
interface CloudflareEnv {
  MONGODB_URI?: string;
  MONGODB_DB?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  SESSION_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  RECEPTION_EMAIL?: string;
  MSG91_AUTH_KEY?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  AI_PROVIDER?: "anthropic" | "groq";
  AI_API_KEY?: string;
  AI_MODEL?: string;
  OTP_DEV_ECHO?: string;
}
