import { Link } from 'react-router-dom';
export function NotFoundPage() {
  return <section className="empty"><p className="eyebrow">ОШИБКА 404</p><h1>Страница не найдена</h1><p>Похоже, такой страницы не существует.</p><Link className="button primary" to="/cards">Вернуться в словарь</Link></section>;
}
