import { Router } from 'express';
import type { Prisma, Service } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { ANIMALS } from '../lib/constants';
import { asyncHandler, HttpError, parseId } from '../lib/errors';
import { sellerInfo, type SellerInfo } from '../lib/sellers';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

const serviceSchema = z.object({
  name: z.string().min(3, 'Название слишком короткое'),
  description: z.string().min(10, 'Описание должно содержать не менее 10 символов'),
  price: z.number().positive('Цена должна быть больше нуля'),
  animals: z.array(z.enum(ANIMALS)).min(1, 'Выберите хотя бы один вид животных'),
  durationMin: z.number().int().min(15, 'Минимальная длительность — 15 минут'),
});

const toDto = (s: Service, seller: SellerInfo) => ({
  id: s.id,
  name: s.name,
  description: s.description,
  price: s.price,
  animals: s.animals.split(','),
  durationMin: s.durationMin,
  seller,
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { animal, sellerId } = req.query as Record<string, string | undefined>;
    const where: Prisma.ServiceWhereInput = {};
    if (animal) where.animals = { contains: animal };
    if (sellerId && Number.isInteger(Number(sellerId))) where.sellerId = Number(sellerId);
    const services = await prisma.service.findMany({ where, orderBy: { id: 'desc' } });
    const sellers = await sellerInfo(services.map((s) => s.sellerId));
    res.json(services.map((s) => toDto(s, sellers.get(s.sellerId)!)));
  }),
);

router.post(
  '/',
  requireAuth,
  requireRole('SELLER', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const data = serviceSchema.parse(req.body);
    const service = await prisma.service.create({
      data: { ...data, animals: data.animals.join(','), sellerId: req.user!.id },
    });
    const sellers = await sellerInfo([service.sellerId]);
    res.status(201).json(toDto(service, sellers.get(service.sellerId)!));
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SELLER', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const service = await prisma.service.findUnique({ where: { id } });
    if (!service) throw new HttpError(404, 'Услуга не найдена');
    if (req.user!.role !== 'ADMIN' && service.sellerId !== req.user!.id) {
      throw new HttpError(403, 'Недостаточно прав');
    }
    if ((await prisma.booking.count({ where: { serviceId: id } })) > 0) {
      throw new HttpError(409, 'На услугу есть записи, удалить её нельзя');
    }
    await prisma.service.delete({ where: { id } });
    res.status(204).end();
  }),
);

export default router;
