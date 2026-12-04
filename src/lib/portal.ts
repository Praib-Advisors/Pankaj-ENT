// Client-safe patient portal helpers.
export interface PublicAccount {
  fullName: string; email: string | null; phone: string | null; emailVerified: boolean; phoneVerified: boolean; pendingEmail: string | null; pendingPhone: string | null;
  hasPassword: boolean; age: number | null; gender: "female" | "male" | "other" | null; language: "en" | "hi"; notifyEmail: boolean; notifyWhatsapp: boolean;
}
export function publicAccount(a: { full_name: string; email: string | null; phone: string | null; email_verified_at: string | null; phone_verified_at: string | null; pending_email: string | null; pending_phone: string | null; has_password: number; age: number | null; gender: "female" | "male" | "other" | null; preferred_language: "en" | "hi"; notify_email: number; notify_whatsapp: number }): PublicAccount {
  return { fullName: a.full_name, email: a.email, phone: a.phone, emailVerified: Boolean(a.email_verified_at), phoneVerified: Boolean(a.phone_verified_at), pendingEmail: a.pending_email, pendingPhone: a.pending_phone, hasPassword: Boolean(a.has_password), age: a.age, gender: a.gender, language: a.preferred_language, notifyEmail: a.notify_email === 1, notifyWhatsapp: a.notify_whatsapp === 1 };
}
/** Only same-site paths are followed after login (never another website). */
export const safeNext = (next: string | null | undefined, fallback: string) => (next && /^\/(?![/\\])[\w\-./?=&%]*$/.test(next) ? next : fallback);
export const localMobile = (phone: string | null) => (phone ? phone.replace(/^\+91/, "") : "");
export const prettyMobile = (phone: string | null) => (phone ? phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2") : "—");
