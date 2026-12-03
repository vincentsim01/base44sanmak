import { useMemo } from "react";
import { db } from "@/api/neonClient";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X, ShoppingCart, Calendar, TrendingUp, Package } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/lib/currency";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { subMonths, startOfMonth, endOfMonth } from "date-fns";

const STATUS_STYLES = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800"
};

export default function CustomerDetailPanel({ customer, onClose }) {
  const currency = useCurrency();

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["customer_transactions_for", customer.id],
    queryFn: () => db.entities.CustomerTransaction.filter({ customer_id: customer.id }, "-date")
  });

  const stats = useMemo(() => {
    const paid = transactions.filter(t => t.status !== "cancelled");
    const totalRevenue = paid.reduce((s, t) => s + (t.total_value || 0), 0);
    const totalQty = paid.reduce((s, t) => s + (t.items || []).reduce((q, i) => q + (i.quantity || 0), 0), 0);
    return { totalRevenue, totalQty, count: paid.length };
  }, [transactions]);

  const monthlyData = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(new Date(), 5 - i);
      const start = startOfMonth(d);
      const end = endOfMonth(d);
      const revenue = transactions
        .filter(t => t.status !== "cancelled" && new Date(t.date) >= start && new Date(t.date) <= end)
        .reduce((s, t) => s + (t.total_value || 0), 0);
      return { month: format(d, "MMM"), revenue };
    });
  }, [transactions]);

  const memberSince = customer.created_date
    ? formatDistanceToNow(new Date(customer.created_date), { addSuffix: false })
    : "—";

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center font-bold text-slate-600">
              {customer.name?.charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="font-semibold text-slate-900">{customer.name}</h2>
              {customer.company && <p className="text-xs text-slate-500">{customer.company}</p>}
            </div>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-4 text-center border-0 bg-slate-50">
              <div className="flex justify-center mb-1"><TrendingUp className="w-4 h-4 text-slate-400" /></div>
              <p className="text-lg font-bold text-slate-900">{formatPrice(stats.totalRevenue, currency.code)}</p>
              <p className="text-xs text-slate-500 mt-0.5">Total Revenue</p>
            </Card>
            <Card className="p-4 text-center border-0 bg-slate-50">
              <div className="flex justify-center mb-1"><ShoppingCart className="w-4 h-4 text-slate-400" /></div>
              <p className="text-lg font-bold text-slate-900">{stats.count}</p>
              <p className="text-xs text-slate-500 mt-0.5">Transactions</p>
            </Card>
            <Card className="p-4 text-center border-0 bg-slate-50">
              <div className="flex justify-center mb-1"><Package className="w-4 h-4 text-slate-400" /></div>
              <p className="text-lg font-bold text-slate-900">{stats.totalQty}</p>
              <p className="text-xs text-slate-500 mt-0.5">Units Bought</p>
            </Card>
          </div>

          {/* Member Since */}
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Calendar className="w-4 h-4" />
            <span>Customer for <span className="font-medium text-slate-800">{memberSince}</span></span>
            {customer.created_date && (
              <span className="text-slate-400">· since {format(new Date(customer.created_date), "MMM d, yyyy")}</span>
            )}
          </div>

          {/* Revenue Trend */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Revenue Over Last 6 Months</h3>
            <ResponsiveContainer width="100%" height={150}>
              <AreaChart data={monthlyData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="custGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f172a" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={v => formatPrice(v, currency.code)} width={65} />
                <Tooltip formatter={v => [formatPrice(v, currency.code), "Revenue"]} contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="#0f172a" strokeWidth={2} fill="url(#custGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Transaction History */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Transaction History</h3>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="w-6 h-6 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
              </div>
            ) : transactions.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No transactions yet</p>
            ) : (
              <div className="space-y-2">
                {transactions.map(t => (
                  <div key={t.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 hover:bg-slate-50 transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-800">
                          {t.date ? format(new Date(t.date), "dd MMM yyyy") : "—"}
                        </span>
                        <Badge className={`text-xs ${STATUS_STYLES[t.status] || STATUS_STYLES.pending}`}>{t.status}</Badge>
                      </div>
                      {t.items?.length > 0 && (
                        <p className="text-xs text-slate-500 mt-0.5">{t.items.length} item{t.items.length !== 1 ? "s" : ""} · {t.items.map(i => `${i.product_name} ×${i.quantity}`).join(", ")}</p>
                      )}
                    </div>
                    <span className="font-semibold text-slate-800 text-sm">{formatPrice(t.total_value || 0, currency.code)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}