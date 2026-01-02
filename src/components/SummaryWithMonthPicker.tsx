import { useMemo, useState } from 'react';
import { SummaryReport } from './SummaryReport';
import { ExpenseWithDetails, Member } from '../lib/firebase';
import { Calendar } from 'lucide-react';

type Props = {
  expenses: ExpenseWithDetails[];
  members: Member[];
};

type MonthOption = {
  key: string; // YYYY-MM
  year: number;
  month: number;
  label: string;
};

export function SummaryWithMonthPicker({ expenses, members }: Props) {
  const months = useMemo<MonthOption[]>(() => {
    const map = new Map<string, MonthOption>();

    expenses.forEach((e) => {
      const d = new Date(e.expense_date);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;

      if (!map.has(key)) {
        map.set(key, {
          key,
          year: y,
          month: m,
          label: d.toLocaleString('default', {
            month: 'long',
            year: 'numeric',
          }),
        });
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      a.year !== b.year ? b.year - a.year : b.month - a.month
    );
  }, [expenses]);

  const [selectedKey, setSelectedKey] = useState<string | null>(
    months[0]?.key ?? null
  );

  const filteredExpenses = useMemo(() => {
    if (!selectedKey) return [];
    const [y, m] = selectedKey.split('-').map(Number);

    return expenses.filter((e) => {
      const d = new Date(e.expense_date);
      return d.getFullYear() === y && d.getMonth() + 1 === m;
    });
  }, [expenses, selectedKey]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-md flex items-center gap-4">
        <Calendar className="text-slate-600" />
        <select
          value={selectedKey ?? ''}
          onChange={(e) => setSelectedKey(e.target.value)}
          className="px-4 py-3 border-2 border-slate-300 rounded-xl font-semibold focus:ring-2 focus:ring-blue-500"
        >
          {months.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      <SummaryReport expenses={filteredExpenses} members={members} />
    </div>
  );
}
