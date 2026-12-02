// Service worker: guarda a plataforma e as bibliotecas externas (Tailwind, FontAwesome, Tone.js, fontes) para uso offline.
// Ao publicar uma nova versão, aumente o número em V para os alunos receberem as mudanças.
const V = 'mestre-teclado-v6';
const CORE = [
  './', './index.html', './manifest.webmanifest', './icon.svg', './css/style.css', './css/theme-light.css',
  './js/data.js', './data/content.js', './data/journey-data.js', './js/utils.js', './js/profile.js', './js/a11y.js', './js/audio.js',
  './js/ui.js', './js/engine.js', './js/extras.js', './js/students.js', './js/editor.js', './js/sim.js', './js/journey.js',
  './js/lab.js', './js/teacher.js', './js/home.js', './js/main.js'
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  const ok = u.origin === location.origin || /(^|\.)(cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.host);
  if (!ok) return;
  // Mostra o que está em cache na hora e atualiza em segundo plano
  e.respondWith(caches.open(V).then(c => c.match(e.request).then(hit => {
    const net = fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
