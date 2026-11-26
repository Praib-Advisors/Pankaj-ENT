import { getDb } from "@/lib/server/db";
import { publicQueue } from "@/lib/server/booking";
import { loadSettings } from "@/lib/server/settings";
import { json } from "@/lib/server/api";
import { todayIST } from "@/lib/time";

// GET /api/public/opd-queue — today's token numbers and their state per doctor. No names or phone numbers.
export async function GET() {
  const db = await getDb();
  const s = await loadSettings(db);
  if (!s.flags.opd_tokens) return json({ enabled: false, doctors: [] });
  const rows = await publicQueue(db, todayIST());
  const byDoctor = new Map<string, { doctor: string; nowServing: number | null; waiting: number[]; completed: number }>();
  for (const r of rows) {
    const d = byDoctor.get(r.doctor_id) ?? { doctor: r.doctor_name, nowServing: null, waiting: [], completed: 0 };
    if (r.status === "in_consultation") d.nowServing = r.token_number;
    else if (r.status === "waiting") d.waiting.push(r.token_number);
    else if (r.status === "completed") d.completed++;
    byDoctor.set(r.doctor_id, d);
  }
  return json({ enabled: true, date: todayIST(), updatedAt: new Date().toISOString(), doctors: [...byDoctor.values()] });
}
