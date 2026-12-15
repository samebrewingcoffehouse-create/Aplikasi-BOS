'use client';

import { deleteApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

/**
 * Creates a Firebase Auth user using a secondary app instance so the active
 * Admin session in the browser is never disrupted or signed out.
 */
export async function createSecondaryAuthUser(
  email: string,
  password: string,
  displayName: string
): Promise<{ uid: string; email: string; displayName: string }> {
  const secondaryName = `bosp-creator-${Date.now()}`;
  const secondaryApp = initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = getAuth(secondaryApp);
  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      email.trim(),
      password
    );
    await updateProfile(credential.user, { displayName: displayName.trim() });
    await sendEmailVerification(credential.user);
    const created = {
      uid: credential.user.uid,
      email: credential.user.email || email.trim(),
      displayName: displayName.trim(),
    };
    await signOut(secondaryAuth);
    return created;
  } finally {
    await deleteApp(secondaryApp);
  }
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}
