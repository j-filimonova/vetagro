import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import { useAuth } from '../auth';
import { useCart } from '../cart';
import { hasPrescription } from '../lib/cart';
import { formatPrice } from '../labels';

export default function CartPage() {
  const { lines, total, setQty, remove, clear } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmed, setConfirmed] = useState(false);
  const needsRx = hasPrescription(lines);

  const checkout = useMutation({
    mutationFn: () =>
      api('/orders', {
        method: 'POST',
        body: {
          items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
          prescriptionConfirmed: needsRx ? confirmed : undefined,
        },
      }),
    onSuccess: () => {
      clear();
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate('/orders');
    },
  });

  if (lines.length === 0) {
    return (
      <section>
        <h1>Корзина</h1>
        <p className="empty">
          Корзина пуста. <Link to="/">Выберите препараты в каталоге</Link>.
        </p>
      </section>
    );
  }

  return (
    <section>
      <h1>Корзина</h1>
      <ul className="rows">
        {lines.map((l) => (
          <li className="row" key={l.productId}>
            <div className="row-main">
              <h2>{l.name}</h2>
              {l.requiresPrescription && <span className="tag tag-rx">По рецепту</span>}
              <p className="small">{formatPrice(l.price)} за единицу</p>
            </div>
            <div className="row-side">
              <input
                className="qty"
                type="number"
                min={1}
                max={l.stock}
                value={l.quantity}
                aria-label={`Количество: ${l.name}`}
                onChange={(e) => setQty(l.productId, Number(e.target.value))}
              />
              <strong className="price">{formatPrice(l.price * l.quantity)}</strong>
              <button className="btn btn-ghost" onClick={() => remove(l.productId)}>
                Убрать
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="summary">
        {needsRx && (
          <label className="check">
            <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            <span>В заказе есть рецептурные препараты. Подтверждаю, что у меня есть назначение ветеринарного врача.</span>
          </label>
        )}
        <p className="total">
          Итого: <strong>{formatPrice(total)}</strong>
        </p>
        {checkout.error && <p className="error">{(checkout.error as Error).message}</p>}
        {!user && (
          <p className="muted">
            Чтобы оформить заказ, <Link to="/login">войдите</Link> или <Link to="/register">зарегистрируйтесь</Link>.
          </p>
        )}
        {user && user.role !== 'FARMER' && <p className="muted">Заказы могут оформлять только фермеры.</p>}
        <button
          className="btn btn-primary"
          disabled={!user || user.role !== 'FARMER' || (needsRx && !confirmed) || checkout.isPending}
          onClick={() => checkout.mutate()}
        >
          Оформить заказ
        </button>
      </div>
    </section>
  );
}
