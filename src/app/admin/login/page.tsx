import { redirect } from "next/navigation";
import Image from "next/image";
import { getCurrentStaff } from "@/lib/server/auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentStaff()) redirect("/admin/");
  return (
    <main className="grid min-h-screen place-items-center bg-gradient-to-br from-navy to-blue-1 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <Image src="/media/brand/pankaj-ent-logo.webp" alt="Pankaj ENT Hospital" width={889} height={240} unoptimized className="mx-auto h-12 w-auto" />
        <h1 className="mt-6 text-center text-[22px] font-semibold text-navy">Staff sign in</h1>
        <p className="mt-1 text-center text-[13px] text-body">Authorised hospital staff only. Activity is logged.</p>
        <LoginForm />
      </div>
    </main>
  );
}
