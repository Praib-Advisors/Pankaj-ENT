import { getDb, getEnv } from "@/lib/server/db";
import { json, fail } from "@/lib/server/api";

// LOCAL DEVELOPMENT ONLY: the emails that would have been sent while no email provider is configured.
export async function GET(req: Request) {
  const env = await getEnv();
  const host = new URL(req.url).hostname;
  if (env.APP_ENV !== "development" || !["localhost", "127.0.0.1"].includes(host)) return fail(404, "not_found", "Not found");
  const to = new URL(req.url).searchParams.get("to") ?? "";
  const rows = (await (await getDb()).prepare("SELECT template, to_address, subject, text_body, html_body, created_at FROM email_test_outbox WHERE (? = '' OR to_address = ?) ORDER BY created_at DESC, rowid DESC LIMIT 20").bind(to, to).all()).results;
  return json({ note: "Local test outbox. Nothing here was delivered.", emails: rows });
}
