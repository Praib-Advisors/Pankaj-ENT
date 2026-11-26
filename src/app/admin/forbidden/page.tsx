import Link from "next/link";
import { requireStaff } from "@/lib/server/auth";

export const metadata = { title: "Access denied" };

export default async function Forbidden() {
  await requireStaff();
  return (
    <div className="mx-auto max-w-lg rounded-xl bg-white p-10 text-center shadow-sm">
      <p className="text-[56px] font-bold text-navy">403</p>
      <h1 className="text-xl font-semibold">You don&apos;t have access to that area</h1>
      <p className="mt-2 text-body">Your role does not include this permission. Ask a Super Admin if you need access.</p>
      <Link href="/admin/" className="btn-pill primary mt-6">Back to dashboard</Link>
    </div>
  );
}
