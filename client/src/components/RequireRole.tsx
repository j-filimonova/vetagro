import type { ReactNode } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth';
import type { Role } from '../types';

export default function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Загрузка…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) {
    return (
      <section>
        <h1>Нет доступа</h1>
        <p>
          Этот раздел недоступен для вашей роли. <Link to="/">Вернуться в каталог</Link>
        </p>
      </section>
    );
  }
  return <>{children}</>;
}
