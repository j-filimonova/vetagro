import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { asyncHandler, HttpError } from '../lib/errors';
import { requireAuth, requireRole } from '../middleware/auth';

const router = Router();

const orderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1, 'Количество должно быть не меньше 1'),
      }),
    )
    .min(1, 'Корзина пуста'),
  prescriptionConfirmed: z.boolean().optional(),
});

const include = { items: { include: { product: { select: { id: true, name: true } } } } };

router.post(
  '/',
  requireAuth,
  requireRole('FARMER'),
  asyncHandler(async (req, res) => {
    const { items, prescriptionConfirmed } = orderSchema.parse(req.body);

    // Остатки проверяются и списываются в одной транзакции
    const order = await prisma.$transaction(async (tx) => {
      let total = 0;
      const lines: { productId: number; quantity: number; price: number }[] = [];

      for (const item of items) {
        const product = await tx.product.findUnique({ where: { id: item.productId } });
        if (!product) throw new HttpError(404, `Товар №${item.productId} не найден`);
        if (product.requiresPrescription && !prescriptionConfirmed) {
          throw new HttpError(400, `«${product.name}» отпускается по рецепту — подтвердите наличие рецепта`);
        }
        if (product.stock < item.quantity) {
          throw new HttpError(400, `Недостаточно товара «${product.name}» (доступно: ${product.stock})`);
        }
        await tx.product.update({ where: { id: product.id }, data: { stock: { decrement: item.quantity } } });
        lines.push({ productId: product.id, quantity: item.quantity, price: product.price });
        total += product.price * item.quantity;
      }

      return tx.order.create({
        data: { userId: req.user!.id, total, items: { create: lines } },
        include,
      });
    });

    res.status(201).json(order);
  }),
);

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include,
      orderBy: { createdAt: 'desc' },
    });
    res.json(orders);
  }),
);

export default router;
