import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useCreateCardMutation, useGetCardQuery, useGetDecksQuery, useUpdateCardMutation } from '../api/api';

const initial = { word: '', translation: '', example: '', status: 'new', deckId: '' };
export function CardFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { data: decks = [] } = useGetDecksQuery();
  const { data: existing, isLoading: loadingCard } = useGetCardQuery(id, { skip: !editing });
  const [createCard, { isLoading: creating }] = useCreateCardMutation();
  const [updateCard, { isLoading: updating }] = useUpdateCardMutation();
  const [form, setForm] = useState({ ...initial, deckId: params.get('deckId') ?? '' });
  const [error, setError] = useState('');
  useEffect(() => { if (existing) setForm({ word: existing.word || '', translation: existing.translation || '', example: existing.example || '', status: existing.status || 'new', deckId: existing.deckId ? String(existing.deckId) : '' }); }, [existing]);
  const change = (e) => setForm((old) => ({ ...old, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault(); setError('');
    if (!form.word.trim() || !form.translation.trim()) return setError('Заполните слово и перевод.');
    if (form.word.length > 100 || form.translation.length > 100) return setError('Максимальная длина слова и перевода — 100 символов.');
    const body = { ...form, deckId: form.deckId ? Number(form.deckId) : null };
    try {
      if (editing) await updateCard({ id, ...body }).unwrap();
      else await createCard(body).unwrap();
      navigate('/cards', { state: { saved: true } });
    } catch (err) { setError(err?.data?.error || 'Не удалось сохранить карточку.'); }
  };
  if (loadingCard) return <p className="state">Загружаем данные…</p>;
  return <section className="form-panel">
    <Link to="/cards" className="back-link">← К списку</Link>
    <h1>{editing ? 'Редактировать карточку' : 'Новое слово'}</h1>
    <form onSubmit={submit}>
      <label>Слово *<input name="word" value={form.word} onChange={change} required maxLength="100" /></label>
      <label>Перевод *<input name="translation" value={form.translation} onChange={change} required maxLength="100" /></label>
      <label>Пример предложения<textarea name="example" value={form.example} onChange={change} maxLength="500" rows="3" /></label>
      <label>Статус<select name="status" value={form.status} onChange={change}><option value="new">Новое</option><option value="learning">Изучаю</option><option value="known">Знаю</option></select></label>
      <label>Колода<select name="deckId" value={form.deckId} onChange={change}><option value="">Без колоды</option>{decks.filter((deck) => deck.ownerId).map((deck) => <option key={deck.id} value={deck.id}>{deck.title}</option>)}</select></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions"><button className="button primary" disabled={creating || updating}>{creating || updating ? 'Сохраняем…' : 'Сохранить'}</button><Link className="button secondary" to="/cards">Отмена</Link></div>
    </form>
  </section>;
}
