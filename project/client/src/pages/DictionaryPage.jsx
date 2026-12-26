import { useState } from 'react';
import { useAddDictionaryCardMutation, useGetDictionaryQuery } from '../api/api';
import { useDebounced } from '../app/useDebounced';
import { Pagination } from '../components/Pagination';
import { Toast } from '../components/Toast';

const PAGE_SIZE = 10;

export function DictionaryPage() {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const [toast, setToast] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const q = useDebounced(search.trim());
  const { data, isLoading, isError, error, refetch } = useGetDictionaryQuery({ q, limit: PAGE_SIZE, offset });
  const [addWord, { isLoading: adding }] = useAddDictionaryCardMutation();
  const words = data?.data ?? [];
  const total = data?.total ?? 0;

  const addToMyDictionary = async (id) => {
    setToast(''); setErrorMessage('');
    try {
      await addWord(id).unwrap();
      setToast('Слово добавлено в ваш словарь.');
    } catch (err) {
      setErrorMessage(err?.data?.error || 'Не удалось добавить слово.');
    }
  };

  return <section>
    <div className="page-heading"><div><p className="eyebrow">ГОТОВЫЕ СЛОВА ДЛЯ ИЗУЧЕНИЯ</p><h1>Общий словарь</h1><p className="muted">Выберите слова из общей коллекции и добавьте их в свой личный словарь.</p></div></div>
    <Toast message={toast} />
    {errorMessage && <p className="error" role="alert">{errorMessage}</p>}
    <input className="search" aria-label="Поиск" placeholder="Поиск по слову или переводу…" value={search} onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
    {isLoading && <p className="state" role="status">Загружаем общий словарь…</p>}
    {isError && <div className="state error">Не удалось загрузить словарь: {error?.data?.error || 'Проверьте соединение с API.'} <button onClick={refetch}>Повторить</button></div>}
    {!isLoading && !isError && words.length === 0 && <div className="empty"><h2>Слова не найдены</h2><p>Измените поисковый запрос.</p></div>}
    <div className="card-list">{words.map((card) => <article className="card-item" key={card.id}>
      <div className="card-main"><span className="status">ОБЩИЙ СЛОВАРЬ</span><h3>{card.word}</h3><p>{card.translation}</p>{card.example && <small>{card.example}</small>}</div>
      <div className="card-actions"><button className={`button ${card.added ? 'secondary' : 'primary'}`} disabled={card.added || adding} onClick={() => addToMyDictionary(card.id)}>{card.added ? 'Уже в моём словаре' : '＋ Добавить в мой словарь'}</button></div>
    </article>)}</div>
    {!isLoading && !isError && total > 0 && <p className="muted">Найдено слов: {total}</p>}
    <Pagination total={total} limit={PAGE_SIZE} offset={offset} onChange={setOffset} />
  </section>;
}
