// Staff-facing status names. The stored values are unchanged; "requested" is what the hospital calls Pending.
const NAMES: Record<string, string> = {
  requested: "Pending", pending_confirmation: "Pending (follow-up needed)", confirmed: "Confirmed", rescheduled: "Rescheduled",
  checked_in: "Checked in", in_consultation: "In consultation", completed: "Completed", cancelled: "Cancelled", no_show: "No Show",
};
export const statusName = (s: string) => NAMES[s] ?? s.replace(/_/g, " ");
