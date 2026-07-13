import React, { useMemo } from "react";
import { BarChart3, Users, Calendar, IndianRupee, Receipt } from "lucide-react";
import { Expense, Member } from "../lib/firebase";

type ExpenseWithDetails = Expense & {
  paid_by_member?: Member | null;
  created_by_member?: Member | null;
  participants?: any[];
};

interface FinancialReportProps {
  expenses: ExpenseWithDetails[];
  members: Member[];
  formatCurrency: (amount: number) => string;
}

export function FinancialReport({
  expenses,
  members,
  formatCurrency,
}: FinancialReportProps) {
  const totalExpense = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  const averageExpense = useMemo(() => {
    if (expenses.length === 0) return 0;
    return totalExpense / expenses.length;
  }, [expenses, totalExpense]);

  const highestExpense = useMemo(() => {
    if (expenses.length === 0) return null;

    return expenses.reduce((prev, current) =>
      prev.amount > current.amount ? prev : current
    );
  }, [expenses]);

  const memberReport = useMemo(() => {
    return members.map((member) => {
      const memberExpenses = expenses.filter(
        (expense) => expense.paid_by === member.id
      );

      const total = memberExpenses.reduce(
        (sum, expense) => sum + expense.amount,
        0
      );

      return {
        member,
        count: memberExpenses.length,
        total,
      };
    });
  }, [expenses, members]);

  const monthlyReport = useMemo(() => {
    const map = new Map<
      string,
      {
        amount: number;
        count: number;
      }
    >();

    expenses.forEach((expense) => {
      const date = new Date(expense.expense_date);

      const month = date.toLocaleString("default", {
        month: "long",
        year: "numeric",
      });

      if (!map.has(month)) {
        map.set(month, {
          amount: 0,
          count: 0,
        });
      }

      const item = map.get(month)!;

      item.amount += expense.amount;
      item.count++;
    });

    return Array.from(map.entries());
  }, [expenses]);

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="bg-white rounded-xl border shadow-sm p-6">
        <div className="flex items-center gap-3">
          <BarChart3 className="text-teal-600" size={30} />
          <div>
            <h2 className="text-2xl font-bold">
              Financial Report
            </h2>

            <p className="text-slate-500">
              Complete overview of your expenses.
            </p>
          </div>
        </div>
      </div>

      {/* Summary */}

      <div className="grid md:grid-cols-4 gap-5">

        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <IndianRupee className="text-green-600 mb-3" />
          <p className="text-gray-500">Total Expense</p>
          <h3 className="text-2xl font-bold">
            {formatCurrency(totalExpense)}
          </h3>
        </div>

        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <Receipt className="text-blue-600 mb-3" />
          <p className="text-gray-500">Transactions</p>
          <h3 className="text-2xl font-bold">
            {expenses.length}
          </h3>
        </div>

        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <Users className="text-purple-600 mb-3" />
          <p className="text-gray-500">Members</p>
          <h3 className="text-2xl font-bold">
            {members.length}
          </h3>
        </div>

        <div className="bg-white rounded-xl border p-5 shadow-sm">
          <Calendar className="text-orange-600 mb-3" />
          <p className="text-gray-500">Average Expense</p>
          <h3 className="text-2xl font-bold">
            {formatCurrency(averageExpense)}
          </h3>
        </div>

      </div>

      {/* Highest Expense */}

      {highestExpense && (
        <div className="bg-white rounded-xl border shadow-sm p-6">

          <h3 className="font-bold text-xl mb-4">
            Highest Expense
          </h3>

          <div className="space-y-2">

            <p>
              <strong>Title:</strong>{" "}
              {highestExpense.title}
            </p>

            <p>
              <strong>Amount:</strong>{" "}
              {formatCurrency(highestExpense.amount)}
            </p>

            <p>
              <strong>Date:</strong>{" "}
              {new Date(
                highestExpense.expense_date
              ).toLocaleDateString()}
            </p>

          </div>

        </div>
      )}

      {/* Member Report */}

      <div className="bg-white rounded-xl border shadow-sm">

        <div className="border-b p-5">
          <h3 className="font-bold text-xl">
            Member Wise Report
          </h3>
        </div>

        <div className="overflow-auto">

          <table className="w-full">

            <thead className="bg-slate-100">

              <tr>

                <th className="text-left p-4">
                  Member
                </th>

                <th className="text-center p-4">
                  Expenses
                </th>

                <th className="text-right p-4">
                  Total Paid
                </th>

              </tr>

            </thead>

            <tbody>

              {memberReport.map((item) => (
                <tr
                  key={item.member.id}
                  className="border-t"
                >
                  <td className="p-4">
                    {item.member.name}
                  </td>

                  <td className="text-center p-4">
                    {item.count}
                  </td>

                  <td className="text-right p-4 font-semibold text-teal-600">
                    {formatCurrency(item.total)}
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>

      </div>

      {/* Monthly Summary */}

      <div className="bg-white rounded-xl border shadow-sm">

        <div className="border-b p-5">
          <h3 className="font-bold text-xl">
            Monthly Summary
          </h3>
        </div>

        <div className="overflow-auto">

          <table className="w-full">

            <thead className="bg-slate-100">

              <tr>

                <th className="text-left p-4">
                  Month
                </th>

                <th className="text-center p-4">
                  Transactions
                </th>

                <th className="text-right p-4">
                  Total
                </th>

              </tr>

            </thead>

            <tbody>

              {monthlyReport.map(([month, data]) => (

                <tr
                  key={month}
                  className="border-t"
                >

                  <td className="p-4">
                    {month}
                  </td>

                  <td className="text-center p-4">
                    {data.count}
                  </td>

                  <td className="text-right p-4 font-semibold">
                    {formatCurrency(data.amount)}
                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>

      {/* Recent Expenses */}

      <div className="bg-white rounded-xl border shadow-sm">

        <div className="border-b p-5">
          <h3 className="font-bold text-xl">
            Recent Expenses
          </h3>
        </div>

        <div className="divide-y">

          {expenses
            .slice(0, 10)
            .map((expense) => (

              <div
                key={expense.id}
                className="flex justify-between items-center p-4"
              >

                <div>

                  <p className="font-semibold">
                    {expense.title}
                  </p>

                  <p className="text-sm text-gray-500">
                    {new Date(
                      expense.expense_date
                    ).toLocaleDateString()}
                  </p>

                </div>

                <div className="font-bold text-teal-600">
                  {formatCurrency(expense.amount)}
                </div>

              </div>

            ))}

          {expenses.length === 0 && (
            <div className="p-6 text-center text-gray-500">
              No expenses found.
            </div>
          )}

        </div>

      </div>

    </div>
  );
}