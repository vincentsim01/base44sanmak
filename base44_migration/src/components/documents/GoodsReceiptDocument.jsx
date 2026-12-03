import { Button } from "@/components/ui/button";
import { Printer, X } from "lucide-react";
import { format } from "date-fns";

export default function GoodsReceiptDocument({ data, onClose }) {
  const { product, quantity, supplier, reference, notes, date } = data;
  const poNumber = reference || `GRN-${Date.now().toString().slice(-6)}`;

  const handlePrint = () => window.print();

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Action bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b print:hidden">
          <h2 className="font-semibold text-slate-700">Goods Receipt Note Preview</h2>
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
        <div className="p-10 font-sans text-slate-800">
          {/* Header */}
          <div className="flex justify-between items-start mb-10">
            <div>
              <div className="text-2xl font-bold text-slate-900 tracking-tight">GOODS RECEIPT NOTE</div>
              <div className="text-slate-500 text-sm mt-1">Inventory Hub</div>
            </div>
            <div className="text-right text-sm text-slate-600">
              <p className="font-semibold text-slate-900">GRN #: {poNumber}</p>
              <p className="mt-1">Date: {format(date || new Date(), "dd MMM yyyy")}</p>
            </div>
          </div>

          {/* Received From */}
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase text-slate-400 mb-2">Received From</p>
            <p className="font-semibold text-slate-900">{supplier?.name || "—"}</p>
            {supplier?.contact_name && <p className="text-slate-600">Contact: {supplier.contact_name}</p>}
            {supplier?.email && <p className="text-slate-600">{supplier.email}</p>}
            {supplier?.phone && <p className="text-slate-600">{supplier.phone}</p>}
            {supplier?.address && <p className="text-slate-600 mt-1">{supplier.address}</p>}
          </div>

          {/* Received By */}
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase text-slate-400 mb-2">Received Into</p>
            <p className="text-slate-700">Warehouse: Inventory Hub</p>
            {product?.warehouse_location && <p className="text-slate-600">Location: {product.warehouse_location}</p>}
          </div>

          {/* Items Table */}
          <table className="w-full text-sm mb-8">
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="text-left px-4 py-3 rounded-tl-lg">Item</th>
                <th className="text-left px-4 py-3">SKU</th>
                <th className="text-right px-4 py-3">Qty Received</th>
                <th className="text-right px-4 py-3 rounded-tr-lg">Condition</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-100">
                <td className="px-4 py-3 font-medium">{product?.name}</td>
                <td className="px-4 py-3 text-slate-500">{product?.sku || "—"}</td>
                <td className="px-4 py-3 text-right">{quantity}</td>
                <td className="px-4 py-3 text-right">
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-semibold px-2 py-1 rounded-full">Good</span>
                </td>
              </tr>
            </tbody>
          </table>

          {notes && (
            <div className="bg-slate-50 rounded-lg px-4 py-3 text-sm text-slate-600">
              <span className="font-semibold text-slate-700">Notes: </span>{notes}
            </div>
          )}

          {/* Signature */}
          <div className="mt-10 grid grid-cols-2 gap-10 text-sm text-slate-600">
            <div>
              <div className="border-b border-slate-300 mb-1 pb-6"></div>
              <p>Received By</p>
            </div>
            <div>
              <div className="border-b border-slate-300 mb-1 pb-6"></div>
              <p>Authorised By</p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t text-center text-xs text-slate-400">
            This document confirms the receipt of goods as listed above.
          </div>
        </div>
      </div>
    </div>
  );
}