import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  projectId: "puntodeventa-insforge-1",
  appId: "1:983704115498:web:e47e58eda27b076aace653",
  storageBucket: "puntodeventa-insforge-1.firebasestorage.app",
  apiKey: "AIzaSyA_gB8T1aHZ2KDD6WjZa0Hvn6vjvw0zU0M",
  authDomain: "puntodeventa-insforge-1.firebaseapp.com",
  messagingSenderId: "983704115498",
  projectNumber: "983704115498"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
