import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/auth";
import { getDb } from "@/lib/server/db";
import { resourceByKey, getRow, loadRefOptions } from "@/lib/server/admin-resources";
import { ActionForm, FieldInput } from "@/components/admin/resource-form";
import { saveResourceAction, deleteResourceAction } from "../../../actions";

type P = { params: Promise<{ resource: string; id: string }> };

export default async function ResourceEdit({ params }: P) {
  const { resource, id } = await params;
  const res = resourceByKey(resource);
  if (!res) notFound();
  await requireStaff(res.perm);
  const db = await getDb();
  const isNew = id === "new";
  if (isNew && !res.canCreate) notFound();
  const row = isNew ? {} : await getRow(db, res, id);
  if (!row) notFound();
  const refs = await loadRefOptions(db, res);
  const defaults: Record<string, unknown> = isNew ? Object.fromEntries(res.fields.map((f) => [f.name, f.name === res.statusField ? "draft" : f.name === "active" ? 1 : f.name === "accepts_online_booking" ? 1 : f.name === "capacity" ? 1 : f.name === "status_code" ? "301" : f.name === "level" ? "info" : f.name === "locale" ? "en" : undefined])) : row;
  const del = deleteResourceAction.bind(null, res.key, id);
  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`/admin/r/${res.key}/`} className="text-sm text-blue-1 underline">← {res.title}</Link>
      <h1 className="mt-2 text-[26px] font-semibold text-navy">{isNew ? `New ${res.singular}` : `Edit ${res.singular}`}</h1>
      {res.help && <p className="mt-1 text-sm text-body">{res.help}</p>}
      {res.statusField && <p className="mt-2 rounded-lg bg-[#fff8ea] p-3 text-[13px] text-[#6b4a00]">Saving as a draft never changes the public site. Publishing requires the Hospital Manager or Super Admin role. Public pages show a clinical-review notice until a reviewer is recorded.</p>}
      <ActionForm action={saveResourceAction.bind(null, res.key, id)} submit={isNew ? "Create" : "Save changes"} className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2">{res.fields.map((f) => <FieldInput key={f.name} f={f} value={defaults[f.name]} options={refs[f.name]} />)}</div>
      </ActionForm>
      {!isNew && res.canDelete && <form action={del} className="mt-6"><button className="rounded-full border border-alert px-5 py-2 text-sm font-medium text-alert hover:bg-alert hover:text-white">Delete this {res.singular}</button></form>}
    </div>
  );
}
