
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD4O11wpRibuNzVcuXON9LgYu_4Uq5xqQQ",
  authDomain: "secret-santa-app-86baf.firebaseapp.com",
  projectId: "secret-santa-app-86baf",
  storageBucket: "secret-santa-app-86baf.firebasestorage.app",
  messagingSenderId: "1056458212914",
  appId: "1:1056458212914:web:194b310d3a18ebdd319e2b"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
