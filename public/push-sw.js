/* Phone notifications for reminders. Loaded into the app's service worker. */
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: 'Hatch & Bloom', body: event.data ? event.data.text() : '' };
  }
  // Buttons under the reminder (Android and desktop; iPhones show the reminder without them).
  const actions = Array.isArray(data.actions)
    ? data.actions.filter((a) => a && typeof a.action === 'string' && typeof a.title === 'string').slice(0, 2)
    : [];
  event.waitUntil(
    self.registration.showNotification(data.title || 'Hatch & Bloom', {
      body: data.body || '',
      tag: data.tag,
      // A newer reminder with the same tag replaces the old one and still buzzes.
      renotify: !!data.tag,
      // Important ones (the trigger injection) stay until they're dealt with.
      requireInteraction: !!data.urgent,
      timestamp: Date.now(),
      icon: 'pwa-192x192.png',
      // The small outline in the status bar on Android: white on clear.
      badge: 'notification-badge-96.png',
      vibrate: data.urgent ? [120, 60, 120, 60, 240] : [80, 40, 80],
      actions,
      data: { url: data.url || '', taken: typeof data.taken === 'string' ? data.taken : '' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const info = event.notification.data || {};
  let path = info.url || '';
  // "Taken" opens the app, which marks that dose as taken and says so.
  if (event.action === 'taken' && info.taken) path = '#/medication?taken=' + encodeURIComponent(info.taken);
  const target = new URL('./' + path, self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const win of windows) {
        if ('focus' in win) {
          if ('navigate' in win) win.navigate(target).catch(() => {});
          return win.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
