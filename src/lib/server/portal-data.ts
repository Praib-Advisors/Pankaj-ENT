// Everything the patient portal shows, loaded strictly for the signed-in account.
import type { Db } from "./db";
import { appointmentsForAccount, isAwaitingPayment, sweepExpiredHolds, type AppointmentSummary } from "./booking";
import type { SiteSettings } from "./settings";
import { patientView, type PatientView } from "./patient-view";
import { claimVerifiedAppointments } from "./accounts";
import { refundsFor } from "./receipts";
import { todayIST } from "../time";

export interface PortalItem { a: AppointmentSummary; view: PatientView; refunds: Awaited<ReturnType<typeof refundsFor>>; group: "upcoming" | "completed" | "cancelled" | "past"; outstandingPaise: number }

export async function portalItems(db: Db, env: Partial<CloudflareEnv>, s: SiteSettings, accountId: string, o: { lang: "en" | "hi"; siteUrl: string; secret: string }): Promise<PortalItem[]> {
  await sweepExpiredHolds(db);
  await claimVerifiedAppointments(db, accountId);
  const list = await appointmentsForAccount(db, accountId);
  const today = todayIST();
  return Promise.all(list.map(async (a) => {
    const [view, refunds] = await Promise.all([patientView(db, env, s, a, { ...o, viewerAccountId: accountId }), refundsFor(db, a.id)]);
    const active = ["requested", "pending_confirmation", "confirmed", "checked_in", "in_consultation", "rescheduled"].includes(a.status);
    const group = a.status === "cancelled" ? "cancelled" : a.status === "completed" ? "completed" : active && a.appointment_date >= today ? "upcoming" : "past";
    const owes = a.status !== "cancelled" && a.status !== "no_show" && ["not_required", "pending", "failed"].includes(a.payment_status) && !(isAwaitingPayment(a) && !view.holdExpiresAt);
    return { a, view, refunds, group, outstandingPaise: owes ? a.fee_paise ?? 0 : 0 } as PortalItem;
  }));
}
