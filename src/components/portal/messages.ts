// Bilingual text for the error codes returned by the patient account endpoints.
type Lang = "en" | "hi";
const M: Record<string, [string, string]> = {
  invalid_credentials: ["The details you entered do not match an account.", "दी गई जानकारी किसी अकाउंट से मेल नहीं खाती।"],
  account_exists: ["An account could not be created with these details. If you already have one, log in or reset your password.", "इस जानकारी से अकाउंट नहीं बन सका। अगर अकाउंट पहले से है, तो लॉगिन करें या पासवर्ड रीसेट करें।"],
  rate_limited: ["Too many attempts. Please wait a few minutes and try again.", "बहुत ज़्यादा कोशिशें। कुछ मिनट बाद दोबारा कोशिश करें।"],
  wrong_password: ["Your current password is not correct.", "आपका मौजूदा पासवर्ड सही नहीं है।"],
  invalid_link: ["This link is invalid or has expired. Please request a new one.", "यह लिंक अमान्य है या इसकी समय-सीमा समाप्त हो गई है। नया लिंक माँगें।"],
  identifier_taken: ["That email or mobile number already belongs to another account.", "यह ईमेल या मोबाइल नंबर किसी अन्य अकाउंट में है।"],
  captcha_failed: ["Spam check failed. Please retry.", "स्पैम जाँच विफल। दोबारा कोशिश करें।"],
  auth_required: ["Please log in to continue.", "आगे बढ़ने के लिए लॉगिन करें।"],
  network: ["Network problem. Please try again.", "नेटवर्क समस्या। दोबारा कोशिश करें।"],
};
const WEAK_HI: Record<string, string> = {
  "Use at least 8 characters.": "कम से कम 8 अक्षर रखें।",
  "Use at least one letter and one number.": "कम से कम एक अक्षर और एक अंक रखें।",
  "This password is too common.": "यह पासवर्ड बहुत आम है।",
  "Do not use your mobile number or email in the password.": "पासवर्ड में अपना मोबाइल नंबर या ईमेल न रखें।",
};
export function errorText(lang: Lang, code: string, fallback?: string): string {
  if (code === "weak_password" && fallback) return lang === "hi" ? WEAK_HI[fallback] ?? fallback : fallback;
  return M[code]?.[lang === "hi" ? 1 : 0] ?? (lang === "hi" ? "कुछ गलत हुआ। कृपया दोबारा कोशिश करें या अस्पताल को कॉल करें।" : fallback ?? "Something went wrong. Please try again or call the hospital.");
}
