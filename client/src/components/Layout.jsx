import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/auth/authSlice';
import { api } from '../api/api';

export function Layout() {
  const { token, user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const signOut = () => {
  dispatch(logout());
  dispatch(api.util.resetApiState());
  navigate('/login');
};
  return <div className="app-shell">
    <header className="topbar">
      <Link className="brand" to="/cards">Говорю красиво</Link>
      <nav>
        {token ? <><NavLink to="/dictionary">Словарь</NavLink><NavLink to="/cards">Мои слова</NavLink><NavLink to="/decks">Колоды</NavLink><NavLink to="/study">Повторение</NavLink><NavLink to="/tests">Тесты</NavLink><NavLink to="/stats">Статистика</NavLink>{['ADMIN', 'SUPERADMIN'].includes(user?.role) && <NavLink to="/admin">Управление</NavLink>}<NavLink to="/profile" title={user?.email}>Профиль</NavLink><button className="link-button" onClick={signOut}>Выйти</button></> :
          <><NavLink to="/login">Войти</NavLink><NavLink to="/register">Регистрация</NavLink></>}
      </nav>
    </header>
    <main className="container"><Outlet /></main>
    <footer>Говорю красиво · Курсовой проект №28</footer>
  </div>;
}
