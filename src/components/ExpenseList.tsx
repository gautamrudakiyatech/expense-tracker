import { useAuth } from '../contexts/AuthContext';
import { Expense, Member, ExpenseParticipant } from '../lib/firebase';
import { Trash2, Calendar, Edit2, Filter } from 'lucide-react';
import { useMemo } from 'react';

type ExpenseWithDetails = Expense & {
  paid_by_member: Member;
  created_by_member: Member;
  participants: (ExpenseParticipant & { member: Member })[];
};

type ExpenseListProps = {
  expenses: ExpenseWithDetails[];
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
  isFiltered?: boolean; // Optional UI flag
  formatCurrency?: (amount: number) => string; // For ₹ consistency
};

export function ExpenseList({ 
  expenses, 
  onDelete, 
  onEdit, 
  isFiltered = false, 
  formatCurrency = (amt: number) => `₹${amt.toFixed(2)}` 
}: ExpenseListProps) {
  const { currentMember } = useAuth();

  const filteredBanner = useMemo(() => 
    isFiltered ? (
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-sm flex items-center gap-2">
        <Filter size={16} />
        Filtered results ({expenses.length} shown)
      </div>
    ) : null,
    [isFiltered, expenses.length]
  );

  if (expenses.length === 0) {
    return (
      <div className="bg-white rounded-2xl border-2 border-slate-200 p-12 text-center shadow-md">
        <Calendar className="w-16 h-16 text-slate-400 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-800 mb-2">No Expenses Found</h3>
        <p className="text-slate-600">Start tracking by adding your first expense!</p>
      </div>
    );
  }

  return (
    <>
      {filteredBanner}
      <div className="space-y-4">
        {expenses.map((expense) => {
          const isOwner = expense.created_by === currentMember?.id;
          const totalAmount = expense.amount;
          const avgShare = expense.participants.length > 0 
            ? expense.participants[0]?.share_amount || (totalAmount / expense.participants.length) 
            : 0; // Use first share_amount (assumes equal); adjust if unequal

          return (
            <div
              key={expense.id}
              className="bg-white rounded-xl border-2 border-slate-200 p-6 hover:shadow-xl transition-all hover:border-blue-300"
              role="article"
              aria-labelledby={`expense-title-${expense.id}`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-start justify-between mb-2">
                    <h3 id={`expense-title-${expense.id}`} className="text-xl font-bold text-slate-800">
                      {expense.title}
                    </h3>
                    <p className="text-2xl font-bold text-blue-600 ml-4">
                      {formatCurrency(totalAmount)}
                    </p>
                  </div>

                  <div className="space-y-2 text-sm text-slate-600 border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Paid by:</span>
                      <span className="text-slate-800 font-semibold">{expense.paid_by_member?.name || 'Unknown'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Split among:</span>
                      <span className="text-slate-800">
                        {expense.participants.map((p) => p.member.name).join(', ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-medium">Per person:</span>
                      <span className="text-blue-600 font-bold">{formatCurrency(avgShare)}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="font-medium">Date:</span>
                      <span className="text-slate-500">
                        {new Date(expense.expense_date).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {isOwner && (
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => onEdit(expense.id)}
                      className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-all"
                      aria-label="Edit expense"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => onDelete(expense.id)}
                      className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all"
                      aria-label="Delete expense"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}