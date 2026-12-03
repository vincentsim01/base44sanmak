import { useState, useEffect } from "react";
import { db } from "@/api/neonClient";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/lib/currency";

export default function CustomerTransactionForm({ open, onOpenChange, onSave, transaction }) {
  const currency = useCurrency();
  const [customerId, setCustomerId] = useState("");
  const [purpose, setPurpose] = useState("sale");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [reference, setReference] = useState("");
  const [status, setStatus] = useState("pending");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([{ product_id: "", product_name: "", quantity: 1, unit_price: 0 }]);
  const [saving, setSaving] = useState(false);

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: () => db.entities.Customer.list(),
    enabled: open
  });

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => db.entities.Product.list(),
    enabled: open
  });

  useEffect(() => {
    if (transaction) {
      setCustomerId(transaction.customer_id || "");
      setPurpose(transaction.purpose || "sale");
      setDate(transaction.date ? transaction.date.split("T")[0] : new Date().toISOString().split("T")[0]);
      setReference(transaction.reference || "");
      setStatus(transaction.status || "pending");
      setNotes(transaction.notes || "");
      setItems(transaction.items?.length ? transaction.items : [{ product_id: "", product_name: "", quantity: 1, unit_price: 0 }]);
    } else {
      setCustomerId(""); setPurpose("sale"); setDate(new Date().toISOString().split("T")[0]);
      setReference(""); setStatus("pending"); setNotes("");
      setItems([{ product_id: "", product_name: "", quantity: 1, unit_price: 0 }]);
    }
  }, [transaction, open]);

  const updateItem = (index, field, value) => {
    setItems(prev => prev.map((item, i) => {
      if (i !== index) return item;
      if (field === "product_id") {
        const product = products.find(p => p.id === value);
        return { ...item, product_id: value, product_name: product?.name || "", unit_price: product?.unit_price || 0 };
      }
      return { ...item, [field]: value };
    }));
  };

  const addItem = () => setItems(prev => [...prev, { product_id: "", product_name: "", quantity: 1, unit_price: 0 }]);
  const removeItem = (index) => setItems(prev => prev.filter((_, i) => i !== index));

  const total = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const selectedCustomer = customers.find(c => c.id === customerId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const validItems = items.filter(i => i.product_id);
    const data = {
      customer_id: customerId || null,
      customer_name: selectedCustomer?.name || "",
      purpose,
      date: new Date(date).toISOString(),
      reference,
      status,
      notes,
      items: validItems,
      total_value: total
    };

    // Create stock outbound movements and reduce product quantities for each item
    // Only do this on new transactions (not edits) to avoid double-counting
    if (!transaction) {
      await Promise.all(validItems.map(async (item) => {
        // Create StockMovement record
        await db.entities.StockMovement.create({
          product_id: item.product_id,
          product_name: item.product_name,
          type: "outbound",
          quantity: item.quantity,
          reference: reference || `TXN-${purpose}`,
          customer_id: customerId || null,
          customer_name: selectedCustomer?.name || "",
          notes: notes || purpose
        });
        // Reduce product quantity
        const product = products.find(p => p.id === item.product_id);
        if (product) {
          await db.entities.Product.update(item.product_id, {
            quantity: Math.max(0, (product.quantity || 0) - item.quantity)
          });
        }
      }));
    }

    await onSave(data);
    setSaving(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit Transaction" : "New Customer Transaction"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Purpose *</Label>
              <Select value={purpose} onValueChange={setPurpose}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sale">Sale</SelectItem>
                  <SelectItem value="donation">Donation</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Customer {purpose === "sale" ? "*" : "(optional)"}</Label>
              <Select value={customerId} onValueChange={setCustomerId}>
                <SelectTrigger><SelectValue placeholder="Select customer..." /></SelectTrigger>
                <SelectContent>
                  {customers.filter(c => c.status === "active").map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}{c.company ? ` — ${c.company}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Date *</Label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
            </div>
            <div>
              <Label>Reference / Invoice #</Label>
              <Input value={reference} onChange={e => setReference(e.target.value)} placeholder="INV-001..." />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <Label>Items</Label>
              <Button type="button" size="sm" variant="outline" onClick={addItem}>
                <Plus className="w-3 h-3 mr-1" /> Add Item
              </Button>
            </div>
            <div className="space-y-2">
              {items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <div className="flex-1">
                    <Select value={item.product_id} onValueChange={v => updateItem(i, "product_id", v)}>
                      <SelectTrigger className="text-sm"><SelectValue placeholder="Product..." /></SelectTrigger>
                      <SelectContent>
                        {products.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Input
                    type="number" min="1" className="w-20 text-sm"
                    value={item.quantity}
                    onChange={e => updateItem(i, "quantity", parseInt(e.target.value) || 1)}
                    placeholder="Qty"
                  />
                  <Input
                    type="number" min="0" step="0.01" className="w-28 text-sm"
                    value={item.unit_price}
                    onChange={e => updateItem(i, "unit_price", parseFloat(e.target.value) || 0)}
                    placeholder="Unit price"
                  />
                  <span className="text-xs text-slate-500 w-24 text-right">{formatPrice(item.quantity * item.unit_price, currency.code)}</span>
                  {items.length > 1 && (
                    <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-red-400" onClick={() => removeItem(i)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            <div className="text-right mt-2 text-sm font-semibold text-slate-800">
              Total: {formatPrice(total, currency.code)}
            </div>
          </div>

          <div>
            <Label>Notes</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Additional notes..." />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving || (purpose === "sale" && !customerId)}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {transaction ? "Save Changes" : "Create Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}