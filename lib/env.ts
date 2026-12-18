const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '',
};

export const env = {
  apiBaseUrl: (apiBaseUrl || 'http://localhost:5000/api/v1').replace(/\/$/, ''),
  firebase: firebaseConfig,
  firebaseVapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '',
} as const;
