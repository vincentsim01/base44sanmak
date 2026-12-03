// Prices are stored in Indonesian Rupiah (IDR), so IDR is the base currency (rate: 1)
export const CURRENCIES = [
  { code: "IDR", symbol: "Rp", label: "IDR — Indonesian Rupiah", rate: 1 },
  { code: "USD", symbol: "$", label: "USD — US Dollar", rate: 1 / 17000 },
  { code: "CNY", symbol: "¥", label: "CNY — Chinese Yuan", rate: 6.8 / 17000 },
  { code: "EUR", symbol: "€", label: "EUR — Euro", rate: 0.92 / 17000 },
  { code: "GBP", symbol: "£", label: "GBP — British Pound", rate: 0.79 / 17000 },
  { code: "JPY", symbol: "¥", label: "JPY — Japanese Yen", rate: 154 / 17000 },
  { code: "SGD", symbol: "S$", label: "SGD — Singapore Dollar", rate: 1.35 / 17000 },
  { code: "MYR", symbol: "RM", label: "MYR — Malaysian Ringgit", rate: 4.70 / 17000 },
];

const STORAGE_KEY = "inventory_currency";

export function getCurrency() {
  const code = localStorage.getItem(STORAGE_KEY) || "IDR";
  return CURRENCIES.find(c => c.code === code) || CURRENCIES[0];
}

export function setCurrency(code) {
  localStorage.setItem(STORAGE_KEY, code);
  window.dispatchEvent(new Event("currency-change"));
}

// Stored supplier prices are in Chinese Yuan (CNY); convert to a target currency.
export function convertFromStored(amount, toCode) {
  const cny = CURRENCIES.find(c => c.code === "CNY");
  const to = CURRENCIES.find(c => c.code === toCode) || CURRENCIES[0];
  return parseFloat(amount || 0) * (to.rate / (cny?.rate || 1));
}

// Format a CNY-stored amount into the display currency.
export function formatPriceFromStored(amount, currencyCode) {
  const code = currencyCode || getCurrency().code;
  return formatPrice(convertFromStored(amount, "IDR"), code);
}

export function formatPrice(amount, currencyCode) {
  const code = currencyCode || getCurrency().code;
  const cur = CURRENCIES.find(c => c.code === code) || CURRENCIES[0];
  const converted = parseFloat(amount || 0) * (cur.rate || 1);
  const isNoDecimal = ["IDR", "JPY"].includes(code);
  const formatted = isNoDecimal
    ? Math.round(converted).toLocaleString()
    : converted.toFixed(2);
  return `${cur.symbol}${formatted}`;
}

import { useState, useEffect } from "react";
export function useCurrency() {
  const [currency, setCurrencyState] = useState(getCurrency);

  useEffect(() => {
    const handler = () => setCurrencyState(getCurrency());
    window.addEventListener("currency-change", handler);
    return () => window.removeEventListener("currency-change", handler);
  }, []);

  return currency;
}