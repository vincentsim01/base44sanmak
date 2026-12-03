import { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/lib/currency";

const COLORS = ["#0f172a", "#475569", "#94a3b8", "#cbd5e1", "#e2e8f0"];
const TYPE_LABELS = { retail: "Retail", wholesale: "Wholesale", b2b: "B2B" };

export default function RevenueByCustomerType({ transactions, customers }) {
  const currency = useCurrency();

  const data = useMemo(() => {
    const customerMap = {};
    customers.forEach(c => { customerMap[c.id] = c.customer_type || "retail"; });

    const byType = {};
    transactions.forEach(t => {
      const type = customerMap[t.customer_id] || "retail";
      byType[type] = (byType[type] || 0) + (t.total_value || 0);
    });

    return Object.entries(byType).map(([type, value]) => ({
      name: TYPE_LABELS[type] || type,
      value
    }));
  }, [transactions, customers]);

  return (
    <Card>
      <CardContent className="p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Revenue by Customer Type</h3>
        {data.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">No transaction data yet</p>
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => [formatPrice(v, currency.code), "Revenue"]} contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}