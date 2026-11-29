/* 비서실 · 행동대장 HQ — Web Push 서비스워커
 * 푸시 수신 → 알림 표시, 알림 클릭 → 비서실 창 포커스/열기.
 * 캐시·오프라인 fetch 처리는 하지 않는다(기존 ?v= 새로고침 동작 보존).
 */
const ICON = '/office-icon-192.png';
const DEFAULT_URL = '/office.html';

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
  const title = payload.title || '비서실 · 행동대장';
  const options = {
    body: payload.body || '새 알림이 도착했습니다.',
    icon: payload.icon || ICON,
    badge: payload.badge || ICON,
    tag: payload.tag || 'office',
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
      if (client.url.indexOf('/office.html') !== -1) {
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
