import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import * as firebaseAuth from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.apiKey !== 'undefined' &&
    firebaseConfig.projectId !== 'undefined'
);

let app: FirebaseApp | null = null;
let auth: firebaseAuth.Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

  const getRNPersistence = (firebaseAuth as unknown as Record<string, unknown>)
    .getReactNativePersistence as
    | ((storage: typeof AsyncStorage) => firebaseAuth.Persistence)
    | undefined;

  try {
    auth = getRNPersistence
      ? firebaseAuth.initializeAuth(app, {
          persistence: getRNPersistence(AsyncStorage),
        })
      : firebaseAuth.getAuth(app);
  } catch {
    auth = firebaseAuth.getAuth(app);
  }

  db = getFirestore(app);
}

export { app, auth, db };
