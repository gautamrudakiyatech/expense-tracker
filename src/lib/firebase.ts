import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'; // Add these

// OLD PROJECT (expensetrackerforroom) - data migrated to expensetrackerroom
// const firebaseConfig = {
//   apiKey: "AIzaSyC8joHouJTXgsN9dznwOZeraVCvdA0dDKg",
//   authDomain: "expensetrackerforroom.firebaseapp.com",
//   projectId: "expensetrackerforroom",
//   storageBucket: "expensetrackerforroom.firebasestorage.app",
//   messagingSenderId: "551069960279",
//   appId: "1:551069960279:web:5ec0a9fefc91cdf1fbbb12",
//   measurementId: "G-RW5WSNRDJ2"
// };

const firebaseConfig = {
  apiKey: "AIzaSyCLyzyUQB9BryZo6e6sPDQQUAMxbe3ECyE",
  authDomain: "expensetrackerroom.firebaseapp.com",
  projectId: "expensetrackerroom",
  storageBucket: "expensetrackerroom.firebasestorage.app",
  messagingSenderId: "388602076429",
  appId: "1:388602076429:web:d5d7f7707acb266574e444",
  measurementId: "G-SL7V6NKCLC"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app); // Already there
export { signInWithEmailAndPassword, sendPasswordResetEmail }; // Export for use

export type Member = {
  id: string;
  email: string;
  name: string;
  disabled?: boolean;
};

export type Expense = {
  id: string;
  title: string;
  amount: number;
  paid_by: string; // References Member.id
  created_by: string; // References Member.id
  expense_date: string;
  created_at: string;
};

export type ExpenseParticipant = {
  id: string;
  expense_id: string; // References Expense.id
  member_id: string; // References Member.id
  share_amount: number;
  created_at: string;
};

export type ExpenseWithDetails = Expense & {
  paid_by_member: Member;
  created_by_member: Member;
  participants: (ExpenseParticipant & { member: Member })[];
};

