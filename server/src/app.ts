import cors from 'cors';
import express from 'express';
import { errorHandler } from './lib/errors';
import authRouter from './routes/auth';
import productsRouter from './routes/products';
import servicesRouter from './routes/services';
import ordersRouter from './routes/orders';
import bookingsRouter from './routes/bookings';
import reviewsRouter from './routes/reviews';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/services', servicesRouter);
  app.use('/api/orders', ordersRouter);
  app.use('/api/bookings', bookingsRouter);
  app.use('/api/reviews', reviewsRouter);

  app.use(errorHandler);
  return app;
}
