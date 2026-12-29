// App-Dateien: erst Netz, sonst Kopie. So kommt jede neue Version sofort an und die App läuft auch offline.
// Adressen mit Zusatz (?...) werden nicht abgelegt, dort steht nach einer Anmeldung bei Spotify ein Code, bei Google oder Apple der Ausgang.
// Antwortet das Netz 3 Sekunden lang nicht, kommt die Kopie.
const C = 'disk-1', GEDULD = 3000, RECHT = /^\/(impressum|datenschutz)(\/|$)/; // eigene Seiten, für sie springt nie die App ein
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['/', '/hell.js', '/store.js', '/daten.js', '/phase.js', '/erkunden.js', '/steigern.js', '/gym.js', '/gut.js', '/ort.js', '/eigen.js', '/dauer.js', '/heute.js', '/koerper.js', '/nerv.js', '/rueckblick.js', '/musik.js', '/anmelden.js', '/koerper.bin', '/koerper.webp', '/figur.js', '/three.min.js', '/app.js', '/figtree.woff2'])).then(() => skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const kopie = async () => await caches.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && !RECHT.test(u.pathname) ? await caches.match('/') : null);
  const netz = fetch(e.request).then(async r => {
    if (r.ok && !u.search) { const k = r.clone(); await caches.open(C).then(c => c.put(e.request, k)).catch(() => {}); }
    return r;
  });
  e.waitUntil(netz.catch(() => {}));
  const warte = new Promise(f => setTimeout(f, GEDULD)).then(kopie);
  e.respondWith(Promise.race([netz.catch(async () => await kopie() || Response.error()), warte.then(k => k || netz)]).catch(() => Response.error()));
});
self.addEventListener('push', e => e.waitUntil((async () => {
  let l = [];
  try { l = (await (await fetch('/api/next')).json()).alle || []; } catch (_) {}
  // Kommen zwei Meldungen in derselben Minute, bekommt jede ihre eigene Zeile. Schon Gezeigtes nicht nochmal
  const da = new Set((await registration.getNotifications()).map(n => n.data?.key)), neu = l.filter(m => !da.has(m.key));
  for (const m of neu.length ? neu : l.length ? [{ ...l[0], leise: true }] : [{}]) await registration.showNotification(m.titel || 'Zeit für deinen Rücken', {
    body: m.text || '', icon: '/icon-192.png', badge: '/badge.png', tag: m.art || 'disk', renotify: !m.leise, silent: !!m.leise, data: { key: m.key },
    actions: m.bewegt ? [{ action: 'bewegt', title: 'Habe mich bewegt' }] : [],
  });
})()));
// Der Browser hat das Abo erneuert: neu anmelden, sonst kommen keine Erinnerungen mehr
self.addEventListener('pushsubscriptionchange', e => e.waitUntil((async () => {
  const o = e.oldSubscription?.options, s = e.newSubscription || o && await registration.pushManager.subscribe(o);
  if (s) await fetch('/api/push', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ endpoint: s.endpoint }) });
})().catch(() => {})));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    if (e.action === 'bewegt') {
      const t = new Date().toISOString();
      const r = await fetch('/api/doc', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path: 'log/' + Date.now().toString(36) + 'sw', data: { kind: 'move', t } }) }).catch(() => null);
      if (r && r.ok) return;
      return clients.openWindow('/?bewegt=' + Date.now()); // ohne Netz merkt es sich die App
    }
    const w = (await clients.matchAll({ type: 'window' }))[0];
    return w ? w.focus() : clients.openWindow('/');
  })());
});
