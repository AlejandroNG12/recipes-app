// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
//@ts-ignore
import { initializeAuth, getReactNativePersistence } from 'firebase/auth'; 
// //@ts-ignore
import AsyncStorage from "@react-native-async-storage/async-storage";

// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBFc-TQmWPmxGhhWUAqaV0qB228zvyk_3I",
  authDomain: "app-recetas-29d6e.firebaseapp.com",
  projectId: "app-recetas-29d6e",
  storageBucket: 'app-recetas-29d6e.firebasestorage.app',
  messagingSenderId: "203222237888",
  appId: "1:203222237888:web:159160ee6b4d70d864a325",
  measurementId: "G-62ZZEZTYHM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});
export const storage = getStorage(app);