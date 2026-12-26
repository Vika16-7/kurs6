import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const words = [
  ['beautiful', 'красивый', 'It is a beautiful day.'],
  ['knowledge', 'знание', 'Knowledge is power.'],
  ['improve', 'улучшать', 'I want to improve my English.'],
  ['confident', 'уверенный', 'She feels confident when speaking.'],
  ['opportunity', 'возможность', 'This is a great opportunity.'],
  ['achievement', 'достижение', 'Learning a language is an achievement.'],
  ['environment', 'окружающая среда', 'We should protect the environment.'],
  ['experience', 'опыт', 'It was a useful experience.'],
  ['challenge', 'сложная задача; вызов', 'Every challenge helps us grow.'],
  ['comfortable', 'удобный; комфортный', 'I feel comfortable here.'],
  ['discover', 'обнаруживать; открывать', 'We can discover new words every day.'],
  ['purpose', 'цель; назначение', 'What is the purpose of this lesson?'],
  ['achieve', 'достигать', 'You can achieve your goals.'],
  ['reliable', 'надёжный', 'She is a reliable friend.'],
  ['decision', 'решение', 'It was a difficult decision.'],
  ['journey', 'путешествие; путь', 'Learning English is a long journey.'],
  ['wonderful', 'замечательный', 'We had a wonderful weekend.'],
  ['necessary', 'необходимый', 'Practice is necessary for progress.'],
  ['opinion', 'мнение', 'What is your opinion?'],
  ['successful', 'успешный', 'Hard work can make you successful.']
];

const shuffle = (items) => [...items].sort(() => Math.random() - 0.5);
const makeOptions = (correct, all, index) => {
  const distractors = shuffle(all.filter((item) => item !== correct)).slice(0, 3);
  return shuffle([correct, ...distractors]);
};

async function main() {
  const email = 'student@example.com';
  const passwordHash = await bcrypt.hash('Student123!', 10);
  await prisma.user.upsert({ where: { email }, update: {}, create: { email, passwordHash, role: 'USER' } });
  const adminEmail = 'admin@govoryu.local';
  const adminHash = await bcrypt.hash('Admin123!', 10);
  await prisma.user.upsert({ where: { email: adminEmail }, update: { role: 'SUPERADMIN' }, create: { email: adminEmail, passwordHash: adminHash, role: 'SUPERADMIN' } });

  for (const [word, translation, example] of words) {
    await prisma.dictionaryCard.upsert({ where: { word }, update: { translation, example }, create: { word, translation, example } });
  }

  const deck = await prisma.deck.findFirst({ where: { title: 'Базовый английский' } })
    || await prisma.deck.create({ data: { title: 'Базовый английский', description: 'Частотные слова для ежедневной практики', isPublic: true } });

  const tests = [
    { title: 'Перевод на русский', description: 'Выбери правильный перевод английского слова.', type: 'ru' },
    { title: 'Перевод на английский', description: 'Выбери английское слово по русскому переводу.', type: 'en' },
    { title: 'Слово в контексте', description: 'Прочитай пример и выбери слово, которое подходит по смыслу.', type: 'context' },
    { title: 'Смешанная практика', description: 'Смешанные вопросы по английской лексике.', type: 'mixed' }
  ];

  for (const testInfo of tests) {
    const existing = await prisma.test.findFirst({ where: { title: testInfo.title } });
    const test = existing
      ? await prisma.test.update({ where: { id: existing.id }, data: { description: testInfo.description, deckId: deck.id, isPublished: true } })
      : await prisma.test.create({ data: { title: testInfo.title, description: testInfo.description, deckId: deck.id, isPublished: true } });
    await prisma.testQuestion.deleteMany({ where: { testId: test.id } });

    const questions = words.map(([word, translation, example], index) => {
      const translations = words.map((item) => item[1]);
      const englishWords = words.map((item) => item[0]);
      const type = testInfo.type === 'mixed' ? ['ru', 'en', 'context'][index % 3] : testInfo.type;
      if (type === 'ru') return { testId: test.id, prompt: `Выбери перевод слова «${word}».`, correctAnswer: translation, options: makeOptions(translation, translations, index) };
      if (type === 'en') return { testId: test.id, prompt: `Какое английское слово означает «${translation}»?`, correctAnswer: word, options: makeOptions(word, englishWords, index) };
      return { testId: test.id, prompt: `Какое слово пропущено в примере: “${example.replace(new RegExp(word, 'i'), '_____')}”?`, correctAnswer: word, options: makeOptions(word, englishWords, index) };
    });
    await prisma.testQuestion.createMany({ data: questions });
  }

  console.log(`Общий словарь заполнен: ${words.length} карточек; создано ${tests.length} теста с банком вопросов. Демо: student@example.com / Student123!, admin@govoryu.local / Admin123! (SUPERADMIN)`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
