"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Password input with a show/hide (eye) button, for plain forms that submit by `name` (admin server actions).
 * Same look and behaviour as the patient portal's PasswordField (src/components/portal/fields.tsx).
 */
export function PasswordInput({ className, lang = "en", ...props }: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { lang?: "en" | "hi" }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={cn("field !pr-12", className)} />
      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} aria-controls={props.id}
        aria-label={show ? (lang === "hi" ? "पासवर्ड छिपाएँ" : "Hide password") : (lang === "hi" ? "पासवर्ड दिखाएँ" : "Show password")}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-body hover:text-navy">
        {show ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </div>
  );
}
