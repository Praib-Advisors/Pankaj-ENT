"use client";

import Link from "next/link";
import { useState } from "react";
import { Ear } from "lucide-react";
import type { Lang } from "@/i18n/dictionaries";

// Educational self-reflection questionnaire. Answers stay in the browser (never sent or stored).
// It deliberately produces NO score and NO diagnosis; any reported difficulty leads to a recommendation for professional audiometry.
const QUESTIONS = [
  { en: "Do you often ask people to repeat themselves?", hi: "क्या आप अक्सर लोगों से बात दोहराने को कहते हैं?" },
  { en: "Do you find conversations hard to follow in noisy places?", hi: "क्या शोर वाली जगह पर बात समझने में मुश्किल होती है?" },
  { en: "Do others say your TV or phone volume is too loud?", hi: "क्या दूसरे कहते हैं कि आपका टीवी/फ़ोन बहुत तेज़ है?" },
  { en: "Do you have difficulty hearing on the telephone?", hi: "क्या फ़ोन पर सुनने में दिक्कत होती है?" },
  { en: "Do you hear ringing, buzzing or hissing in your ears?", hi: "क्या कानों में घंटी, भनभनाहट या सीटी जैसी आवाज़ आती है?" },
  { en: "Do you feel people mumble or speak unclearly?", hi: "क्या लगता है कि लोग अस्पष्ट बोलते हैं?" },
  { en: "Do you rely on lip-reading to understand speech?", hi: "क्या बात समझने के लिए होंठ पढ़ने पर निर्भर रहते हैं?" },
  { en: "Have you noticed hearing that is better in one ear than the other?", hi: "क्या एक कान से दूसरे की तुलना में बेहतर सुनाई देता है?" },
];

export function HearingQuestionnaire({ lang }: { lang: Lang }) {
  const hi = lang === "hi";
  const [ans, setAns] = useState<Record<number, "yes" | "no" | "unsure">>({});
  const [done, setDone] = useState(false);
  const answered = Object.keys(ans).length;
  const anyYes = Object.values(ans).some((v) => v === "yes" || v === "unsure");
  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
      <form className="card p-5 md:p-8" onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
        <ol className="space-y-5">
          {QUESTIONS.map((q, i) => (
            <li key={i}>
              <fieldset>
                <legend className="text-[16px] font-medium text-ink">{i + 1}. {hi ? q.hi : q.en}</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(["yes", "no", "unsure"] as const).map((v) => (
                    <label key={v} className={`cursor-pointer rounded-[8px] border px-4 py-2 text-[14.5px] ${ans[i] === v ? "border-navy bg-navy text-white" : "border-lavender-2 bg-white text-ink"}`}>
                      <input type="radio" className="sr-only" name={`q${i}`} checked={ans[i] === v} onChange={() => { setAns({ ...ans, [i]: v }); setDone(false); }} />
                      {v === "yes" ? (hi ? "हाँ" : "Yes") : v === "no" ? (hi ? "नहीं" : "No") : (hi ? "पता नहीं" : "Not sure")}
                    </label>
                  ))}
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
        <button type="submit" disabled={answered < QUESTIONS.length} className="btn-pill primary mt-7">{hi ? "मार्गदर्शन देखें" : "See guidance"}</button>
        {answered < QUESTIONS.length && <p className="mt-2 text-[13px] text-muted">{hi ? "सभी सवालों के जवाब दें।" : "Please answer all questions."}</p>}
      </form>
      <div aria-live="polite" className="space-y-5">
        {done && (
          <div className="card animate-fade-up p-6">
            <Ear className="size-10 text-teal-strong" aria-hidden />
            {anyYes ? (
              <>
                <h2 className="mt-3 text-[22px] font-semibold text-navy">{hi ? "सुनने की जाँच करवाना अच्छा रहेगा" : "Consider a professional hearing test"}</h2>
                <p className="mt-2 text-[15.5px] leading-7">{hi ? "आपने रोज़ के सुनने में कुछ दिक्कतें बताई हैं। ऑडियोमेट्री से सुनने के स्तर और प्रकार का सही पता चलता है।" : "You reported some everyday listening difficulties. Audiometry by an audiologist measures hearing accurately and helps find the cause."}</p>
              </>
            ) : (
              <>
                <h2 className="mt-3 text-[22px] font-semibold text-navy">{hi ? "आपने कोई दिक्कत नहीं बताई" : "No difficulties reported"}</h2>
                <p className="mt-2 text-[15.5px] leading-7">{hi ? "अगर भविष्य में कोई बदलाव महसूस हो, या आप चिंतित हों, तो सुनने की जाँच करवाएँ।" : "If you notice changes in future, or have any concern, a hearing test is still a good idea — especially for children and older adults."}</p>
              </>
            )}
            <p className="mt-3 rounded-[8px] bg-[#fff8ea] p-3 text-[14px] text-[#6b4a00]">{hi ? "अचानक सुनाई कम होना इमरजेंसी है — तुरंत ईएनटी डॉक्टर को दिखाएँ।" : "Sudden hearing loss is urgent — see an ENT specialist promptly, ideally within a day."}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={hi ? "/hi/book-appointment/" : "/book-appointment/"} className="btn-pill primary">{hi ? "सुनने की जाँच की रिक्वेस्ट" : "Request a hearing test"}</Link>
              <Link href={hi ? "/hi/audiometry-in-lucknow/" : "/audiometry-in-lucknow/"} className="btn-pill outline">{hi ? "ऑडियोमेट्री के बारे में" : "About audiometry"}</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
