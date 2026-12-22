import { googleMessage } from "@/lib/auth/google/errors";
import { notFound, redirect } from "next/navigation";
import { pages, type Page } from "@/features/settings/config";
import { account } from "@/lib/auth/session";
import { snapshot } from "@/lib/settings/data";
import Settings from "@/components/settings/Settings";
import pkg from "../../../../package.json";
export default async function Section({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ error?: string; verified?: string }>;
}) {
  const { section } = await params;
  if (!Object.hasOwn(pages, section)) notFound();
  const a = await account();
  if (!a) redirect("/login");
  const q = await searchParams;
  return (
    <Settings
      key={section}
      page={section as Page}
      user={await snapshot(a)}
      version={pkg.version}
      notice={
        q.error
          ? googleMessage(q.error) || "Google verification unsuccessful. Please try again."
          : q.verified
            ? "Google identity verified."
            : ""
      }
    />
  );
}
