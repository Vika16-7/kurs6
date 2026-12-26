import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useRegisterMutation } from '../api/api';

export function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [register, { isLoading }] = useRegisterMutation();
  const navigate = useNavigate();
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!email.includes('@')) return setError('Введите корректный email.');
    if (password.length < 8) return setError('Пароль должен содержать не менее 8 символов.');
    if (password !== confirm) return setError('Пароли не совпадают.');
    try { await register({ email, password }).unwrap(); navigate('/login', { state: { registered: true } }); }
    catch (err) { setError(err?.data?.error || 'Не удалось зарегистрироваться.'); }
  };
  return <section className="auth-panel">
    <h1>Регистрация</h1><p className="muted">Создайте аккаунт для личного словаря.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Пароль<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength="8" /></label>
      <label>Повторите пароль<input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={isLoading}>{isLoading ? 'Создаём…' : 'Зарегистрироваться'}</button>
    </form>
    <p className="muted">Уже есть аккаунт? <Link to="/login">Войти</Link></p>
  </section>;
}
