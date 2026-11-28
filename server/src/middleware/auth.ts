import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { HttpError } from '../lib/errors';

export type Role = 'FARMER' | 'SELLER' | 'ADMIN';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: { id: number; role: Role };
    }
  }
}

const secret = () => process.env.JWT_SECRET ?? 'dev-secret-change-me';

export function signToken(payload: { id: number; role: Role }): string {
  return jwt.sign(payload, secret(), { expiresIn: '7d' });
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return next(new HttpError(401, 'Требуется авторизация'));
  try {
    const payload = jwt.verify(header.slice(7), secret()) as { id: number; role: Role };
    req.user = { id: payload.id, role: payload.role };
    next();
  } catch {
    next(new HttpError(401, 'Недействительный токен'));
  }
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (req.user && roles.includes(req.user.role)) return next();
    next(new HttpError(403, 'Недостаточно прав'));
  };
