import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyC8joHouJTXgsN9dznwOZeraVCvdA0dDKg",
  authDomain: "expensetrackerforroom.firebaseapp.com",
  projectId: "expensetrackerforroom",
  storageBucket: "expensetrackerforroom.firebasestorage.app",
  messagingSenderId: "551069960279",
  appId: "1:551069960279:web:5ec0a9fefc91cdf1fbbb12",
  measurementId: "G-RW5WSNRDJ2"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
