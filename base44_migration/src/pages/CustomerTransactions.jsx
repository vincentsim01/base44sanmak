import { useState } from "react";
import { db } from "@/api/neonClient";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Pencil, Trash2, ShoppingCart } from "lucide-react";
import { format } from "date-fns";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/lib/currency";
import CustomerTransactionForm from "@/components/customers/CustomerTransactionForm";

const STATUS_STYLES = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800"
};

const PURPOSE_STYLES = {
  sale: "bg-blue-100 text-blue-700",
  donation: "bg-purple-100 text-purple-700",
  other: "bg-slate-100 text-slate-600"
};

export default function CustomerTransactions() {
  const queryClient = useQueryClient();
  const currency = useCurrency();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ["customer_transactions"],
    queryFn: () => db.entities.CustomerTransaction.list("-date")
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.CustomerTransaction.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customer_transactions"] })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => db.entities.CustomerTransaction.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customer_transactions"] })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.CustomerTransaction.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["customer_transactions"] })
  });

  const handleSave = async (data) => {
    if (editing) {
      await updateMutation.mutateAsync({ id: editing.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
    setEditing(null);
  };

  const filtered = transactions.filter(t => {
    const matchSearch = !search ||
      t.customer_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.reference?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totalValue = filtered.reduce((sum, t) => sum + (t.total_value || 0), 0);

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customer Transactions</h1>
          <p className="text-sm text-slate-500 mt-1">{filtered.length} transactions · Total: {formatPrice(totalValue, currency.code)}</p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> New Transaction
        </Button>
      </div>

      <div className="flex gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input className="pl-9" placeholder="Search by customer or reference..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-400">
          <ShoppingCart className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No transactions found</p>
          <p className="text-sm mt-1">Add your first customer transaction</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(t => (
            <Card key={t.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-semibold text-slate-900">{t.customer_name || "—"}</span>
                      {t.purpose && <Badge className={`text-xs ${PURPOSE_STYLES[t.purpose] || PURPOSE_STYLES.other}`}>{t.purpose}</Badge>}
                      {t.reference && <span className="text-xs text-slate-400 font-mono">{t.reference}</span>}
                      <Badge className={`text-xs ${STATUS_STYLES[t.status] || STATUS_STYLES.pending}`}>{t.status}</Badge>
                    </div>
                    <div className="text-sm text-slate-500 mt-1">
                      {t.date ? format(new Date(t.date), "dd MMM yyyy") : "—"}
                      {t.items?.length > 0 && (
                        <span className="ml-3">{t.items.length} item{t.items.length !== 1 ? "s" : ""}: {t.items.map(i => `${i.product_name} ×${i.quantity}`).join(", ")}</span>
                      )}
                    </div>
                    {t.notes && <p className="text-xs text-slate-400 mt-1 truncate">{t.notes}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-bold text-slate-800 text-lg">{formatPrice(t.total_value || 0, currency.code)}</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setEditing(t); setFormOpen(true); }}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-red-400 hover:text-red-600" onClick={() => deleteMutation.mutate(t.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CustomerTransactionForm
        open={formOpen}
        onOpenChange={setFormOpen}
        transaction={editing}
        onSave={handleSave}
      />
    </div>
  );
}