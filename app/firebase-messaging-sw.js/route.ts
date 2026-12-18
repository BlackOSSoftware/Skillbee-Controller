import { env } from '@/lib/env';

/**
 * Serves the Firebase Cloud Messaging service worker at /firebase-messaging-sw.js.
 * Config is injected from NEXT_PUBLIC_FIREBASE_* env vars so no secrets/duplicates
 * live in a static file. Service-Worker-Allowed: / lets it control the whole origin.
 */
export function GET() {
  const config = env.firebase;
  const js = `/* eslint-disable */
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');

firebase.initializeApp(${JSON.stringify(config)});
const messaging = firebase.messaging();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

messaging.onBackgroundMessage((payload) => {
  const notification = payload.notification || {};
  const title = notification.title || 'SkillBee';
  const options = {
    body: notification.body || '',
    icon: '/brand/skillbee-mark.webp',
    badge: '/brand/skillbee-mark.webp',
    data: payload.data || {},
  };
  return self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
`;

  return new Response(js, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Service-Worker-Allowed': '/',
      'Cache-Control': 'no-store',
    },
  });
}
