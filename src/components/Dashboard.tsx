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
import { MonthArchive } from './MonthArchive';
import { SummaryWithMonthPicker } from './SummaryWithMonthPicker';
import { FinancialReport } from './FinancialReport';
import {
  Plus,
  LogOut,
  Receipt,
  Archive,
  FileText,
  Menu,
  X,
  Loader2,
  BarChart3,
  Search,
  CalendarDays,
  RotateCcw,
} from 'lucide-react';

import { Expense, Member, ExpenseParticipant } from '../lib/firebase';

type ExpenseWithDetails = Expense & {
  paid_by_member: Member;
  created_by_member: Member;
  participants: (ExpenseParticipant & { member: Member })[];
};

type TabId = 'expenses' | 'archive' | 'summary' | 'reports';

const formatIndianCurrency = (amount: number): string => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export function Dashboard() {
  const { currentMember, logout, members, refreshMembers } = useAuth();
  const [expenses, setExpenses] = useState<ExpenseWithDetails[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseWithDetails | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('expenses');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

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

  useEffect(() => {
    fetchExpenses();
    refreshMembers();
  }, [fetchExpenses, refreshMembers]);

  const currentMonthExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    return expenses.filter((expense) => {
      const expenseDate = new Date(expense.expense_date);
      return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
    });
  }, [expenses]);

  const previousMonthsExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    return expenses.filter((expense) => {
      const expenseDate = new Date(expense.expense_date);
      return !(expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear);
    });
  }, [expenses]);

  const filteredExpenses = useMemo(() => {
    return currentMonthExpenses.filter((expense) => {
      const matchesSearch = expense.title.toLowerCase().includes(searchTerm.toLowerCase());
      const expenseDate = new Date(expense.expense_date);
      const matchesFrom = !fromDate || expenseDate >= new Date(fromDate);
      const matchesTo = !toDate || expenseDate <= new Date(toDate);
      return matchesSearch && matchesFrom && matchesTo;
    });
  }, [currentMonthExpenses, searchTerm, fromDate, toDate]);

  const totalThisMonth = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const activeMembers = members.filter((member) => !member.disabled);
  const isFiltered = !!searchTerm || !!fromDate || !!toDate;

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
    await Promise.all([fetchExpenses(), refreshMembers()]);
  };

  const handleEditSuccess = async () => {
    setEditingExpense(null);
    await fetchExpenses();
  };

  const tabs = [
    { id: 'expenses' as const, label: 'Current', icon: Receipt },
    { id: 'archive' as const, label: 'Archive', icon: Archive },
    { id: 'summary' as const, label: 'Summary', icon: FileText },
    { id: 'reports' as const, label: 'Reports', icon: BarChart3 },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4">
        <div className="text-center bg-white border border-slate-200 rounded-2xl shadow-sm px-8 py-7">
          <Loader2 className="w-10 h-10 animate-spin text-teal-600 mx-auto mb-4" />
          <p className="text-base text-slate-700 font-semibold">Loading expense data</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">Expense Tracker</h1>
              <p className="text-sm text-slate-500 mt-1 truncate">
                Welcome, <span className="font-semibold text-slate-800">{currentMember?.name}</span>
              </p>
            </div>

            <div className="hidden md:flex items-center gap-3">
              <button
                onClick={() => setShowAddForm(true)}
                className="inline-flex items-center gap-2 bg-teal-600 text-white px-4 py-2.5 rounded-lg font-semibold shadow-sm hover:bg-teal-700 transition-colors"
              >
                <Plus size={18} />
                Add Expense
              </button>
              <button
                onClick={logout}
                className="inline-flex items-center gap-2 border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>

            <button
              onClick={() => setShowMobileMenu(!showMobileMenu)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              aria-label="Toggle menu"
            >
              {showMobileMenu ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>

          {showMobileMenu && (
            <div className="md:hidden mt-4 grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setShowAddForm(true);
                  setShowMobileMenu(false);
                }}
                className="inline-flex items-center justify-center gap-2 bg-teal-600 text-white px-4 py-3 rounded-lg font-semibold"
              >
                <Plus size={18} />
                Add
              </button>
              <button
                onClick={() => {
                  logout();
                  setShowMobileMenu(false);
                }}
                className="inline-flex items-center justify-center gap-2 border border-slate-300 text-slate-700 px-4 py-3 rounded-lg font-semibold"
              >
                <LogOut size={18} />
                Logout
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">This Month</p>
              <p className="text-lg font-bold text-slate-950 mt-1">{formatIndianCurrency(totalThisMonth)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Transactions</p>
              <p className="text-lg font-bold text-slate-950 mt-1">{currentMonthExpenses.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Members</p>
              <p className="text-lg font-bold text-slate-950 mt-1">{activeMembers.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">All Records</p>
              <p className="text-lg font-bold text-slate-950 mt-1">{expenses.length}</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <nav className="flex gap-1 overflow-x-auto py-2" aria-label="Dashboard tabs">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex min-w-fit items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                      activeTab === tab.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                    }`}
                  >
                    <Icon size={17} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-center">
            {error} <button onClick={fetchExpenses} className="underline ml-2">Retry</button>
          </div>
        )}

        {activeTab === 'expenses' && (
          <div className="space-y-5">
            <div className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_180px_auto] gap-3">
                <label className="relative block">
                  <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search expenses"
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 font-medium"
                  />
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 font-medium"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 font-medium"
                />
                <button
                  onClick={() => {
                    setSearchTerm('');
                    setFromDate('');
                    setToDate('');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 font-semibold transition-colors"
                >
                  <RotateCcw size={17} />
                  Clear
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600 bg-white border border-slate-200 rounded-xl px-4 py-3">
              <CalendarDays size={18} className="text-teal-600" />
              <span className="font-semibold text-slate-800">
                Showing {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
              </span>
            </div>

            <ExpenseList
              expenses={filteredExpenses}
              onDelete={handleDeleteExpense}
              onEdit={handleEditExpense}
              isFiltered={isFiltered}
              formatCurrency={formatIndianCurrency}
            />
          </div>
        )}

        {activeTab === 'archive' && (
          <MonthArchive
            expenses={previousMonthsExpenses}
            onDelete={handleDeleteExpense}
            onEdit={handleEditExpense}
            formatCurrency={formatIndianCurrency}
          />
        )}

        {activeTab === 'summary' && (
          <SummaryWithMonthPicker expenses={expenses} members={members} />
        )}

        {activeTab === 'reports' && (
          <FinancialReport expenses={expenses} members={members} formatCurrency={formatIndianCurrency} />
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
        className="md:hidden fixed bottom-5 right-5 bg-teal-600 text-white p-4 rounded-full shadow-lg hover:bg-teal-700 transition-colors z-30"
        aria-label="Add expense"
      >
        <Plus size={24} />
      </button>
    </div>
  );
}
