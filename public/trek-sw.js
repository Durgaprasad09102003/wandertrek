// Only cookie-independent toolkit shells and immutable build assets belong here.
const version = "trekkit-v1";
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("trekkit-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== location.origin ||
    url.search ||
    request.headers.has("RSC")
  )
    return;
  const page =
    request.mode === "navigate" && /^\/tools(?:\/[a-z-]+)?$/.test(url.pathname);
  if (
    !page &&
    !url.pathname.startsWith("/_next/static/") &&
    url.pathname !== "/images/munnar.jpg"
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(version),
        stored = await cache.match(request);
      if (!page && stored) return stored;
      try {
        const res = await fetch(request);
        if (
          res.ok &&
          !res.redirected &&
          !/private|no-store/.test(res.headers.get("Cache-Control") || "")
        )
          await cache.put(request, res.clone());
        return res;
      } catch {
        return stored || Response.error();
      }
    })(),
  );
});
