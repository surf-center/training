// Stack: shows the reminders the push Worker sends. No caching: the app always loads fresh from the network.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// app-icon badge (27-12): reminders that are not ticked yet today (they stay until you tick them, also after a tap or swipe),
// plus other Stack notifications still waiting. The app takes a reminder off the list (cache 'stack-open') once it is ticked.
const TASK = /^(sleep|Breakfast|Lunch|Dinner|water|training|summary)$/;
const day = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
const readOpen = async () => { try { const r = await (await caches.open('stack-open')).match('open'); return r ? await r.json() : []; } catch (x) { return []; } };
const badge = async add => {
  try {
    const t = day(), all = await readOpen(), open = all.filter(x => x.day === t && !(add && x.tag === add.tag));
    if (add) open.push(add);
    if (add || open.length !== all.length) await (await caches.open('stack-open')).put('open', new Response(JSON.stringify(open)));
    let other = 0;
    for (const n of await self.registration.getNotifications()) {
      if (!TASK.test(n.tag)) other++;
      else if (!open.some(x => x.tag === n.tag)) n.close(); // from an earlier day
    }
    if (self.navigator.setAppBadge) await (open.length + other ? self.navigator.setAppBadge(open.length + other) : self.navigator.clearAppBadge());
  } catch (x) {}
};
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  // 27-12: a test gets its own tag every time: the same tag silently replaces the previous one, without a sound or banner
  const tag = /^(test$|ex-)/.test(d.tag || '') ? d.tag + '-' + Date.now() : d.tag || 'stack';
  e.waitUntil(self.registration.showNotification(d.title || 'Reminder', { body: d.body || '', tag, icon: 'icons/icon-192.png?v=stack', badge: 'icons/icon-192.png?v=stack', data: { url: d.url || '' } }).then(() => badge(TASK.test(tag) ? { tag, day: day(), body: d.body || '' } : null)));
});
self.addEventListener('notificationclose', e => e.waitUntil(badge()));
// tap = open Stack on the right screen (#food, #sleep, #training) or bring it to the front
self.addEventListener('notificationclick', e => {
  e.notification.close(); e.waitUntil(badge());
  const url = (e.notification.data && e.notification.data.url) || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { c.postMessage({ open: url }); return c.focus(); }
    return self.clients.openWindow('./' + url);
  }));
});
