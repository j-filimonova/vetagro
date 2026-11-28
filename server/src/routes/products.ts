import { Router } from 'express';
import type { Prisma, Product } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { ANIMALS, CATEGORIES } from '../lib/constants';
import { asyncHandler, HttpError, parseId } from '../lib/errors';
import { sellerInfo, type SellerInfo } from '../lib/sellers';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

const productSchema = z.object({
  name: z.string().min(3, 'Название слишком короткое'),
  description: z.string().min(10, 'Описание должно содержать не менее 10 символов'),
  price: z.number().positive('Цена должна быть больше нуля'),
  category: z.enum(CATEGORIES),
  animals: z.array(z.enum(ANIMALS)).min(1, 'Выберите хотя бы один вид животных'),
  requiresPrescription: z.boolean(),
  stock: z.number().int().min(0, 'Остаток не может быть отрицательным'),
});

const toDto = (p: Product, seller: SellerInfo) => ({
  id: p.id,
  name: p.name,
  description: p.description,
  price: p.price,
  category: p.category,
  animals: p.animals.split(','),
  requiresPrescription: p.requiresPrescription,
  stock: p.stock,
  seller,
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { animal, category, q, sellerId } = req.query as Record<string, string | undefined>;
    const where: Prisma.ProductWhereInput = {};
    if (category) where.category = category;
    if (animal) where.animals = { contains: animal };
    if (sellerId && Number.isInteger(Number(sellerId))) where.sellerId = Number(sellerId);

    let products = await prisma.product.findMany({ where, orderBy: { createdAt: 'desc' } });
    // SQLite не различает регистр только для латиницы, поэтому поиск по тексту выполняем в коде
    if (q) {
      const needle = q.toLowerCase();
      products = products.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(needle));
    }
    const sellers = await sellerInfo(products.map((p) => p.sellerId));
    res.json(products.map((p) => toDto(p, sellers.get(p.sellerId)!)));
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: parseId(req.params.id) } });
    if (!product) throw new HttpError(404, 'Товар не найден');
    const sellers = await sellerInfo([product.sellerId]);
    res.json(toDto(product, sellers.get(product.sellerId)!));
  }),
);

router.post(
  '/',
  requireAuth,
  requireRole('SELLER', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const data = productSchema.parse(req.body);
    const product = await prisma.product.create({
      data: { ...data, animals: data.animals.join(','), sellerId: req.user!.id },
    });
    const sellers = await sellerInfo([product.sellerId]);
    res.status(201).json(toDto(product, sellers.get(product.sellerId)!));
  }),
);

router.delete(
  '/:id',
  requireAuth,
  requireRole('SELLER', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const id = parseId(req.params.id);
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new HttpError(404, 'Товар не найден');
    if (req.user!.role !== 'ADMIN' && product.sellerId !== req.user!.id) {
      throw new HttpError(403, 'Недостаточно прав');
    }
    if ((await prisma.orderItem.count({ where: { productId: id } })) > 0) {
      throw new HttpError(409, 'Товар есть в заказах, удалить его нельзя');
    }
    await prisma.product.delete({ where: { id } });
    res.status(204).end();
  }),
);

export default router;
