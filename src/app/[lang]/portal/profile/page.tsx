import type { Lang } from "@/i18n/dictionaries";
import { PortalShell } from "@/components/portal/shell";
import { ProfileForms } from "@/components/portal/account-forms";
import { publicAccount } from "@/lib/portal";
import { portalMetadata, portalPage } from "../_lib";

export async function generateMetadata({ params }: { params: Promise<{ lang: Lang }> }) { return portalMetadata((await params).lang, "My Profile", "मेरी प्रोफ़ाइल"); }

export default async function Profile({ params }: { params: Promise<{ lang: Lang }> }) {
  const { lang } = await params;
  const { account, L } = await portalPage(lang, "/portal/profile/");
  return (
    <PortalShell lang={lang} active="profile" name={account.full_name}>
      <h1 className="sr-only">{L("My Profile", "मेरी प्रोफ़ाइल")}</h1>
      <ProfileForms lang={lang} account={publicAccount(account)} />
    </PortalShell>
  );
}
