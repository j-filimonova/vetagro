import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useCart } from '../cart';
import { ANIMAL_LABELS, CATEGORY_LABELS, formatPrice } from '../labels';
import SellerRating from '../components/SellerRating';
import type { Product } from '../types';

export default function CatalogPage() {
  const [animal, setAnimal] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const { add, lines } = useCart();

  const params = new URLSearchParams();
  if (animal) params.set('animal', animal);
  if (category) params.set('category', category);
  if (q.trim()) params.set('q', q.trim());

  const { data, isLoading, error } = useQuery({
    queryKey: ['products', animal, category, q.trim()],
    queryFn: () => api<Product[]>(`/products?${params}`),
  });

  return (
    <section>
      <h1>Ветеринарные препараты</h1>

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

      <div className="toolbar">
        <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Категория">
          <option value="">Все категории</option>
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        <input
          type="search"
          placeholder="Поиск по названию и описанию"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Поиск"
        />
      </div>

      {isLoading && <p className="muted">Загрузка…</p>}
      {error && <p className="error">{(error as Error).message}</p>}
      {data?.length === 0 && <p className="empty">Ничего не найдено. Сбросьте фильтры или измените запрос.</p>}

      <ul className="rows">
        {data?.map((p) => {
          const inCart = lines.find((l) => l.productId === p.id)?.quantity ?? 0;
          return (
            <li className="row" key={p.id}>
              <div className="row-main">
                <h2>{p.name}</h2>
                <div className="tags">
                  <span className="tag">{CATEGORY_LABELS[p.category] ?? p.category}</span>
                  {p.animals.map((a) => (
                    <span className="tag tag-light" key={a}>
                      {ANIMAL_LABELS[a] ?? a}
                    </span>
                  ))}
                  {p.requiresPrescription && <span className="tag tag-rx">По рецепту</span>}
                </div>
                <p>{p.description}</p>
                <p className="small">
                  <SellerRating seller={p.seller} />
                </p>
              </div>
              <div className="row-side">
                <strong className="price">{formatPrice(p.price)}</strong>
                <span className={p.stock > 0 ? 'small' : 'small out'}>
                  {p.stock > 0 ? `В наличии: ${p.stock}` : 'Нет в наличии'}
                </span>
                <button className="btn btn-primary" disabled={p.stock === 0 || inCart >= p.stock} onClick={() => add(p)}>
                  {inCart > 0 ? `В корзине: ${inCart}` : 'В корзину'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
