"use client";

import { useEffect, useRef, useState } from "react";
import { VolumeX } from "lucide-react";

/**
 * Plays (muted) only while it is on screen, and pauses when scrolled away.
 * Nothing is downloaded on page load: the file is attached only when the visitor nears it.
 * No autoplay for reduced-motion or data-saver visitors; they get the play button instead.
 */
export function ScrollVideo({ src, poster, title, soundLabel }: { src: string; poster: string; title: string; soundLabel: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const userPaused = useRef(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const auto = !saveData && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Attach the source shortly before it scrolls into view (and always before playing).
    const attach = () => { if (!v.getAttribute("src")) v.setAttribute("src", src); };
    const nearObs = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { attach(); nearObs.disconnect(); } }, { rootMargin: "400px 0px" });
    nearObs.observe(v);

    const playObs = new IntersectionObserver(([e]) => {
      if (e && e.intersectionRatio >= 0.5) {
        if (auto && !userPaused.current) { attach(); v.play().catch(() => {}); }
      } else if (!v.paused) {
        v.pause();
      }
    }, { threshold: [0, 0.5] });
    playObs.observe(v);

    return () => { nearObs.disconnect(); playObs.disconnect(); };
  }, [src]);

  return (
    <div className="relative aspect-video overflow-hidden rounded-[14px] bg-navy shadow-[var(--shadow-card)]">
      <video
        ref={ref}
        poster={poster}
        muted={muted}
        playsInline
        controls
        preload="none"
        aria-label={title}
        className="size-full object-cover"
        // A pause while the video is still on screen came from the visitor (or the video ended): don't restart it.
        onPause={(e) => { if (document.visibilityState === "visible" && isOnScreen(e.currentTarget)) userPaused.current = true; }}
        onPlay={() => { userPaused.current = false; }}
        onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
      />
      {muted && (
        <button type="button" onClick={() => { const v = ref.current; if (!v) return; v.muted = false; setMuted(false); userPaused.current = false; v.play().catch(() => {}); }}
          className="absolute right-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3.5 py-2 text-[13.5px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/75">
          <VolumeX className="size-4" aria-hidden />{soundLabel}
        </button>
      )}
    </div>
  );
}

/** True when at least half the element is in the viewport (a pause there was the visitor's, not ours). */
function isOnScreen(el: Element) {
  const r = el.getBoundingClientRect();
  const visible = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
  return visible >= r.height * 0.5;
}
