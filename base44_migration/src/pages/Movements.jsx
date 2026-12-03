import { useState } from "react";
import { db } from "@/api/neonClient";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, ArrowDownLeft, ArrowUpRight, RefreshCw, ArrowRightLeft, MapPin } from "lucide-react";
import { format } from "date-fns";
import { formatPrice, useCurrency } from "@/lib/currency";

const typeConfig = {
  inbound: { icon: ArrowDownLeft, color: "bg-emerald-100 text-emerald-700", label: "Stock In" },
  outbound: { icon: ArrowUpRight, color: "bg-blue-100 text-blue-700", label: "Stock Out" },
  adjustment: { icon: RefreshCw, color: "bg-amber-100 text-amber-700", label: "Adjustment" }
};

const purposeLabels = {
  sale: "Sale",
  discard: "Discard",
  return: "Return",
  transfer: "Transfer",
  other: "Other"
};

export default function Movements() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const currency = useCurrency();

  const { data: movements = [], isLoading } = useQuery({
    queryKey: ['movements'],
    queryFn: () => db.entities.StockMovement.list('-created_date', 100)
  });

  const filteredMovements = movements.filter(movement => {
    const matchesSearch = movement.product_name?.toLowerCase().includes(search.toLowerCase()) ||
                         movement.reference?.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || movement.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Stock Movements</h1>
          <p className="text-slate-500 mt-1">Track all inventory changes</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder="Search by product or reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="inbound">Stock In</SelectItem>
              <SelectItem value="outbound">Stock Out</SelectItem>
              <SelectItem value="adjustment">Adjustment</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        ) : filteredMovements.length === 0 ? (
          <div className="text-center py-16">
            <ArrowRightLeft className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No stock movements found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMovements.map(movement => {
              const config = typeConfig[movement.type];
              const Icon = config.icon;
              return (
                <Card key={movement.id} className="p-4 border-0 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-xl ${config.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-slate-900">{movement.product_name}</p>
                        <Badge variant="outline" className="text-xs">
                          {config.label}
                        </Badge>
                        {movement.purpose && (
                          <Badge variant="outline" className="text-xs">
                            {purposeLabels[movement.purpose] || movement.purpose}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-500 mt-1">
                        {movement.reference || "No reference"} 
                        {movement.notes && ` • ${movement.notes}`}
                      </p>
                      {movement.destination && (
                        <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {movement.destination}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className={`text-xl font-bold ${movement.quantity > 0 ? 'text-emerald-600' : 'text-blue-600'}`}>
                        {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                      </p>
                      <p className="text-xs text-slate-500">
                        {format(new Date(movement.created_date), "MMM d, yyyy 'at' h:mm a")}
                      </p>
                      {movement.purpose === "sale" && typeof movement.profit === "number" && (
                        <p className={`text-xs font-medium mt-1 ${movement.profit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                          Profit: {formatPrice(movement.profit, currency.code)}
                        </p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}