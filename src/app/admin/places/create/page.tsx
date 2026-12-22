import { requireAdmin } from "@/lib/auth/access";
import { categoryList } from "@/features/places/query";
import Editor from "../Editor";
export default async function Create() {
  await requireAdmin();
  return <Editor categories={await categoryList()} />;
}
