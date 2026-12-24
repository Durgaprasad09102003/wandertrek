import TrekKit from "@/features/trekkit/TrekKit";
export const metadata = {
  title: "TrekKit | WanderTrek",
  description: "Smart tools for every journey.",
  manifest: "/tools.webmanifest",
};
export default function Page() {
  return <TrekKit id={0} />;
}
