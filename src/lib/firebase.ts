import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth'; // Add these

const firebaseConfig = {
  apiKey: "AIzaSyA3FJIvtJGvYiz341ESHksHAlWsPdYAX58",
  authDomain: "expensetracker-189eb.firebaseapp.com",
  projectId: "expensetracker-189eb",
  storageBucket: "expensetracker-189eb.firebasestorage.app",
  messagingSenderId: "709251395788",
  appId: "1:709251395788:web:8dfac443c76308ad535269",
  measurementId: "G-MQW0CWTWB8"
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


// FOR MIGRATE CODE

// // src/lib/firebase.ts
// import { initializeApp } from 'firebase/app';
// import { getFirestore } from 'firebase/firestore';
// import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';

// // NEW CONFIG (for storing and future fetching - complete and valid)
// const oldFirebaseConfig = {
//   apiKey: "AIzaSyCxrrUYVPd7JV4dR4soWLGgHxg_0rMGl9o",
//   authDomain: "expensetrackerwebapp-56635.firebaseapp.com",
//   projectId: "expensetrackerwebapp-56635",
//   storageBucket: "expensetrackerwebapp-56635.firebasestorage.app",
//   messagingSenderId: "692987452916",
//   appId: "1:692987452916:web:3c02e1a7dd41205fee6da1"
// };


// const newFirebaseConfig = {
//   apiKey: "AIzaSyA3FJIvtJGvYiz341ESHksHAlWsPdYAX58",
//   authDomain: "expensetracker-189eb.firebaseapp.com",
//   projectId: "expensetracker-189eb",
//   storageBucket: "expensetracker-189eb.firebasestorage.app",
//   messagingSenderId: "709251395788",
//   appId: "1:709251395788:web:8dfac443c76308ad535269",
//   measurementId: "G-MQW0CWTWB8"
// };

// // Initialize NEW app (default for app operations)
// const newApp = initializeApp(newFirebaseConfig);
// export const db = getFirestore(newApp); // Use this for all normal ops
// export const auth = getAuth(newApp);

// // Temporary: Initialize OLD app for one-time migration/fetch
// const oldApp = initializeApp(oldFirebaseConfig, 'old-app');
// export const oldDb = getFirestore(oldApp); // Import/use this in Dashboard for migration

// export { signInWithEmailAndPassword, sendPasswordResetEmail };

// export type Member = {
//   id: string;
//   email: string;
//   name: string;
// };

// export type Expense = {
//   id: string;
//   title: string;
//   amount: number;
//   paid_by: string; // References Member.id
//   created_by: string; // References Member.id
//   expense_date: string;
//   created_at: string;
// };

// export type ExpenseParticipant = {
//   id: string;
//   expense_id: string; // References Expense.id
//   member_id: string; // References Member.id
//   share_amount: number;
//   created_at: string;
// };

// export type ExpenseWithDetails = Expense & {
//   paid_by_member: Member;
//   created_by_member: Member;
//   participants: (ExpenseParticipant & { member: Member })[];
// };