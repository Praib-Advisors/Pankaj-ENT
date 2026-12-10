// Secrets are not visible to `wrangler types`; declared here via interface merging.
// Set with `wrangler secret put NAME` (deployed) or .dev.vars (local). Never commit values.
interface CloudflareEnv {
  SESSION_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  /** Replies to patient emails go here (for example the hospital's reception mailbox). */
  EMAIL_REPLY_TO?: string;
  /** Public address used in email links; defaults to SITE_URL. */
  APP_BASE_URL?: string;
  /** Emails per UTC day allowed by the Resend plan (default 100, the free plan). */
  EMAIL_DAILY_LIMIT?: string;
  RECEPTION_EMAIL?: string;
  MSG91_AUTH_KEY?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  /** Development only: alternative Razorpay API address for the local mock gateway used by automated tests. Ignored elsewhere. */
  RAZORPAY_API_BASE?: string;
  AI_PROVIDER?: "anthropic" | "groq";
  AI_API_KEY?: string;
  AI_MODEL?: string;
  OTP_DEV_ECHO?: string;
  /** Google Places API (New) key, server-side only. Restrict it to "Places API (New)" in Google Cloud. */
  GOOGLE_PLACES_API_KEY?: string;
  /** Place ID of the hospital's Google Business Profile listing (not secret; may also be a wrangler var). */
  GOOGLE_PLACE_ID?: string;
}
