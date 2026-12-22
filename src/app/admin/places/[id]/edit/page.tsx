import { requireAdmin } from "@/lib/auth/access";
import { byId, categoryList } from "@/features/places/query";
import { notFound } from "next/navigation";
import Editor from "../../Editor";
export default async function Edit({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[\da-f]{24}$/i.test(id)) notFound();
  const p = await byId(id).catch(() => null);
  if (!p || p.deletedAt) notFound();
  return (
    <Editor initial={p} categories={await categoryList()} preview={!!(await searchParams).preview} />
  );
}
