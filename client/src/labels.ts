export const ANIMAL_LABELS: Record<string, string> = {
  cattle: 'КРС',
  pigs: 'Свиньи',
  poultry: 'Птица',
  sheep_goats: 'МРС',
  horses: 'Лошади',
};

export const CATEGORY_LABELS: Record<string, string> = {
  vaccines: 'Вакцины',
  antibiotics: 'Антибиотики',
  antiparasitic: 'Антипаразитарные',
  vitamins: 'Витамины и добавки',
};

export const BOOKING_STATUS: Record<string, string> = {
  PENDING: 'Ожидает подтверждения',
  CONFIRMED: 'Подтверждена',
  CANCELLED: 'Отменена',
  DONE: 'Выполнена',
};

export const ORDER_STATUS: Record<string, string> = { NEW: 'Новый' };

const rub = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
export const formatPrice = (value: number) => rub.format(value);

export const formatDate = (value: string) =>
  new Date(value).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
