// Hospital information assistant. Default: offline retrieval over published FAQs + verified settings (no AI provider, no cost).
// Optional LLM mode (flag assistant_llm + AI_API_KEY) is grounded on the same retrieved snippets; personal identifiers are
// stripped before any external call, and chat text is never stored.
import type { Db } from "./db";
import type { SiteSettings } from "./settings";
import { getDoctors, getFacilities, getInsurers, getPublishedTreatments, getSpecialities } from "./content";
import { DENTAL_SERVICES } from "@/content/dental";
import { UNCONFIRMED_SERVICES } from "@/content/site";
import { ENT_PROCEDURES } from "@/content/ent-services";

export interface AssistantReply { answer: string; kind: "faq" | "intent" | "safety" | "emergency" | "fallback" | "llm"; links: { label: string; href: string }[]; suggestions?: string[] }

const EMERGENCY = /(can'?t breathe|cannot breathe|breathing difficult|not breathing|choking|unconscious|heavy bleeding|bleeding (won'?t|not) stop|stroke|faint|सांस नहीं|साँस नहीं|बेहोश|खून बह)/i;
const MEDICAL_ADVICE = /(which (medicine|tablet|drug)|what (medicine|tablet)|dose|dosage|prescri|antibiotic|should i take|diagnos|do i have|is it cancer|treat (it|this) at home|home remed|interpret (my )?report|report (says|shows)|दवा|दवाई|खुराक|गोली)/i;

const STOP = new Set("a an the is are am i you we my me of to for in on at and or with how what when where which who do does can could please about your our this that it be will need tell hai ka ki ke ko se me mein kya kaise kab mujhe mera meri mere hum aap ap koi kuch tha thi ho hota hoti karna karte chahiye है हैं का की के को से में पर और क्या कब कैसे होता होती होते".split(" "));
const tokenize = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));

/** Every published phone number, mobile first. */
const phones = (h: SiteSettings["hospital"]) => [h.phoneDisplay, h.landlineDisplay, h.landline2Display].filter((x): x is string => Boolean(x));

export function stripIdentifiers(s: string): string {
  return s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]").replace(/\+?\d[\d\s-]{7,}\d/g, "[number]").replace(/(PENT-\d{8}|PEH-\d{6})-[A-Z2-9]{5}/gi, "[reference]");
}

export async function answer(db: Db, s: SiteSettings, message: string, lang: "en" | "hi", env: Partial<CloudflareEnv>): Promise<AssistantReply> {
  const h = s.hospital;
  const hi = lang === "hi";
  const pre = hi ? "/hi" : "";
  const callLink = { label: hi ? `कॉल करें ${h.phoneDisplay}` : `Call ${h.phoneDisplay}`, href: `tel:${h.phone}` };
  const waLink = { label: "WhatsApp", href: `https://wa.me/${h.whatsapp}` };

  if (EMERGENCY.test(message)) {
    return { kind: "emergency", answer: hi ? "यह इमरजेंसी हो सकती है। तुरंत 112 पर कॉल करें या नज़दीकी इमरजेंसी डिपार्टमेंट जाएँ।" : "This may be an emergency. Please call 112 or go to the nearest emergency department immediately.", links: [{ label: "Call 112", href: "tel:112" }, callLink] };
  }
  if (MEDICAL_ADVICE.test(message)) {
    return { kind: "safety", answer: hi ? "मैं बीमारी की पहचान, रिपोर्ट समझाना या दवा बताना नहीं कर सकता। कृपया डॉक्टर को दिखाएँ। आप अपॉइंटमेंट की रिक्वेस्ट भेज सकते हैं या अस्पताल को कॉल कर सकते हैं।" : "I can't diagnose, interpret reports or suggest medicines. Please consult a doctor. You can request an appointment or call the hospital.", links: [{ label: hi ? "अपॉइंटमेंट की रिक्वेस्ट" : "Request appointment", href: `${pre}/book-appointment/` }, callLink] };
  }

  const q = message.toLowerCase();
  const intents: Array<{ re: RegExp; reply: () => AssistantReply }> = [
    { re: /(timing|time|hours|open|opd|samay|khul|kab tak|समय|कब खुल)/i, reply: () => ({ kind: "intent", answer: (s.emergency.show_24x7 ? (hi ? "अस्पताल इमरजेंसी ईएनटी देखभाल के लिए सभी दिन 24×7 खुला है। डॉक्टरों का ओपीडी समय अलग है। " : "The hospital is open 24×7, all days, for emergency ENT care. Doctors' OPD timings are separate. ") : "") + (s.opdHours.verified ? (hi ? s.opdHours.hi : s.opdHours.en) : (hi ? `अभी का ओपीडी समय जानने के लिए आने से पहले ${h.phoneDisplay} पर कॉल करें।` : `Please call ${h.phoneDisplay} for current OPD timings before visiting.`)), links: [callLink, { label: hi ? "डॉक्टर और ओपीडी" : "Doctors & OPD", href: `${pre}/doctors/` }] }) },
    { re: /(where|address|location|direction|map|reach|kaha|kahan|pata|rasta|पता|कहाँ|रास्ता)/i, reply: () => ({ kind: "intent", answer: hi ? `${h.addressLineHi}, ${h.landmarkHi}, लखनऊ ${h.pincode}।` : `${h.addressLine}, ${h.landmark}, ${h.city}, ${h.state} ${h.pincode}.`, links: [{ label: hi ? "रास्ता देखें" : "Get directions", href: h.mapUrl }, { label: hi ? "संपर्क" : "Contact page", href: `${pre}/contact-us/` }] }) },
    { re: /(book|appointment|consult|dikhana|milna|बुक|अपॉइंटमेंट)/i, reply: () => ({ kind: "intent", answer: hi ? "बुक अपॉइंटमेंट पेज पर खाली तारीख और समय चुनें। अपॉइंटमेंट तुरंत पक्का होता है और रेफरेंस नंबर मिलता है। आप कॉल या व्हाट्सऐप से भी बुक कर सकते हैं।" : "Choose an available date and time on the Book Appointment page. The appointment is confirmed at once with a reference number. You can also book by phone or WhatsApp.", links: [{ label: hi ? "अपॉइंटमेंट बुक करें" : "Book appointment", href: `${pre}/book-appointment/` }, { label: hi ? "स्थिति देखें" : "Check status", href: `${pre}/appointment-status/` }] }) },
    { re: /(contact|phone|call|number|email|whatsapp|sampark|संपर्क|फ़ोन|नंबर)/i, reply: () => ({ kind: "intent", answer: hi ? `फ़ोन: ${phones(h).join(", ")} · ईमेल: ${h.email}` : `Phone: ${phones(h).join(", ")} · Email: ${h.email}`, links: [callLink, waLink] }) },
    { re: /(doctor|surgeon|dr\.?|specialist|डॉक्टर)/i, reply: () => ({ kind: "intent", answer: hi ? "डॉ. पंकज श्रीवास्तव (एमबीबीएस, एमएस ईएनटी) अस्पताल के डायरेक्टर और सीनियर कंसल्टेंट ईएनटी व सिर-गर्दन सर्जन हैं।" : "Dr. Pankaj Srivastava (M.B.B.S., M.S. ENT) is the Director and Senior Consultant ENT & Head and Neck Surgeon.", links: [{ label: hi ? "डॉक्टर्स" : "Doctors", href: `${pre}/doctors/` }] }) },
  ];

  // Quick-reply topics (assistant chips) and their English/Hindi/Hinglish wordings. Checked before FAQ retrieval so a
  // chip always gets its own answer. Only facts the hospital has confirmed; symptoms are routed to a department, never diagnosed.
  const deptLink = (slug: string, en: string, hiName: string) => ({ label: hi ? hiName : en, href: `${pre}/specialities/${slug}/` });
  const book = { label: hi ? "अपॉइंटमेंट बुक करें" : "Book appointment", href: `${pre}/book-appointment/` };
  const quick: Array<{ re: RegExp; reply: () => AssistantReply }> = [
    { re: /(foreign body|stuck|swallow|coin|fish bone|bone in|fas gaya|fasa|phans|phas|atak|अटक|फँस|फंस|सिक्का|काँटा|emergency|ambulance|ambulence|एम्बुलेंस|इमरजेंसी)/i, reply: () => ({ kind: "intent", answer: hi
      ? `अस्पताल में इमरजेंसी ईएनटी देखभाल और एम्बुलेंस ${s.emergency.show_24x7 ? "24×7, सभी दिन " : ""}उपलब्ध है। कान, नाक या गले में कुछ फँस जाए तो उसे घर पर निकालने की कोशिश न करें; अस्पताल को ${h.phoneDisplay} पर कॉल करें या सीधे आएँ। साँस लेने में दिक्कत हो तो तुरंत 112 पर कॉल करें।`
      : `Emergency ENT care and ambulance service are available at the hospital${s.emergency.show_24x7 ? ", 24×7, all days" : ""}. If something is stuck in the ear, nose or throat, please do not try to remove it at home; call the hospital on ${h.phoneDisplay} or come in. If breathing is affected, call 112 immediately.`,
      links: [callLink, { label: "Call 112", href: "tel:112" }, { label: hi ? "रास्ता देखें" : "Get directions", href: h.mapUrl }] }) },
    { re: /(ayushman|pm.?jay|golden card|आयुष्मान|गोल्डन कार्ड)/i, reply: () => ({ kind: "intent", answer: hi
      ? "पंकज ईएनटी अस्पताल में आयुष्मान भारत (PM-JAY) कार्ड स्वीकार किया जाता है। पात्रता और कौन-सा इलाज योजना में आता है, यह अस्पताल में कार्ड और पहचान पत्र देखकर जाँचा जाता है। आते समय आयुष्मान कार्ड और आधार साथ लाएँ।"
      : "Pankaj ENT Hospital accepts Ayushman Bharat (PM-JAY) cards. Eligibility and which treatment the scheme covers are checked at the hospital with your card and ID, so please bring your Ayushman card and Aadhaar.",
      links: [{ label: hi ? "आयुष्मान भारत" : "Ayushman Bharat", href: `${pre}/ayushman-bharat/` }, callLink] }) },
    { re: /(\boae\b|\bbera\b|(child|baby|newborn|infant|kid|bac+h+[ea]|बच्च|शिशु|नवजात).*(hear|sun|सुन|test|jaanch|jach|जाँच)|(hear|sunai|सुन).*(child|baby|newborn|infant|bac+h+[ea]|बच्च|शिशु|नवजात))/i, reply: () => ({ kind: "intent", answer: hi
      ? "अस्पताल में बच्चों और नवजात शिशुओं के सुनने की जाँच होती है: OAE और BERA, साउंड-प्रूफ़ बूथ में ऑडियोमेट्री के साथ। स्पीच थेरेपी और AVT भी उपलब्ध है। जाँच के लिए अपॉइंटमेंट बुक करें।"
      : "The hospital tests hearing in children and newborn babies with OAE and BERA, alongside audiometry in a sound-treated booth. Speech therapy and AVT are also available. Book an appointment for the test.",
      links: [{ label: hi ? "सुनने की जाँच" : "Hearing tests", href: `${pre}/audiometry-in-lucknow/` }, { label: hi ? "बच्चों की ईएनटी" : "Pediatric ENT", href: `${pre}/paediatric-ent-in-lucknow/` }, book] }) },
    { re: /(location.*hours|hours.*location|location & hours|पता और समय)/i, reply: () => ({ kind: "intent", answer: (hi ? `पता: ${h.addressLineHi}, ${h.landmarkHi}, लखनऊ ${h.pincode}। ` : `Address: ${h.addressLine}, ${h.landmark}, ${h.city} ${h.pincode}. `) + (s.emergency.show_24x7 ? (hi ? "अस्पताल 24×7, सभी दिन खुला है। " : "The hospital is open 24×7, all days. ") : "") + (s.opdHours.verified ? (hi ? s.opdHours.hi : s.opdHours.en) : (hi ? `डॉक्टरों के ओपीडी समय के लिए ${h.phoneDisplay} पर कॉल करें।` : `For doctors' OPD timings please call ${h.phoneDisplay}.`)),
      links: [{ label: hi ? "रास्ता देखें" : "Get directions", href: h.mapUrl }, callLink] }) },
    { re: /(symptom|ear,? nose|लक्षण|लक्षणों)/i, reply: () => ({ kind: "intent", answer: hi
      ? "अपनी समस्या के हिसाब से विभाग चुनें:\n• कान: दर्द, कान बहना, कम सुनाई देना, सीटी जैसी आवाज़ या चक्कर\n• नाक: नाक बंद, साइनस, छींक और एलर्जी, नकसीर\n• गला: गले में दर्द, टॉन्सिल, आवाज़ बैठना, निगलने में दिक्कत\nमैं बीमारी की पहचान नहीं करता; डॉक्टर जाँच करके बताएँगे।"
      : "Choose the department for your problem:\n• Ear: pain, discharge, reduced hearing, ringing or dizziness\n• Nose: blocked nose, sinus, sneezing and allergy, nosebleeds\n• Throat: sore throat, tonsils, hoarse voice, difficulty swallowing\nI can't diagnose; the doctor will examine you and explain.",
      links: [deptLink("ear-hearing-balance", "Ear care", "कान"), deptLink("nose-sinus", "Nose & sinus", "नाक और साइनस"), deptLink("throat-voice-speech", "Throat & voice", "गला और आवाज़"), book] }) },
    { re: /(kaan|kan me|kan mein|kaan me|कान)/i, reply: () => ({ kind: "intent", answer: hi ? "कान की समस्याएँ (दर्द, कान बहना, कम सुनाई देना, सीटी जैसी आवाज़, चक्कर) कान, सुनना और बैलेंस विभाग में देखी जाती हैं। जाँच के लिए अपॉइंटमेंट बुक करें।" : "Ear problems (pain, discharge, reduced hearing, ringing, dizziness) are seen in the Ear, Hearing & Balance department. Book a consultation for an examination.", links: [deptLink("ear-hearing-balance", "Ear, Hearing & Balance", "कान, सुनना और बैलेंस"), book, callLink] }) },
    { re: /(naak|nak band|naak band|छींक|नाक)/i, reply: () => ({ kind: "intent", answer: hi ? "नाक की समस्याएँ (नाक बंद, साइनस, एलर्जी, नकसीर, सूँघने में कमी) नाक और साइनस विभाग में देखी जाती हैं। जाँच के लिए अपॉइंटमेंट बुक करें।" : "Nose problems (blocked nose, sinus, allergy, nosebleeds, loss of smell) are seen in the Nose & Sinus department. Book a consultation for an examination.", links: [deptLink("nose-sinus", "Nose & Sinus", "नाक और साइनस"), book, callLink] }) },
    { re: /(gala|gale|awaaz|awaz|tonsil|गला|गले|आवाज़|टॉन्सिल)/i, reply: () => ({ kind: "intent", answer: hi ? "गले की समस्याएँ (गले में दर्द, टॉन्सिल, आवाज़ बैठना, निगलने में दिक्कत) गला, आवाज़ और बोली विभाग में देखी जाती हैं। जाँच के लिए अपॉइंटमेंट बुक करें।" : "Throat problems (sore throat, tonsils, hoarse voice, difficulty swallowing) are seen in the Throat, Voice & Speech department. Book a consultation for an examination.", links: [deptLink("throat-voice-speech", "Throat, Voice & Speech", "गला, आवाज़ और बोली"), book, callLink] }) },
  ];
  const quickHit = quick.find((x) => x.re.test(message));
  if (quickHit && !s.flags.assistant_llm) return quickHit.reply();

  // FAQ retrieval
  const faqs = (await db.prepare("SELECT f.question, f.question_hi, f.answer, f.answer_hi, f.keywords, t.slug FROM faqs f LEFT JOIN treatments t ON t.id = f.treatment_id WHERE f.status = 'published'").all<FaqHit>()).results;
  const qt = new Set(tokenize(message));
  const scored = faqs.map((f) => {
    const hay = tokenize(`${f.question} ${f.question_hi ?? ""} ${f.keywords}`);
    let score = 0;
    for (const w of hay) if (qt.has(w)) score += f.keywords.toLowerCase().includes(w) ? 2 : 1;
    return { score: score / Math.sqrt(hay.length + 1), f };
  }).sort((a, b) => b.score - a.score);
  const best = scored[0] ?? null;

  if (s.flags.assistant_llm && env.AI_API_KEY && (env.AI_PROVIDER === "anthropic" || env.AI_PROVIDER === "groq")) {
    // Website summary + only the most relevant FAQs: complete enough to answer, small enough for provider rate limits.
    const knowledge = await siteKnowledge(db, s);
    // A cochlear implant question gets that service's FAQs that match what is asked, not just the ones sharing its name.
    const cochlear = /cochlear|कॉक्लियर/i.test(message)
      ? rankByDetail(faqs.filter((f) => f.slug && DETAILED_FAQ_SERVICES.has(f.slug)), new Set(tokenize(message).filter((w) => !/^(cochlear|implants?|कॉक्लियर|इम्प्लांट)$/.test(w)))).map((x) => x.f)
      : [];
    const related = (cochlear.length ? cochlear : scored.filter((x) => x.score > 0).map((x) => x.f)).slice(0, 5).map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");
    const context = `${knowledge}${related ? `\n\nRELATED FAQs\n${related}` : ""}`;
    const llm = await callLLM(env, stripIdentifiers(message), context, h, lang).catch((e) => { console.error("assistant_llm_failed", (e as Error).message); return null; });
    if (llm) {
      const page = best && best.score >= 0.5 && best.f.slug ? { label: hi ? "पूरी जानकारी" : "Read more", href: `${pre}/${best.f.slug}/` } : null;
      return { kind: "llm", answer: llm, links: [...(page ? [page] : []), { label: hi ? "अपॉइंटमेंट बुक करें" : "Book appointment", href: `${pre}/book-appointment/` }, callLink] };
    }
  }

  const catalogue = await catalogueReply(db, q, hi, pre, callLink, faqs);
  if (catalogue) return catalogue;

  const intent = intents.find((i) => i.re.test(q));
  if (best && best.score >= 0.75) {
    const f = best.f;
    return { kind: "faq", answer: hi && f.answer_hi ? f.answer_hi : f.answer, links: [f.slug ? { label: hi ? "और पढ़ें" : "Read more", href: `${pre}/${f.slug}/` } : { label: hi ? "सभी सवाल" : "All FAQs", href: `${pre}/faqs/` }, callLink] };
  }
  if (intent) return intent.reply();
  return { kind: "fallback", answer: hi ? "मुझे इसका जवाब नहीं मिला। कृपया अस्पताल टीम से संपर्क करें।" : "I don't have that information. Please contact the hospital team, who will be glad to help.", links: [callLink, waLink, { label: hi ? "आम सवाल" : "FAQs", href: `${pre}/faqs/` }] };
}

async function callLLM(env: Partial<CloudflareEnv>, question: string, context: string, h: SiteSettings["hospital"], lang: string): Promise<string | null> {
  const system = `You are the friendly information assistant on the website of ${h.name}, Lucknow. ` +
    `Answer using ONLY the hospital information provided (website summary and FAQs). Give complete, practical answers: name the relevant department, services and facilities, and say what the visitor can do next (book online, call, visit). ` +
    `Never diagnose, never suggest medicines or doses, never interpret reports, never promise outcomes or costs (no guaranteed results, recovery or cure), never describe individual patients, case histories or treatment results, never state that a service marked NOT CONFIRMED is or is not performed here (say its availability must be confirmed by phone), and never invent facts (timings, fees, doctors, insurers, statistics). ` +
    `If something is not in the information, say so and suggest calling ${h.phoneDisplay}. For emergencies say: call 112. ` +
    `Reply in ${lang === "hi" ? "simple Hindi (Devanagari)" : "simple English"}, plain text: one short paragraph, optionally followed by up to 4 short lines starting with "• " that add new details (do not repeat the paragraph). Match the visitor's problem to the correct department (nose/sinus problems → Nose & Sinus, ear/hearing → Ear, Hearing & Balance, throat/voice → Throat, Voice & Speech). No headings, tables or markdown symbols.`;
  const prompt = `Hospital context:
${context}

Visitor question: ${question}`;
  if (env.AI_PROVIDER === "groq") {
    // Groq: OpenAI-compatible chat completions API. Each model has its own per-minute allowance, so when one
    // is rate limited or unavailable the next one answers.
    const models = [...new Set([env.AI_MODEL || "openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"])];
    for (const model of models) {
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.AI_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, max_completion_tokens: 700, ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}), temperature: 0.2, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }),
        signal: AbortSignal.timeout(12_000),
      }).catch(() => null);
      if (!r?.ok) { console.error("assistant_groq_status", model, r?.status ?? "network"); continue; }
      const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
      const text = j.choices?.[0]?.message?.content
        ?.replace(/<think>[\s\S]*?<\/think>/g, "")
        .replace(/\*\*/g, "")
        .replace(/[ \t]*•[ \t]*/g, "\n• ")
        .replace(/\n{2,}/g, "\n")
        .trim();
      if (text) return text;
    }
    return null;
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

/** Compact summary of what the public website says (hospital, doctors, departments, services, facilities, insurance, booking). */
export async function siteKnowledge(db: Db, s: SiteSettings): Promise<string> {
  const h = s.hospital;
  const [doctors, specialities, treatments, facilities, insurers] = await Promise.all([getDoctors(db), getSpecialities(db), getPublishedTreatments(db), getFacilities(db), getInsurers(db)]);
  const cut = (t: string | null | undefined, n: number) => { const x = (t ?? "").replace(/\s+/g, " ").trim(); return x.length > n ? `${x.slice(0, n).replace(/\s\S*$/, "")}…` : x; };
  const lines = [
    "WEBSITE SUMMARY",
    `Hospital: ${h.name} (${h.nameHi}), a dedicated ENT (ear, nose, throat, head & neck) hospital. Address: ${h.addressLine}, ${h.landmark}, ${h.city}, ${h.state} ${h.pincode}. Address in Hindi (copy exactly): ${h.addressLineHi}, ${h.landmarkHi}, लखनऊ, उत्तर प्रदेश ${h.pincode}. Phone ${h.phoneDisplay}, landlines ${phones(h).slice(1).join(" and ")}, WhatsApp ${h.phoneDisplay}, email ${h.email}.`,
    ...(s.emergency.show_24x7 ? ["Hospital hours: open 24×7, all days, for emergency ENT care. This is the hospital's availability, not a doctor's: individual doctors' OPD timings are separate and no doctor should be described as available round the clock."] : []),
    `OPD timings: ${s.opdHours.verified ? s.opdHours.en : "visitors should call the hospital for current timings before visiting"}.`,
    `Consultation fee: ${s.consultationFeePaise ? `Rs ${s.consultationFeePaise / 100} (confirmed by reception)` : "not published; confirmed by reception"}.`,
    `Emergency: ${s.emergency.en}`,
    "Appointments: request online on the Book Appointment page (department, doctor, date, session), get a reference number immediately; reception calls to confirm. Status can be checked on the Appointment Status page with reference and mobile number. Booking also by phone or WhatsApp.",
    "Doctors: " + doctors.map((d) => `${d.full_name} (${d.qualifications}) — ${d.designation}. ${cut(d.bio, 260)}`).join(" | "),
    "Departments and services:",
    ...specialities.map((sp) => `- ${sp.name}${sp.name_hi ? ` (${sp.name_hi})` : ""}: ${treatments.filter((t) => t.speciality_id === sp.id).map((t) => `${t.short_title}${t.short_title_hi ? ` / ${t.short_title_hi}` : ""}${t.summary ? ` (${cut(t.summary, 90)})` : ""}`).join("; ")}`),
    "More procedures and care by department (the ENT surgeon advises which suits the patient after examination): " + Object.entries(ENT_PROCEDURES).map(([slug, list]) => `${specialities.find((sp) => sp.slug === slug)?.name ?? slug}: ${list.map((x) => x.en).join("; ")}`).join(" | ") + ".",
    "Dental Care (Dental Care page, appointment request form there): " + DENTAL_SERVICES.filter((d) => d.confirmed).map((d) => d.name).join(", ") + ".",
    "Facilities: " + facilities.map((f) => `${f.name} — ${cut(f.summary, 110)}`).join(" | "),
    ...(UNCONFIRMED_SERVICES.length ? [`NOT CONFIRMED — ${UNCONFIRMED_SERVICES.join(", ")}: the website describes these as general information only. If asked, never say the hospital performs them and never say it does not; say availability must be confirmed by calling ${h.phoneDisplay}. This overrides the service list above. Radiotherapy and chemotherapy are not listed among the hospital's services.`] : []),
    `Insurance: help with cashless and reimbursement; ${insurers.length ? `listed insurers/TPAs: ${insurers.map((i) => i.name).join(", ")}` : "the empanelled insurer/TPA list is being confirmed by the hospital, so visitors should call the insurance desk"}. Approval is decided by the insurer/TPA. Ayushman Bharat (PM-JAY): guidance available; eligibility is checked at the hospital — no promise of free treatment.`,
    "Other website pages: Facilities & Diagnostics, Insurance & TPA, Ayushman Bharat, Patient Information, Gallery, Health Education articles, FAQs, Symptom Guide, ENT Anatomy, Hearing Check questionnaire, Contact Us.",
  ];
  return lines.join("\n");
}

type FaqHit = { question: string; question_hi: string | null; answer: string; answer_hi: string | null; keywords: string; slug: string | null };
const DETAILED_FAQ_SERVICES = new Set(["cochlear-implant-surgery-in-lucknow"]);

/** FAQs ordered by how many of the given words they share (keyword matches count double). */
function rankByDetail(faqs: FaqHit[], words: Set<string>) {
  const rank = (f: FaqHit) => { const kw = new Set(tokenize(f.keywords)); return [...new Set(tokenize(`${f.question} ${f.question_hi ?? ""} ${f.keywords}`))].filter((w) => words.has(w)).reduce((n, w) => n + (kw.has(w) ? 2 : 1), 0); };
  return faqs.map((f) => ({ f, n: rank(f) })).sort((a, b) => b.n - a.n);
}

/** Answers "which departments / services" and questions naming a service, straight from the published catalogue. */
async function catalogueReply(db: Db, q: string, hi: boolean, pre: string, callLink: { label: string; href: string }, faqs: FaqHit[]): Promise<AssistantReply | null> {
  const [specialities, treatments] = await Promise.all([getSpecialities(db), getPublishedTreatments(db)]);
  const book = { label: hi ? "अपॉइंटमेंट बुक करें" : "Book appointment", href: `${pre}/book-appointment/` };
  if (/(department|speciali|services|विभाग|डिपार्टमेंट|सेवाएँ|सेवाएं)/i.test(q)) {
    const list = specialities.map((s) => `• ${hi && s.name_hi ? s.name_hi : s.name}`).join("\n");
    return { kind: "intent", answer: `${hi ? "अस्पताल के डिपार्टमेंट:" : "Our departments:"}\n${list}`, links: [{ label: hi ? "सभी डिपार्टमेंट देखें" : "View all specialities", href: `${pre}/specialities/` }, book, callLink] };
  }
  // A service is matched when a distinctive word of its name appears in the question as a whole word (singular or
  // plural), so "ear" does not match inside "cochlear" or "hearing". The service with most matching words wins.
  const generic = new Set(["surgery", "treatment", "clinic", "the", "and", "सर्जरी", "उपचार", "क्लिनिक", "एवं"]);
  const words = (t: string | null) => (t ?? "").toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !generic.has(w) && !STOP.has(w));
  const asked = new Set(q.split(/[^\p{L}\p{M}\p{N}]+/u));
  const named = (w: string) => asked.has(w) || asked.has(`${w}s`) || (w.endsWith("s") && asked.has(w.slice(0, -1)));
  const score = (t: (typeof treatments)[number]) => new Set([...words(t.short_title), ...words(t.short_title_hi)].filter(named)).size;
  const hit = treatments.map((t) => ({ t, n: score(t) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)[0]?.t;
  if (!hit) return null;
  // Services with a detailed FAQ set: a question that asks for more than the name is answered by the FAQ sharing most of
  // its other words (keyword matches count double). Every FAQ shares the service name, so the name is ignored here.
  if (DETAILED_FAQ_SERVICES.has(hit.slug)) {
    const name = new Set([...words(hit.short_title), ...words(hit.short_title_hi)]);
    const extra = new Set(tokenize(q).filter((w) => !generic.has(w) && !name.has(w) && !name.has(w.replace(/s$/, ""))));
    const top = rankByDetail(faqs.filter((f) => f.slug === hit.slug), extra)[0];
    if (top && top.n >= 2) return { kind: "faq", answer: hi && top.f.answer_hi ? top.f.answer_hi : top.f.answer, links: [{ label: hi ? "और पढ़ें" : "Read more", href: `${pre}/${hit.slug}/` }, book, callLink] };
  }
  const title = hi && hit.short_title_hi ? hit.short_title_hi : hit.short_title;
  const summary = hi && hit.summary_hi ? hit.summary_hi : hit.summary;
  return { kind: "intent", answer: `${title}: ${summary}`, links: [{ label: hi ? "पूरी जानकारी" : "Read more", href: `${pre}/${hit.slug}/` }, book, callLink] };
}
