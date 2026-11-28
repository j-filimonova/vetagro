import { describe, expect, it } from 'vitest';
import { addLine, cartTotal, hasPrescription, setQuantity, type CartLine } from './cart';

const item = { productId: 1, name: 'Вакцина', price: 500, stock: 3, requiresPrescription: false };

describe('корзина', () => {
  it('добавляет товар и увеличивает количество', () => {
    let lines: CartLine[] = addLine([], item);
    lines = addLine(lines, item);
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(2);
  });

  it('не превышает остаток на складе', () => {
    let lines: CartLine[] = [];
    for (let i = 0; i < 10; i++) lines = addLine(lines, item);
    expect(lines[0].quantity).toBe(3);
  });

  it('не добавляет товар, которого нет в наличии', () => {
    expect(addLine([], { ...item, stock: 0 })).toHaveLength(0);
  });

  it('удаляет позицию при нулевом количестве', () => {
    const lines = setQuantity(addLine([], item), 1, 0);
    expect(lines).toHaveLength(0);
  });

  it('считает сумму и определяет рецептурные препараты', () => {
    const lines = setQuantity(addLine([], { ...item, requiresPrescription: true }), 1, 2);
    expect(cartTotal(lines)).toBe(1000);
    expect(hasPrescription(lines)).toBe(true);
  });
});
