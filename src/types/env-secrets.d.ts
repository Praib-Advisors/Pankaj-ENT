// Secrets are not visible to `wrangler types`; declared here via interface merging.
// Set with `wrangler secret put NAME` (deployed) or .dev.vars (local). Never commit values.
interface CloudflareEnv {
  SESSION_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  RECEPTION_EMAIL?: string;
  MSG91_AUTH_KEY?: string;
  MSG91_SENDER_ID?: string;
  MSG91_OTP_TEMPLATE_ID?: string;
  MSG91_APPOINTMENT_TEMPLATE_ID?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  AI_PROVIDER?: "anthropic";
  AI_API_KEY?: string;
  AI_MODEL?: string;
  OTP_DEV_ECHO?: string;
}
