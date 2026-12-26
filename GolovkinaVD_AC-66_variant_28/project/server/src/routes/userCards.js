import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';
import { parseId, parsePage, searchFilter } from '../lib/validation.js';

const router = Router();
router.use(auth);

const STATUSES = ['new', 'learning', 'known'];
const withDeck = { deck: { select: { id: true, title: true } } };

function validateCard(body, partial = false) {
  const errors = [];
  const fields = ['word', 'translation'];
  for (const field of fields) {
    if (!partial || body[field] !== undefined) {
      if (typeof body[field] !== 'string' || !body[field].trim() || body[field].trim().length > 100) {
        errors.push(`${field}: требуется строка длиной 1–100 символов`);
      }
    }
  }
  if (body.example !== undefined && (typeof body.example !== 'string' || body.example.length > 500)) {
    errors.push('example: ожидается строка не длиннее 500 символов');
  }
  if (body.status !== undefined && !STATUSES.includes(body.status)) {
    errors.push('status: допустимы new, learning или known');
  }
  if (body.dueDate !== undefined && body.dueDate !== null && Number.isNaN(Date.parse(body.dueDate))) {
    errors.push('dueDate: ожидается дата в формате ISO');
  }
  if (body.deckId !== undefined && body.deckId !== null && !parseId(body.deckId)) {
    errors.push('deckId: ожидается идентификатор колоды или null');
  }
  return errors;
}

// Карточку можно поместить только в собственную колоду.
async function ownsDeck(deckId, userId) {
  if (deckId === undefined || deckId === null) return true;
  return Boolean(await prisma.deck.findFirst({ where: { id: Number(deckId), ownerId: userId }, select: { id: true } }));
}

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const { limit, offset } = parsePage(req.query, 10);
    const { status, deckId } = req.query;
    if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Некорректный статус' });
    if (deckId && !parseId(deckId)) return res.status(400).json({ error: 'Некорректный id колоды' });
    const where = {
      ownerId: req.user.id,
      ...(status ? { status } : {}),
      ...(deckId ? { deckId: parseId(deckId) } : {}),
      ...searchFilter(q)
    };
    const [total, data] = await Promise.all([
      prisma.userCard.count({ where }),
      prisma.userCard.findMany({ where, include: withDeck, orderBy: { id: 'asc' }, take: limit, skip: offset })
    ]);
    res.json({ total, limit, offset, data });
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Некорректный id' });
    const card = await prisma.userCard.findFirst({ where: { id, ownerId: req.user.id }, include: withDeck });
    if (!card) return res.status(404).json({ error: 'Карточка не найдена' });
    res.json(card);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const errors = validateCard(req.body);
    if (errors.length) return res.status(422).json({ error: 'Ошибка валидации', details: errors });
    if (!(await ownsDeck(req.body.deckId, req.user.id))) return res.status(404).json({ error: 'Колода не найдена' });
    const card = await prisma.userCard.create({
      data: {
        word: req.body.word.trim(),
        translation: req.body.translation.trim(),
        example: req.body.example || null,
        status: req.body.status || 'new',
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
        deckId: req.body.deckId ? Number(req.body.deckId) : null,
        ownerId: req.user.id
      },
      include: withDeck
    });
    res.status(201).json(card);
  } catch (err) { next(err); }
});


router.post('/from-dictionary/:dictionaryCardId', async (req, res, next) => {
  try {
    const dictionaryCardId = parseId(req.params.dictionaryCardId);
    if (!dictionaryCardId) return res.status(400).json({ error: 'Некорректный id слова' });
    const dictionaryCard = await prisma.dictionaryCard.findUnique({ where: { id: dictionaryCardId } });
    if (!dictionaryCard) return res.status(404).json({ error: 'Слово общего словаря не найдено' });
    const existing = await prisma.userCard.findFirst({ where: { ownerId: req.user.id, dictionaryCardId } });
    if (existing) return res.status(409).json({ error: 'Это слово уже есть в вашем словаре' });
    const card = await prisma.userCard.create({ data: {
      word: dictionaryCard.word,
      translation: dictionaryCard.translation,
      example: dictionaryCard.example,
      status: 'new',
      ownerId: req.user.id,
      dictionaryCardId
    } });
    res.status(201).json(card);
  } catch (error) { next(error); }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Некорректный id' });
    const errors = validateCard(req.body, true);
    if (errors.length) return res.status(422).json({ error: 'Ошибка валидации', details: errors });
    const existing = await prisma.userCard.findFirst({ where: { id, ownerId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Карточка не найдена' });
    if (!(await ownsDeck(req.body.deckId, req.user.id))) return res.status(404).json({ error: 'Колода не найдена' });
    const data = {};
    for (const key of ['word', 'translation', 'example', 'status']) {
      if (req.body[key] !== undefined) data[key] = typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key];
    }
    if (req.body.dueDate !== undefined) data.dueDate = req.body.dueDate ? new Date(req.body.dueDate) : null;
    if (req.body.deckId !== undefined) data.deckId = req.body.deckId === null ? null : Number(req.body.deckId);
    const card = await prisma.userCard.update({ where: { id }, data, include: withDeck });
    res.json(card);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Некорректный id' });
    const existing = await prisma.userCard.findFirst({ where: { id, ownerId: req.user.id } });
    if (!existing) return res.status(404).json({ error: 'Карточка не найдена' });
    await prisma.userCard.delete({ where: { id } });
    res.status(204).end();
  } catch (err) { next(err); }
});

export default router;
