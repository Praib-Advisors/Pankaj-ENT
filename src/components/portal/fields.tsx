"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordField({ id, label, value, onChange, error, autoComplete, lang, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: "current-password" | "new-password"; lang: "en" | "hi"; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} className="field !pr-12" type={show ? "text" : "password"} autoComplete={autoComplete} maxLength={128} value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-e` : undefined} />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? (lang === "hi" ? "पासवर्ड छिपाएँ" : "Hide password") : (lang === "hi" ? "पासवर्ड दिखाएँ" : "Show password")} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-body hover:text-navy">
          {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
      {hint && !error && <p className="mt-1 text-[12.5px] text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="mt-1 text-[13.5px] text-alert">{error}</p>}
    </div>
  );
}
