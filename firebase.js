import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getAuth, getReactNativePersistence } from 'firebase/auth';
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDdmQeZVLMUN6-tQeQ_tQ6TNUk1isTrIkE",
  authDomain: "fixcleanr.firebaseapp.com",
  projectId: "fixcleanr",
  storageBucket: "fixcleanr.firebasestorage.app",
  messagingSenderId: "282589827866",
  appId: "1:282589827866:web:883dbf3b0877b3566ed2a3",
  measurementId: "G-5NE3EPYFNY"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

export { storage };
export { auth, db };
