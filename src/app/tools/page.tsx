import { requireMember } from "@/lib/auth/access";
import TrekKit from "@/features/trekkit/TrekKit";
export const metadata = {
  title: "TrekKit | WanderTrek",
  description: "Smart tools for every journey.",
  manifest: "/tools.webmanifest",
};
export default async function Page() {
  await requireMember();
  return <TrekKit id={0} />;
}
