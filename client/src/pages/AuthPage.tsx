import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import Field from '../components/Field';

const loginSchema = z.object({
  email: z.string().email('Введите корректный email'),
  password: z.string().min(1, 'Введите пароль'),
});

const registerSchema = loginSchema.extend({
  name: z.string().min(2, 'Укажите имя или название организации'),
  password: z.string().min(6, 'Пароль должен быть не короче 6 символов'),
  role: z.enum(['FARMER', 'SELLER']),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

function LoginForm() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      setServerError('');
      await login(values.email, values.password);
      navigate('/');
    } catch (e) {
      setServerError((e as Error).message);
    }
  });

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <Field label="Email" error={errors.email?.message}>
        <input type="email" autoComplete="email" {...register('email')} />
      </Field>
      <Field label="Пароль" error={errors.password?.message}>
        <input type="password" autoComplete="current-password" {...register('password')} />
      </Field>
      {serverError && <p className="error">{serverError}</p>}
      <button className="btn btn-primary" disabled={isSubmitting}>
        Войти
      </button>
      <p className="muted">
        Нет аккаунта? <Link to="/register">Зарегистрируйтесь</Link>
      </p>
    </form>
  );
}

function RegisterForm() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema), defaultValues: { role: 'FARMER' } });

  const onSubmit = handleSubmit(async (values) => {
    try {
      setServerError('');
      await signUp(values);
      navigate('/');
    } catch (e) {
      setServerError((e as Error).message);
    }
  });

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      <Field label="Я" error={errors.role?.message}>
        <select {...register('role')}>
          <option value="FARMER">Фермер — покупаю препараты и заказываю услуги</option>
          <option value="SELLER">Поставщик или ветклиника — продаю препараты и услуги</option>
        </select>
      </Field>
      <Field label="Имя или название организации" error={errors.name?.message}>
        <input autoComplete="name" {...register('name')} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <input type="email" autoComplete="email" {...register('email')} />
      </Field>
      <Field label="Пароль" error={errors.password?.message}>
        <input type="password" autoComplete="new-password" {...register('password')} />
      </Field>
      {serverError && <p className="error">{serverError}</p>}
      <button className="btn btn-primary" disabled={isSubmitting}>
        Создать аккаунт
      </button>
      <p className="muted">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </form>
  );
}

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  return (
    <section className="narrow">
      <h1>{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
      {mode === 'login' ? <LoginForm /> : <RegisterForm />}
    </section>
  );
}
