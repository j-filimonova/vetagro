import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import RequireRole from './components/RequireRole';
import CatalogPage from './pages/CatalogPage';
import ServicesPage from './pages/ServicesPage';
import CartPage from './pages/CartPage';
import OrdersPage from './pages/OrdersPage';
import AuthPage from './pages/AuthPage';
import SellerPage from './pages/SellerPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<CatalogPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="login" element={<AuthPage mode="login" />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route
          path="orders"
          element={
            <RequireRole roles={['FARMER']}>
              <OrdersPage />
            </RequireRole>
          }
        />
        <Route
          path="seller"
          element={
            <RequireRole roles={['SELLER', 'ADMIN']}>
              <SellerPage />
            </RequireRole>
          }
        />
        <Route
          path="*"
          element={
            <section>
              <h1>Страница не найдена</h1>
              <p>
                Вернитесь в <Link to="/">каталог препаратов</Link>.
              </p>
            </section>
          }
        />
      </Route>
    </Routes>
  );
}
