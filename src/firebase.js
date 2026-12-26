// Shared Firebase setup for ShikshaSaathi.
// Single source of truth for app/auth/db — imported by App.jsx, academy.js, etc.
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const requiredFirebaseKeys = ['apiKey', 'authDomain', 'projectId', 'appId'];
export const missingFirebaseKeys = requiredFirebaseKeys.filter((key) => !firebaseConfig[key]);

export const app = missingFirebaseKeys.length === 0 ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const appId = 'ssc-cgl-v1';

export default app;
