import { requireAdmin } from "@/lib/auth/access";
import { Counts, load } from "@/features/trekkit/store";
import Admin from "./Admin";
import "@/features/trekkit/kit.css";
export default async function Page() {
  await requireAdmin();
  const counts: Record<string, number> = {};
  for (const row of await Counts.find({})) counts[row.id] = row.count;
  return (
    <Admin
      reference={await load("reference")}
      counts={counts}
      initial={await load("config")}
    />
  );
}
