import type { Results } from "./useResults";
export default function Pagination({ data, onPage }: { data: Results; onPage: (p: number) => void }) {
  const pages = Math.ceil(data.total / data.limit);
  return pages > 1 ? (
    <nav
      aria-label="Destination pages"
      className="my-8 flex flex-wrap items-center justify-center gap-2 sm:gap-4"
    >
      <button className="pill" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
        Previous
      </button>
      {data.page} / {pages}
      <button className="pill" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>
        Next
      </button>
    </nav>
  ) : null;
}
