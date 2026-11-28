import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '../api';
import { useAuth } from '../auth';
import { ANIMAL_LABELS, formatDate, formatPrice } from '../labels';
import Field from '../components/Field';
import SellerRating from '../components/SellerRating';
import type { Review, Service } from '../types';

const bookingSchema = z.object({
  date: z
    .string()
    .min(1, 'Укажите дату и время')
    .refine((v) => new Date(v).getTime() > Date.now(), 'Дата должна быть в будущем'),
  comment: z.string().max(300, 'Не длиннее 300 символов').optional(),
});
type BookingValues = z.infer<typeof bookingSchema>;

const reviewSchema = z.object({
  rating: z.number({ invalid_type_error: 'Выберите оценку' }).int().min(1).max(5),
  text: z.string().min(5, 'Напишите несколько слов об опыте работы'),
});
type ReviewValues = z.infer<typeof reviewSchema>;

function BookingForm({ service, onDone }: { service: Service; onDone: () => void }) {
  const [done, setDone] = useState(false);
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BookingValues>({ resolver: zodResolver(bookingSchema) });

  const book = useMutation({
    mutationFn: (v: BookingValues) =>
      api('/bookings', {
        method: 'POST',
        body: { serviceId: service.id, date: new Date(v.date).toISOString(), comment: v.comment },
      }),
    onSuccess: () => {
      setDone(true);
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  if (done) {
    return (
      <p className="notice">
        Запись создана. Статус можно посмотреть в разделе <Link to="/orders">«Мои заказы»</Link>.{' '}
        <button className="link" onClick={onDone}>
          Закрыть
        </button>
      </p>
    );
  }

  return (
    <form className="form inline-form" onSubmit={handleSubmit((v) => book.mutate(v))} noValidate>
      <Field label="Дата и время визита" error={errors.date?.message}>
        <input type="datetime-local" {...register('date')} />
      </Field>
      <Field label="Комментарий (необязательно)" error={errors.comment?.message}>
        <textarea rows={2} {...register('comment')} />
      </Field>
      {book.error && <p className="error">{(book.error as Error).message}</p>}
      <button className="btn btn-primary" disabled={book.isPending}>
        Записаться
      </button>
    </form>
  );
}

function ReviewsPanel({ sellerId, canReview }: { sellerId: number; canReview: boolean }) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ['reviews', sellerId],
    queryFn: () => api<Review[]>(`/reviews?sellerId=${sellerId}`),
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 5 } });

  const send = useMutation({
    mutationFn: (v: ReviewValues) => api('/reviews', { method: 'POST', body: { sellerId, ...v } }),
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey: ['reviews', sellerId] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  return (
    <div className="reviews">
      {data?.length === 0 && <p className="muted">Отзывов пока нет.</p>}
      <ul>
        {data?.map((r) => (
          <li key={r.id}>
            <strong>{r.author.name}</strong> · ★ {r.rating} · <span className="muted">{formatDate(r.createdAt)}</span>
            <p>{r.text}</p>
          </li>
        ))}
      </ul>
      {canReview && (
        <form className="form inline-form" onSubmit={handleSubmit((v) => send.mutate(v))} noValidate>
          <Field label="Оценка" error={errors.rating?.message}>
            <select {...register('rating', { valueAsNumber: true })}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Ваш отзыв" error={errors.text?.message}>
            <textarea rows={2} {...register('text')} />
          </Field>
          {send.error && <p className="error">{(send.error as Error).message}</p>}
          <button className="btn btn-primary" disabled={send.isPending}>
            Оставить отзыв
          </button>
        </form>
      )}
    </div>
  );
}

export default function ServicesPage() {
  const { user } = useAuth();
  const [animal, setAnimal] = useState('');
  const [openBooking, setOpenBooking] = useState<number | null>(null);
  const [openReviews, setOpenReviews] = useState<number | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['services', animal],
    queryFn: () => api<Service[]>(`/services${animal ? `?animal=${animal}` : ''}`),
  });

  return (
    <section>
      <h1>Ветеринарные услуги</h1>
      <div className="species" role="group" aria-label="Вид животных">
        <button className={animal === '' ? 'active' : ''} onClick={() => setAnimal('')}>
          Все животные
        </button>
        {Object.entries(ANIMAL_LABELS).map(([key, label]) => (
          <button key={key} className={animal === key ? 'active' : ''} onClick={() => setAnimal(key)}>
            {label}
          </button>
        ))}
      </div>

      {isLoading && <p className="muted">Загрузка…</p>}
      {error && <p className="error">{(error as Error).message}</p>}
      {data?.length === 0 && <p className="empty">Для выбранного вида животных услуг пока нет.</p>}

      <ul className="rows">
        {data?.map((s) => (
          <li className="row row-stack" key={s.id}>
            <div className="row-top">
              <div className="row-main">
                <h2>{s.name}</h2>
                <div className="tags">
                  {s.animals.map((a) => (
                    <span className="tag tag-light" key={a}>
                      {ANIMAL_LABELS[a] ?? a}
                    </span>
                  ))}
                  <span className="tag">{s.durationMin} мин</span>
                </div>
                <p>{s.description}</p>
                <p className="small">
                  <SellerRating seller={s.seller} />
                </p>
              </div>
              <div className="row-side">
                <strong className="price">{formatPrice(s.price)}</strong>
                {user?.role === 'FARMER' ? (
                  <button className="btn btn-primary" onClick={() => setOpenBooking(openBooking === s.id ? null : s.id)}>
                    Записаться
                  </button>
                ) : !user ? (
                  <Link className="btn btn-primary" to="/login">
                    Войти для записи
                  </Link>
                ) : null}
                <button className="btn btn-ghost" onClick={() => setOpenReviews(openReviews === s.id ? null : s.id)}>
                  Отзывы
                </button>
              </div>
            </div>
            {openBooking === s.id && <BookingForm service={s} onDone={() => setOpenBooking(null)} />}
            {openReviews === s.id && <ReviewsPanel sellerId={s.seller.id} canReview={user?.role === 'FARMER'} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
