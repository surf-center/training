// Stack: shows the reminders the push Worker sends. No caching: the app always loads fresh from the network.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// app-icon badge (20-12): the number of Stack notifications still on the lock screen / in the notification centre, like WhatsApp
const badge = () => self.registration.getNotifications().then(n => !self.navigator.setAppBadge ? 0 : n.length ? self.navigator.setAppBadge(n.length) : self.navigator.clearAppBadge()).catch(() => {});
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  // 27-12: a test gets its own tag every time: the same tag silently replaces the previous one, without a sound or banner
  const tag = /^(test$|ex-)/.test(d.tag || '') ? d.tag + '-' + Date.now() : d.tag || 'stack';
  e.waitUntil(self.registration.showNotification(d.title || 'Reminder', { body: d.body || '', tag, icon: 'icons/icon-192.png?v=stack', badge: 'icons/icon-192.png?v=stack', data: { url: d.url || '' } }).then(badge));
});
self.addEventListener('notificationclose', () => badge());
// tap = open Stack on the right screen (#food, #sleep, #training) or bring it to the front
self.addEventListener('notificationclick', e => {
  e.notification.close(); badge();
  const url = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { c.postMessage({ open: url }); return c.focus(); }
    return self.clients.openWindow('./' + url);
  }));
});
