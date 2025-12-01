// src/firebase.ts
import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
  type User,
  onAuthStateChanged,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getFirestore,
  serverTimestamp,
  collection,
  addDoc,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import { getStorage, ref, uploadBytes } from "firebase/storage";

// TODO: fill with your Firebase web config (from Firebase console > Web app)
const firebaseConfig = {
    apiKey: "AIzaSyD4V07q7oHa-XW3zphEP09jxLZvrGQ-EYg",
    authDomain: "expensetracker-cf63d.firebaseapp.com",
    projectId: "expensetracker-cf63d",
    storageBucket: "expensetracker-cf63d.firebasestorage.app",
    messagingSenderId: "882533461979",
    appId: "1:882533461979:web:04e49715f3ad33e35581fe",
    measurementId: "G-0WHMHXGDW6"
  };

export const app = initializeApp(firebaseConfig);

// React Native persistence
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app);

// --- Helpers you’ll use in screens ---

export const listenAuth = (cb: (u: User | null) => void) =>
  onAuthStateChanged(auth, cb);


