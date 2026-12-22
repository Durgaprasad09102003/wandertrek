import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock, Wallet } from "lucide-react";
import { locationText, price, type Destination } from "./fields";
import Photo from "./Photo";
export default function Card({
  place: p,
  children,
}: {
  place: Destination;
  children?: React.ReactNode;
}) {
  const time = p.bestTimeToVisit;
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border rule bg-[var(--paper)] shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Photo photo={p.coverImage} slug={p.slug} alt={p.name} />
        <div className="absolute top-4 left-4 flex gap-2 text-xs font-semibold text-white">
          {[
            p.categories?.[0],
            p.isFeatured ? "Featured" : p.isHiddenGem ? "Hidden gem" : p.isTrending ? "Trending" : "",
          ]
            .filter(Boolean)
            .map((label, i) => (
              <span key={i} className="rounded-full bg-black/65 px-3 py-1">
                {label}
              </span>
            ))}
        </div>
      </div>
      <div className="flex grow flex-col gap-3 p-5">
        <div>
          <p className="muted truncate">{locationText(p)}</p>
          <h3 className="truncate !text-2xl">{p.name}</h3>
        </div>
        <p className="muted line-clamp-2 min-h-11">{p.shortDescription}</p>
        <div className="mt-auto grid gap-2 border-t rule pt-4 text-sm">
          <span className="flex items-center gap-2 truncate">
            <CalendarDays size={16} />
            {time?.bestMonths || time?.season || "Season not listed"}
          </span>
          <span className="flex items-center gap-2">
            <Clock size={16} />
            {time?.duration ? time.duration + " days" : "Duration not listed"}
          </span>
          <span className="flex items-center gap-2">
            <Wallet size={16} />
            {price(p) ? "Est. " + price(p) + " / person" : "Budget not listed"}
          </span>
        </div>
        <Link href={"/places/" + p.slug} className="pill primary mt-2" aria-label={"Explore " + p.name}>
          Explore <ArrowUpRight size={16} />
        </Link>
        {children}
      </div>
    </article>
  );
}
