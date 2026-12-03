import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/lib/currency";

export default function MonthlySalesTrend({ transactions }) {
  const currency = useCurrency();

  const data = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      return { month: format(d, "MMM"), start: startOfMonth(d), end: endOfMonth(d), revenue: 0, orders: 0 };
    });

    transactions.forEach(t => {
      const date = new Date(t.date);
      const bucket = months.find(m => date >= m.start && date <= m.end);
      if (bucket) {
        bucket.revenue += t.total_value || 0;
        bucket.orders += 1;
      }
    });

    return months.map(({ month, revenue, orders }) => ({ month, revenue, orders }));
  }, [transactions]);

  return (
    <Card>
      <CardContent className="p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Monthly Sales Trend</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0f172a" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={v => formatPrice(v, currency.code)} width={70} />
            <Tooltip formatter={(v) => [formatPrice(v, currency.code), "Revenue"]} labelStyle={{ color: "#1e293b" }} contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
            <Area type="monotone" dataKey="revenue" stroke="#0f172a" strokeWidth={2} fill="url(#salesGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}