// Círculo — service worker: rede primeiro (no máximo 3 s), cache como reserva, para abrir sem internet.
// Ao mudar ficheiros da app, subir CACHE aqui e VERSAO em app.js.
const CACHE = 'circulo-v1';
const BASE = ['./', './index.html', './estilo.css', './nucleo.js', './icones.js', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png',
  './apple-touch-icon.png', './fonts/nunito-regular.woff2', './fonts/nunito-bold.woff2', './fonts/nunito-extrabold.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  // Só as caches desta app: outras apps do mesmo endereço têm as suas.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('circulo-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), guardado = await c.match(e.request, { ignoreSearch: true });
    const rede = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!guardado) return rede;
    rede.catch(() => {});
    return Promise.race([rede.catch(() => guardado), new Promise(ok => setTimeout(() => ok(guardado), 3000))]);
  })());
});
