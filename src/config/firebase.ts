import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  // OLD ACCOUNT
  // apiKey: "AIzaSyCxrrUYVPd7JV4dR4soWLGgHxg_0rMGl9o",
  // authDomain: "expensetrackerwebapp-56635.firebaseapp.com",
  // projectId: "expensetrackerwebapp-56635",
  // storageBucket: "expensetrackerwebapp-56635.firebasestorage.app",
  // messagingSenderId: "692987452916",
  // appId: "1:692987452916:web:3c02e1a7dd41205fee6da1"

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

// const firebaseConfig = {
//   apiKey: "AIzaSyA3FJIvtJGvYiz341ESHksHAlWsPdYAX58",
//   authDomain: "expensetracker-189eb.firebaseapp.com",
//   projectId: "expensetracker-189eb",
//   storageBucket: "expensetracker-189eb.firebasestorage.app",
//   messagingSenderId: "709251395788",
//   appId: "1:709251395788:web:8dfac443c76308ad535269",
//   measurementId: "G-MQW0CWTWB8"
// };
