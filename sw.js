/* HQ · 행동대장 — Web Push 서비스워커
 * 푸시 수신 → 알림 표시, 알림 클릭 → HQ 창 포커스/열기(기본 /hq.html).
 * 캐시·오프라인 fetch 처리는 하지 않는다(기존 ?v= 새로고침 동작 보존).
 */
const ICON = '/hq-icon-192.png';
const DEFAULT_URL = '/hq.html';
const APP_URLS = ['/hq.html', '/office.html'];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (err) {
      try { payload = { body: event.data.text() }; } catch (e) { payload = {}; }
    }
  }
  const title = payload.title || 'HQ · 행동대장';
  const options = {
    body: payload.body || '새 알림이 도착했습니다.',
    icon: payload.icon || ICON,
    badge: payload.badge || ICON,
    tag: payload.tag || 'hq',
    data: { url: payload.url || DEFAULT_URL, receivedAt: Date.now() }
  };
  if (payload.tag) options.renotify = true;
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || DEFAULT_URL;
  event.waitUntil((async () => {
    const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientList) {
      if (APP_URLS.some((path) => client.url.indexOf(path) !== -1)) {
        try {
          await client.focus();
          client.postMessage({ type: 'push-click', url: target });
        } catch (err) { /* focus 실패 시 아래 새 창으로 */ }
        return;
      }
    }
    if (self.clients.openWindow) return self.clients.openWindow(target);
  })());
});
