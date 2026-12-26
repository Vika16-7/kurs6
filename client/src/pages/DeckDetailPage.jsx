import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDeleteDeckMutation, useGetDeckQuery, useUpdateCardMutation, useUpdateDeckMutation } from '../api/api';
import { DeckForm } from '../components/DeckForm';

export function DeckDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [removed, setRemoved] = useState(false);
  const { data: deck, isLoading, isError } = useGetDeckQuery(id, { skip: removed });
  const [updateDeck] = useUpdateDeckMutation();
  const [deleteDeck, { isLoading: deleting }] = useDeleteDeckMutation();
  const [updateCard, { isLoading: detaching }] = useUpdateCardMutation();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  if (isLoading) return <p className="state" role="status">Загружаем колоду…</p>;
  if (isError || !deck) return <div className="state error">Колода не найдена или недоступна. <Link to="/decks">К списку колод</Link></div>;
  const own = Boolean(deck.ownerId);

  const save = async (body) => { await updateDeck({ id: deck.id, ...body }).unwrap(); setEditing(false); };
  const remove = async () => {
    if (!window.confirm('Удалить колоду? Карточки останутся в личном словаре.')) return;
    setError(''); setRemoved(true);
    try { await deleteDeck(deck.id).unwrap(); navigate('/decks'); }
    catch (err) { setRemoved(false); setError(err?.data?.error || 'Не удалось удалить колоду.'); }
  };
  const detach = async (cardId) => {
    setError('');
    try { await updateCard({ id: cardId, deckId: null }).unwrap(); }
    catch (err) { setError(err?.data?.error || 'Не удалось убрать карточку из колоды.'); }
  };

  return <section>
    <Link to="/decks" className="back-link">← К списку колод</Link>
    <article className="panel">
      {editing ? <DeckForm initial={deck} submitLabel="Сохранить" onSubmit={save} onCancel={() => setEditing(false)} /> : <>
        <p className="eyebrow">{own ? 'ЛИЧНАЯ КОЛОДА' : 'ОБЩЕДОСТУПНАЯ КОЛОДА'}</p><h1>{deck.title}</h1>
        {deck.description && <p>{deck.description}</p>}
        {own && <div className="card-actions">
          <Link className="button primary" to={`/cards/new?deckId=${deck.id}`}>+ Добавить слово</Link>
          <button className="button secondary" onClick={() => setEditing(true)}>Изменить</button>
          <button className="button danger" disabled={deleting} onClick={remove}>Удалить</button>
        </div>}
      </>}
      {error && <p className="error" role="alert">{error}</p>}
    </article>
    <h2>Карточки колоды: {deck.cards.length}</h2>
    {deck.cards.length === 0 && <div className="empty"><p>{own ? 'В колоде пока нет карточек. Создайте новую или выберите колоду при редактировании карточки.' : 'В этой колоде нет ваших карточек.'}</p></div>}
    <div className="card-list">{deck.cards.map((card) => <article className="card-item" key={card.id}>
      <div className="card-main"><h3>{card.word}</h3><p>{card.translation}</p></div>
      <div className="card-actions"><Link className="button secondary" to={`/cards/${card.id}`}>Подробнее</Link><button className="button secondary" disabled={detaching} onClick={() => detach(card.id)}>Убрать из колоды</button></div>
    </article>)}</div>
  </section>;
}
