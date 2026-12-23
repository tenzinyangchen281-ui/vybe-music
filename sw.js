const CACHE_NAME = "vybe-shell-v23";
const APP_SHELL = ["./", "./index.html", "./manifest.json", "./icons/vybe.svg"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("vybe-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Always check the live app shell first while online. This prevents a stale
  // service-worker cache from keeping an old VYBE configuration on screen.
  if (request.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    event.respondWith(
      fetch(request, { cache: "no-store" }).then(response => {
        if (response.ok) {
          const copy = response.clone();
          const shellUrl = new URL("./index.html", self.registration.scope).href;
          caches.open(CACHE_NAME).then(cache => cache.put(shellUrl, copy));
        }
        return response;
      }).catch(async () => {
        const shellUrl = new URL("./index.html", self.registration.scope).href;
        return (await caches.match(shellUrl)) || (await caches.match("./")) || Response.error();
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response.ok && request.destination !== "audio") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    }))
  );
});
