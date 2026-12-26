import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

const router = Router();

function issueToken(user) {
  return jwt.sign(
    { email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { subject: String(user.id), expiresIn: process.env.JWT_EXPIRES_IN || '1h' }
  );
}

async function register(req, res, next) {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(422).json({ error: 'Укажите корректный email' });
    }
    if (password.length < 8 || password.length > 100) {
      return res.status(422).json({ error: 'Пароль должен содержать от 8 до 100 символов' });
    }
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ error: 'Пользователь уже существует' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { email, passwordHash } });
    const token = issueToken(user);
    res.status(201).json({
      user: { id: user.id, email: user.email, role: user.role },
      token
    });
  } catch (err) { next(err); }
}
router.post('/register', register);
router.post('/signup', register);

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }
    if (user.status !== 'ACTIVE') return res.status(403).json({ error: 'Учётная запись заблокирована' });
    res.json({
      user: { id: user.id, email: user.email, role: user.role },
      token: issueToken(user)
    });
  } catch (err) { next(err); }
});

export default router;