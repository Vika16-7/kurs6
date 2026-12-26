import { useState } from 'react';

export function DeckForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (!title.trim()) return setError('Введите название колоды.');
    setSaving(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim() });
      if (!initial) { setTitle(''); setDescription(''); }
    } catch (err) { setError(err?.data?.error || 'Не удалось сохранить колоду.'); }
    finally { setSaving(false); }
  };

  return <form className="deck-form" onSubmit={submit}>
    <label>Название *<input name="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength="120" /></label>
    <label>Описание<input name="description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength="500" /></label>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="form-actions">
      <button className="button primary" disabled={saving}>{saving ? 'Сохраняем…' : submitLabel}</button>
      {onCancel && <button type="button" className="button secondary" onClick={onCancel}>Отмена</button>}
    </div>
  </form>;
}
