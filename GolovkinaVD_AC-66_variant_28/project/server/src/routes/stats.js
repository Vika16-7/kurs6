import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';

const r = Router();
r.use(auth);

r.get('/', async (req, res, next) => {
  try {
    const now = new Date();
    const [total, due, known, reviews, results, upcomingCards] = await Promise.all([
      prisma.userCard.count({ where: { ownerId: req.user.id } }),
      prisma.userCard.count({ where: { ownerId: req.user.id, OR: [{ dueDate: null }, { dueDate: { lte: now } }] } }),
      prisma.userCard.count({ where: { ownerId: req.user.id, status: 'known' } }),
      prisma.review.count({ where: { userId: req.user.id } }),
      prisma.testResult.findMany({ where: { userId: req.user.id }, select: { score: true, total: true } }),
      prisma.userCard.findMany({
        where: { ownerId: req.user.id, dueDate: { gt: now } },
        select: { id: true, word: true, translation: true, dueDate: true },
        orderBy: { dueDate: 'asc' },
        take: 10,
      }),
    ]);

    res.json({
      cardsTotal: total,
      dueToday: due,
      knownCards: known,
      reviewsTotal: reviews,
      testsCompleted: results.length,
      averageTestPercent: results.length
        ? Math.round(results.reduce((sum, item) => sum + (item.total ? item.score / item.total * 100 : 0), 0) / results.length)
        : 0,
      nextReviewAt: upcomingCards[0]?.dueDate ?? null,
      upcomingCards,
    });
  } catch (error) {
    next(error);
  }
});

export default r;
