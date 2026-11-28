import type { Seller } from '../types';

export default function SellerRating({ seller }: { seller: Seller }) {
  return (
    <span className="seller">
      {seller.name}
      {seller.rating !== null ? (
        <span className="rating" title={`Отзывов: ${seller.reviewsCount}`}>
          {' '}
          ★ {seller.rating} ({seller.reviewsCount})
        </span>
      ) : (
        <span className="muted"> — пока без отзывов</span>
      )}
    </span>
  );
}
