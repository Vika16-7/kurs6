import 'dotenv/config';
import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

process.env.JWT_SECRET ||= 'test-secret-that-is-long-enough-for-lab-six';
if (!process.env.DATABASE_URL) throw new Error('Для API-тестов задайте DATABASE_URL тестовой PostgreSQL-базы');
const prisma = new PrismaClient();
let app;
let userA;
let userB;
let tokenA;
let tokenB;
let cardA;

before(async () => {
  const module = await import('../src/app.js');
  app = module.app;
  await prisma.userCard.deleteMany();
  await prisma.deck.deleteMany();
  await prisma.user.deleteMany();
  const passwordHash = await bcrypt.hash('Password123', 10);
  userA = await prisma.user.create({ data: { email: 'a@test.local', passwordHash } });
  userB = await prisma.user.create({ data: { email: 'b@test.local', passwordHash } });
  tokenA = jwt.sign({ email: userA.email }, process.env.JWT_SECRET, { subject: String(userA.id), expiresIn: '1h' });
  tokenB = jwt.sign({ email: userB.email }, process.env.JWT_SECRET, { subject: String(userB.id), expiresIn: '1h' });
});

after(async () => {
  await prisma.userCard.deleteMany();
  await prisma.deck.deleteMany();
  await prisma.user.deleteMany();
  await prisma.$disconnect();
});

test('защищённый маршрут без токена возвращает 401', async () => {
  const response = await request(app).get('/api/userCards');
  assert.equal(response.status, 401);
});

test('регистрация и вход возвращают JWT', async () => {
  const signup = await request(app).post('/api/auth/signup')
    .send({ email: 'new@test.local', password: 'Password123' });
  assert.equal(signup.status, 201);
  assert.ok(signup.body.token);
  const login = await request(app).post('/api/auth/login')
    .send({ email: 'new@test.local', password: 'Password123' });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  await prisma.user.deleteMany({ where: { email: 'new@test.local' } });
});

test('пользователь не получает чужую карточку', async () => {
  cardA = await prisma.userCard.create({
    data: { word: 'apple', translation: 'яблоко', ownerId: userA.id }
  });
  const response = await request(app).get(`/api/userCards/${cardA.id}`)
    .set('Authorization', `Bearer ${tokenB}`);
  assert.equal(response.status, 404);
});

test('CRUD карточки выполняется владельцем', async () => {
  const created = await request(app).post('/api/userCards')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ word: 'book', translation: 'книга' });
  assert.equal(created.status, 201);
  const updated = await request(app).patch(`/api/userCards/${created.body.id}`)
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ status: 'known' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.status, 'known');
  const deleted = await request(app).delete(`/api/userCards/${created.body.id}`)
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(deleted.status, 204);
});
test('пользователь видит только свою очередь повторения и может оценить карточку', async () => {
  const due = await request(app).get('/api/reviews/due').set('Authorization', `Bearer ${tokenA}`);
  assert.equal(due.status, 200);
  const reviewed = await request(app).post('/api/reviews')
    .set('Authorization', `Bearer ${tokenA}`)
    .send({ cardId: cardA.id, grade: 4 });
  assert.equal(reviewed.status, 201);
  assert.equal(reviewed.body.nextReview.intervalDays, 1);
});

test('обычный пользователь не имеет доступа к администрированию', async () => {
  const response = await request(app).get('/api/admin/users')
    .set('Authorization', `Bearer ${tokenA}`);
  assert.equal(response.status, 403);
});

test('ответы содержат защитные заголовки', async () => {
  const response = await request(app).get('/health');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.ok(response.headers['content-security-policy']);
  assert.equal(response.headers['x-powered-by'], undefined);
});

test('карточка помещается в собственную колоду и не помещается в чужую', async () => {
  const own = await request(app).post('/api/decks').set('Authorization', `Bearer ${tokenA}`).send({ title: 'Моя колода' });
  const foreign = await request(app).post('/api/decks').set('Authorization', `Bearer ${tokenB}`).send({ title: 'Чужая колода' });
  const moved = await request(app).patch(`/api/userCards/${cardA.id}`)
    .set('Authorization', `Bearer ${tokenA}`).send({ deckId: own.body.id });
  assert.equal(moved.status, 200);
  assert.equal(moved.body.deck.title, 'Моя колода');
  const denied = await request(app).patch(`/api/userCards/${cardA.id}`)
    .set('Authorization', `Bearer ${tokenA}`).send({ deckId: foreign.body.id });
  assert.equal(denied.status, 404);
  const deck = await request(app).get(`/api/decks/${own.body.id}`).set('Authorization', `Bearer ${tokenA}`);
  assert.deepEqual(deck.body.cards.map((card) => card.id), [cardA.id]);
});

test('колода с чужими карточками не раскрывает их другим пользователям', async () => {
  const shared = await prisma.deck.create({ data: { title: 'Общая колода', isPublic: true } });
  await prisma.userCard.create({ data: { word: 'secret', translation: 'тайна', ownerId: userA.id, deckId: shared.id } });
  const response = await request(app).get(`/api/decks/${shared.id}`).set('Authorization', `Bearer ${tokenB}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.cards.length, 0);
});

test('список карточек поддерживает поиск без учёта регистра, фильтр и пагинацию', async () => {
  await prisma.userCard.deleteMany();
  const deck = await prisma.deck.create({ data: { title: 'Фрукты', ownerId: userA.id } });
  await prisma.userCard.createMany({ data: Array.from({ length: 12 }, (_, index) => ({
    word: `Word${index + 1}`, translation: `Слово${index + 1}`, ownerId: userA.id, status: index < 3 ? 'known' : 'new', deckId: index < 5 ? deck.id : null
  })) });
  const get = (query) => request(app).get(`/api/userCards?${query}`).set('Authorization', `Bearer ${tokenA}`);
  const page = await get('limit=10&offset=10');
  assert.equal(page.body.total, 12);
  assert.equal(page.body.data.length, 2);
  assert.equal((await get('status=known')).body.total, 3);
  assert.equal((await get(`deckId=${deck.id}`)).body.total, 5);
  assert.equal((await get(`q=${encodeURIComponent('СЛОВО12')}`)).body.total, 1);
  assert.equal((await get('status=wrong')).status, 400);
});
