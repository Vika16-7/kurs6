import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';

const router = Router();
const QUESTIONS_PER_ATTEMPT = 5;
const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);
router.use(auth);

router.get('/', async (_req, res, next) => {
  try {
    const tests = await prisma.test.findMany({
      where: { isPublished: true },
      include: { _count: { select: { questions: true } } },
      orderBy: { id: 'asc' }
    });
    res.json(tests.map((test) => ({ ...test, questionsPerAttempt: Math.min(QUESTIONS_PER_ATTEMPT, test._count.questions) })));
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const test = await prisma.test.findFirst({
      where: { id: Number(req.params.id), isPublished: true },
      include: { questions: { select: { id: true, prompt: true, options: true } } }
    });
    if (!test) return res.status(404).json({ error: 'Тест не найден' });
    const questions = shuffle(test.questions).slice(0, QUESTIONS_PER_ATTEMPT).map((question) => ({
      ...question,
      options: Array.isArray(question.options) ? shuffle(question.options) : []
    }));
    res.json({ id: test.id, title: test.title, description: test.description, questions });
  } catch (error) { next(error); }
});

router.post('/:id/submit', async (req, res, next) => {
  try {
    const test = await prisma.test.findFirst({ where: { id: Number(req.params.id), isPublished: true } });
    if (!test) return res.status(404).json({ error: 'Тест не найден' });

    const answers = req.body.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const questionIds = Object.keys(answers).map(Number).filter(Number.isInteger);
    if (!questionIds.length) return res.status(400).json({ error: 'Ответьте хотя бы на один вопрос' });
    if (questionIds.length > QUESTIONS_PER_ATTEMPT) return res.status(400).json({ error: 'Слишком много ответов для одной попытки' });

    const questions = await prisma.testQuestion.findMany({ where: { testId: test.id, id: { in: questionIds } } });
    if (questions.length !== questionIds.length) return res.status(400).json({ error: 'В ответах содержатся вопросы другого теста' });

    const details = questions.map((question) => {
      const userAnswer = String(answers[question.id] ?? '').trim();
      const correct = userAnswer.toLocaleLowerCase('ru') === question.correctAnswer.trim().toLocaleLowerCase('ru');
      return {
        questionId: question.id,
        prompt: question.prompt,
        userAnswer: userAnswer || null,
        correctAnswer: question.correctAnswer,
        isCorrect: correct,
        options: question.options || []
      };
    });
    const score = details.filter((item) => item.isCorrect).length;
    const result = await prisma.testResult.create({
      data: { userId: req.user.id, testId: test.id, score, total: details.length, answers }
    });
    res.status(201).json({
      result,
      percentage: details.length ? Math.round(score / details.length * 100) : 0,
      details
    });
  } catch (error) { next(error); }
});

export default router;
