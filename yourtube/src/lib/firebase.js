import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBet8YV3bAjBrtOxqVUNGqo-wEDkQrdaoI",
  authDomain: "yourtubeshivam.firebaseapp.com",
  projectId: "yourtubeshivam",
  storageBucket: "yourtubeshivam.firebasestorage.app",
  messagingSenderId: "1000501729865",
  appId: "1:1000501729865:web:4da5198877049ea09ffd98",
  measurementId: "G-1D8J1VKYTM",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();
export default app;
