import { useState } from 'react';
import { useGetDueCardsQuery, useSubmitReviewMutation } from '../api/api';

const grades = [
  { value: 0, label: '0 · Не вспомнила' },
  { value: 1, label: '1 · Очень трудно' },
  { value: 2, label: '2 · Трудно' },
  { value: 3, label: '3 · С трудом' },
  { value: 4, label: '4 · Хорошо' },
  { value: 5, label: '5 · Легко' }
];

export function StudyPage() {
  const { data, isLoading, isError, refetch } = useGetDueCardsQuery();
  const [submit, { isLoading: saving, data: lastReview }] = useSubmitReviewMutation();
  const [shown, setShown] = useState(false);
  const cards = data?.data || [];
  const card = cards[0];

  if (isLoading) return <p>Загрузка повторений…</p>;
  if (isError) return <section className="panel"><h1>Не удалось загрузить повторения</h1><button onClick={refetch}>Повторить</button></section>;
  if (!card) return <section className="panel"><p className="eyebrow">ИНТЕРВАЛЬНОЕ ПОВТОРЕНИЕ</p><h1>На сегодня всё!</h1><p>Сейчас нет карточек, ожидающих повторения. Изученные слова остаются в твоём личном словаре и вернутся в очередь в назначенную дату.</p><p>Добавь новые слова из общего словаря или загляни сюда позже.</p></section>;

  return <section className="panel">
    <p className="eyebrow">ИНТЕРВАЛЬНОЕ ПОВТОРЕНИЕ · В ОЧЕРЕДИ {cards.length}</p>
    <h1>{card.word}</h1>
    {shown ? <>
      <h2>{card.translation}</h2>
      {card.example && <p>{card.example}</p>}
      <p>Оцени, насколько легко вспомнила перевод. Чем выше оценка, тем дольше интервал до следующего повторения.</p>
      <div className="actions">{grades.map(grade => <button disabled={saving} key={grade.value} onClick={async () => {
        const response = await submit({ cardId: card.id, grade: grade.value }).unwrap();
        setShown(false);
        if (response?.nextReview?.dueDate) {
          // The queue refreshes through RTK Query tag invalidation.
        }
      }}>{grade.label}</button>)}</div>
    </> : <button onClick={() => setShown(true)}>Показать перевод</button>}
    {lastReview?.nextReview?.dueDate && <p className="success-text">Следующее повторение назначено: {new Date(lastReview.nextReview.dueDate).toLocaleString()}</p>}
  </section>;
}
