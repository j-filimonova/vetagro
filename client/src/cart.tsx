import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { addLine, cartCount, cartTotal, removeLine, setQuantity, type CartLine } from './lib/cart';
import type { Product } from './types';

interface CartState {
  lines: CartLine[];
  count: number;
  total: number;
  add: (product: Product) => void;
  setQty: (productId: number, quantity: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
}

const STORAGE_KEY = 'vetagro_cart';
const CartContext = createContext<CartState | null>(null);

function load(): CartLine[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const value: CartState = {
    lines,
    count: cartCount(lines),
    total: cartTotal(lines),
    add: (p) =>
      setLines((prev) =>
        addLine(prev, {
          productId: p.id,
          name: p.name,
          price: p.price,
          stock: p.stock,
          requiresPrescription: p.requiresPrescription,
        }),
      ),
    setQty: (id, qty) => setLines((prev) => setQuantity(prev, id, qty)),
    remove: (id) => setLines((prev) => removeLine(prev, id)),
    clear: () => setLines([]),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartState {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart должен вызываться внутри CartProvider');
  return ctx;
}
