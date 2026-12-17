import Image from "@/components/ui/photo";
import manifest from "@/content/media-manifest.json";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

const MEDIA = manifest as Record<string, { width?: number; kind?: string; focus?: string }>;

const mediaName = (src: string | null | undefined) => (src ? /\/media\/(?:w\d+\/)?([a-z0-9-]+)\.\w+$/.exec(src)?.[1] : undefined);

/** True for public-domain / CC0 reference photographs (not taken at the hospital). */
export function isLicensed(src: string | null | undefined): boolean {
  const n = mediaName(src);
  return Boolean(n && MEDIA[n]?.kind === "licensed");
}

/** Stock pictures the hospital asked not to show (they look artificial). */
const REJECTED = new Set(["illus-nose-exam", "lic-tonsillectomy-surgery" /* black and white: never shown */]);

/** True for pictures that look poor in a card: anything narrower than 600px, which a phone (2x screen) has to stretch
    until it is blurry, and the rejected stock pictures. */
export function isWeakImage(src: string | null | undefined): boolean {
  if (!src) return true;
  const n = mediaName(src);
  if (!n) return false;
  if (REJECTED.has(n)) return true;
  const w = MEDIA[n]?.width;
  return typeof w === "number" && w < 600;
}

/** Icon for each facility, used when it has no good photograph. */
export const FACILITY_ICON: Record<string, string> = {
  audiology: "audio-lines", endoscopy: "scan-eye", "vertigo-clinic": "rotate-3d", "speech-therapy": "messages-square", "voice-clinic": "mic-vocal",
  "allergy-clinic": "flower-2", "operation-theatre": "activity", "medical-store": "pill", ambulance: "ambulance", "insurance-desk": "credit-card",
  "hearing-aid-trial": "headphones", "hearing-aid-programming": "sliders-horizontal", "sleep-lab": "moon", "ear-ct-diagnostics": "scan-line", "ear-nose-piercing": "gem",
};

/** The existing service page for a facility. Facilities without their own page keep their card on Facilities & Diagnostics. */
const FACILITY_PAGE: Record<string, string> = {
  audiology: "/audiometry-in-lucknow/", "vertigo-clinic": "/vertigo-clinic/", endoscopy: "/endoscopy/", "speech-therapy": "/speech-therapy/",
  "voice-clinic": "/voice-clinic/", "allergy-clinic": "/allergy-clinic/", "hearing-aid-trial": "/hearing-aids/", "hearing-aid-programming": "/hearing-aids/",
  "sleep-lab": "/snoring-sleep-apnea-treatment-in-lucknow/", "insurance-desk": "/insurance-tpa/",
};
/** Service page for a facility card, if it has one (and it is not the page the card is on). */
export function facilityServicePath(slug: string, currentPath?: string): string | null {
  const page = FACILITY_PAGE[slug];
  return page && page !== currentPath ? page : null;
}
/** Link target for a facility card: its service page, or its card on Facilities & Diagnostics. */
export function facilityPath(slug: string, currentPath?: string): string {
  return facilityServicePath(slug, currentPath) ?? `/facilities-diagnostics/#${slug}`;
}

/** Fills its (positioned, sized) parent with the photo, or with a soft gradient and the given icon when the photo is weak. */
/** True when the card has a real picture to show. Cards without one show no picture area at all (never an empty icon box). */
export function hasPicture(src: string | null | undefined): boolean {
  return Boolean(src) && !isWeakImage(src);
}

export function CardPic({ src, alt = "", sizes, icon, className }: { src: string | null | undefined; alt?: string; sizes: string; icon: string; className?: string }) {
  // Portrait pictures in wide cards are framed on their subject (manifest "focus"), not cut through the middle.
  if (src && !isWeakImage(src)) return <Image src={src} alt={alt} fill sizes={sizes} className={cn("object-cover", className)} style={MEDIA[mediaName(src) ?? ""]?.focus ? { objectPosition: MEDIA[mediaName(src) ?? ""]?.focus } : undefined} />;
  return (
    <span className="absolute inset-0 grid place-items-center overflow-hidden bg-gradient-to-br from-[#e8f4ff] via-[#f3f3ff] to-[#dcfaf5]" role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <span className="absolute -right-10 -top-10 size-36 rounded-full bg-white/60" />
      <span className="absolute -bottom-12 -left-8 size-32 rounded-full bg-[#1accbf]/10" />
      <span className="relative grid size-20 place-items-center rounded-full bg-white text-[#13609f] shadow-[0_18px_40px_-18px_rgb(19_96_159/0.6)]"><Icon name={icon} className="size-10" strokeWidth={1.6} /></span>
    </span>
  );
}
