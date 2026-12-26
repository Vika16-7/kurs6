import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDeleteCardMutation, useGetCardsQuery, useGetDecksQuery } from '../api/api';
import { STATUS_LABELS } from '../app/statuses';
import { useDebounced } from '../app/useDebounced';
import { CardItem } from '../components/CardItem';
import { Pagination } from '../components/Pagination';
import { Toast } from '../components/Toast';

const PAGE_SIZE = 10;

export function CardsPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [deckId, setDeckId] = useState('');
  const [offset, setOffset] = useState(0);
  const [toast, setToast] = useState('');
  const q = useDebounced(search.trim());
  const { data, isLoading, isError, error, refetch } = useGetCardsQuery({ q, status, deckId, limit: PAGE_SIZE, offset });
  const { data: decks = [] } = useGetDecksQuery();
  const [deleteCard, { isLoading: deleting }] = useDeleteCardMutation();
  const cards = data?.data ?? [];
  const total = data?.total ?? 0;
  const filtered = Boolean(q || status || deckId);

  // После удаления последней карточки на странице возвращаемся на предыдущую.
  useEffect(() => {
    if (data && offset > 0 && offset >= data.total) setOffset(Math.max(0, offset - PAGE_SIZE));
  }, [data, offset]);

  const change = (setter) => (event) => { setter(event.target.value); setOffset(0); };
  const remove = async (id) => {
    if (!window.confirm('Удалить карточку?')) return;
    try { await deleteCard(id).unwrap(); setToast('Карточка удалена'); }
    catch { setToast('Не удалось удалить карточку'); }
  };

  return <section>
    <div className="page-heading"><div><p className="eyebrow">ЛИЧНЫЙ СЛОВАРЬ</p><h1>Мои карточки</h1><p className="muted">Слова, которые помогают говорить увереннее.</p></div><Link className="button primary" to="/cards/new">+ Добавить слово</Link></div>
    <Toast message={toast} />
    <div className="filters">
      <input className="search" aria-label="Поиск" placeholder="Поиск по слову или переводу…" value={search} onChange={change(setSearch)} />
      <select aria-label="Статус" value={status} onChange={change(setStatus)}>
        <option value="">Все статусы</option>
        {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <select aria-label="Колода" value={deckId} onChange={change(setDeckId)}>
        <option value="">Все колоды</option>
        {decks.filter((deck) => deck.ownerId).map((deck) => <option key={deck.id} value={deck.id}>{deck.title}</option>)}
      </select>
    </div>
    {isLoading && <p className="state" role="status">Загружаем карточки…</p>}
    {isError && <div className="state error">Ошибка загрузки: {error?.data?.error || 'Проверьте соединение с API.'} <button onClick={refetch}>Повторить</button></div>}
    {!isLoading && !isError && cards.length === 0 && <div className="empty"><h2>{filtered ? 'Ничего не найдено' : 'Пока нет карточек'}</h2><p>{filtered ? 'Измените поисковый запрос или фильтры.' : 'Добавьте первое слово в свой словарь.'}</p>{!filtered && <Link className="button primary" to="/cards/new">Добавить карточку</Link>}</div>}
    <div className="card-list">{cards.map((card) => <CardItem key={card.id} card={card} onDelete={remove} />)}</div>
    {!isLoading && !isError && total > 0 && <p className="muted">Найдено карточек: {total}</p>}
    <Pagination total={total} limit={PAGE_SIZE} offset={offset} onChange={setOffset} />
    {deleting && <p className="muted">Удаляем карточку…</p>}
  </section>;
}
