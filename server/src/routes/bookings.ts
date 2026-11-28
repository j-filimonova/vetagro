import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler, HttpError, parseId } from '../lib/errors';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

const bookingSchema = z.object({
  serviceId: z.number().int().positive(),
  date: z.string().datetime({ message: 'Некорректная дата' }),
  comment: z.string().max(300, 'Комментарий не длиннее 300 символов').optional(),
});

const statusSchema = z.object({ status: z.enum(['CONFIRMED', 'CANCELLED', 'DONE']) });

const include = {
  service: { select: { id: true, name: true, price: true } },
  user: { select: { id: true, name: true } },
};

router.post(
  '/',
  requireAuth,
  requireRole('FARMER'),
  asyncHandler(async (req, res) => {
    const data = bookingSchema.parse(req.body);
    const date = new Date(data.date);
    if (date.getTime() <= Date.now()) throw new HttpError(400, 'Дата записи должна быть в будущем');

    const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
    if (!service) throw new HttpError(404, 'Услуга не найдена');

    const busy = await prisma.booking.findFirst({
      where: { serviceId: service.id, date, status: { not: 'CANCELLED' } },
    });
    if (busy) throw new HttpError(409, 'Это время уже занято, выберите другое');

    const booking = await prisma.booking.create({
      data: { serviceId: service.id, userId: req.user!.id, date, comment: data.comment ?? '' },
      include,
    });
    res.status(201).json(booking);
  }),
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { id, role } = req.user!;
    const where: Prisma.BookingWhereInput =
      role === 'SELLER' ? { service: { sellerId: id } } : role === 'ADMIN' ? {} : { userId: id };
    const bookings = await prisma.booking.findMany({ where, include, orderBy: { date: 'asc' } });
    res.json(bookings);
  }),
);

router.patch(
  '/:id/status',
  requireAuth,
  requireRole('SELLER', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const { status } = statusSchema.parse(req.body);
    const booking = await prisma.booking.findUnique({ where: { id }, include: { service: true } });
    if (!booking) throw new HttpError(404, 'Запись не найдена');
    if (req.user!.role !== 'ADMIN' && booking.service.sellerId !== req.user!.id) {
      throw new HttpError(403, 'Недостаточно прав');
    }
    const updated = await prisma.booking.update({ where: { id }, data: { status }, include });
    res.json(updated);
  }),
);

export default router;
