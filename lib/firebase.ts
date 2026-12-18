import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getMessaging, getToken, onMessage, type Messaging } from 'firebase/messaging';
import { env } from './env';

let app: FirebaseApp | null = null;
let messaging: Messaging | null = null;

export function isFirebaseConfigured(): boolean {
  return Boolean(env.firebase.apiKey && env.firebase.projectId && env.firebase.messagingSenderId);
}

function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null;
  if (!app) {
    app = getApps().length ? getApp() : initializeApp(env.firebase);
  }
  return app;
}

/** Lazy messaging instance — null when Firebase env vars are missing. */
export function getFirebaseMessaging(): Messaging | null {
  if (typeof window === 'undefined') return null;
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!messaging) {
    try {
      messaging = getMessaging(firebaseApp);
    } catch {
      return null;
    }
  }
  return messaging;
}

/**
 * Request notification permission and return the FCM registration token.
 * Returns null when unsupported, denied, or Firebase is not configured.
 */
export async function requestFcmToken(): Promise<string | null> {
  const m = getFirebaseMessaging();
  if (!m) {
    console.warn('[fcm] messaging unavailable — firebase not configured or unsupported');
    return null;
  }
  if (!env.firebaseVapidKey) {
    console.warn('[fcm] missing NEXT_PUBLIC_FIREBASE_VAPID_KEY');
    return null;
  }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    console.warn('[fcm] Notification API or serviceWorker unsupported');
    return null;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('[fcm] notification permission:', permission);
      return null;
    }

    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    await navigator.serviceWorker.ready;

    const token = await getToken(m, {
      vapidKey: env.firebaseVapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) console.warn('[fcm] getToken returned empty');
    return token;
  } catch (err) {
    console.warn('[fcm] requestFcmToken failed:', err);
    return null;
  }
}

/** Foreground messages — show a browser notification when the tab is open. */
export function onForegroundMessage(
  callback: (payload: { title?: string; body?: string }) => void
): (() => void) | null {
  const m = getFirebaseMessaging();
  if (!m) return null;
  return onMessage(m, (payload) => {
    callback({
      title: payload.notification?.title ?? 'SkillBee',
      body: payload.notification?.body ?? '',
    });
  });
}
