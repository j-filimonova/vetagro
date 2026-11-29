import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { useCart } from '../cart';

export default function Layout() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();

  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          ВетАгро
        </Link>
        <nav aria-label="Основная навигация">
          <NavLink to="/" end>
            Препараты
          </NavLink>
          <NavLink to="/services">Услуги</NavLink>
          {user?.role === 'FARMER' && <NavLink to="/orders">Мои заказы</NavLink>}
          {(user?.role === 'SELLER' || user?.role === 'ADMIN') && <NavLink to="/seller">Кабинет поставщика</NavLink>}
        </nav>
        <div className="account">
          <NavLink to="/cart">Корзина{count > 0 && <span className="badge-count">{count}</span>}</NavLink>
          {user ? (
            <>
              <span className="user-name">{user.name}</span>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Выйти
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Войти</NavLink>
              <Link to="/register" className="btn btn-primary">
                Регистрация
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <footer className="footer">
        ВетАгро — учебный проект. Рецептурные препараты отпускаются только по назначению ветеринарного врача.
        <br />
        Автор: Филимонова Е.Э., РГАУ-МСХА имени К.А. Тимирязева, 2026
      </footer>
    </>
  );
}
