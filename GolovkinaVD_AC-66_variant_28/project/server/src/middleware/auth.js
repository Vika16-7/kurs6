import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';

export async function auth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Требуется Bearer-токен' });
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Недействительный или просроченный токен' });
  }
  const id = Number(payload.sub);
  if (!Number.isInteger(id) || id <= 0) return res.status(401).json({ error: 'Некорректный токен' });
  try {
    const account = await prisma.user.findUnique({ where: { id }, select: { email: true, role: true, status: true } });
    if (!account || account.status !== 'ACTIVE') return res.status(403).json({ error: 'Учётная запись заблокирована' });
    req.user = { id, email: account.email, role: account.role };
    return next();
  } catch (error) { return next(error); }
}
