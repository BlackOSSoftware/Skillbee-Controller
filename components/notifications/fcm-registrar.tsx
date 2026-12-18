'use client';

import { useEffect, useRef } from 'react';
import { apiClient } from '@/lib/api-client';
import { onForegroundMessage, requestFcmToken } from '@/lib/firebase';
import { useAuth } from '@/hooks/use-auth';

const REGISTERED_KEY_PREFIX = 'skillbee-fcm-token:';

/**
 * Registers the browser for Firebase Cloud Messaging push:
 *  - asks for notification permission (once per browser profile)
 *  - fetches the FCM token and POSTs it to /devices/register
 *  - shows a browser notification for foreground messages
 * Renders nothing. No-ops when Firebase env vars are not configured.
 */
export function FcmRegistrar() {
  const { status, user } = useAuth();
  const registeredRef = useRef(false);
  const userId = user?.id ?? '';

  useEffect(() => {
    if (status !== 'authenticated' || !userId || registeredRef.current) return;
    registeredRef.current = true;
    const registeredKey = REGISTERED_KEY_PREFIX + userId;

    let unsubscribe: (() => void) | null = null;

    void (async () => {
      const token = await requestFcmToken();
      if (!token) return;

      // Skip re-registering the same token on every mount.
      try {
        if (localStorage.getItem(registeredKey) === token) return;
      } catch {
        // storage unavailable — register anyway
      }

      try {
        await apiClient.post('/devices/register', {
          token,
          platform: 'web',
          deviceName: `Web • ${navigator.platform || 'browser'}`.slice(0, 120),
        });
        try {
          localStorage.setItem(registeredKey, token);
        } catch {
          // ignore
        }
      } catch {
        // Push registration is best-effort — never block the app.
      }
    })();

    unsubscribe = onForegroundMessage(({ title, body }) => {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(title || 'SkillBee', { body: body || '', icon: '/brand/skillbee-mark.webp' });
        } catch {
          // notification constructor can throw in some contexts — ignore
        }
      }
    });

    return () => {
      unsubscribe?.();
    };
  }, [status, userId]);

  return null;
}
