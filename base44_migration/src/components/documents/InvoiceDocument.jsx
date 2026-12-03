import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";
import { format } from "date-fns";
import { formatPrice, getCurrency } from "@/lib/currency";

export default function InvoiceDocument({ data, onClose }) {
  const { product, quantity, customer, reference, notes, date } = data;
  const orderNumber = reference || `INV-${Date.now().toString().slice(-6)}`;
  const currency = getCurrency();
  const unitPrice = product?.unit_price || 0;
  const subtotal = unitPrice * quantity;
  const tax = subtotal * 0.1;
  const total = subtotal + tax;

  const handlePrint = () => window.print();

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Action bar (hidden on print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b print:hidden">
          <h2 className="font-semibold text-slate-700">Invoice Preview</h2>
          <div className="flex gap-2">
            <Button size="sm" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" /> Print / Save PDF
            </Button>
            <Button size="sm" variant="ghost" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Printable content */}
        <div className="p-10 font-sans text-slate-800" id="printable">
          {/* Header */}
          <div className="flex justify-between items-start mb-10">
            <div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">INVOICE</div>
              <div className="text-slate-500 text-sm mt-1">Inventory Hub</div>
            </div>
            <div className="text-right text-sm text-slate-600">
              <p className="font-semibold text-slate-900">Order #: {orderNumber}</p>
              <p className="mt-1">Date: {format(date || new Date(), "dd MMM yyyy")}</p>
            </div>
          </div>

          {/* Bill To */}
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase text-slate-400 mb-2">Bill To</p>
            <p className="font-semibold text-slate-900">{customer?.name || "—"}</p>
            {customer?.company && <p className="text-slate-600">{customer.company}</p>}
            {customer?.email && <p className="text-slate-600">{customer.email}</p>}
            {customer?.phone && <p className="text-slate-600">{customer.phone}</p>}
            {customer?.address && <p className="text-slate-600 mt-1">{customer.address}</p>}
          </div>

          {/* Items Table */}
          <table className="w-full text-sm mb-8">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="text-left px-4 py-3 rounded-tl-lg">Item</th>
                <th className="text-left px-4 py-3">SKU</th>
                <th className="text-right px-4 py-3">Qty</th>
                <th className="text-right px-4 py-3">Unit Price</th>
                <th className="text-right px-4 py-3 rounded-tr-lg">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100">
                <td className="px-4 py-3 font-medium">{product?.name}</td>
                <td className="px-4 py-3 text-slate-500">{product?.sku || "—"}</td>
                <td className="px-4 py-3 text-right">{quantity}</td>
                <td className="px-4 py-3 text-right">{formatPrice(unitPrice, currency.code)}</td>
                <td className="px-4 py-3 text-right">{formatPrice(subtotal, currency.code)}</td>
              </tr>
            </tbody>
          </table>

          {/* Totals */}
          <div className="flex justify-end mb-8">
            <div className="w-60 text-sm space-y-2">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span><span>{formatPrice(subtotal, currency.code)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax (10%)</span><span>{formatPrice(tax, currency.code)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 border-t pt-2">
                <span>Total</span><span>{formatPrice(total, currency.code)}</span>
              </div>
            </div>
          </div>

          {notes && (
            <div className="bg-slate-50 rounded-lg px-4 py-3 text-sm text-slate-600">
              <span className="font-semibold text-slate-700">Notes: </span>{notes}
            </div>
          )}

          <div className="mt-10 pt-6 border-t text-center text-xs text-slate-400">
            Thank you for your business!
          </div>
        </div>
      </div>
    </div>
  );
}