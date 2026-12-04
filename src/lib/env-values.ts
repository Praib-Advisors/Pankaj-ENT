/** A value copied from the example file but not filled in yet. Treated exactly like "not configured". */
export const isPlaceholder = (v: string | null | undefined) => !v || /PASTE_|REPLACE_|^<.*>$/i.test(v.trim());
export const realValue = (v: string | null | undefined) => (isPlaceholder(v) ? undefined : v!.trim());
