import { cn } from "@/lib/utils";

/**
 * The ENT Assistant robot (the hospital's chosen assistant logo). Animated with CSS only: it floats, blinks (eyelids in
 * the screen colour close over the eyes), and its sparkle twinkles. `wave` makes it wave once; reduced motion stops it all.
 * Positions are percentages of the square image (assistant-bot-*.webp).
 */
export function BotAvatar({ size = 64, animated = true, wave = false, className }: { size?: number; animated?: boolean; wave?: boolean; className?: string }) {
  const eye = (left: string) => (
    <>
      <span className="bot-lid bot-lid-top" style={{ left, top: "47.6%", width: "10.2%", height: "7.2%", animationPlayState: animated ? "running" : "paused" }} />
      <span className="bot-lid bot-lid-bottom" style={{ left, top: "54.6%", width: "10.2%", height: "7.2%", animationPlayState: animated ? "running" : "paused" }} />
    </>
  );
  return (
    <span className={cn("relative inline-block shrink-0", animated && "bot-float", className)} style={{ width: size, height: size }} aria-hidden>
      <span className={cn("absolute inset-0 block", wave ? "bot-wave" : "bot-wave-hover")} style={{ transformOrigin: "50% 85%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- small fixed-size logo with its own srcset; the media loader's smallest width is 480px */}
        <img src="/media/assistant-bot-192.webp" srcSet="/media/assistant-bot-96.webp 96w, /media/assistant-bot-192.webp 192w, /media/assistant-bot-384.webp 384w" sizes={`${size}px`} width={size} height={size} alt="" decoding="async" className="block size-full select-none" draggable={false} />
        {animated && (
          <>
            {eye("28.4%")}
            {eye("61.9%")}
            <span className="bot-twinkle" style={{ left: "66%", top: "15.5%", width: "15%", height: "15%" }} />
          </>
        )}
      </span>
    </span>
  );
}
