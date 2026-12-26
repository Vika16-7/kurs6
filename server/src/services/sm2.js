export function calculateNextReview({ grade, repetitionCount = 0, intervalDays = 0, easeFactor = 2.5 }) {
  if (!Number.isInteger(grade) || grade < 0 || grade > 5) throw new Error('Оценка должна быть от 0 до 5');
  let repetitions = repetitionCount;
  let interval = intervalDays;
  let ease = easeFactor;
  if (grade < 3) { repetitions = 0; interval = 1; }
  else {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.max(1, Math.round(interval * ease));
    repetitions += 1;
  }
  ease = Math.max(1.3, ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  const dueDate = new Date(); dueDate.setDate(dueDate.getDate() + interval);
  return { repetitionCount: repetitions, intervalDays: interval, easeFactor: Number(ease.toFixed(2)), dueDate };
}
