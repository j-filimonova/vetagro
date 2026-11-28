import { prisma } from './prisma';

export interface SellerInfo {
  id: number;
  name: string;
  rating: number | null;
  reviewsCount: number;
}

// Возвращает имя и средний рейтинг поставщиков по списку id
export async function sellerInfo(ids: number[]): Promise<Map<number, SellerInfo>> {
  const unique = [...new Set(ids)];
  const [sellers, stats] = await Promise.all([
    prisma.user.findMany({ where: { id: { in: unique } }, select: { id: true, name: true } }),
    prisma.review.groupBy({
      by: ['sellerId'],
      where: { sellerId: { in: unique } },
      _avg: { rating: true },
      _count: { rating: true },
    }),
  ]);
  const map = new Map<number, SellerInfo>();
  for (const s of sellers) map.set(s.id, { ...s, rating: null, reviewsCount: 0 });
  for (const st of stats) {
    const info = map.get(st.sellerId);
    if (info) {
      info.rating = st._avg.rating ? Math.round(st._avg.rating * 10) / 10 : null;
      info.reviewsCount = st._count.rating;
    }
  }
  return map;
}
