// Retire the former public toolkit cache for browsers with an existing registration.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await caches.delete("trekkit-v1");
      await self.clients.claim();
      await self.registration.unregister();
    })(),
  );
});
