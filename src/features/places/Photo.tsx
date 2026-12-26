"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { Mountain } from "lucide-react";
import type { Row } from "./fields";
export default function Photo(props: Parameters<typeof PhotoContent>[0]) {
  const { photo, slug, index } = props;
  return (
    <PhotoContent
      key={JSON.stringify([photo?.url, photo?.placeRef, photo?.photoIndex, slug, index])}
      {...props}
    />
  );
}
function PhotoContent({
  photo,
  alt,
  slug,
  index = -1,
  eager = false,
}: {
  photo?: Row;
  alt: string;
  slug?: string;
  index?: number;
  eager?: boolean;
}) {
  const [preview, setPreview] = useState(false);
  const [resolved, setResolved] = useState<Row>(),
    [broken, setBroken] = useState(false);
  useEffect(() => {
    if (!photo?.placeRef || !slug) return;
    const c = new AbortController();
    fetch("/api/places/" + slug + "/photo?index=" + index, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setResolved)
      .catch(() => {});
    return () => c.abort();
  }, [photo?.placeRef, slug, index]);
  const item = resolved || photo;
  if (!item?.url || broken)
    return (
      <div className="absolute inset-0 grid place-content-center bg-gradient-to-br from-emerald-700 to-teal-950 text-white/40">
        <Mountain size={56} />
      </div>
    );
  const src = (preview ? item.preview : item.url).replace(
    /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/)/,
    "$1f_auto,q_auto,w_" + (eager ? 1800 : 900) + "/$2",
  );
  const provider =
    item.source === "Pixabay"
      ? "https://pixabay.com/"
      : item.source === "Unsplash"
        ? "https://unsplash.com/?utm_source=wandertrek&utm_medium=referral"
        : item.source === "Pexels"
          ? "https://www.pexels.com/"
          : "";
  return (
    <>
      <Image
        src={src}
        alt={item.alt || item.title || alt}
        fill
        unoptimized={!src.startsWith("https://res.cloudinary.com/")}
        sizes={eager ? "100vw" : "(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw"}
        loader={
          src.startsWith("https://res.cloudinary.com/")
            ? ({ src, width }) => src.replace(/q_auto,w_\d+\//, "q_auto,w_" + width + "/")
            : undefined
        }
        loading={eager ? "eager" : "lazy"}
        className="object-cover transition duration-700 group-hover:scale-105"
        onError={() => (item.preview && !preview ? setPreview(true) : setBroken(true))}
      />
      {(item.attribution || item.source) && (
        <span className="absolute bottom-1 right-1 z-10 max-w-[95%] break-words rounded bg-black/70 px-2 py-1 text-xs text-white">
          {provider && item.creditUrl?.startsWith("https://") ? (
            <>
              <a className="underline" target="_blank" rel="noreferrer" href={item.creditUrl}>
                {item.attribution}
              </a>{" "}
              on{" "}
              <a className="underline" target="_blank" rel="noreferrer" href={provider}>
                {item.source}
              </a>
            </>
          ) : (
            [item.source, item.attribution].filter(Boolean).join(" · ")
          )}
        </span>
      )}
    </>
  );
}
