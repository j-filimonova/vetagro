import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler, HttpError } from '../lib/errors';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

const reviewSchema = z.object({
  sellerId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  text: z.string().min(5, 'Напишите несколько слов об опыте работы'),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const sellerId = Number(req.query.sellerId);
    if (!Number.isInteger(sellerId) || sellerId <= 0) throw new HttpError(400, 'Укажите sellerId');
    const reviews = await prisma.review.findMany({
      where: { sellerId },
      include: { author: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json(reviews.map((r) => ({ id: r.id, rating: r.rating, text: r.text, createdAt: r.createdAt, author: r.author })));
  }),
);

router.post(
  '/',
  requireAuth,
  requireRole('FARMER'),
  asyncHandler(async (req, res) => {
    const data = reviewSchema.parse(req.body);
    const authorId = req.user!.id;

    const seller = await prisma.user.findUnique({ where: { id: data.sellerId } });
    if (!seller || seller.role !== 'SELLER') throw new HttpError(404, 'Поставщик не найден');

    // Отзыв можно оставить только после заказа или записи у этого поставщика
    const [orders, bookings] = await Promise.all([
      prisma.order.count({ where: { userId: authorId, items: { some: { product: { sellerId: data.sellerId } } } } }),
      prisma.booking.count({ where: { userId: authorId, service: { sellerId: data.sellerId } } }),
    ]);
    if (orders + bookings === 0) {
      throw new HttpError(403, 'Отзыв можно оставить после заказа или записи у этого поставщика');
    }

    const review = await prisma.review.upsert({
      where: { authorId_sellerId: { authorId, sellerId: data.sellerId } },
      create: { authorId, sellerId: data.sellerId, rating: data.rating, text: data.text },
      update: { rating: data.rating, text: data.text },
    });
    res.status(201).json(review);
  }),
);

export default router;
