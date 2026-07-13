import { Member, ExpenseWithDetails } from '../lib/firebase';
import { Users, TrendingUp } from 'lucide-react';

type SummaryReportProps = {
  expenses: ExpenseWithDetails[];
  members: Member[];
};

type MemberSummary = {
  memberId: string;
  name: string;
  totalPaid: number;
  totalOwed: number;
  balance: number;
};

export function SummaryReport({ expenses, members }: SummaryReportProps) {
  const calculateMemberSummaries = (): MemberSummary[] => {
    const summaries = new Map<string, MemberSummary>();

    members.forEach((member) => {
      summaries.set(member.id, {
        memberId: member.id,
        name: member.name,
        totalPaid: 0,
        totalOwed: 0,
        balance: 0,
      });
    });

    expenses.forEach((expense) => {
      const paidById = expense.paid_by;
      const paidByMember = summaries.get(paidById);
      if (paidByMember) {
        paidByMember.totalPaid += expense.amount;
      }

      expense.participants.forEach((participant) => {
        // Ensure participant.member_id exists and is valid
        if (participant.member_id) {
          const member = summaries.get(participant.member_id);
          if (member) {
            member.totalOwed += participant.share_amount;
          }
        }
      });
    });

    summaries.forEach((summary) => {
      summary.balance = summary.totalPaid - summary.totalOwed;
    });

    return Array.from(summaries.values())
      .filter((summary) => {
        const member = members.find((m) => m.id === summary.memberId);
        const hasActivity =
          summary.totalPaid > 0.01 ||
          summary.totalOwed > 0.01 ||
          Math.abs(summary.balance) > 0.01;

        return !member?.disabled || hasActivity;
      })
      .sort((a, b) => b.balance - a.balance);
  };

  const getMemberColorClass = (index: number): string => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-green-500 to-green-600',
      'from-orange-500 to-orange-600',
      'from-purple-500 to-purple-600',
    ];
    return colors[index % colors.length];
  };

  const getMemberBgClass = (index: number): string => {
    const colors = ['bg-blue-50', 'bg-green-50', 'bg-orange-50', 'bg-purple-50'];
    return colors[index % colors.length];
  };

  const getMemberBadgeClass = (index: number): string => {
    const colors = [
      'bg-blue-100 text-blue-700',
      'bg-green-100 text-green-700',
      'bg-orange-100 text-orange-700',
      'bg-purple-100 text-purple-700',
    ];
    return colors[index % colors.length];
  };

  const calculateSettlements = (): { from: string; to: string; amount: number }[] => {
    const summaries = calculateMemberSummaries();
    const settlements: { from: string; to: string; amount: number }[] = [];

    const creditors = summaries.filter((s) => s.balance > 0.01).sort((a, b) => b.balance - a.balance);
    const debtors = summaries.filter((s) => s.balance < -0.01).sort((a, b) => a.balance - b.balance);

    const creditorsCopy = [...creditors.map((c) => ({ ...c }))];
    const debtorsCopy = [...debtors.map((d) => ({ ...d }))];

    for (const debtor of debtorsCopy) {
      let remaining = Math.abs(debtor.balance);

      for (let i = 0; i < creditorsCopy.length; i++) {
        const creditor = creditorsCopy[i];
        if (remaining < 0.01 || creditor.balance < 0.01) continue;

        const settleAmount = Math.min(remaining, creditor.balance);

        settlements.push({
          from: debtor.name,
          to: creditor.name,
          amount: settleAmount,
        });

        remaining -= settleAmount;
        creditor.balance -= settleAmount;
      }
    }

    return settlements;
  };

  const memberSummaries = calculateMemberSummaries();
  const settlements = calculateSettlements();
  const totalExpenses = expenses.reduce(
    (sum, exp) => sum + exp.amount,
    0
  );

  // Guard against empty members
  if (members.length === 0) {
    return (
      <div className="bg-white rounded-2xl border-2 border-slate-200 p-12 text-center shadow-md">
        <Users className="w-16 h-16 text-slate-400 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-slate-800 mb-2">No Members Yet</h3>
        <p className="text-slate-600">Add members via the login screen to view summaries.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp size={24} />
          <h2 className="text-xl font-bold">Total Expenses</h2>
        </div>
        <p className="text-5xl font-bold">₹{totalExpenses.toFixed(2)}</p>
        <p className="text-blue-100 mt-2">{expenses.length} transactions</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md">
        <div className="flex items-center gap-2 mb-6">
          <Users size={24} className="text-slate-600" />
          <h2 className="text-2xl font-bold text-slate-800">Member Breakdown</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {memberSummaries.map((summary, index) => (
            <div
              key={summary.memberId}
              className={`rounded-2xl p-5 border-2 border-slate-200 hover:shadow-lg transition-shadow ${getMemberBgClass(index)}`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getMemberColorClass(index)} flex items-center justify-center text-white font-bold text-lg`}>
                  {summary.name.charAt(0).toUpperCase()}
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getMemberBadgeClass(index)}`}>
                  {summary.balance > 0 ? 'Gets Back' : summary.balance < 0 ? 'Pays' : 'Settled'}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-800 mb-3">{summary.name}</h3>

              <div className="space-y-2 mb-4 pb-4 border-b-2 border-slate-300">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600 font-medium">Contributed:</span>
                  <span className="font-bold text-slate-800">₹{summary.totalPaid.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600 font-medium">Owes:</span>
                  <span className="font-bold text-slate-800">₹{summary.totalOwed.toFixed(2)}</span>
                </div>
              </div>

              <div className="text-center">
                <p className="text-xs text-slate-600 font-medium mb-1">Net Balance</p>
                <p
                  className={`text-3xl font-bold ${
                    summary.balance > 0
                      ? 'text-green-600'
                      : summary.balance < 0
                      ? 'text-red-600'
                      : 'text-slate-600'
                  }`}
                >
                  {summary.balance > 0 ? '+' : ''}
                  ₹{summary.balance.toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {settlements.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-md">
          <h2 className="text-2xl font-bold text-slate-800 mb-5">
            Settlement Required
          </h2>
          <div className="space-y-4">
            {settlements.map((settlement, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-5 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border-2 border-amber-200 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="bg-white rounded-full p-3 shadow-sm">
                    <span className="text-2xl">↔️</span>
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">
                      {settlement.from}
                    </p>
                    <p className="text-sm text-amber-700 font-semibold">
                      pays {settlement.to}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-amber-600">
                    ₹{settlement.amount.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {settlements.length === 0 && !memberSummaries.some((m) => Math.abs(m.balance) > 0.01) && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200 text-center">
          <span className="text-4xl mb-3 block">✅</span>
          <p className="text-lg font-bold text-green-700">All settled up!</p>
          <p className="text-sm text-green-600 mt-1">Everyone is even with no payments due.</p>
        </div>
      )}
    </div>
  );
}
