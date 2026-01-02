// import { useState, useEffect, useMemo, useCallback } from 'react';
// import { useAuth } from '../contexts/AuthContext';
// import { db } from '../lib/firebase';
// import {
//   collection,
//   query,
//   orderBy,
//   getDocs,
//   where,
//   writeBatch,
//   deleteDoc,
//   doc,
//   setDoc, // Added for profile creation
//   QueryDocumentSnapshot,
// } from 'firebase/firestore';
// import { AddExpenseForm } from './AddExpenseForm';
// import { EditExpenseForm } from './EditExpenseForm'; // Added missing import
// import { ExpenseList } from './ExpenseList';
// import { SummaryReport } from './SummaryReport';
// // import { ChartReport } from './ChartReport'; // Commented out until implemented
// import {
//   Plus,
//   LogOut,
//   Receipt,
//   BarChart3,
//   FileText,
//   Menu,
//   X,
//   Loader2, // Added for loading spinner
// } from 'lucide-react';

// import { Expense, Member, ExpenseParticipant } from '../lib/firebase';

// type ExpenseWithDetails = Expense & {
//   paid_by_member: Member;
//   created_by_member: Member;
//   participants: (ExpenseParticipant & { member: Member })[];
// };

// // Utility function for Indian number formatting (integrated from reference file)
// const formatIndianCurrency = (amount: number): string => {
//   return new Intl.NumberFormat('en-IN', {
//     style: 'currency',
//     currency: 'INR',
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   }).format(amount);
// };

// export function Dashboard() {
//   const { currentMember, logout, members } = useAuth();
//   const [expenses, setExpenses] = useState<ExpenseWithDetails[]>([]);
//   const [showAddForm, setShowAddForm] = useState(false);
//   const [editingExpense, setEditingExpense] = useState<ExpenseWithDetails | null>(null);
//   const [activeTab, setActiveTab] = useState<'expenses' | 'summary'>('expenses');
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [showMobileMenu, setShowMobileMenu] = useState(false);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [fromDate, setFromDate] = useState('');
//   const [toDate, setToDate] = useState('');
//   const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null); // Debounce search

//   // Memoized fetch function
//   const fetchExpenses = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       // Fetch all expenses ordered by date desc
//       const qExpenses = query(collection(db, 'expenses'), orderBy('expense_date', 'desc'));
//       const expSnap = await getDocs(qExpenses);
//       const expensesData = expSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() } as Expense));

//       // Fetch all members once (small dataset)
//       const allMembersSnap = await getDocs(collection(db, 'members'));
//       const memberMap = new Map(
//         allMembersSnap.docs.map((d: QueryDocumentSnapshot) => [d.id, { id: d.id, ...d.data() } as Member])
//       );

//       // Fetch all participants once
//       const allPartsSnap = await getDocs(collection(db, 'expense_participants'));
//       const allParts = allPartsSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() } as ExpenseParticipant));

//       // Group participants by expense_id
//       const partMap = new Map<string, ExpenseParticipant[]>();
//       allParts.forEach((part) => {
//         if (!partMap.has(part.expense_id)) {
//           partMap.set(part.expense_id, []);
//         }
//         partMap.get(part.expense_id)!.push(part);
//       });

//       // Build expenses with details
//       const expensesWithDetails = expensesData.map((expense) => {
//         const paidMember = memberMap.get(expense.paid_by) || null;
//         const createdMember = memberMap.get(expense.created_by) || null;
//         const parts = partMap.get(expense.id) || [];
//         const participants = parts.map((part) => ({
//           ...part,
//           member: memberMap.get(part.member_id) || null,
//         }));
//         return {
//           ...expense,
//           paid_by_member: paidMember,
//           created_by_member: createdMember,
//           participants: participants as (ExpenseParticipant & { member: Member })[],
//         } as ExpenseWithDetails;
//       });

//       setExpenses(expensesWithDetails);
//     } catch (err) {
//       console.error('Error fetching expenses:', err);
//       setError('Failed to load expenses. Please try refreshing.');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     fetchExpenses();
//   }, [fetchExpenses]);

//   // Debounced search
//   const handleSearchChange = (value: string) => {
//     if (searchTimeout) clearTimeout(searchTimeout);
//     setSearchTimeout(
//       setTimeout(() => {
//         setSearchTerm(value);
//       }, 300)
//     );
//   };

//   const handleEditExpense = useCallback((id: string) => {
//     const expense = expenses.find((e) => e.id === id);
//     if (expense) {
//       setEditingExpense(expense);
//     }
//   }, [expenses]);

//   const handleDeleteExpense = async (id: string) => {
//     if (!confirm('Are you sure you want to delete this expense?')) return;
//     try {
//       // Delete participants first
//       const partQuery = query(collection(db, 'expense_participants'), where('expense_id', '==', id));
//       const partSnap = await getDocs(partQuery);
//       const batch = writeBatch(db);
//       partSnap.docs.forEach((d) => batch.delete(d.ref));
//       await batch.commit();

//       // Delete expense
//       await deleteDoc(doc(db, 'expenses', id));

//       await fetchExpenses();
//     } catch (err) {
//       console.error('Error deleting expense:', err);
//       alert('Failed to delete expense');
//     }
//   };

//   const handleAddSuccess = async () => {
//     setShowAddForm(false);
//     await fetchExpenses();
//   };

//   const handleEditSuccess = async () => {
//     setEditingExpense(null);
//     await fetchExpenses();
//   };

//   // Memoized filtered expenses
//   const filteredExpenses = useMemo(() => {
//     return expenses.filter((expense) => {
//       const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase());
//       const expenseDate = new Date(expense.expense_date);
//       const matchesFrom = !fromDate || expenseDate >= new Date(fromDate);
//       const matchesTo = !toDate || expenseDate <= new Date(toDate);
//       return matchesSearch && matchesFrom && matchesTo;
//     });
//   }, [expenses, searchTerm, fromDate, toDate]);

//   const isFiltered = !!searchTerm || !!fromDate || !!toDate;

//   // Simplified tabs (removed charts until implemented)
//   const tabs = [
//     { id: 'expenses' as const, label: 'Expenses', icon: Receipt },
//     { id: 'summary' as const, label: 'Summary', icon: FileText },
//   ];

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//         <div className="text-center">
//           <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
//           <p className="text-lg text-slate-600 font-semibold">Loading your expenses...</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
//       {/* Header - Integrated polished UI */}
//       <header className="bg-white shadow-xl sticky top-0 z-40 border-b-4 border-blue-600">
//         <div className="max-w-7xl mx-auto px-4 py-6">
//           <div className="flex justify-between items-center">
//             <div>
//               <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
//                 Expense Tracker
//               </h1>
//               <p className="text-sm text-slate-600 mt-2 font-medium">
//                 Welcome, <span className="font-bold text-blue-600">{currentMember?.name}</span>
//               </p>
//             </div>
//             <div className="flex items-center gap-3">
//               <button
//                 onClick={() => setShowAddForm(true)}
//                 className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-xl font-bold hover:shadow-2xl transition-all hover:scale-105"
//                 aria-label="Add new expense"
//               >
//                 <Plus size={20} />
//                 Add Expense
//               </button>
//               <button
//                 onClick={() => setShowMobileMenu(!showMobileMenu)}
//                 className="sm:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
//                 aria-label="Toggle mobile menu"
//               >
//                 {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
//               </button>
//               <button
//                 onClick={logout}
//                 className="hidden sm:flex items-center gap-2 border-2 border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
//                 aria-label="Logout"
//               >
//                 <LogOut size={20} />
//                 Logout
//               </button>
//             </div>
//           </div>
//           {showMobileMenu && (
//             <div className="sm:hidden mt-4 pb-2 space-y-2 bg-slate-50 p-4 rounded-xl">
//               <button
//                 onClick={() => {
//                   setShowAddForm(true);
//                   setShowMobileMenu(false);
//                 }}
//                 className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
//               >
//                 <Plus size={20} />
//                 Add Expense
//               </button>
//               <button
//                 onClick={() => {
//                   logout();
//                   setShowMobileMenu(false);
//                 }}
//                 className="w-full flex items-center justify-center gap-2 border-2 border-slate-300 text-slate-700 px-4 py-3 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
//               >
//                 <LogOut size={20} />
//                 Logout
//               </button>
//             </div>
//           )}
//         </div>
//         <div className="max-w-7xl mx-auto px-4 border-t border-slate-200">
//           <div className="flex gap-1 overflow-x-auto">
//             {tabs.map((tab) => {
//               const Icon = tab.icon;
//               return (
//                 <button
//                   key={tab.id}
//                   onClick={() => setActiveTab(tab.id)}
//                   className={`flex items-center gap-2 px-8 py-4 font-bold transition-all capitalize text-lg whitespace-nowrap ${
//                     activeTab === tab.id
//                       ? 'text-blue-600 border-b-4 border-blue-600 bg-blue-50'
//                       : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
//                   }`}
//                   aria-label={`Switch to ${tab.label} tab`}
//                 >
//                   <Icon size={20} />
//                   {tab.label}
//                 </button>
//               );
//             })}
//           </div>
//         </div>
//       </header>

//       <main className="max-w-7xl mx-auto px-4 py-8">
//         {error && (
//           <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center">
//             {error} <button onClick={fetchExpenses} className="underline ml-2">Retry</button>
//           </div>
//         )}

//         {activeTab === 'expenses' && (
//           <>
//             {/* Search Bar - Polished UI */}
//             <div className="mb-6 flex flex-col sm:flex-row gap-4 bg-white p-6 rounded-2xl shadow-lg border-2 border-slate-200">
//               <input
//                 type="text"
//                 placeholder="🔍 Search expenses..."
//                 value={searchTerm}
//                 onChange={(e) => handleSearchChange(e.target.value)}
//                 className="flex-1 px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium text-lg"
//               />
//               <input
//                 type="date"
//                 value={fromDate}
//                 onChange={(e) => setFromDate(e.target.value)}
//                 className="px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
//               />
//               <input
//                 type="date"
//                 value={toDate}
//                 onChange={(e) => setToDate(e.target.value)}
//                 className="px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
//               />
//               <button
//                 type="button"
//                 onClick={() => {
//                   setSearchTerm('');
//                   setFromDate('');
//                   setToDate('');
//                 }}
//                 className="px-8 py-4 bg-slate-200 text-slate-700 rounded-xl hover:bg-slate-300 font-bold transition-colors"
//               >
//                 Clear
//               </button>
//             </div>

//             <ExpenseList
//               expenses={filteredExpenses}
//               onDelete={handleDeleteExpense}
//               onEdit={handleEditExpense}
//               isFiltered={isFiltered}
//               formatCurrency={formatIndianCurrency} // Pass formatter for UI consistency
//             />
//           </>
//         )}

//         {activeTab === 'summary' && (
//           <SummaryReport expenses={expenses} members={members} />
//         )}

//       </main>

//       {/* Modals - Integrated from reference file */}
//       {showAddForm && (
//         <AddExpenseForm
//           onSuccess={handleAddSuccess}
//           onCancel={() => setShowAddForm(false)}
//           formatCurrency={formatIndianCurrency}
//         />
//       )}

//       {editingExpense && (
//         <EditExpenseForm
//           expense={editingExpense}
//           onSuccess={handleEditSuccess}
//           onCancel={() => setEditingExpense(null)}
//           formatCurrency={formatIndianCurrency}
//         />
//       )}

//       {/* FAB for Mobile - Polished */}
//       <button
//         onClick={() => setShowAddForm(true)}
//         className="sm:hidden fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-110 active:scale-95 z-30"
//         aria-label="Add new expense (mobile)"
//       >
//         <Plus size={24} />
//       </button>
//     </div>
//   );
// }



// FOR MIGRATE CODE


// // Updated Dashboard.tsx - Fixed variable shadowing in migration loops
// import { useState, useEffect, useMemo, useCallback } from 'react';
// import { useAuth } from '../contexts/AuthContext';
// import { db, oldDb } from '../lib/firebase'; // Import oldDb for migration
// import {
//   collection,
//   query,
//   orderBy,
//   getDocs,
//   where,
//   writeBatch,
//   deleteDoc,
//   doc,
//   QueryDocumentSnapshot,
//   writeBatch as WriteBatch, // Alias to avoid conflict
// } from 'firebase/firestore';
// import { AddExpenseForm } from './AddExpenseForm';
// import { EditExpenseForm } from './EditExpenseForm';
// import { ExpenseList } from './ExpenseList';
// import { SummaryReport } from './SummaryReport';
// import { MonthArchive } from './MonthArchive';
// import {
//   Plus,
//   LogOut,
//   Receipt,
//   Archive,
//   FileText,
//   Menu,
//   X,
//   Loader2,
//   Download, // For migration icon
// } from 'lucide-react';

// import { Expense, Member, ExpenseParticipant } from '../lib/firebase';

// type ExpenseWithDetails = Expense & {
//   paid_by_member: Member;
//   created_by_member: Member;
//   participants: (ExpenseParticipant & { member: Member })[];
// };

// const formatIndianCurrency = (amount: number): string => {
//   return new Intl.NumberFormat('en-IN', {
//     style: 'currency',
//     currency: 'INR',
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   }).format(amount);
// };

// export function Dashboard() {
//   const { currentMember, logout, members } = useAuth();
//   const [expenses, setExpenses] = useState<ExpenseWithDetails[]>([]);
//   const [showAddForm, setShowAddForm] = useState(false);
//   const [editingExpense, setEditingExpense] = useState<ExpenseWithDetails | null>(null);
//   const [activeTab, setActiveTab] = useState<'expenses' | 'archive' | 'summary'>('expenses');
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const [showMobileMenu, setShowMobileMenu] = useState(false);
//   const [searchTerm, setSearchTerm] = useState('');
//   const [fromDate, setFromDate] = useState('');
//   const [toDate, setToDate] = useState('');
//   const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
//   const [migrating, setMigrating] = useState(false); // New state for migration

//   // Fetch expenses (from NEW DB)
//   const fetchExpenses = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const qExpenses = query(collection(db, 'expenses'), orderBy('expense_date', 'desc'));
//       const expSnap = await getDocs(qExpenses);
//       const expensesData = expSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() } as Expense));

//       const allMembersSnap = await getDocs(collection(db, 'members'));
//       const memberMap = new Map(
//         allMembersSnap.docs.map((d: QueryDocumentSnapshot) => [d.id, { id: d.id, ...d.data() } as Member])
//       );

//       const allPartsSnap = await getDocs(collection(db, 'expense_participants'));
//       const allParts = allPartsSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() } as ExpenseParticipant));

//       const partMap = new Map<string, ExpenseParticipant[]>();
//       allParts.forEach((part) => {
//         if (!partMap.has(part.expense_id)) {
//           partMap.set(part.expense_id, []);
//         }
//         partMap.get(part.expense_id)!.push(part);
//       });

//       const expensesWithDetails = expensesData.map((expense) => {
//         const paidMember = memberMap.get(expense.paid_by) || null;
//         const createdMember = memberMap.get(expense.created_by) || null;
//         const parts = partMap.get(expense.id) || [];
//         const participants = parts.map((part) => ({
//           ...part,
//           member: memberMap.get(part.member_id) || null,
//         }));
//         return {
//           ...expense,
//           paid_by_member: paidMember,
//           created_by_member: createdMember,
//           participants: participants as (ExpenseParticipant & { member: Member })[],
//         } as ExpenseWithDetails;
//       });

//       setExpenses(expensesWithDetails);
//     } catch (err) {
//       console.error('Error fetching expenses:', err);
//       setError('Failed to load expenses. Please try refreshing.');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     fetchExpenses();
//   }, [fetchExpenses]);

//   // Temporary Migration Function (fetch from OLD DB, store to NEW DB)
//   const migrateData = useCallback(async () => {
//     if (!confirm('⚠️ Migrate data from old DB to new? This is one-time only. Ensure old config is complete!')) return;
//     setMigrating(true);
//     setError(null);
//     try {
//       console.log('🔄 Fetching from old DB...');
//       // Fetch from OLD DB
//       const oldExpensesSnap = await getDocs(query(collection(oldDb, 'expenses'), orderBy('expense_date', 'desc')));
//       const oldExpenses = oldExpensesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Expense));

//       const oldMembersSnap = await getDocs(collection(oldDb, 'members'));
//       const oldMemberMap = new Map(oldMembersSnap.docs.map(d => [d.id, { id: d.id, ...d.data() } as Member]));

//       const oldPartsSnap = await getDocs(collection(oldDb, 'expense_participants'));
//       const oldParts = oldPartsSnap.docs.map(d => ({ id: d.id, ...d.data() } as ExpenseParticipant));

//       console.log(`📊 Old data: ${oldExpenses.length} expenses, ${oldMembersSnap.docs.length} members, ${oldParts.length} participants`);

//       // Store to NEW DB (batch for efficiency; preserve IDs)
//       const batch = writeBatch(db);
//       let count = 0;

//       // Migrate members first (for refs)
//       oldMembersSnap.docs.forEach((snapshot) => {
//         batch.set(doc(db, 'members', snapshot.id), snapshot.data(), { merge: true }); // Fixed: renamed param to 'snapshot'
//         count++;
//       });

//       // Migrate expenses
//       oldExpensesSnap.docs.forEach((snapshot) => {
//         batch.set(doc(db, 'expenses', snapshot.id), snapshot.data(), { merge: true }); // Fixed: renamed param to 'snapshot'
//         count++;
//       });

//       // Migrate participants
//       oldPartsSnap.docs.forEach((snapshot) => {
//         batch.set(doc(db, 'expense_participants', snapshot.id), snapshot.data(), { merge: true }); // Fixed: renamed param to 'snapshot'
//         count++;
//       });

//       await batch.commit();
//       console.log(`✅ Migrated ${count} docs to new DB!`);
//       alert(`🎉 Migration complete! ${count} items moved. Refreshing data...`);
//       await fetchExpenses(); // Reload from new DB
//     } catch (err) {
//       console.error('Migration error:', err);
//       const msg = (err as Error).message;
//       setError(`Migration failed: ${msg}. Check console. Likely: incomplete old apiKey, auth issues, or Firestore rules.`);
//     } finally {
//       setMigrating(false);
//     }
//   }, []);

//   // Get current month expenses
//   const currentMonthExpenses = useMemo(() => {
//     const now = new Date();
//     const currentMonth = now.getMonth();
//     const currentYear = now.getFullYear();
    
//     return expenses.filter(expense => {
//       const expenseDate = new Date(expense.expense_date);
//       return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
//     });
//   }, [expenses]);

//   // Get previous months expenses
//   const previousMonthsExpenses = useMemo(() => {
//     const now = new Date();
//     const currentMonth = now.getMonth();
//     const currentYear = now.getFullYear();
    
//     return expenses.filter(expense => {
//       const expenseDate = new Date(expense.expense_date);
//       return !(expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear);
//     });
//   }, [expenses]);

//   const handleSearchChange = (value: string) => {
//     if (searchTimeout) clearTimeout(searchTimeout);
//     setSearchTimeout(
//       setTimeout(() => {
//         setSearchTerm(value);
//       }, 300)
//     );
//   };

//   const handleEditExpense = useCallback((id: string) => {
//     const expense = expenses.find((e) => e.id === id);
//     if (expense) {
//       setEditingExpense(expense);
//     }
//   }, [expenses]);

//   const handleDeleteExpense = async (id: string) => {
//     if (!confirm('Are you sure you want to delete this expense?')) return;
//     try {
//       const partQuery = query(collection(db, 'expense_participants'), where('expense_id', '==', id));
//       const partSnap = await getDocs(partQuery);
//       const batch = writeBatch(db);
//       partSnap.docs.forEach((d) => batch.delete(d.ref));
//       await batch.commit();

//       await deleteDoc(doc(db, 'expenses', id));
//       await fetchExpenses();
//     } catch (err) {
//       console.error('Error deleting expense:', err);
//       alert('Failed to delete expense');
//     }
//   };

//   const handleAddSuccess = async () => {
//     setShowAddForm(false);
//     await fetchExpenses();
//   };

//   const handleEditSuccess = async () => {
//     setEditingExpense(null);
//     await fetchExpenses();
//   };

//   // Filtered current month expenses
//   const filteredExpenses = useMemo(() => {
//     return currentMonthExpenses.filter((expense) => {
//       const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase());
//       const expenseDate = new Date(expense.expense_date);
//       const matchesFrom = !fromDate || expenseDate >= new Date(fromDate);
//       const matchesTo = !toDate || expenseDate <= new Date(toDate);
//       return matchesSearch && matchesFrom && matchesTo;
//     });
//   }, [currentMonthExpenses, searchTerm, fromDate, toDate]);

//   const isFiltered = !!searchTerm || !!fromDate || !!toDate;

//   const tabs = [
//     { id: 'expenses' as const, label: 'Current Month', icon: Receipt },
//     { id: 'archive' as const, label: 'Previous Months', icon: Archive },
//     { id: 'summary' as const, label: 'Summary', icon: FileText },
//   ];

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//         <div className="text-center">
//           <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
//           <p className="text-lg text-slate-600 font-semibold">Loading your expenses...</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
//       <header className="bg-white shadow-xl sticky top-0 z-40 border-b-4 border-blue-600">
//         <div className="max-w-7xl mx-auto px-4 py-6">
//           <div className="flex justify-between items-center">
//             <div>
//               <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
//                 Expense Tracker
//               </h1>
//               <p className="text-sm text-slate-600 mt-2 font-medium">
//                 Welcome, <span className="font-bold text-blue-600">{currentMember?.name}</span>
//               </p>
//             </div>
//             <div className="flex items-center gap-3">
//               {/* Temporary Migration Button */}
//               <button
//                 onClick={migrateData}
//                 disabled={migrating}
//                 className="hidden sm:flex items-center gap-2 bg-orange-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:opacity-50"
//                 title="One-time: Fetch from old DB and store to new"
//               >
//                 <Download size={16} />
//                 {migrating ? 'Migrating...' : 'Migrate Old Data'}
//               </button>
//               <button
//                 onClick={() => setShowAddForm(true)}
//                 className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-xl font-bold hover:shadow-2xl transition-all hover:scale-105"
//               >
//                 <Plus size={20} />
//                 Add Expense
//               </button>
//               <button
//                 onClick={() => setShowMobileMenu(!showMobileMenu)}
//                 className="sm:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
//               >
//                 {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
//               </button>
//               <button
//                 onClick={logout}
//                 className="hidden sm:flex items-center gap-2 border-2 border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
//               >
//                 <LogOut size={20} />
//                 Logout
//               </button>
//             </div>
//           </div>
//           {showMobileMenu && (
//             <div className="sm:hidden mt-4 pb-2 space-y-2 bg-slate-50 p-4 rounded-xl">
//               {/* Mobile Migration Button */}
//               <button
//                 onClick={() => {
//                   migrateData();
//                   setShowMobileMenu(false);
//                 }}
//                 disabled={migrating}
//                 className="w-full flex items-center justify-center gap-2 bg-orange-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-orange-700 transition-colors disabled:opacity-50 mb-2"
//               >
//                 <Download size={16} />
//                 {migrating ? 'Migrating...' : 'Migrate Old Data'}
//               </button>
//               <button
//                 onClick={() => {
//                   setShowAddForm(true);
//                   setShowMobileMenu(false);
//                 }}
//                 className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
//               >
//                 <Plus size={20} />
//                 Add Expense
//               </button>
//               <button
//                 onClick={() => {
//                   logout();
//                   setShowMobileMenu(false);
//                 }}
//                 className="w-full flex items-center justify-center gap-2 border-2 border-slate-300 text-slate-700 px-4 py-3 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
//               >
//                 <LogOut size={20} />
//                 Logout
//               </button>
//             </div>
//           )}
//         </div>
//         <div className="max-w-7xl mx-auto px-4 border-t border-slate-200">
//           <div className="flex gap-1 overflow-x-auto">
//             {tabs.map((tab) => {
//               const Icon = tab.icon;
//               return (
//                 <button
//                   key={tab.id}
//                   onClick={() => setActiveTab(tab.id)}
//                   className={`flex items-center gap-2 px-8 py-4 font-bold transition-all capitalize text-lg whitespace-nowrap ${
//                     activeTab === tab.id
//                       ? 'text-blue-600 border-b-4 border-blue-600 bg-blue-50'
//                       : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
//                   }`}
//                 >
//                   <Icon size={20} />
//                   {tab.label}
//                 </button>
//               );
//             })}
//           </div>
//         </div>
//       </header>

//       <main className="max-w-7xl mx-auto px-4 py-8">
//         {error && (
//           <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center">
//             {error} <button onClick={fetchExpenses} className="underline ml-2">Retry</button>
//           </div>
//         )}

//         {activeTab === 'expenses' && (
//           <>
//             <div className="mb-6 flex flex-col sm:flex-row gap-4 bg-white p-6 rounded-2xl shadow-lg border-2 border-slate-200">
//               <input
//                 type="text"
//                 placeholder="🔍 Search expenses..."
//                 value={searchTerm}
//                 onChange={(e) => handleSearchChange(e.target.value)}
//                 className="flex-1 px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium text-lg"
//               />
//               <input
//                 type="date"
//                 value={fromDate}
//                 onChange={(e) => setFromDate(e.target.value)}
//                 className="px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
//               />
//               <input
//                 type="date"
//                 value={toDate}
//                 onChange={(e) => setToDate(e.target.value)}
//                 className="px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
//               />
//               <button
//                 onClick={() => {
//                   setSearchTerm('');
//                   setFromDate('');
//                   setToDate('');
//                 }}
//                 className="px-8 py-4 bg-slate-200 text-slate-700 rounded-xl hover:bg-slate-300 font-bold transition-colors"
//               >
//                 Clear
//               </button>
//             </div>

//             <div className="mb-4 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
//               <p className="text-blue-800 font-semibold text-center">
//                 📅 Showing expenses for {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
//               </p>
//             </div>

//             <ExpenseList
//               expenses={filteredExpenses}
//               onDelete={handleDeleteExpense}
//               onEdit={handleEditExpense}
//               isFiltered={isFiltered}
//               formatCurrency={formatIndianCurrency}
//             />
//           </>
//         )}

//         {activeTab === 'archive' && (
//           <MonthArchive
//             expenses={previousMonthsExpenses}
//             onDelete={handleDeleteExpense}
//             onEdit={handleEditExpense}
//             formatCurrency={formatIndianCurrency}
//           />
//         )}

//         {activeTab === 'summary' && (
//           <SummaryReport expenses={currentMonthExpenses} members={members} />
//         )}
//       </main>

//       {showAddForm && (
//         <AddExpenseForm
//           onSuccess={handleAddSuccess}
//           onCancel={() => setShowAddForm(false)}
//           formatCurrency={formatIndianCurrency}
//         />
//       )}

//       {editingExpense && (
//         <EditExpenseForm
//           expense={editingExpense}
//           onSuccess={handleEditSuccess}
//           onCancel={() => setEditingExpense(null)}
//           formatCurrency={formatIndianCurrency}
//         />
//       )}

//       <button
//         onClick={() => setShowAddForm(true)}
//         className="sm:hidden fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-110 active:scale-95 z-30"
//       >
//         <Plus size={24} />
//       </button>
//     </div>
//   );
// }



import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import {
  collection,
  query,
  orderBy,
  getDocs,
  where,
  writeBatch,
  deleteDoc,
  doc,
  QueryDocumentSnapshot,
} from 'firebase/firestore';
import { AddExpenseForm } from './AddExpenseForm';
import { EditExpenseForm } from './EditExpenseForm';
import { ExpenseList } from './ExpenseList';
import { SummaryReport } from './SummaryReport';
import { MonthArchive } from './MonthArchive'; // NEW COMPONENT
import {
  Plus,
  LogOut,
  Receipt,
  Archive,
  FileText,
  Menu,
  X,
  Loader2,
} from 'lucide-react';

import { Expense, Member, ExpenseParticipant } from '../lib/firebase';

import { updateDoc } from 'firebase/firestore';
import { SummaryWithMonthPicker } from './SummaryWithMonthPicker';


type ExpenseWithDetails = Expense & {
  paid_by_member: Member;
  created_by_member: Member;
  participants: (ExpenseParticipant & { member: Member })[];
};

const formatIndianCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export function Dashboard() {
  const { currentMember, logout, members } = useAuth();
  const [expenses, setExpenses] = useState<ExpenseWithDetails[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseWithDetails | null>(null);
  const [activeTab, setActiveTab] = useState<'expenses' | 'archive' | 'summary'>('expenses');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  // Fetch expenses
  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qExpenses = query(collection(db, 'expenses'), orderBy('expense_date', 'desc'));
      const expSnap = await getDocs(qExpenses);
      const expensesData = expSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() } as Expense));

      const allMembersSnap = await getDocs(collection(db, 'members'));
      const memberMap = new Map(
        allMembersSnap.docs.map((d: QueryDocumentSnapshot) => [d.id, { id: d.id, ...d.data() } as Member])
      );

      const allPartsSnap = await getDocs(collection(db, 'expense_participants'));
      const allParts = allPartsSnap.docs.map((d: QueryDocumentSnapshot) => ({ id: d.id, ...d.data() } as ExpenseParticipant));

      const partMap = new Map<string, ExpenseParticipant[]>();
      allParts.forEach((part) => {
        if (!partMap.has(part.expense_id)) {
          partMap.set(part.expense_id, []);
        }
        partMap.get(part.expense_id)!.push(part);
      });

      const expensesWithDetails = expensesData.map((expense) => {
        const paidMember = memberMap.get(expense.paid_by) || null;
        const createdMember = memberMap.get(expense.created_by) || null;
        const parts = partMap.get(expense.id) || [];
        const participants = parts.map((part) => ({
          ...part,
          member: memberMap.get(part.member_id) || null,
        }));
        return {
          ...expense,
          paid_by_member: paidMember,
          created_by_member: createdMember,
          participants: participants as (ExpenseParticipant & { member: Member })[],
        } as ExpenseWithDetails;
      });

      setExpenses(expensesWithDetails);
    } catch (err) {
      console.error('Error fetching expenses:', err);
      setError('Failed to load expenses. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  }, []);

//   const MEMBER_ID_MAP: Record<string, string> = {
//   JcRe97dXC7M5WfTx4XaR7lXG8Gu2: '3nldQZKFO6T3QXi9GSeeExpKT3H3',
//   nIa7wehiRdZV7ijloBaNa6qutz52: 'Wi4fkEwVmsgJeVl1aPVzuH0EdH63',
//   s6pBuJJiIvOeHKji7mXg9bTXpah1: 'a0xUpgXBrGNUdQ3lAKBcF4s23TA2',
//   DANThlEGC4O7pZ3WuQPKv3BpFL52: 'l3di6DamDwOWx22F5dCU2Qvbk812',
// };


// const runMemberIdMigration = async () => {
//   const batch = writeBatch(db);

//   // 🔹 Update expense_participants.member_id
//   const partSnap = await getDocs(collection(db, 'expense_participants'));
//   partSnap.docs.forEach((docSnap) => {
//     const data = docSnap.data();
//     const newMemberId = MEMBER_ID_MAP[data.member_id];
//     if (newMemberId) {
//       batch.update(docSnap.ref, {
//         member_id: newMemberId,
//       });
//     }
//   });

//   // 🔹 Update expenses.paid_by & expenses.created_by
//   const expSnap = await getDocs(collection(db, 'expenses'));
//   expSnap.docs.forEach((docSnap) => {
//     const data = docSnap.data();
//     const updates: any = {};

//     if (MEMBER_ID_MAP[data.paid_by]) {
//       updates.paid_by = MEMBER_ID_MAP[data.paid_by];
//     }

//     if (MEMBER_ID_MAP[data.created_by]) {
//       updates.created_by = MEMBER_ID_MAP[data.created_by];
//     }

//     if (Object.keys(updates).length > 0) {
//       batch.update(docSnap.ref, updates);
//     }
//   });

//   await batch.commit();
//   console.log('✅ Member ID migration completed');
// };

  useEffect(() => {
    fetchExpenses();
    // runMemberIdMigration();
  }, [fetchExpenses]);

  // Get current month expenses
  const currentMonthExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    return expenses.filter(expense => {
      const expenseDate = new Date(expense.expense_date);
      return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
    });
  }, [expenses]);

  // Get previous months expenses
  const previousMonthsExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    return expenses.filter(expense => {
      const expenseDate = new Date(expense.expense_date);
      return !(expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear);
    });
  }, [expenses]);

  const handleSearchChange = (value: string) => {
    if (searchTimeout) clearTimeout(searchTimeout);
    setSearchTimeout(
      setTimeout(() => {
        setSearchTerm(value);
      }, 300)
    );
  };

  const handleEditExpense = useCallback((id: string) => {
    const expense = expenses.find((e) => e.id === id);
    if (expense) {
      setEditingExpense(expense);
    }
  }, [expenses]);

  const handleDeleteExpense = async (id: string) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;
    try {
      const partQuery = query(collection(db, 'expense_participants'), where('expense_id', '==', id));
      const partSnap = await getDocs(partQuery);
      const batch = writeBatch(db);
      partSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();

      await deleteDoc(doc(db, 'expenses', id));
      await fetchExpenses();
    } catch (err) {
      console.error('Error deleting expense:', err);
      alert('Failed to delete expense');
    }
  };

  const handleAddSuccess = async () => {
    setShowAddForm(false);
    await fetchExpenses();
  };

  const handleEditSuccess = async () => {
    setEditingExpense(null);
    await fetchExpenses();
  };

  // Filtered current month expenses
  const filteredExpenses = useMemo(() => {
    return currentMonthExpenses.filter((expense) => {
      const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase());
      const expenseDate = new Date(expense.expense_date);
      const matchesFrom = !fromDate || expenseDate >= new Date(fromDate);
      const matchesTo = !toDate || expenseDate <= new Date(toDate);
      return matchesSearch && matchesFrom && matchesTo;
    });
  }, [currentMonthExpenses, searchTerm, fromDate, toDate]);

  const isFiltered = !!searchTerm || !!fromDate || !!toDate;

  const tabs = [
    { id: 'expenses' as const, label: 'Current Month', icon: Receipt },
    { id: 'archive' as const, label: 'Previous Months', icon: Archive },
    { id: 'summary' as const, label: 'Summary', icon: FileText },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-lg text-slate-600 font-semibold">Loading your expenses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white shadow-xl sticky top-0 z-40 border-b-4 border-blue-600">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-blue-700 bg-clip-text text-transparent">
                Expense Tracker
              </h1>
              <p className="text-sm text-slate-600 mt-2 font-medium">
                Welcome, <span className="font-bold text-blue-600">{currentMember?.name}</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAddForm(true)}
                className="hidden sm:flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 rounded-xl font-bold hover:shadow-2xl transition-all hover:scale-105"
              >
                <Plus size={20} />
                Add Expense
              </button>
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="sm:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
              </button>
              <button
                onClick={logout}
                className="hidden sm:flex items-center gap-2 border-2 border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
              >
                <LogOut size={20} />
                Logout
              </button>
            </div>
          </div>
          {showMobileMenu && (
            <div className="sm:hidden mt-4 pb-2 space-y-2 bg-slate-50 p-4 rounded-xl">
              <button
                onClick={() => {
                  setShowAddForm(true);
                  setShowMobileMenu(false);
                }}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
              >
                <Plus size={20} />
                Add Expense
              </button>
              <button
                onClick={() => {
                  logout();
                  setShowMobileMenu(false);
                }}
                className="w-full flex items-center justify-center gap-2 border-2 border-slate-300 text-slate-700 px-4 py-3 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
              >
                <LogOut size={20} />
                Logout
              </button>
            </div>
          )}
        </div>
        <div className="max-w-7xl mx-auto px-4 border-t border-slate-200">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-8 py-4 font-bold transition-all capitalize text-lg whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'text-blue-600 border-b-4 border-blue-600 bg-blue-50'
                      : 'text-slate-600 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={20} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center">
            {error} <button onClick={fetchExpenses} className="underline ml-2">Retry</button>
          </div>
        )}

        {activeTab === 'expenses' && (
          <>
            <div className="mb-6 flex flex-col sm:flex-row gap-4 bg-white p-6 rounded-2xl shadow-lg border-2 border-slate-200">
              <input
                type="text"
                placeholder="🔍 Search expenses..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="flex-1 px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium text-lg"
              />
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="px-5 py-4 border-2 border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFromDate('');
                  setToDate('');
                }}
                className="px-8 py-4 bg-slate-200 text-slate-700 rounded-xl hover:bg-slate-300 font-bold transition-colors"
              >
                Clear
              </button>
            </div>

            <div className="mb-4 p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
              <p className="text-blue-800 font-semibold text-center">
                📅 Showing expenses for {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
              </p>
            </div>

            <ExpenseList
              expenses={filteredExpenses}
              onDelete={handleDeleteExpense}
              onEdit={handleEditExpense}
              isFiltered={isFiltered}
              formatCurrency={formatIndianCurrency}
            />
          </>
        )}

        {activeTab === 'archive' && (
          <MonthArchive
            expenses={previousMonthsExpenses}
            onDelete={handleDeleteExpense}
            onEdit={handleEditExpense}
            formatCurrency={formatIndianCurrency}
          />
        )}

        {/* {activeTab === 'summary' && (
          <SummaryReport expenses={currentMonthExpenses} members={members} />
        )} */}
        {activeTab === 'summary' && (
        <SummaryWithMonthPicker expenses={expenses} members={members} />
)}

      </main>

      {showAddForm && (
        <AddExpenseForm
          onSuccess={handleAddSuccess}
          onCancel={() => setShowAddForm(false)}
          formatCurrency={formatIndianCurrency}
        />
      )}

      {editingExpense && (
        <EditExpenseForm
          expense={editingExpense}
          onSuccess={handleEditSuccess}
          onCancel={() => setEditingExpense(null)}
          formatCurrency={formatIndianCurrency}
        />
      )}

      <button
        onClick={() => setShowAddForm(true)}
        className="sm:hidden fixed bottom-6 right-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-110 active:scale-95 z-30"
      >
        <Plus size={24} />
      </button>
    </div>
  );
}