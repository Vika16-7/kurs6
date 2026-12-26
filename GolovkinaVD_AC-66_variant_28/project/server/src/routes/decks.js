import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';
import { parseId } from '../lib/validation.js';

const router = Router();
router.use(auth);

function validateDeck(body, partial = false) {
  const errors = [];
  if (!partial || body.title !== undefined) {
    if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 120) {
      errors.push('title: требуется строка длиной 1–120 символов');
    }
  }
  if (body.description !== undefined && body.description !== null
    && (typeof body.description !== 'string' || body.description.length > 500)) {
    errors.push('description: ожидается строка не длиннее 500 символов');
  }
  return errors;
}

// Пользователь видит свои и общедоступные колоды, но в них только собственные карточки.
const readableBy = (userId) => ({ OR: [{ ownerId: userId }, { isPublic: true }] });

router.param('id', (req, res, next, value) => {
  const id = parseId(value);
  if (!id) return res.status(400).json({ error: 'Некорректный id' });
  req.deckId = id;
  return next();
});

router.get('/', async (req, res, next) => {
  try {
    const decks = await prisma.deck.findMany({
      where: readableBy(req.user.id),
      include: { _count: { select: { cards: { where: { ownerId: req.user.id } } } } },
      orderBy: { createdAt: 'desc' }
    });
    res.json(decks);
  } catch (error) { next(error); }
});

router.post('/', async (req, res, next) => {
  try {
    const errors = validateDeck(req.body);
    if (errors.length) return res.status(422).json({ error: 'Название колоды обязательно (до 120 символов)', details: errors });
    const deck = await prisma.deck.create({
      data: {
        title: req.body.title.trim(),
        description: req.body.description?.trim() || null,
        ownerId: req.user.id,
        isPublic: false
      }
    });
    res.status(201).json(deck);
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const deck = await prisma.deck.findFirst({
      where: { id: req.deckId, ...readableBy(req.user.id) },
      include: { cards: { where: { ownerId: req.user.id }, orderBy: { id: 'asc' } } }
    });
    if (!deck) return res.status(404).json({ error: 'Колода не найдена' });
    res.json(deck);
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const errors = validateDeck(req.body, true);
    if (errors.length) return res.status(422).json({ error: 'Ошибка валидации', details: errors });
    const existing = await prisma.deck.findFirst({ where: { id: req.deckId, ownerId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Колода не найдена' });
    const data = {};
    if (req.body.title !== undefined) data.title = req.body.title.trim();
    if (req.body.description !== undefined) data.description = req.body.description?.trim() || null;
    res.json(await prisma.deck.update({ where: { id: existing.id }, data }));
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.deck.findFirst({ where: { id: req.deckId, ownerId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Колода не найдена' });
    await prisma.deck.delete({ where: { id: existing.id } });
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
