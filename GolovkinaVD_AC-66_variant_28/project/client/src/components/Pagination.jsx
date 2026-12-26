export function Pagination({ total, limit, offset, onChange }) {
  const pages = Math.ceil(total / limit);
  if (pages <= 1) return null;
  const current = Math.floor(offset / limit) + 1;
  return <nav className="pagination" aria-label="Страницы списка">
    <button className="button secondary" disabled={current === 1} onClick={() => onChange(offset - limit)}>← Назад</button>
    <span aria-live="polite">Страница {current} из {pages}</span>
    <button className="button secondary" disabled={current === pages} onClick={() => onChange(offset + limit)}>Вперёд →</button>
  </nav>;
}
