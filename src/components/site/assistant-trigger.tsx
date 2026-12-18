"use client";

/** Opens the ENT Assistant panel (the assistant listens for the "ent-ai:toggle" event). */
export function AssistantTrigger({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={() => window.dispatchEvent(new CustomEvent("ent-ai:open"))} className={className}>
      {children}
    </button>
  );
}
