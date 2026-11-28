import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { BOOKING_STATUS, formatDate, formatPrice, ORDER_STATUS } from '../labels';
import type { Booking, Order } from '../types';

export default function OrdersPage() {
  const orders = useQuery({ queryKey: ['orders'], queryFn: () => api<Order[]>('/orders') });
  const bookings = useQuery({ queryKey: ['bookings'], queryFn: () => api<Booking[]>('/bookings') });

  return (
    <section>
      <h1>Мои заказы</h1>
      {orders.data?.length === 0 && (
        <p className="empty">
          Заказов пока нет. <Link to="/">Перейти в каталог</Link>.
        </p>
      )}
      <ul className="rows">
        {orders.data?.map((o) => (
          <li className="row" key={o.id}>
            <div className="row-main">
              <h2>
                Заказ №{o.id} <span className="muted">от {formatDate(o.createdAt)}</span>
              </h2>
              <ul className="plain">
                {o.items.map((i) => (
                  <li key={i.id}>
                    {i.product.name} × {i.quantity}
                  </li>
                ))}
              </ul>
            </div>
            <div className="row-side">
              <strong className="price">{formatPrice(o.total)}</strong>
              <span className="tag">{ORDER_STATUS[o.status] ?? o.status}</span>
            </div>
          </li>
        ))}
      </ul>

      <h1>Мои записи на услуги</h1>
      {bookings.data?.length === 0 && (
        <p className="empty">
          Записей пока нет. <Link to="/services">Выбрать услугу</Link>.
        </p>
      )}
      <ul className="rows">
        {bookings.data?.map((b) => (
          <li className="row" key={b.id}>
            <div className="row-main">
              <h2>{b.service.name}</h2>
              <p>{formatDate(b.date)}</p>
              {b.comment && <p className="small muted">{b.comment}</p>}
            </div>
            <div className="row-side">
              <strong className="price">{formatPrice(b.service.price)}</strong>
              <span className="tag">{BOOKING_STATUS[b.status] ?? b.status}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
