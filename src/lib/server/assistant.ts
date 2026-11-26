// Hospital information assistant. Default: offline retrieval over published FAQs + verified settings (no AI provider, no cost).
// Optional LLM mode (flag assistant_llm + AI_API_KEY) is grounded on the same retrieved snippets; personal identifiers are
// stripped before any external call, and chat text is never stored.
import type { Db } from "./db";
import type { SiteSettings } from "./settings";

export interface AssistantReply { answer: string; kind: "faq" | "intent" | "safety" | "emergency" | "fallback" | "llm"; links: { label: string; href: string }[] }

const EMERGENCY = /(can'?t breathe|cannot breathe|breathing difficult|not breathing|choking|unconscious|heavy bleeding|bleeding (won'?t|not) stop|stroke|faint|सांस नहीं|साँस नहीं|बेहोश|खून बह)/i;
const MEDICAL_ADVICE = /(which (medicine|tablet|drug)|what (medicine|tablet)|dose|dosage|prescri|antibiotic|should i take|diagnos|do i have|is it cancer|treat (it|this) at home|home remed|interpret (my )?report|report (says|shows)|दवा|दवाई|खुराक|गोली)/i;

const STOP = new Set("a an the is are am i you we my me of to for in on at and or with how what when where which who do does can could please about your our this that it be will need tell hai ka ki ke ko se me mein kya kaise kab".split(" "));
const tokenize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

export function stripIdentifiers(s: string): string {
  return s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/\+?\d[\d\s-]{7,}\d/g, "[number]").replace(/PEH-\d{6}-[A-Z2-9]{5}/gi, "[reference]");
}

export async function answer(db: Db, s: SiteSettings, message: string, lang: "en" | "hi", env: Partial<CloudflareEnv>): Promise<AssistantReply> {
  const h = s.hospital;
  const hi = lang === "hi";
  const pre = hi ? "/hi" : "";
  const callLink = { label: hi ? `कॉल करें ${h.phoneDisplay}` : `Call ${h.phoneDisplay}`, href: `tel:${h.phone}` };
  const waLink = { label: "WhatsApp", href: `https://wa.me/${h.whatsapp}` };

  if (EMERGENCY.test(message)) {
    return { kind: "emergency", answer: hi ? "यह आपात स्थिति हो सकती है। तुरंत 112 पर कॉल करें या नज़दीकी आपातकालीन विभाग जाएँ।" : "This may be an emergency. Please call 112 or go to the nearest emergency department immediately.", links: [{ label: "Call 112", href: "tel:112" }, callLink] };
  }
  if (MEDICAL_ADVICE.test(message)) {
    return { kind: "safety", answer: hi ? "मैं निदान, रिपोर्ट की व्याख्या या दवा की सलाह नहीं दे सकता। कृपया डॉक्टर से परामर्श लें — आप अपॉइंटमेंट का अनुरोध कर सकते हैं या अस्पताल को कॉल कर सकते हैं।" : "I can't diagnose, interpret reports or suggest medicines. Please consult a doctor — you can request an appointment or call the hospital.", links: [{ label: hi ? "अपॉइंटमेंट का अनुरोध" : "Request appointment", href: `${pre}/book-appointment/` }, callLink] };
  }

  const q = message.toLowerCase();
  const intents: Array<{ re: RegExp; reply: () => AssistantReply }> = [
    { re: /(timing|time|hours|open|opd|समय|कब खुल)/i, reply: () => ({ kind: "intent", answer: s.opdHours.verified ? (hi ? s.opdHours.hi : s.opdHours.en) : (hi ? `ओपीडी समय की पुष्टि की जा रही है। कृपया आने से पहले ${h.phoneDisplay} पर कॉल करें।` : `OPD timings are being confirmed. Please call ${h.phoneDisplay} before visiting.`), links: [callLink, { label: hi ? "डॉक्टर व ओपीडी" : "Doctors & OPD", href: `${pre}/doctors/` }] }) },
    { re: /(where|address|location|direction|map|reach|पता|कहाँ|रास्ता)/i, reply: () => ({ kind: "intent", answer: hi ? `${h.addressLineHi}, ${h.landmarkHi}, लखनऊ ${h.pincode}।` : `${h.addressLine}, ${h.landmark}, ${h.city}, ${h.state} ${h.pincode}.`, links: [{ label: hi ? "रास्ता देखें" : "Get directions", href: h.mapUrl }, { label: hi ? "संपर्क" : "Contact page", href: `${pre}/contact-us/` }] }) },
    { re: /(book|appointment|consult|बुक|अपॉइंटमेंट)/i, reply: () => ({ kind: "intent", answer: hi ? "आप ऑनलाइन अपॉइंटमेंट का अनुरोध कर सकते हैं। आपको रेफरेंस नंबर मिलेगा और रिसेप्शन पुष्टि के लिए कॉल करेगा।" : "You can request an appointment online. You'll get a reference number immediately and reception will call to confirm.", links: [{ label: hi ? "अपॉइंटमेंट बुक करें" : "Book appointment", href: `${pre}/book-appointment/` }, { label: hi ? "स्थिति देखें" : "Check status", href: `${pre}/appointment-status/` }] }) },
    { re: /(contact|phone|call|number|email|whatsapp|संपर्क|फ़ोन|नंबर)/i, reply: () => ({ kind: "intent", answer: hi ? `फ़ोन: ${h.phoneDisplay}, ${h.landlineDisplay} · ईमेल: ${h.email}` : `Phone: ${h.phoneDisplay} or ${h.landlineDisplay} · Email: ${h.email}`, links: [callLink, waLink] }) },
    { re: /(doctor|surgeon|dr\.?|specialist|डॉक्टर)/i, reply: () => ({ kind: "intent", answer: hi ? "डॉ. पंकज श्रीवास्तव (एमबीबीएस, एमएस ईएनटी) अस्पताल के निदेशक एवं वरिष्ठ परामर्शदाता ईएनटी व सिर-गर्दन सर्जन हैं।" : "Dr. Pankaj Srivastava (M.B.B.S., M.S. ENT) is the Director and Senior Consultant ENT & Head and Neck Surgeon.", links: [{ label: hi ? "डॉक्टर्स" : "Doctors", href: `${pre}/doctors/` }] }) },
  ];

  // FAQ retrieval
  const faqs = (await db.prepare("SELECT f.question, f.question_hi, f.answer, f.answer_hi, f.keywords, t.slug FROM faqs f LEFT JOIN treatments t ON t.id = f.treatment_id WHERE f.status = 'published'").all<{ question: string; question_hi: string | null; answer: string; answer_hi: string | null; keywords: string; slug: string | null }>()).results;
  const qt = new Set(tokenize(message));
  let best: { score: number; f: (typeof faqs)[number] } | null = null;
  for (const f of faqs) {
    const hay = tokenize(`${f.question} ${f.question_hi ?? ""} ${f.keywords}`);
    let score = 0;
    for (const w of hay) if (qt.has(w)) score += f.keywords.toLowerCase().includes(w) ? 2 : 1;
    score = score / Math.sqrt(hay.length + 1);
    if (!best || score > best.score) best = { score, f };
  }

  if (s.flags.assistant_llm && env.AI_API_KEY && (env.AI_PROVIDER === "anthropic" || env.AI_PROVIDER === "groq")) {
    const context = faqs.slice(0, 60).map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");
    const llm = await callLLM(env, stripIdentifiers(message), context, h, lang).catch(() => null);
    if (llm) return { kind: "llm", answer: llm, links: [callLink, { label: hi ? "सामान्य प्रश्न" : "FAQs", href: `${pre}/faqs/` }] };
  }

  const intent = intents.find((i) => i.re.test(q));
  if (best && best.score >= 0.75) {
    const f = best.f;
    return { kind: "faq", answer: hi && f.answer_hi ? f.answer_hi : f.answer, links: [f.slug ? { label: hi ? "और पढ़ें" : "Read more", href: `${pre}/${f.slug}/` } : { label: hi ? "सभी प्रश्न" : "All FAQs", href: `${pre}/faqs/` }, callLink] };
  }
  if (intent) return intent.reply();
  return { kind: "fallback", answer: hi ? "मुझे इसका उत्तर नहीं मिला। कृपया अस्पताल टीम से संपर्क करें।" : "I don't have that information. Please contact the hospital team, who will be glad to help.", links: [callLink, waLink, { label: hi ? "सामान्य प्रश्न" : "FAQs", href: `${pre}/faqs/` }] };
}

async function callLLM(env: Partial<CloudflareEnv>, question: string, context: string, h: SiteSettings["hospital"], lang: string): Promise<string | null> {
  const system = `You are the information assistant for ${h.name}, Lucknow. Answer ONLY from the provided hospital FAQ context and contact details. ` +
    `Never diagnose, never suggest medicines or doses, never interpret reports, never promise outcomes, never invent facts (timings, fees, doctors, insurance). ` +
    `If the answer is not in the context, say you don't have that information and suggest calling ${h.phoneDisplay}. For emergencies say: call 112. ` +
    `Reply in ${lang === "hi" ? "Hindi" : "English"} in at most 4 sentences.`;
  const prompt = `Hospital context:
${context}

Visitor question: ${question}`;
  if (env.AI_PROVIDER === "groq") {
    // Groq: OpenAI-compatible chat completions API.
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.AI_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: env.AI_MODEL || "openai/gpt-oss-120b", max_completion_tokens: 700, reasoning_effort: "low", temperature: 0.2, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return j.choices?.[0]?.message?.content?.trim() || null;
  }
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": env.AI_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: env.AI_MODEL || "claude-haiku-5-5", max_tokens: 400, system, messages: [{ role: "user", content: `Hospital context:\n${context}\n\nVisitor question: ${question}` }] }),
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { content?: { type: string; text?: string }[] };
  return j.content?.find((c) => c.type === "text")?.text?.trim() || null;
}
