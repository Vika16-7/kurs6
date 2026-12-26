import { Link } from 'react-router-dom';
import { useCreateDeckMutation, useGetDecksQuery } from '../api/api';
import { DeckForm } from '../components/DeckForm';

export function DecksPage() {
  const { data: decks = [], isLoading, isError, refetch } = useGetDecksQuery();
  const [createDeck] = useCreateDeckMutation();

  return <section>
    <div className="page-heading"><div><p className="eyebrow">ГРУППЫ КАРТОЧЕК</p><h1>Мои колоды</h1><p className="muted">Объединяйте карточки по темам и изучайте их вместе.</p></div></div>
    <article className="panel"><h2>Новая колода</h2><DeckForm submitLabel="Создать колоду" onSubmit={(body) => createDeck(body).unwrap()} /></article>
    {isLoading && <p className="state" role="status">Загружаем колоды…</p>}
    {isError && <div className="state error">Не удалось загрузить колоды. <button onClick={refetch}>Повторить</button></div>}
    {!isLoading && !isError && decks.length === 0 && <div className="empty"><h2>Пока нет колод</h2><p>Создайте первую колоду.</p></div>}
    <div className="card-list">{decks.map((deck) => <article className="card-item" key={deck.id}>
      <div className="card-main"><span className="status">{deck.ownerId ? 'ЛИЧНАЯ КОЛОДА' : 'ОБЩЕДОСТУПНАЯ КОЛОДА'}</span><h3>{deck.title}</h3>{deck.description && <p>{deck.description}</p>}<small>Моих карточек: {deck._count.cards}</small></div>
      <div className="card-actions"><Link className="button secondary" to={`/decks/${deck.id}`}>Открыть</Link></div>
    </article>)}</div>
  </section>;
}
