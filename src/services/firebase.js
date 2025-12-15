import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD5wzVHuL4rvhzlay_wRJR2ZlH21JXvDQg",
  authDomain: "graphene-trace-sensor.firebaseapp.com",
  projectId: "graphene-trace-sensor",
  storageBucket: "graphene-trace-sensor.firebasestorage.app",
  messagingSenderId: "610239380008",
  appId: "1:610239380008:web:a58456a32eccd246f0d31d",
  measurementId: "G-W00V87SVWW",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
export default app;
