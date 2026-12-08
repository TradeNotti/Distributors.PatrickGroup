import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Product, UnitType } from '../lib/store-api';

export type CartLine = { product: Product; unitType: UnitType; quantity: number };

type CartContextValue = {
  lines: CartLine[];
  addItem: (product: Product, unitType: UnitType, quantity?: number) => void;
  setQuantity: (productId: number, unitType: UnitType, quantity: number) => void;
  removeItem: (productId: number, unitType: UnitType) => void;
  clear: () => void;
  totalTzs: number;
  itemCount: number;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = 'nzei-cart-v2';

function loadStoredLines(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function unitPrice(product: Product, unitType: UnitType): number {
  return unitType === 'carton' ? (product.carton_price_tzs ?? product.price_tzs) : product.price_tzs;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => loadStoredLines());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Private browsing / storage disabled — cart just won't persist across reloads.
    }
  }, [lines]);

  function addItem(product: Product, unitType: UnitType, quantity = 1) {
    setLines((prev) => {
      const existing = prev.find((l) => l.product.id === product.id && l.unitType === unitType);
      if (existing) {
        return prev.map((l) =>
          l.product.id === product.id && l.unitType === unitType ? { ...l, quantity: l.quantity + quantity } : l,
        );
      }
      return [...prev, { product, unitType, quantity }];
    });
  }

  function setQuantity(productId: number, unitType: UnitType, quantity: number) {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => !(l.product.id === productId && l.unitType === unitType))
        : prev.map((l) => (l.product.id === productId && l.unitType === unitType ? { ...l, quantity } : l)),
    );
  }

  function removeItem(productId: number, unitType: UnitType) {
    setLines((prev) => prev.filter((l) => !(l.product.id === productId && l.unitType === unitType)));
  }

  function clear() {
    setLines([]);
  }

  const totalTzs = useMemo(() => lines.reduce((sum, l) => sum + unitPrice(l.product, l.unitType) * l.quantity, 0), [lines]);
  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines]);

  return (
    <CartContext.Provider value={{ lines, addItem, setQuantity, removeItem, clear, totalTzs, itemCount }}>{children}</CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
