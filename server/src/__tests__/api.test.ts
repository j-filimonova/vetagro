import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { prisma } from '../lib/prisma';

const app = createApp();

async function register(role: 'FARMER' | 'SELLER', email: string) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ email, password: 'secret1', name: 'Тест Тестов', role });
  return res.body.token as string;
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

const productPayload = {
  name: 'Вакцина тестовая',
  description: 'Описание препарата для проверки API',
  price: 1000,
  category: 'vaccines',
  animals: ['cattle'],
  requiresPrescription: false,
  stock: 5,
};

let sellerToken: string;
let farmerToken: string;
let productId: number;
let rxProductId: number;
let serviceId: number;

beforeAll(async () => {
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();

  sellerToken = await register('SELLER', 'seller@test.ru');
  farmerToken = await register('FARMER', 'farmer@test.ru');
});

describe('авторизация', () => {
  it('не даёт зарегистрировать email повторно', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'farmer@test.ru', password: 'secret1', name: 'Другой', role: 'FARMER' });
    expect(res.status).toBe(409);
  });

  it('отклоняет неверный пароль', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'farmer@test.ru', password: 'wrong' });
    expect(res.status).toBe(401);
  });

  it('возвращает профиль по токену', async () => {
    const res = await request(app).get('/api/auth/me').set(auth(farmerToken));
    expect(res.status).toBe(200);
    expect(res.body.role).toBe('FARMER');
  });
});

describe('каталог', () => {
  it('запрещает фермеру создавать товары', async () => {
    const res = await request(app).post('/api/products').set(auth(farmerToken)).send(productPayload);
    expect(res.status).toBe(403);
  });

  it('позволяет поставщику создать товар и находит его по фильтру', async () => {
    const created = await request(app).post('/api/products').set(auth(sellerToken)).send(productPayload);
    expect(created.status).toBe(201);
    productId = created.body.id;

    const rx = await request(app)
      .post('/api/products')
      .set(auth(sellerToken))
      .send({ ...productPayload, name: 'Антибиотик тестовый', category: 'antibiotics', requiresPrescription: true });
    rxProductId = rx.body.id;

    const list = await request(app).get('/api/products?animal=cattle&category=vaccines');
    expect(list.status).toBe(200);
    expect(list.body.map((p: { id: number }) => p.id)).toContain(productId);
    expect(list.body.map((p: { id: number }) => p.id)).not.toContain(rxProductId);
  });
});

describe('заказы', () => {
  it('списывает остаток при заказе', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(auth(farmerToken))
      .send({ items: [{ productId, quantity: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(2000);
    const product = await request(app).get(`/api/products/${productId}`);
    expect(product.body.stock).toBe(3);
  });

  it('отклоняет заказ, если товара не хватает', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set(auth(farmerToken))
      .send({ items: [{ productId, quantity: 100 }] });
    expect(res.status).toBe(400);
  });

  it('требует подтверждения рецепта для рецептурных препаратов', async () => {
    const without = await request(app)
      .post('/api/orders')
      .set(auth(farmerToken))
      .send({ items: [{ productId: rxProductId, quantity: 1 }] });
    expect(without.status).toBe(400);

    const confirmed = await request(app)
      .post('/api/orders')
      .set(auth(farmerToken))
      .send({ items: [{ productId: rxProductId, quantity: 1 }], prescriptionConfirmed: true });
    expect(confirmed.status).toBe(201);
  });
});

describe('записи на услуги', () => {
  const future = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString();

  it('создаёт запись и не допускает двойного бронирования', async () => {
    const service = await request(app)
      .post('/api/services')
      .set(auth(sellerToken))
      .send({
        name: 'Выезд врача',
        description: 'Осмотр поголовья на ферме',
        price: 3000,
        animals: ['cattle'],
        durationMin: 60,
      });
    serviceId = service.body.id;

    const first = await request(app).post('/api/bookings').set(auth(farmerToken)).send({ serviceId, date: future });
    expect(first.status).toBe(201);

    const second = await request(app).post('/api/bookings').set(auth(farmerToken)).send({ serviceId, date: future });
    expect(second.status).toBe(409);
  });

  it('отклоняет запись на прошедшую дату', async () => {
    const past = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const res = await request(app).post('/api/bookings').set(auth(farmerToken)).send({ serviceId, date: past });
    expect(res.status).toBe(400);
  });
});
