import { useState, useMemo } from 'react';
import { Archive, ChevronRight, ArrowLeft } from 'lucide-react';
import { ExpenseList } from './ExpenseList';
import { Expense, Member, ExpenseParticipant } from '../lib/firebase';

type ExpenseWithDetails = Expense & {
  paid_by_member: Member;
  created_by_member: Member;
  participants: (ExpenseParticipant & { member: Member })[];
};

type MonthArchiveProps = {
  expenses: ExpenseWithDetails[];
  onDelete: (id: string) => void;
  onEdit: (id: string) => void;
  formatCurrency?: (amount: number) => string;
};

type MonthGroup = {
  key: string;
  year: number;
  month: number;
  monthName: string;
  expenses: ExpenseWithDetails[];
  totalAmount: number;
  count: number;
};

export function MonthArchive({ 
  expenses, 
  onDelete, 
  onEdit, 
  formatCurrency = (amt: number) => `₹${amt.toFixed(2)}` 
}: MonthArchiveProps) {
  const [selectedMonth, setSelectedMonth] = useState<MonthGroup | null>(null);

  // Group expenses by month
  const monthGroups = useMemo(() => {
    const grouped: Record<string, MonthGroup> = {};

    expenses.forEach(expense => {
      const date = new Date(expense.expense_date);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!grouped[key]) {
        grouped[key] = {
          key,
          year: date.getFullYear(),
          month: date.getMonth() + 1,
          monthName: date.toLocaleString('default', { month: 'long' }),
          expenses: [],
          totalAmount: 0,
          count: 0
        };
      }
      
      grouped[key].expenses.push(expense);
      grouped[key].totalAmount += expense.amount;
      grouped[key].count++;
    });

    return Object.values(grouped).sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year;
      return b.month - a.month;
    });
  }, [expenses]);

  if (selectedMonth) {
    return (
      <>
        <button
          onClick={() => setSelectedMonth(null)}
          className="mb-6 flex items-center gap-2 px-4 py-2 bg-white border-2 border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-semibold text-slate-700"
        >
          <ArrowLeft size={20} />
          Back to Archive
        </button>

        <div className="mb-6 bg-gradient-to-r from-purple-600 to-purple-700 rounded-2xl p-6 text-white shadow-lg">
          <h2 className="text-3xl font-bold mb-2">
            {selectedMonth.monthName} {selectedMonth.year}
          </h2>
          <div className="flex gap-6 mt-4">
            <div>
              <p className="text-purple-100 text-sm">Total Expenses</p>
              <p className="text-2xl font-bold">{selectedMonth.count}</p>
            </div>
            <div>
              <p className="text-purple-100 text-sm">Total Amount</p>
              <p className="text-2xl font-bold">{formatCurrency(selectedMonth.totalAmount)}</p>
            </div>
          </div>
        </div>

        <ExpenseList
          expenses={selectedMonth.expenses}
          onDelete={onDelete}
          onEdit={onEdit}
          formatCurrency={formatCurrency}
        />
      </>
    );
  }

  return (
    <>
      <div className="mb-6 flex items-center gap-3">
        <Archive size={28} className="text-slate-600" />
        <h2 className="text-3xl font-bold text-slate-800">Previous Months</h2>
      </div>

      {monthGroups.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-slate-200 p-12 text-center shadow-md">
          <Archive className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-slate-800 mb-2">No Previous Data</h3>
          <p className="text-slate-600">Previous months' expenses will appear here</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {monthGroups.map((group) => (
            <button
              key={group.key}
              onClick={() => setSelectedMonth(group)}
              className="bg-white rounded-xl border-2 border-slate-200 p-6 hover:shadow-xl hover:border-blue-400 transition-all text-left group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    {group.month}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{group.monthName}</h3>
                    <p className="text-sm text-slate-600">{group.year}</p>
                  </div>
                </div>
                <ChevronRight className="text-slate-400 group-hover:text-blue-600 transition-colors" size={24} />
              </div>
              
              <div className="space-y-2 pt-3 border-t border-slate-200">
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Total Expenses:</span>
                  <span className="font-bold text-slate-800">{group.count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-slate-600">Total Amount:</span>
                  <span className="font-bold text-blue-600">{formatCurrency(group.totalAmount)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
}