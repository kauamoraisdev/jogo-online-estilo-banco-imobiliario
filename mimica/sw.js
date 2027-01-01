/* guarda o jogo no celular para abrir sem internet; com internet pega sempre a versao nova */
const C = 'mimica-1', F = ['./', 'index.html', 'tela.css?v=1', 'cartas.js?v=1', 'jogo.js?v=1', 'fontes/dela.woff2', 'fontes/figtree.woff2', 'icone.png', 'app.webmanifest'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('mimica-') && k !== C).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return; e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./')))); });
