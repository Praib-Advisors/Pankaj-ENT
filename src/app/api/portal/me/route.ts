import { json } from "@/lib/server/api";
import { currentPatient } from "@/lib/server/patient-session";
import { publicAccount } from "@/lib/portal";

// GET /api/portal/me — the signed-in patient (own details only), or null.
export async function GET() {
  const me = await currentPatient();
  return json({ account: me ? publicAccount(me.account) : null });
}
