import { Link } from 'react-router-dom';
import { STATUS_LABELS } from '../app/statuses';

export function CardItem({ card, onDelete }) {
  return <article className="card-item">
    <div className="card-main">
      <span className={`status status-${card.status}`}>{STATUS_LABELS[card.status] ?? card.status}{card.deck && ` · ${card.deck.title}`}</span>
      <h3>{card.word}</h3>
      <p>{card.translation}</p>
      {card.example && <small>{card.example}</small>}
    </div>
    <div className="card-actions">
      <Link className="button secondary" to={`/cards/${card.id}`}>Подробнее</Link>
      <Link className="button secondary" to={`/cards/${card.id}/edit`}>Изменить</Link>
      <button className="button danger" onClick={() => onDelete(card.id)}>Удалить</button>
    </div>
  </article>;
}
