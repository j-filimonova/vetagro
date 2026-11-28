export interface CartLine {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  stock: number;
  requiresPrescription: boolean;
}

export function addLine(lines: CartLine[], line: Omit<CartLine, 'quantity'>): CartLine[] {
  const existing = lines.find((l) => l.productId === line.productId);
  if (!existing) return line.stock > 0 ? [...lines, { ...line, quantity: 1 }] : lines;
  return lines.map((l) =>
    l.productId === line.productId ? { ...l, quantity: Math.min(l.stock, l.quantity + 1) } : l,
  );
}

export function setQuantity(lines: CartLine[], productId: number, quantity: number): CartLine[] {
  if (!Number.isFinite(quantity) || quantity <= 0) return lines.filter((l) => l.productId !== productId);
  return lines.map((l) => (l.productId === productId ? { ...l, quantity: Math.min(l.stock, Math.floor(quantity)) } : l));
}

export const removeLine = (lines: CartLine[], productId: number) => lines.filter((l) => l.productId !== productId);

export const cartTotal = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

export const cartCount = (lines: CartLine[]) => lines.reduce((sum, l) => sum + l.quantity, 0);

export const hasPrescription = (lines: CartLine[]) => lines.some((l) => l.requiresPrescription);
