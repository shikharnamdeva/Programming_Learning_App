import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getNeonSetupStatus, isNeonBackendActive } from './neonAuth';

const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.apiKey !== 'your_api_key_here'
);

export const useFirebaseEmulators = String(env.VITE_USE_FIREBASE_EMULATORS).toLowerCase() === 'true';

let firebaseApp = null;
let firebaseAuth = null;
let firebaseDb = null;
let firebaseFunctions = null;
let firebaseStorage = null;
let googleProvider = null;
let emulatorsConnected = false;

if (isFirebaseConfigured) {
  try {
    firebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
    firebaseAuth = getAuth(firebaseApp);
    firebaseDb = getFirestore(firebaseApp);
    firebaseFunctions = getFunctions(firebaseApp);
    if (firebaseConfig.storageBucket) {
      firebaseStorage = getStorage(firebaseApp);
    }
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: 'select_account' });

    if (useFirebaseEmulators && !emulatorsConnected) {
      connectAuthEmulator(firebaseAuth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(firebaseDb, '127.0.0.1', 8080);
      connectFunctionsEmulator(firebaseFunctions, '127.0.0.1', 5001);
      if (firebaseStorage) {
        connectStorageEmulator(firebaseStorage, '127.0.0.1', 9199);
      }
      emulatorsConnected = true;
    }
  } catch (err) {
    console.error('[CODEQUEST] Firebase initialization error:', err);
  }
}

export const isFirebaseStorageConfigured = Boolean(isFirebaseConfigured && firebaseConfig.storageBucket && firebaseStorage);

export { firebaseApp, firebaseAuth, firebaseDb, firebaseFunctions, firebaseStorage, googleProvider };

export function getFirebaseSetupStatus() {
  const neonStatus = getNeonSetupStatus();
  if (isNeonBackendActive()) {
    return {
      configured: true,
      neonConfigured: true,
      storageConfigured: true,
      emulators: false,
      projectId: 'neon-postgres',
      providerBadge: 'Neon Auth + Postgres',
      modeLabel: neonStatus.modeLabel,
      avatarStorageLabel: neonStatus.avatarStorageLabel,
    };
  }
  return {
    configured: isFirebaseConfigured,
    neonConfigured: false,
    storageConfigured: isFirebaseStorageConfigured,
    emulators: useFirebaseEmulators,
    projectId: firebaseConfig.projectId || null,
    providerBadge: isFirebaseConfigured ? 'Firebase Auth' : 'Local Sandbox Auth',
    modeLabel: isFirebaseConfigured
      ? useFirebaseEmulators
        ? 'Firebase Emulator Suite'
        : `Firebase Cloud (${firebaseConfig.projectId})`
      : 'Local Persistent Sandbox (Neon / Firebase .env Not Configured)',
    avatarStorageLabel: isFirebaseStorageConfigured
      ? `Firebase Storage (${firebaseConfig.storageBucket})`
      : 'Browser IndexedDB (Local device only — does not sync across devices)',
  };
}
