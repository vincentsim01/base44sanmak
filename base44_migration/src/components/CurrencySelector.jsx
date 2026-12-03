import { CURRENCIES, getCurrency, setCurrency } from "@/lib/currency";
import { useCurrency } from "@/lib/currency";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function CurrencySelector() {
  const currency = useCurrency();

  return (
    <Select value={currency.code} onValueChange={setCurrency}>
      <SelectTrigger className="h-8 text-xs border-slate-200 bg-slate-50">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CURRENCIES.map(c => (
          <SelectItem key={c.code} value={c.code} className="text-xs">
            {c.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}