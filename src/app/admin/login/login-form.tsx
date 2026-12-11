"use client";

import { useActionState } from "react";
import { loginAction, type FormState } from "../actions";
import { PasswordInput } from "@/components/ui/password-input";

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} className="mt-6 space-y-4" noValidate>
      {state.error && <p role="alert" className="rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{state.error}</p>}
      <div><label htmlFor="email" className="label">Email</label><input id="email" name="email" type="email" autoComplete="username" required className="field" /></div>
      <div><label htmlFor="password" className="label">Password</label><PasswordInput id="password" name="password" autoComplete="current-password" required/></div>
      <button type="submit" disabled={pending} className="btn-pill primary w-full justify-center">{pending ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
