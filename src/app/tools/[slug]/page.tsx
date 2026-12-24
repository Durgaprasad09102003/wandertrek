import TrekKit from "@/features/trekkit/TrekKit";
import { tools } from "@/features/trekkit/registry";
import { notFound } from "next/navigation";
export function generateStaticParams() {
  return tools.map(({ slug }) => ({ slug }));
}
type Props = { params: Promise<{ slug: string }> };
async function current({ params }: Props) {
  const { slug } = await params;
  return tools.find((t) => t.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const t = await current(props),
    title = t.name + " | TrekKit",
    url = new URL(t.route, process.env.APP_URL || "http://localhost:3000").href;
  return {
    title,
    description: t.description,
    alternates: { canonical: url },
    keywords: t.keywords,
    openGraph: { title, description: t.description, url },
    manifest: "/tools.webmanifest",
  };
}
export default async function Page(props: Props) {
  return <TrekKit id={(await current(props)).id} />;
}
