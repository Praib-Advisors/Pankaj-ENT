import {
  Ear, Wind, Mic, MicVocal, Zap, ShieldPlus, Droplets, AudioLines, Rotate3d, Headphones, MessagesSquare, Flower2, ScanEye, Stethoscope,
  Hospital, Ambulance, CreditCard, BadgeCheck, Microscope, Activity, HeartPulse, Users, CalendarCheck, ClipboardList, Pill, Phone,
  Moon, ScanLine, Gem, SlidersHorizontal,
  type LucideProps,
} from "lucide-react";

const MAP = {
  ear: Ear, wind: Wind, mic: Mic, "mic-vocal": MicVocal, zap: Zap, "shield-plus": ShieldPlus, droplets: Droplets, "audio-lines": AudioLines,
  "rotate-3d": Rotate3d, headphones: Headphones, "messages-square": MessagesSquare, "flower-2": Flower2, "scan-eye": ScanEye, stethoscope: Stethoscope,
  hospital: Hospital, ambulance: Ambulance, "credit-card": CreditCard, "badge-check": BadgeCheck, microscope: Microscope, activity: Activity,
  "heart-pulse": HeartPulse, users: Users, "calendar-check": CalendarCheck, "clipboard-list": ClipboardList, pill: Pill, phone: Phone,
  moon: Moon, "scan-line": ScanLine, gem: Gem, "sliders-horizontal": SlidersHorizontal,
} as const;

export type IconName = keyof typeof MAP;

export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const C = MAP[name as IconName] ?? Stethoscope;
  return <C aria-hidden="true" {...props} />;
}

/** Pastel disc colours (IMCH department grid uses tinted circles with a saturated icon). */
export const DISC_TONES = [
  { bg: "#dfe7ff", fg: "#3441b8" },
  { bg: "#d8f5f2", fg: "#0f8f86" },
  { bg: "#fde7ef", fg: "#c2185b" },
  { bg: "#ece4fb", fg: "#6a1b9a" },
  { bg: "#fff1db", fg: "#c26a00" },
  { bg: "#e3f2fd", fg: "#1565c0" },
];
