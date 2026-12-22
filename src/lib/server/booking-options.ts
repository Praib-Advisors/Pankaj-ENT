import "server-only";
import type { Db } from "./db";
import { pick, type Lang } from "@/i18n/dictionaries";
import { getSpecialities, getPublishedTreatments, getDoctors } from "./content";

export interface BookingOptions {
  departments: { id: string; slug: string; name: string; services: { id: string; slug: string; name: string }[] }[];
  doctors: { id: string; slug: string; name: string; designation: string; photo: string | null; photoAlt: string | null }[];
}

/** Speciality and doctor choices for the booking form: published services and active doctors accepting online requests only. */
export async function bookingOptions(db: Db, lang: Lang): Promise<BookingOptions> {
  const [specs, treatments, doctors] = await Promise.all([getSpecialities(db), getPublishedTreatments(db), getDoctors(db)]);
  return {
    departments: specs.map((s) => ({ id: s.id, slug: s.slug, name: pick(s, "name", lang), services: treatments.filter((t) => t.speciality_id === s.id).map((t) => ({ id: t.id, slug: t.slug, name: pick(t, "short_title", lang) })) })),
    doctors: doctors.filter((d) => d.accepts_online_booking === 1).map((d) => ({ id: d.id, slug: d.slug, name: pick(d, "full_name", lang), designation: pick(d, "designation", lang) ?? "", photo: d.photo ?? null, photoAlt: d.photo_alt ?? null })),
  };
}

/** `date` and `time` come from the ENT Assistant: a date and an open time (slot start or time-of-day window) the visitor already picked. */
export interface Preselect { speciality: string; doctorId: string; date?: string; time?: string }

/** Works out the preselected speciality / doctor from the booking link: ?speciality, ?treatment, ?doctor or ?page=<path the visitor came from>. */
export function preselection(o: BookingOptions, q: { speciality?: string; treatment?: string; doctor?: string; page?: string; date?: string; time?: string }): Preselect {
  const services = o.departments.flatMap((d) => d.services);
  const parts = (q.page ?? "").split("/").filter(Boolean);
  let service = services.find((s) => s.id === q.treatment);
  let dept = o.departments.find((d) => d.id === q.speciality);
  let doctor = o.doctors.find((d) => d.id === q.doctor);
  if (parts[0] === "specialities") dept ??= o.departments.find((d) => d.slug === parts[1]);
  else if (parts[0] === "doctors") doctor ??= o.doctors.find((d) => d.slug === parts[1]);
  else if (parts.length === 1) service ??= services.find((s) => s.slug === parts[0]);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.date ?? "") ? q.date : undefined;
  const time = date && /^(\d{2}:\d{2}|morning|afternoon|evening)$/.test(q.time ?? "") ? q.time : undefined;
  return { speciality: service ? `trt:${service.id}` : dept ? `dept:${dept.id}` : "general", doctorId: doctor?.id ?? "any", ...(date ? { date } : {}), ...(time ? { time } : {}) };
}
