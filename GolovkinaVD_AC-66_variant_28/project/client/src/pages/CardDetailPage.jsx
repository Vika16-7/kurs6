import { Link, useParams } from 'react-router-dom';
import { useGetCardQuery } from '../api/api';
import { STATUS_LABELS } from '../app/statuses';

export function CardDetailPage() {
  const { id } = useParams();
  const { data: card, isLoading, isError } = useGetCardQuery(id);
  if (isLoading) return <p className="state">Загружаем карточку…</p>;
  if (isError || !card) return <div className="state error">Карточка не найдена или недоступна.</div>;
  return <section className="detail-panel">
    <Link to="/cards" className="back-link">← К списку</Link>
    <p className="eyebrow">КАРТОЧКА СЛОВА</p><h1>{card.word}</h1><h2>{card.translation}</h2>
    {card.example && <blockquote>{card.example}</blockquote>}
    <p>Статус: <strong>{STATUS_LABELS[card.status] ?? card.status}</strong></p>
    <p>Колода: {card.deck ? <Link to={`/decks/${card.deck.id}`}>{card.deck.title}</Link> : 'не выбрана'}</p>
    <Link className="button primary" to={`/cards/${card.id}/edit`}>Редактировать</Link>
  </section>;
}
