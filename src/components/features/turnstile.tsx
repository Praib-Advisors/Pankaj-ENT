"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

// Cloudflare Turnstile (spam protection). The layout publishes the site key in a <meta> tag only when BOTH
// Turnstile keys are configured; without it the hook reports "disabled" and forms work as before.

interface TurnstileApi {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let scriptPromise: Promise<void> | null = null;

function loadScript(): Promise<void> {
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { scriptPromise = null; s.remove(); reject(new Error("Turnstile failed to load")); };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

const subscribe = () => () => {};
const readSiteKey = () => document.querySelector<HTMLMetaElement>('meta[name="turnstile-site-key"]')?.content ?? "";

function Widget({ siteKey, lang, onToken }: { siteKey: string; lang: string; onToken: (token: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let id: string | undefined;
    let cancelled = false;
    loadScript().then(() => {
      if (cancelled || !ref.current || !window.turnstile) return;
      id = window.turnstile.render(ref.current, {
        sitekey: siteKey,
        language: lang,
        callback: (token: string) => onToken(token),
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
      onToken("");
    };
  }, [siteKey, lang, onToken]);
  return (
    <div className="mt-5">
      <div ref={ref} />
      {failed && <p role="alert" className="text-[13.5px] text-alert">{lang === "hi" ? "सुरक्षा जाँच लोड नहीं हुई। पेज रीफ़्रेश करें या अस्पताल को कॉल करें।" : "The security check could not load. Refresh the page or call the hospital."}</p>}
    </div>
  );
}

/** `ready` is true when spam protection is off, or a token is available. Call `reset()` after every submission: tokens are single-use. */
export function useTurnstile(lang: string) {
  const siteKey = useSyncExternalStore(subscribe, readSiteKey, () => "");
  const [token, setToken] = useState("");
  const [round, setRound] = useState(0);
  const onToken = useCallback((t: string) => setToken(t), []);
  const reset = useCallback(() => { setToken(""); setRound((n) => n + 1); }, []);
  return {
    token: token || undefined,
    ready: !siteKey || Boolean(token),
    reset,
    widget: siteKey ? <Widget key={round} siteKey={siteKey} lang={lang} onToken={onToken} /> : null,
  };
}
