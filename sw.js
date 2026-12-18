const prefix = "goldleaf-web:" + self.registration.scope + ":";
const cacheName = prefix + "15";
const assets = [
  "./", "./index.html", "./styles.css", "./app.js", "./game.js", "./catalog.js",
  "./scratch.js", "./meadow.js", "./new-clues.js", "./manifest.webmanifest", "./assets/goldleaf.png", "./assets/goldleaf-pixel.ttf"
];
const assetUrls = new Set(assets.map(path => new URL(path, self.registration.scope).href));

self.addEventListener("install", event => {
  const requests = [...assetUrls].map(url => new Request(url, { cache: "reload" }));
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  const isHome = request.mode === "navigate" && url.origin === scope.origin &&
    (url.pathname === scope.pathname || url.pathname === scope.pathname + "index.html");
  if (!isHome && !assetUrls.has(url.href)) return;

  event.respondWith(caches.open(cacheName).then(async cache => {
    const cached = await cache.match(isHome ? "./" : request);
    return cached ?? fetch(request);
  }));
});
