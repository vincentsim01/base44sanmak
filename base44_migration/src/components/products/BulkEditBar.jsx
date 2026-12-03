import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, CheckSquare, Tag, MapPin, Loader2 } from "lucide-react";

const categoryLabels = {
  electronics: "Electronics",
  clothing: "Clothing",
  home_garden: "Home & Garden",
  sports: "Sports",
  toys: "Toys",
  beauty: "Beauty",
  food: "Food",
  other: "Other"
};

export default function BulkEditBar({ selectedIds, allProducts, productCategories, onApply, onCancel, isSaving }) {
  const [field, setField] = useState("category");
  const [categoryValue, setCategoryValue] = useState("");
  const [locationValue, setLocationValue] = useState("");

  const count = selectedIds.length;

  const handleApply = () => {
    if (field === "category" && categoryValue) {
      onApply({ category: categoryValue });
    } else if (field === "warehouse_location" && locationValue.trim()) {
      onApply({ warehouse_location: locationValue.trim() });
    }
  };

  const canApply = field === "category" ? !!categoryValue : !!locationValue.trim();

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-4">
      <div className="bg-slate-900 text-white rounded-2xl shadow-2xl px-5 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
        {/* Selection count */}
        <div className="flex items-center gap-2 shrink-0">
          <CheckSquare className="w-4 h-4 text-slate-300" />
          <span className="text-sm font-semibold">{count} selected</span>
        </div>

        <div className="w-px h-5 bg-slate-700 hidden sm:block" />

        {/* Field selector */}
        <div className="flex items-center gap-2 flex-1 flex-wrap">
          <Select value={field} onValueChange={setField}>
            <SelectTrigger className="w-44 bg-slate-800 border-slate-700 text-white text-sm h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="category">
                <span className="flex items-center gap-2"><Tag className="w-3.5 h-3.5" /> Category</span>
              </SelectItem>
              <SelectItem value="warehouse_location">
                <span className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /> Warehouse Location</span>
              </SelectItem>
            </SelectContent>
          </Select>

          {field === "category" ? (
            <Select value={categoryValue} onValueChange={setCategoryValue}>
              <SelectTrigger className="w-44 bg-slate-800 border-slate-700 text-white text-sm h-9">
                <SelectValue placeholder="Pick category..." />
              </SelectTrigger>
              <SelectContent>
                {(productCategories.length > 0
                  ? productCategories.map(c => ({ value: c.value, label: c.name }))
                  : Object.entries(categoryLabels).map(([v, l]) => ({ value: v, label: l }))
                ).map(({ value, label }) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              placeholder="e.g. A1-B2"
              value={locationValue}
              onChange={(e) => setLocationValue(e.target.value)}
              className="w-36 bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 text-sm h-9"
            />
          )}

          <Button
            size="sm"
            disabled={!canApply || isSaving || count === 0}
            onClick={handleApply}
            className="bg-white text-slate-900 hover:bg-slate-100 font-semibold h-9"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Apply"}
          </Button>
        </div>

        {/* Cancel */}
        <button onClick={onCancel} className="shrink-0 p-1.5 rounded-lg hover:bg-slate-700 transition-colors">
          <X className="w-4 h-4 text-slate-300" />
        </button>
      </div>
    </div>
  );
}