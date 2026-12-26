import { useGetStatsQuery } from '../api/api';

const dateTime = (value) => new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(new Date(value));

export function StatsPage() {
  const { data, isLoading, isError } = useGetStatsQuery();

  if (isLoading) return <p>Загрузка статистики…</p>;
  if (isError || !data) return <p>Не удалось загрузить статистику. Обнови страницу.</p>;

  return (
    <section>
      <h1>Моя статистика</h1>
      <div className="card-grid">
        {[
          ['Всего карточек', data.cardsTotal],
          ['На повторение', data.dueToday],
          ['Выучено', data.knownCards],
          ['Повторений', data.reviewsTotal],
          ['Пройдено тестов', data.testsCompleted],
          ['Средний результат', `${data.averageTestPercent}%`],
        ].map(([label, value]) => (
          <article className="panel" key={label}>
            <p>{label}</p>
            <h2>{value}</h2>
          </article>
        ))}
      </div>

      <article className="panel" style={{ marginTop: '1rem' }}>
        <h2>Следующее повторение</h2>
        {data.nextReviewAt ? (
          <>
            <p><strong>{dateTime(data.nextReviewAt)}</strong></p>
            <p>Ближайшее запланированное повторение.</p>
          </>
        ) : (
          <p>Пока нет запланированных повторений на будущие даты. Новые и уже ожидающие карточки доступны в разделе «Повторение».</p>
        )}
      </article>

      {data.upcomingCards?.length > 0 && (
        <article className="panel" style={{ marginTop: '1rem' }}>
          <h2>Предстоящие повторения</h2>
          <ul>
            {data.upcomingCards.map((card) => (
              <li key={card.id}>
                <strong>{card.word}</strong> — {card.translation} · {dateTime(card.dueDate)}
              </li>
            ))}
          </ul>
        </article>
      )}
    </section>
  );
}
