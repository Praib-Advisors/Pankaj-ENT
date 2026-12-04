// Role-based access control: explicit permission lists per role.
// Enforced server-side in every admin page, server action and API route (requirePermission).

export const PERMISSIONS = {
  "dashboard.view": "View the admin dashboard",
  "appointments.view_all": "View all appointments",
  "appointments.view_own": "View appointments assigned to the linked doctor profile only",
  "appointments.manage": "Confirm, cancel, reschedule, check in and complete appointments",
  "appointments.notes": "Add internal notes to appointments the user can view",
  "appointments.export": "Export appointment lists (CSV)",
  "opd.manage": "Manage OPD token queues",
  "patients.view": "View basic patient records and appointment history",
  "patients.account_support": "Help patients with their online account (verify mobile, correct contact details, issue a recovery link, link bookings)",
  "enquiries.manage": "View and update enquiries and callback requests",
  "doctors.manage": "Create and edit doctor profiles",
  "schedules.manage": "Manage doctor schedules, holidays, leave and overrides",
  "content.manage": "Create and edit website content (drafts)",
  "content.publish": "Publish or unpublish website content",
  "media.manage": "Upload and manage media",
  "insurance.manage": "Manage insurer/TPA directory",
  "testimonials.manage": "Review testimonials and record consent",
  "seo.manage": "Manage SEO metadata and redirects",
  "notifications.manage": "Manage notification templates and view delivery logs",
  "payments.view": "View payment orders and status",
  "payments.record": "Record consultation fees received at the hospital (issues a receipt)",
  "payments.refund": "Issue refunds (online through Razorpay, or at the hospital counter)",
  "users.manage": "Create staff accounts and assign roles",
  "audit.view": "View audit logs",
  "settings.manage": "Manage website settings",
  "flags.manage": "Enable or disable feature flags",
} as const;

export type Permission = keyof typeof PERMISSIONS;

const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLES: Record<string, { name: string; description: string; permissions: Permission[] }> = {
  super_admin: { name: "Super Admin", description: "Full access including staff accounts and roles.", permissions: ALL },
  hospital_manager: {
    name: "Hospital Manager",
    description: "Operations and content oversight; cannot manage staff accounts.",
    permissions: ALL.filter((p) => p !== "users.manage" && p !== "appointments.view_own"),
  },
  receptionist: {
    name: "Receptionist",
    description: "Appointments, walk-in bookings, fees received at the counter, doctor availability, OPD queue, enquiries. No content, settings, refunds or staff access.",
    permissions: ["dashboard.view", "appointments.view_all", "appointments.manage", "appointments.notes", "appointments.export", "opd.manage", "patients.view", "enquiries.manage", "payments.record", "schedules.manage", "patients.account_support"],
  },
  doctor: {
    name: "Doctor",
    description: "Own appointments and OPD queue only.",
    permissions: ["dashboard.view", "appointments.view_own", "appointments.notes", "opd.manage"],
  },
  content_editor: {
    name: "Content Editor",
    description: "Website content and media. No patient data access.",
    permissions: ["dashboard.view", "content.manage", "media.manage", "insurance.manage", "testimonials.manage", "seo.manage"],
  },
};

export function hasPermission(perms: ReadonlySet<string> | readonly string[], p: Permission): boolean {
  return Array.isArray(perms) ? perms.includes(p) : (perms as ReadonlySet<string>).has(p);
}
