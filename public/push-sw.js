// KFD FTEP push notification service worker.
// Messages are data-only Firebase Cloud Messaging pushes sent by the Apps Script:
// { data: { title, body, url } }.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let msg = {};
  try { msg = event.data ? event.data.json() : {}; } catch (e) { msg = {}; }
  const d = msg.data || msg.notification || {};
  const base = self.registration.scope;
  event.waitUntil(self.registration.showNotification(d.title || 'KFD FTEP', {
    body: d.body || '',
    icon: base + 'icons/icon-192.png',
    badge: base + 'icons/icon-192.png',
    tag: d.tag || undefined,
    data: { url: d.url || base },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.registration.scope) && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) return c.navigate(url);
        return;
      }
    }
    return self.clients.openWindow(url);
  })());
});
