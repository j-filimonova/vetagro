import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { api } from '../api';
import { useAuth } from '../auth';
import { ANIMAL_LABELS, BOOKING_STATUS, CATEGORY_LABELS, formatDate, formatPrice } from '../labels';
import Field from '../components/Field';
import type { Booking, Product, Service } from '../types';

const animalsField = z.array(z.string()).min(1, 'Выберите хотя бы один вид животных');

const productSchema = z.object({
  name: z.string().min(3, 'Название слишком короткое'),
  description: z.string().min(10, 'Описание должно содержать не менее 10 символов'),
  price: z.number({ invalid_type_error: 'Введите цену' }).positive('Цена должна быть больше нуля'),
  category: z.string().min(1),
  animals: animalsField,
  requiresPrescription: z.boolean(),
  stock: z.number({ invalid_type_error: 'Введите остаток' }).int().min(0, 'Остаток не может быть отрицательным'),
});
type ProductValues = z.infer<typeof productSchema>;

const serviceSchema = z.object({
  name: z.string().min(3, 'Название слишком короткое'),
  description: z.string().min(10, 'Описание должно содержать не менее 10 символов'),
  price: z.number({ invalid_type_error: 'Введите цену' }).positive('Цена должна быть больше нуля'),
  animals: animalsField,
  durationMin: z.number({ invalid_type_error: 'Введите длительность' }).int().min(15, 'Не меньше 15 минут'),
});
type ServiceValues = z.infer<typeof serviceSchema>;

function AnimalCheckboxes({ register, error }: { register: ReturnType<typeof useForm<any>>['register']; error?: string }) {
  return (
    <fieldset className="field">
      <span>Виды животных</span>
      <div className="checks">
        {Object.entries(ANIMAL_LABELS).map(([key, label]) => (
          <label key={key} className="check">
            <input type="checkbox" value={key} {...register('animals')} /> {label}
          </label>
        ))}
      </div>
      {error && <em role="alert">{error}</em>}
    </fieldset>
  );
}

function ProductForm() {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProductValues>({
    resolver: zodResolver(productSchema),
    defaultValues: { category: 'vaccines', animals: [], requiresPrescription: false },
  });
  const create = useMutation({
    mutationFn: (v: ProductValues) => api('/products', { method: 'POST', body: v }),
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey: ['my-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  return (
    <form className="form" onSubmit={handleSubmit((v) => create.mutate(v))} noValidate>
      <h2>Добавить препарат</h2>
      <Field label="Название" error={errors.name?.message}>
        <input {...register('name')} />
      </Field>
      <Field label="Описание" error={errors.description?.message}>
        <textarea rows={3} {...register('description')} />
      </Field>
      <div className="grid-2">
        <Field label="Цена, ₽" error={errors.price?.message}>
          <input type="number" step="0.01" {...register('price', { valueAsNumber: true })} />
        </Field>
        <Field label="Остаток на складе" error={errors.stock?.message}>
          <input type="number" {...register('stock', { valueAsNumber: true })} />
        </Field>
      </div>
      <Field label="Категория">
        <select {...register('category')}>
          {Object.entries(CATEGORY_LABELS).map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <AnimalCheckboxes register={register as never} error={errors.animals?.message} />
      <label className="check">
        <input type="checkbox" {...register('requiresPrescription')} /> Отпускается по рецепту
      </label>
      {create.error && <p className="error">{(create.error as Error).message}</p>}
      <button className="btn btn-primary" disabled={create.isPending}>
        Опубликовать
      </button>
    </form>
  );
}

function ServiceForm() {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ServiceValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: { animals: [], durationMin: 60 },
  });
  const create = useMutation({
    mutationFn: (v: ServiceValues) => api('/services', { method: 'POST', body: v }),
    onSuccess: () => {
      reset();
      queryClient.invalidateQueries({ queryKey: ['my-services'] });
      queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });

  return (
    <form className="form" onSubmit={handleSubmit((v) => create.mutate(v))} noValidate>
      <h2>Добавить услугу</h2>
      <Field label="Название" error={errors.name?.message}>
        <input {...register('name')} />
      </Field>
      <Field label="Описание" error={errors.description?.message}>
        <textarea rows={3} {...register('description')} />
      </Field>
      <div className="grid-2">
        <Field label="Цена, ₽" error={errors.price?.message}>
          <input type="number" step="0.01" {...register('price', { valueAsNumber: true })} />
        </Field>
        <Field label="Длительность, мин" error={errors.durationMin?.message}>
          <input type="number" {...register('durationMin', { valueAsNumber: true })} />
        </Field>
      </div>
      <AnimalCheckboxes register={register as never} error={errors.animals?.message} />
      {create.error && <p className="error">{(create.error as Error).message}</p>}
      <button className="btn btn-primary" disabled={create.isPending}>
        Опубликовать
      </button>
    </form>
  );
}

export default function SellerPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'products' | 'services' | 'bookings'>('products');
  const scope = user?.role === 'ADMIN' ? '' : `?sellerId=${user?.id}`;

  const products = useQuery({ queryKey: ['my-products'], queryFn: () => api<Product[]>(`/products${scope}`) });
  const services = useQuery({ queryKey: ['my-services'], queryFn: () => api<Service[]>(`/services${scope}`) });
  const bookings = useQuery({ queryKey: ['seller-bookings'], queryFn: () => api<Booking[]>('/bookings') });

  const removeProduct = useMutation({
    mutationFn: (id: number) => api(`/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-products'] }),
  });
  const removeService = useMutation({
    mutationFn: (id: number) => api(`/services/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-services'] }),
  });
  const setStatus = useMutation({
    mutationFn: (v: { id: number; status: string }) =>
      api(`/bookings/${v.id}/status`, { method: 'PATCH', body: { status: v.status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['seller-bookings'] }),
  });

  const error = removeProduct.error ?? removeService.error ?? setStatus.error;

  return (
    <section>
      <h1>Кабинет {user?.role === 'ADMIN' ? 'администратора' : 'поставщика'}</h1>
      <div className="species" role="tablist">
        <button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>
          Препараты
        </button>
        <button className={tab === 'services' ? 'active' : ''} onClick={() => setTab('services')}>
          Услуги
        </button>
        <button className={tab === 'bookings' ? 'active' : ''} onClick={() => setTab('bookings')}>
          Записи клиентов
        </button>
      </div>
      {error && <p className="error">{(error as Error).message}</p>}

      {tab === 'products' && (
        <div className="split">
          <ul className="rows">
            {products.data?.length === 0 && <p className="empty">Вы ещё не добавили ни одного препарата.</p>}
            {products.data?.map((p) => (
              <li className="row" key={p.id}>
                <div className="row-main">
                  <h2>{p.name}</h2>
                  <p className="small">
                    {formatPrice(p.price)} · остаток: {p.stock} · {p.seller.name}
                  </p>
                </div>
                <div className="row-side">
                  <button className="btn btn-danger" onClick={() => removeProduct.mutate(p.id)}>
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <ProductForm />
        </div>
      )}

      {tab === 'services' && (
        <div className="split">
          <ul className="rows">
            {services.data?.length === 0 && <p className="empty">Вы ещё не добавили ни одной услуги.</p>}
            {services.data?.map((s) => (
              <li className="row" key={s.id}>
                <div className="row-main">
                  <h2>{s.name}</h2>
                  <p className="small">
                    {formatPrice(s.price)} · {s.durationMin} мин · {s.seller.name}
                  </p>
                </div>
                <div className="row-side">
                  <button className="btn btn-danger" onClick={() => removeService.mutate(s.id)}>
                    Удалить
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <ServiceForm />
        </div>
      )}

      {tab === 'bookings' && (
        <ul className="rows">
          {bookings.data?.length === 0 && <p className="empty">Записей на ваши услуги пока нет.</p>}
          {bookings.data?.map((b) => (
            <li className="row" key={b.id}>
              <div className="row-main">
                <h2>{b.service.name}</h2>
                <p>
                  {formatDate(b.date)} · {b.user.name}
                </p>
                {b.comment && <p className="small muted">{b.comment}</p>}
              </div>
              <div className="row-side">
                <span className="tag">{BOOKING_STATUS[b.status] ?? b.status}</span>
                {b.status === 'PENDING' && (
                  <>
                    <button className="btn btn-primary" onClick={() => setStatus.mutate({ id: b.id, status: 'CONFIRMED' })}>
                      Подтвердить
                    </button>
                    <button className="btn btn-ghost" onClick={() => setStatus.mutate({ id: b.id, status: 'CANCELLED' })}>
                      Отменить
                    </button>
                  </>
                )}
                {b.status === 'CONFIRMED' && (
                  <button className="btn btn-ghost" onClick={() => setStatus.mutate({ id: b.id, status: 'DONE' })}>
                    Отметить выполненной
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
