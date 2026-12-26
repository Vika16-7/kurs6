import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLoginMutation } from '../api/api';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../features/auth/authSlice';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [login, { isLoading }] = useLoginMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!email.includes('@') || password.length < 8) { setError('Проверьте email и пароль (не менее 8 символов).'); return; }
    try {
      const data = await login({ email, password }).unwrap();
      dispatch(setCredentials(data));
      navigate(location.state?.from?.pathname || '/cards', { replace: true });
    } catch (err) { setError(err?.data?.error || 'Не удалось войти. Проверьте логин и пароль.'); }
  };
  return <section className="auth-panel">
    <h1>Вход</h1><p className="muted">Войдите, чтобы открыть личный словарь.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" /></label>
      <label>Пароль<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength="8" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button primary" disabled={isLoading}>{isLoading ? 'Входим…' : 'Войти'}</button>
    </form>
    <p className="muted">Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
  </section>;
}
