// import { useState, useCallback } from 'react';
// import { useAuth } from '../contexts/AuthContext';
// import { db } from '../lib/firebase';
// import { collection, addDoc, writeBatch, doc } from 'firebase/firestore';
// import { Plus, X, Users } from 'lucide-react';
// import { Member } from '../lib/firebase'; // Import Member type

// type AddExpenseFormProps = {
//   onSuccess: () => void;
//   onCancel: () => void;
//   formatCurrency?: (amount: number) => string; // Optional prop for consistent formatting
// };

// export function AddExpenseForm({ onSuccess, onCancel, formatCurrency = (amt: number) => `₹${amt.toFixed(2)}` }: AddExpenseFormProps) {
//   const { currentMember, members } = useAuth();
//   const [description, setDescription] = useState('');
//   const [amount, setAmount] = useState('');
//   const [paidBy, setPaidBy] = useState(currentMember?.id || '');
//   const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
//   const [expenseDate, setExpenseDate] = useState(
//     new Date().toISOString().split('T')[0]
//   );
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   const handleSelectAll = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
//     if (e.target.checked) {
//       setSelectedParticipants(members.map((m) => m.id));
//     } else {
//       setSelectedParticipants([]);
//     }
//   }, [members]);

//   const toggleParticipant = useCallback((memberId: string) => {
//     setSelectedParticipants((prev) =>
//       prev.includes(memberId)
//         ? prev.filter((id) => id !== memberId)
//         : [...prev, memberId]
//     );
//   }, []);

//   const allSelected = selectedParticipants.length === members.length;
//   const shareAmountNum = amount && selectedParticipants.length > 0
//     ? parseFloat(amount) / selectedParticipants.length
//     : 0;
//   const shareAmount = formatCurrency(shareAmountNum);

//   const handleSubmit = useCallback(async (e: React.FormEvent) => {
//     e.preventDefault();
//     setError('');

//     if (!description.trim()) {
//       setError('Please enter a description');
//       return;
//     }

//     if (selectedParticipants.length === 0) {
//       setError('Please select at least one participant');
//       return;
//     }

//     const expenseAmount = parseFloat(amount);
//     if (isNaN(expenseAmount) || expenseAmount <= 0) {
//       setError('Please enter a valid amount greater than 0');
//       return;
//     }

//     setLoading(true);

//     try {
//       const splitAmount = expenseAmount / selectedParticipants.length;
//       const now = new Date().toISOString();

//       // Insert expense
//       const expenseRef = await addDoc(collection(db, 'expenses'), {
//         title: description.trim(),
//         amount: expenseAmount,
//         paid_by: paidBy,
//         created_by: currentMember!.id,
//         expense_date: expenseDate,
//         created_at: now,
//       });

//       const expenseId = expenseRef.id;

//       // Batch insert participants
//       const batch = writeBatch(db);
//       selectedParticipants.forEach((memberId) => {
//         const partRef = doc(collection(db, 'expense_participants'));
//         batch.set(partRef, {
//           expense_id: expenseId,
//           member_id: memberId,
//           share_amount: splitAmount,
//           created_at: now,
//         });
//       });
//       await batch.commit();

//       onSuccess();
//     } catch (err) {
//       setError('Failed to add expense. Please try again.');
//       console.error(err);
//     } finally {
//       setLoading(false);
//     }
//   }, [description, amount, paidBy, selectedParticipants, expenseDate, currentMember, onSuccess, formatCurrency]);

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-sm">
//       <div className="w-full max-w-md max-h-[95vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
//         <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-4 flex justify-between items-center rounded-t-2xl">
//           <h2 className="text-xl sm:text-2xl font-bold text-white">Add Expense</h2>
//           <button
//             onClick={onCancel}
//             className="text-blue-100 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
//             aria-label="Close modal"
//           >
//             <X size={20} className="sm:w-6 sm:h-6" />
//           </button>
//         </div>

//         {error && (
//           <div className="mx-4 sm:mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
//             {error}
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
//           <div>
//             <label htmlFor="description" className="block text-sm font-semibold text-slate-800 mb-2">
//               Description
//             </label>
//             <input
//               id="description"
//               type="text"
//               value={description}
//               onChange={(e) => setDescription(e.target.value)}
//               required
//               className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//               placeholder="e.g., Groceries, Dinner, Gas"
//               aria-describedby="description-error"
//             />
//           </div>

//           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//             <div>
//               <label htmlFor="amount" className="block text-sm font-semibold text-slate-800 mb-2">
//                 Amount
//               </label>
//               <div className="relative">
//                 <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-semibold" aria-hidden="true">
//                   ₹
//                 </span>
//                 <input
//                   id="amount"
//                   type="number"
//                   step="0.01"
//                   value={amount}
//                   onChange={(e) => setAmount(e.target.value)}
//                   required
//                   min="0.01"
//                   className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                   placeholder="0.00"
//                   aria-describedby="amount-error"
//                 />
//               </div>
//             </div>

//             <div>
//               <label htmlFor="expenseDate" className="block text-sm font-semibold text-slate-800 mb-2">
//                 Date
//               </label>
//               <input
//                 id="expenseDate"
//                 type="date"
//                 value={expenseDate}
//                 onChange={(e) => setExpenseDate(e.target.value)}
//                 required
//                 className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//               />
//             </div>
//           </div>

//           <div>
//             <label htmlFor="paidBy" className="block text-sm font-semibold text-slate-800 mb-2">
//               Paid By
//             </label>
//             <select
//               id="paidBy"
//               value={paidBy}
//               onChange={(e) => setPaidBy(e.target.value)}
//               required
//               className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//             >
//               {members.map((member) => (
//                 <option key={member.id} value={member.id}>
//                   {member.name}
//                 </option>
//               ))}
//             </select>
//           </div>

//           <div>
//             <div className="flex items-center gap-2 mb-3">
//               <Users size={20} className="text-slate-600 flex-shrink-0" />
//               <label className="block text-sm font-semibold text-slate-800">
//                 Split Between
//               </label>
//             </div>

//             <div className="border-2 border-slate-200 rounded-lg p-4 space-y-3">
//               <label className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors border-2 border-blue-300">
//                 <input
//                   type="checkbox"
//                   checked={allSelected}
//                   onChange={handleSelectAll}
//                   className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer flex-shrink-0"
//                   aria-label="Select all members"
//                 />
//                 <span className="font-semibold text-slate-800">
//                   Select All Members
//                 </span>
//               </label>

//               <div className="space-y-2 border-t-2 border-slate-200 pt-3 max-h-48 overflow-y-auto">
//                 {members.map((member) => (
//                   <label
//                     key={member.id}
//                     className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors border-2 border-transparent hover:border-blue-200"
//                   >
//                     <input
//                       type="checkbox"
//                       checked={selectedParticipants.includes(member.id)}
//                       onChange={() => toggleParticipant(member.id)}
//                       className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer flex-shrink-0"
//                       aria-label={`Select ${member.name}`}
//                     />
//                     <span className="font-medium text-slate-700 truncate">{member.name}</span>
//                   </label>
//                 ))}
//               </div>
//             </div>

//             {selectedParticipants.length > 0 && (
//               <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
//                 <p className="text-sm text-slate-600">
//                   <span className="font-semibold">Split Amount:</span>{' '}
//                   <span className="text-lg font-bold text-blue-600">
//                     {shareAmount}
//                   </span>{' '}
//                   per person ({selectedParticipants.length} {selectedParticipants.length === 1 ? 'person' : 'people'})
//                 </p>
//               </div>
//             )}
//           </div>

//           <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t-2 border-slate-200">
//             <button
//               type="button"
//               onClick={onCancel}
//               className="px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors flex-1 sm:flex-none"
//               disabled={loading}
//             >
//               Cancel
//             </button>
//             <button
//               type="submit"
//               disabled={loading}
//               className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-lg font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 flex-1 sm:flex-none"
//             >
//               <Plus size={20} />
//               {loading ? 'Adding...' : 'Add Expense'}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }





import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { collection, addDoc, writeBatch, doc } from 'firebase/firestore';
import { Plus, X, Users } from 'lucide-react';

type AddExpenseFormProps = {
  onSuccess: () => void;
  onCancel: () => void;
  formatCurrency?: (amount: number) => string;
};

export function AddExpenseForm({
  onSuccess,
  onCancel,
  formatCurrency = (amt: number) => `₹${amt.toFixed(2)}`,
}: AddExpenseFormProps) {
  const { currentMember, members, refreshMembers } = useAuth();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get today's date in Indian Standard Time (IST) - Always Correct
  const getTodayIST = () => {
    const now = new Date();
    const istOffset = 5.5 * 60 * 60 * 1000; // IST = UTC + 5:30
    const istDate = new Date(now.getTime() + istOffset);
    return istDate.toISOString().split('T')[0]; // Returns YYYY-MM-DD in IST
  };

  const todayIST = getTodayIST();

  // Auto-check all active members when form opens
  useEffect(() => {
    if (currentMember && members.length > 0) {
      const activeMembers = members.filter(m => !m.disabled);
      setSelectedParticipants(activeMembers.map(m => m.id));
    } else if (currentMember) {
      refreshMembers();
    }
  }, [currentMember, members, refreshMembers]);

  const shareAmountNum =
    amount && selectedParticipants.length > 0
      ? parseFloat(amount) / selectedParticipants.length
      : 0;
  const shareAmount = formatCurrency(shareAmountNum);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');

      if (!description.trim()) {
        setError('Please enter a description');
        return;
      }
      if (selectedParticipants.length === 0) {
        setError('Please select at least one participant');
        return;
      }
      const expenseAmount = parseFloat(amount);
      if (isNaN(expenseAmount) || expenseAmount <= 0) {
        setError('Please enter a valid amount greater than 0');
        return;
      }

      setLoading(true);

      try {
        const splitAmount = expenseAmount / selectedParticipants.length;
        const now = new Date().toISOString();

        await addDoc(collection(db, 'expenses'), {
          title: description.trim(),
          amount: expenseAmount,
          paid_by: currentMember!.id,
          created_by: currentMember!.id,
          expense_date: todayIST, // Always correct IST date
          created_at: now,
        }).then(async (expenseRef) => {
          const expenseId = expenseRef.id;
          const batch = writeBatch(db);

          selectedParticipants.forEach((memberId) => {
            const partRef = doc(collection(db, 'expense_participants'));
            batch.set(partRef, {
              expense_id: expenseId,
              member_id: memberId,
              share_amount: splitAmount,
              created_at: now,
            });
          });

          await batch.commit();
        });

        onSuccess();
      } catch (err: any) {
        setError('Failed to add expense. Please try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [description, amount, selectedParticipants, currentMember, onSuccess, todayIST]
  );

  if (!currentMember || members.length === 0) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-xl p-8 shadow-sm">
          <p className="text-lg text-center">Loading members...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[95vh] overflow-y-auto bg-white rounded-xl border shadow-sm">
        <div className="sticky top-0 z-10 bg-white border-b px-4 sm:px-6 py-4 flex justify-between items-center rounded-t-xl">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-800">Add Expense</h2>
          <button
            onClick={onCancel}
            aria-label="Close"
            className="text-slate-500 hover:text-slate-800 p-1 rounded-full hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div role="alert" className="mx-4 sm:mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-semibold text-slate-800 mb-2">
              Description
            </label>
            <input
              id="description"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Lunch, Petrol, Movie"
            />
          </div>

          {/* Amount */}
          <div>
            <label htmlFor="amount" className="block text-sm font-semibold text-slate-800 mb-2">
              Amount
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
              <input
                id="amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                min="0.01"
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* Date - Always Today in IST */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Date
            </label>
            <div className="w-full px-4 py-3 bg-gray-100 border border-slate-300 rounded-lg">
              <span className="font-medium text-slate-700">
                {new Date(todayIST).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Date is set to today (IST)</p>
          </div>

          {/* Paid By - Current User Only */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-2">
              Paid By
            </label>
            <div className="w-full px-4 py-3 bg-blue-50 border border-blue-200 rounded-lg flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                {currentMember.name.charAt(0).toUpperCase()}
              </div>
              <span className="font-semibold text-slate-800">
                {currentMember.name} (You)
              </span>
            </div>
          </div>

          {/* Split Between */}
          <fieldset className="border border-slate-200 rounded-lg p-4">
            <legend className="flex items-center gap-2 mb-3 px-2">
              <Users size={20} className="text-slate-600" />
              <span className="block text-sm font-semibold text-slate-800">
                Split Between ({selectedParticipants.length} selected)
              </span>
            </legend>

            <div className="max-h-48 overflow-y-auto">
              {members.filter(m => !m.disabled).map((member) => (
                <label
                  key={member.id}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedParticipants.includes(member.id)}
                    onChange={() => {
                      setSelectedParticipants(prev =>
                        prev.includes(member.id)
                          ? prev.filter(id => id !== member.id)
                          : [...prev, member.id]
                      );
                    }}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="font-medium text-slate-700">
                    {member.name} {member.id === currentMember.id && '(You)'}
                  </span>
                </label>
              ))}
            </div>

            {selectedParticipants.length > 0 && (
              <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-slate-600">
                  <span className="font-semibold">Each pays:</span>{' '}
                  <span className="text-lg font-bold text-blue-600">
                    {shareAmount}
                  </span>
                </p>
              </div>
            )}
          </fieldset>

          {/* Buttons */}
          <div className="flex gap-3 pt-4 border-t-2 border-slate-200">
            <button
              type="button"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 px-4 py-3 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Plus size={20} />
              {loading ? 'Adding...' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}




// import { useState, useCallback, useEffect } from 'react';
// import { useAuth } from '../contexts/AuthContext';
// import { db } from '../lib/firebase';
// import { collection, addDoc, writeBatch, doc } from 'firebase/firestore';
// import { Plus, X, Users } from 'lucide-react';

// type AddExpenseFormProps = {
//   onSuccess: () => void;
//   onCancel: () => void;
//   formatCurrency?: (amount: number) => string;
// };

// export function AddExpenseForm({
//   onSuccess,
//   onCancel,
//   formatCurrency = (amt: number) => `₹${amt.toFixed(2)}`,
// }: AddExpenseFormProps) {
//   const { currentMember, members, refreshMembers } = useAuth();

//   const [description, setDescription] = useState('');
//   const [amount, setAmount] = useState('');
//   const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState('');

//   // Get today's date in Indian Standard Time (IST) - Always Correct
//   const getTodayIST = () => {
//     const now = new Date();
//     const istOffset = 5.5 * 60 * 60 * 1000; // IST = UTC + 5:30
//     const istDate = new Date(now.getTime() + istOffset);
//     return istDate.toISOString().split('T')[0]; // Returns YYYY-MM-DD in IST
//   };

//   const todayIST = getTodayIST();

//   // Auto-check all active members when form opens
//   useEffect(() => {
//     if (currentMember && members.length > 0) {
//       const activeMembers = members.filter(m => !m.disabled);
//       setSelectedParticipants(activeMembers.map(m => m.id));
//     } else if (currentMember) {
//       refreshMembers();
//     }
//   }, [currentMember, members, refreshMembers]);

//   const shareAmountNum =
//     amount && selectedParticipants.length > 0
//       ? parseFloat(amount) / selectedParticipants.length
//       : 0;
//   const shareAmount = formatCurrency(shareAmountNum);

//   const handleSubmit = useCallback(
//     async (e: React.FormEvent) => {
//       e.preventDefault();
//       setError('');

//       if (!description.trim()) {
//         setError('Please enter a description');
//         return;
//       }
//       if (selectedParticipants.length === 0) {
//         setError('Please select at least one participant');
//         return;
//       }
//       const expenseAmount = parseFloat(amount);
//       if (isNaN(expenseAmount) || expenseAmount <= 0) {
//         setError('Please enter a valid amount greater than 0');
//         return;
//       }

//       setLoading(true);

//       try {
//         const splitAmount = expenseAmount / selectedParticipants.length;
//         const now = new Date().toISOString();

//         await addDoc(collection(db, 'expenses'), {
//           title: description.trim(),
//           amount: expenseAmount,
//           paid_by: currentMember!.id,
//           created_by: currentMember!.id,
//           expense_date: todayIST, // Always correct IST date
//           created_at: now,
//         }).then(async (expenseRef) => {
//           const expenseId = expenseRef.id;
//           const batch = writeBatch(db);

//           selectedParticipants.forEach((memberId) => {
//             const partRef = doc(collection(db, 'expense_participants'));
//             batch.set(partRef, {
//               expense_id: expenseId,
//               member_id: memberId,
//               share_amount: splitAmount,
//               created_at: now,
//             });
//           });

//           await batch.commit();
//         });

//         onSuccess();
//       } catch (err: any) {
//         setError('Failed to add expense. Please try again.');
//         console.error(err);
//       } finally {
//         setLoading(false);
//       }
//     },
//     [description, amount, selectedParticipants, currentMember, onSuccess]
//   );

//   if (!currentMember || members.length === 0) {
//     return (
//       <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
//         <div className="bg-white rounded-2xl p-8 shadow-2xl">
//           <p className="text-lg">Loading members...</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-sm">
//       <div className="w-full max-w-md max-h-[95vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
//         <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-600 to-blue-700 px-4 sm:px-6 py-4 flex justify-between items-center rounded-t-2xl">
//           <h2 className="text-xl sm:text-2xl font-bold text-white">Add Expense</h2>
//           <button
//             onClick={onCancel}
//             className="text-blue-100 hover:text-white p-1 rounded-full hover:bg-white/10"
//           >
//             <X size={20} className="sm:w-6 sm:h-6" />
//           </button>
//         </div>

//         {error && (
//           <div className="mx-4 sm:mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
//             {error}
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">

//           {/* Description */}
//           <div>
//             <label className="block text-sm font-semibold text-slate-800 mb-2">
//               Description
//             </label>
//             <input
//               type="text"
//               value={description}
//               onChange={(e) => setDescription(e.target.value)}
//               required
//               className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//               placeholder="e.g., Lunch, Petrol, Movie"
//             />
//           </div>

//           {/* Amount */}
//           <div>
//             <label className="block text-sm font-semibold text-slate-800 mb-2">
//               Amount
//             </label>
//             <div className="relative">
//               <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-bold">₹</span>
//               <input
//                 type="number"
//                 step="0.01"
//                 value={amount}
//                 onChange={(e) => setAmount(e.target.value)}
//                 required
//                 min="0.01"
//                 className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
//                 placeholder="0.00"
//               />
//             </div>
//           </div>

//           {/* Date - Always Today in IST */}
//           <div>
//             <label className="block text-sm font-semibold text-slate-800 mb-2">
//               Date
//             </label>
//             <div className="w-full px-4 py-3 bg-gray-100 border-2 border-gray-300 rounded-lg flex items-center">
//               <span className="font-medium text-slate-700">
//                 {new Date(todayIST).toLocaleDateString('en-IN', {
//                   day: 'numeric',
//                   month: 'long',
//                   year: 'numeric'
//                 })}
//               </span>
//             </div>
//             <p className="text-xs text-slate-500 mt-1">Date is set to today (IST)</p>
//           </div>

//           {/* Paid By - Current User Only */}
//           <div>
//             <label className="block text-sm font-semibold text-slate-800 mb-2">
//               Paid By
//             </label>
//             <div className="w-full px-4 py-3 bg-blue-50 border-2 border-blue-200 rounded-lg flex items-center gap-3">
//               <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
//                 {currentMember.name.charAt(0).toUpperCase()}
//               </div>
//               <span className="font-semibold text-slate-800">
//                 {currentMember.name} (You)
//               </span>
//             </div>
//           </div>

//           {/* Split Between */}
//           <div>
//             <div className="flex items-center gap-2 mb-3">
//               <Users size={20} className="text-slate-600" />
//               <label className="block text-sm font-semibold text-slate-800">
//                 Split Between ({selectedParticipants.length} selected)
//               </label>
//             </div>

//             <div className="border-2 border-slate-200 rounded-lg p-4 max-h-64 overflow-y-auto">
//               {members.filter(m => !m.disabled).map((member) => (
//                 <label
//                   key={member.id}
//                   className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer"
//                 >
//                   <input
//                     type="checkbox"
//                     checked={selectedParticipants.includes(member.id)}
//                     onChange={() => {
//                       setSelectedParticipants(prev =>
//                         prev.includes(member.id)
//                           ? prev.filter(id => id !== member.id)
//                           : [...prev, member.id]
//                       );
//                     }}
//                     className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
//                   />
//                   <span className="font-medium text-slate-700">
//                     {member.name} {member.id === currentMember.id && '(You)'}
//                   </span>
//                 </label>
//               ))}
//             </div>

//             {selectedParticipants.length > 0 && (
//               <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
//                 <p className="text-sm text-slate-600">
//                   <span className="font-semibold">Each pays:</span>{' '}
//                   <span className="text-lg font-bold text-blue-600">
//                     {shareAmount}
//                   </span>
//                 </p>
//               </div>
//             )}
//           </div>

//           {/* Buttons */}
//           <div className="flex gap-3 pt-4 border-t-2 border-slate-200">
//             <button
//               type="button"
//               onClick={onCancel}
//               disabled={loading}
//               className="flex-1 px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 disabled:opacity-50"
//             >
//               Cancel
//             </button>
//             <button
//               type="submit"
//               disabled={loading}
//               className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-semibold hover:shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
//             >
//               <Plus size={20} />
//               {loading ? 'Adding...' : 'Add Expense'}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }