import { useMemo, useSyncExternalStore } from "react";
import { type CartLine, parseCart } from "./cart";

const STORAGE_KEY = "bookstack-cart";
const listeners = new Set<() => void>();
/** Used instead of localStorage when the browser blocks it. */
let fallback = "";

function read(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // The browser sends this event when another tab changes the cart.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * Changes the cart, saves it in the browser and updates every component that shows it.
 *
 * @param change returns the new lines; returning the same array changes nothing
 * @returns true if the cart changed
 */
export function updateCart(change: (lines: CartLine[]) => CartLine[]): boolean {
  const lines = parseCart(read());
  const changed = change(lines);
  if (changed === lines) return false;
  const json = JSON.stringify(changed);
  try {
    localStorage.setItem(STORAGE_KEY, json);
  } catch {
    fallback = json;
  }
  listeners.forEach((listener) => listener());
  return true;
}

/** @returns the cart, or null until the browser has read it, since the server cannot */
export function useCart(): CartLine[] | null {
  const json = useSyncExternalStore<string | null>(subscribe, read, () => null);
  return useMemo(() => (json === null ? null : parseCart(json)), [json]);
}
