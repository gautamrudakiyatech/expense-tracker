import { useState, useCallback, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../lib/firebase';
import { 
  doc, 
  updateDoc, 
  query, 
  where, 
  getDocs, 
  collection, 
  writeBatch 
} from 'firebase/firestore';
import { X, Users, Check } from 'lucide-react';
import { ExpenseWithDetails } from '../lib/firebase';

type EditExpenseFormProps = {
  expense: ExpenseWithDetails;
  onSuccess: () => void;
  onCancel: () => void;
  formatCurrency?: (amount: number) => string; // Optional for consistency
};

export function EditExpenseForm({ expense, onSuccess, onCancel, formatCurrency = (amt: number) => `₹${amt.toFixed(2)}` }: EditExpenseFormProps) {
  const { currentMember, members } = useAuth();
  const [description, setDescription] = useState(expense.title || '');
  const [amount, setAmount] = useState((expense.amount || 0).toString());
  const [paidBy, setPaidBy] = useState(expense.paid_by || currentMember?.id || '');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    expense.participants?.map((p) => p.member_id) || []
  );
  const [expenseDate, setExpenseDate] = useState(
    new Date(expense.expense_date || new Date()).toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const visibleMembers = useMemo(() => {
    return members.filter(
      (m) => !m.disabled || m.id === expense.paid_by || selectedParticipants.includes(m.id)
    );
  }, [members, expense.paid_by, selectedParticipants]);

  const handleSelectAll = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedParticipants(visibleMembers.map((m) => m.id));
    } else {
      setSelectedParticipants([]);
    }
  }, [visibleMembers]);

  const toggleParticipant = useCallback((memberId: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  }, []);

  const allSelected = selectedParticipants.length === visibleMembers.length;
  const shareAmountNum = amount && selectedParticipants.length > 0
    ? parseFloat(amount) / selectedParticipants.length
    : 0;
  const shareAmount = formatCurrency(shareAmountNum);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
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

      // Update the expense
      await updateDoc(doc(db, 'expenses', expense.id), {
        title: description.trim(),
        amount: expenseAmount,
        paid_by: paidBy,
        expense_date: expenseDate,
      });

      // Delete existing participants
      const q = query(collection(db, 'expense_participants'), where('expense_id', '==', expense.id));
      const partSnap = await getDocs(q);
      const batch = writeBatch(db);
      partSnap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();

      // Insert new participants
      const newBatch = writeBatch(db);
      const now = new Date().toISOString();
      selectedParticipants.forEach((memberId) => {
        const partRef = doc(collection(db, 'expense_participants'));
        newBatch.set(partRef, {
          expense_id: expense.id,
          member_id: memberId,
          share_amount: splitAmount,
          created_at: now, // Reset created_at for new entries
        });
      });
      await newBatch.commit();

      onSuccess();
    } catch (err) {
      setError('Failed to update expense. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [description, amount, paidBy, selectedParticipants, expenseDate, expense.id, onSuccess, formatCurrency]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[95vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
        <div className="sticky top-0 z-10 bg-gradient-to-r from-amber-600 to-orange-600 px-4 sm:px-6 py-4 flex justify-between items-center rounded-t-2xl">
          <h2 className="text-xl sm:text-2xl font-bold text-white">Edit Expense</h2>
          <button
            onClick={onCancel}
            className="text-amber-100 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
            aria-label="Close modal"
          >
            <X size={20} className="sm:w-6 sm:h-6" />
          </button>
        </div>

        {error && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 sm:space-y-5">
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
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              placeholder="e.g., Groceries, Dinner, Gas"
              aria-describedby="description-error"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="amount" className="block text-sm font-semibold text-slate-800 mb-2">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-semibold" aria-hidden="true">
                  ₹
                </span>
                <input
                  id="amount"
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  min="0.01"
                  className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
                  placeholder="0.00"
                  aria-describedby="amount-error"
                />
              </div>
            </div>

            <div>
              <label htmlFor="expenseDate" className="block text-sm font-semibold text-slate-800 mb-2">
                Date
              </label>
              <input
                id="expenseDate"
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                required
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div>
            <label htmlFor="paidBy" className="block text-sm font-semibold text-slate-800 mb-2">
              Paid By
            </label>
            <select
              id="paidBy"
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
              required
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent transition-all"
            >
              {visibleMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Users size={20} className="text-slate-600 flex-shrink-0" />
              <label className="block text-sm font-semibold text-slate-800">
                Split Between
              </label>
            </div>

            <div className="border-2 border-slate-200 rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg cursor-pointer hover:bg-amber-100 transition-colors border-2 border-amber-300">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={handleSelectAll}
                  className="w-5 h-5 text-amber-600 rounded focus:ring-2 focus:ring-amber-500 cursor-pointer flex-shrink-0"
                  aria-label="Select all members"
                />
                <span className="font-semibold text-slate-800">
                  Select All Members
                </span>
              </label>

              <div className="space-y-2 border-t-2 border-slate-200 pt-3 max-h-48 overflow-y-auto">
                {visibleMembers.map((member) => (
                  <label
                    key={member.id}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors border-2 border-transparent hover:border-amber-200"
                  >
                    <input
                      type="checkbox"
                      checked={selectedParticipants.includes(member.id)}
                      onChange={() => toggleParticipant(member.id)}
                      className="w-5 h-5 text-amber-600 rounded focus:ring-2 focus:ring-amber-500 cursor-pointer flex-shrink-0"
                      aria-label={`Select ${member.name}`}
                    />
                    <span className="font-medium text-slate-700 truncate">{member.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {selectedParticipants.length > 0 && (
              <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-sm text-slate-600">
                  <span className="font-semibold">Split Amount:</span>{' '}
                  <span className="text-lg font-bold text-amber-600">
                    {shareAmount}
                  </span>{' '}
                  per person ({selectedParticipants.length} {selectedParticipants.length === 1 ? 'person' : 'people'})
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t-2 border-slate-200">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors flex-1 sm:flex-none"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-gradient-to-r from-amber-600 to-orange-600 text-white py-3 px-4 rounded-lg font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 flex-1 sm:flex-none"
            >
              <Check size={20} />
              {loading ? 'Updating...' : 'Update Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}