# ВетАгро

Веб-маркетплейс ветеринарных услуг и препаратов для сельскохозяйственных животных.
Курсовой проект по дисциплине «Фронтенд и бэкенд разработка».

**Стек:** React 18 + TypeScript + Vite (клиент), Node.js + Express + TypeScript (сервер), Prisma + SQLite (БД), JWT-авторизация.

## Возможности

- Каталог препаратов с фильтрами по виду животных, категории и поиском; рецептурные препараты помечены.
- Каталог ветеринарных услуг, запись на дату и время (с защитой от двойного бронирования).
- Корзина и оформление заказа (проверка остатков, подтверждение рецептурных препаратов).
- Роли: фермер (`FARMER`), поставщик / ветклиника (`SELLER`), администратор (`ADMIN`).
- Отзывы и рейтинг поставщиков (оставить отзыв можно только после заказа или записи).

## Запуск

Нужен Node.js 20+.

```bash
npm run install:all

cd server
cp .env.example .env
npx prisma db push
npm run seed
cd ..

npm run dev:server   # http://localhost:4000
npm run dev:client   # http://localhost:5173
```

Тестовые учётные записи (создаются командой `npm run seed`):

| Роль | Email | Пароль |
|------|-------|--------|
| Администратор | admin@vetagro.ru | admin123 |
| Поставщик | nival@vetagro.ru | seller123 |
| Поставщик | vetsnab@vetagro.ru | seller123 |
| Фермер | farmer@vetagro.ru | farmer123 |

## Тесты

```bash
npm test
```

## Структура

```
client/   React-приложение (Vite)
server/   REST API (Express, Prisma)
.github/workflows/ci.yml   сборка и тесты на GitHub Actions
```

## Основные эндпоинты API

| Метод | Путь | Описание |
|-------|------|----------|
| POST | /api/auth/register, /api/auth/login | регистрация и вход |
| GET | /api/auth/me | текущий пользователь |
| GET, POST, DELETE | /api/products | каталог препаратов |
| GET, POST, DELETE | /api/services | каталог услуг |
| GET, POST | /api/orders | заказы |
| GET, POST, PATCH | /api/bookings | записи на услуги |
| GET, POST | /api/reviews | отзывы о поставщиках |

## Ветки

- `main` — стабильная версия
- `develop` — разработка
- `feature/*` — отдельные функции

## Автор

Филимонова Е.Э., группа ДЭ-24-24, РГАУ-МСХА имени К.А. Тимирязева.