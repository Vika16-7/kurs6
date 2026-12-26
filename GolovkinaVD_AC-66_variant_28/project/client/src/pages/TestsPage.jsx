import { useState } from 'react';
import { useGetTestsQuery, useGetTestQuery, useSubmitTestMutation } from '../api/api';

export function TestsPage() {
  const { data: tests = [], isLoading } = useGetTestsQuery();
  const [id, setId] = useState(null);
  const { data: test, isLoading: testLoading } = useGetTestQuery(id, { skip: !id });
  const [answers, setAnswers] = useState({});
  const [submit, { data: result, isLoading: saving, reset }] = useSubmitTestMutation();

  const resetTest = () => { reset(); setId(null); setAnswers({}); };
  if (isLoading) return <p>Загрузка тестов…</p>;

  if (result) return <section className="panel">
    <p className="eyebrow">РЕЗУЛЬТАТ ТЕСТИРОВАНИЯ</p>
    <h1>{result.result.score} из {result.result.total}</h1>
    <h2>Правильных ответов: {result.percentage}%</h2>
    <h3>Разбор ответов</h3>
    <div className="card-grid">
      {(result.details || []).map((item, index) => <article className="panel" key={item.questionId}>
        <p><strong>{index + 1}. {item.prompt}</strong></p>
        <p>Твой ответ: <strong>{item.userAnswer || 'Нет ответа'}</strong></p>
        <p>Правильный ответ: <strong>{item.correctAnswer}</strong></p>
        <p className={item.isCorrect ? 'success-text' : 'error-text'}>{item.isCorrect ? 'Верно' : 'Ошибка — попробуй запомнить правильный ответ'}</p>
      </article>)}
    </div>
    <button onClick={resetTest}>К списку тестов</button>
  </section>;

  if (!id) return <section><h1>Тестирование</h1>
    {tests.length ? <div className="card-grid">{tests.map(item => <article className="panel" key={item.id}>
      <h2>{item.title}</h2><p>{item.description}</p><p>Вопросов за попытку: {item.questionsPerAttempt ?? 5}</p><p className="muted">Вопросы выбираются случайно из банка слов.</p>
      <button onClick={() => setId(item.id)}>Начать тест</button>
    </article>)}</div> : <p>Пока нет доступных тестов.</p>}
  </section>;

  if (testLoading || !test) return <p>Загрузка теста…</p>;
  return <section className="panel"><h1>{test.title}</h1>
    {test.questions.map((question, index) => <label className="field" key={question.id}>
      {index + 1}. {question.prompt}
      <select value={answers[question.id] || ''} onChange={event => setAnswers({ ...answers, [question.id]: event.target.value })}>
        <option value="">Выберите ответ</option>
        {(question.options || []).map(option => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>)}
    <button disabled={saving || !test.questions.length} onClick={() => submit({ id, answers })}>{saving ? 'Проверяем…' : 'Завершить тест'}</button>
  </section>;
}
