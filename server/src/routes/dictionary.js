import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';
import { cacheGet, cacheSet } from '../lib/cache.js';
import { parsePage, searchFilter } from '../lib/validation.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const { limit, offset } = parsePage(req.query, 100);
    const cacheKey = `dictionary:${q.toLowerCase()}:${limit}:${offset}`;
    let page = await cacheGet(cacheKey);
    if (!page) {
      const where = searchFilter(q);
      const [total, data] = await Promise.all([
        prisma.dictionaryCard.count({ where }),
        prisma.dictionaryCard.findMany({ where, orderBy: { word: 'asc' }, take: limit, skip: offset })
      ]);
      page = { total, limit, offset, data };
      await cacheSet(cacheKey, page, 60);
    }
    // Кэш общий для всех пользователей, поэтому признак added вычисляется отдельно.
    const added = await prisma.userCard.findMany({
      where: { ownerId: req.user.id, dictionaryCardId: { in: page.data.map((card) => card.id) } },
      select: { dictionaryCardId: true }
    });
    const addedIds = new Set(added.map((card) => card.dictionaryCardId));
    res.json({ ...page, data: page.data.map((card) => ({ ...card, added: addedIds.has(card.id) })) });
  } catch (error) { next(error); }
});

export default router;
