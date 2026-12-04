"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { Field } from "@/lib/server/admin-resources";
import type { FormState } from "@/app/admin/actions";

export function ActionForm({ action, children, submit = "Save", className, resetOnSuccess = false }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; children: React.ReactNode; submit?: string; className?: string; resetOnSuccess?: boolean }) {
  const [state, act, pending] = useActionState<FormState, FormData>(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (resetOnSuccess && state.ok) ref.current?.reset(); }, [state, resetOnSuccess]);
  // React 19 resets a <form action> after every submission, which would erase what staff typed when validation fails.
  // Submitting through onSubmit keeps the input; `action` stays as the no-JavaScript fallback.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => act(fd));
  }
  return (
    <form ref={ref} action={act} onSubmit={onSubmit} className={className}>
      {state.error && <p role="alert" className="mb-4 rounded-lg bg-[#fff1f1] p-3 text-sm text-[#9b1c1c]">{state.error}</p>}
      {state.errors && <ul role="alert" className="mb-4 list-disc rounded-lg bg-[#fff1f1] p-3 pl-7 text-sm text-[#9b1c1c]">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      {state.ok && <p role="status" className="mb-4 rounded-lg bg-teal/10 p-3 text-sm text-teal-strong [overflow-wrap:anywhere]">{state.ok}</p>}
      {children}
      <button type="submit" disabled={pending} className="btn-pill primary mt-5">{pending ? "Working…" : submit}</button>
    </form>
  );
}

export function FieldInput({ f, value, options }: { f: Field; value: unknown; options?: { value: string; label: string }[] }) {
  const id = `f-${f.name}`;
  const v = value === null || value === undefined ? "" : f.type === "rupees" ? String(Number(value) / 100) : String(value);
  const label = <label htmlFor={id} className="label">{f.label}{f.required && " *"}</label>;
  const help = f.help && <p className="mt-1 text-[12.5px] text-muted">{f.help}</p>;
  if (f.readonly) return <div>{label}<div className="min-h-10 whitespace-pre-wrap rounded-lg bg-page px-3 py-2 text-sm">{v || "—"}</div></div>;
  if (f.type === "checkbox") return <label className="flex items-center gap-2 pt-6 text-sm font-medium"><input type="checkbox" name={f.name} defaultChecked={value === 1 || value === true} className="size-4 accent-[#192273]" />{f.label}</label>;
  if (f.type === "textarea" || f.type === "json") return <div className="md:col-span-2">{label}<textarea id={id} name={f.name} defaultValue={v} rows={f.type === "json" ? 14 : 4} maxLength={f.max} className={`field ${f.type === "json" ? "font-mono text-[12.5px]" : ""}`} required={f.required} />{help}</div>;
  if (f.type === "select") return <div>{label}<select id={id} name={f.name} defaultValue={v} className="field" required={f.required}>{!f.required || f.options?.includes("") ? <option value="">—</option> : null}{f.options!.filter((o) => o !== "").map((o) => <option key={o} value={o}>{o.replace(/_/g, " ")}</option>)}</select>{help}</div>;
  if (f.type === "ref") return <div>{label}<select id={id} name={f.name} defaultValue={v} className="field" required={f.required}><option value="">—</option>{options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>{help}</div>;
  return <div>{label}<input id={id} name={f.name} defaultValue={v} className="field" type={f.type === "number" || f.type === "rupees" ? "number" : f.type === "time" ? "time" : "text"} step={f.type === "rupees" ? "1" : undefined} min={f.min} max={f.type === "number" || f.type === "rupees" ? f.max : undefined} maxLength={f.type === "text" ? f.max : undefined} required={f.required} placeholder={f.type === "date" ? "YYYY-MM-DD" : undefined} />{help}</div>;
}
