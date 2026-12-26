import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';
import { requireAdmin, requireSuperAdmin } from '../middleware/roles.js';

const router = Router();
router.use(auth, requireAdmin);

router.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        _count: { select: { cards: true } }
      },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(users);
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/status', async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const { status } = req.body;
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: 'Некорректный идентификатор пользователя' });
    }
    if (!['ACTIVE', 'BLOCKED'].includes(status)) {
      return res.status(422).json({ error: 'Допустимы ACTIVE или BLOCKED' });
    }
    if (targetId === req.user.id) {
      return res.status(403).json({ error: 'Нельзя изменять статус собственной учётной записи' });
    }

    const target = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, email: true, role: true, status: true }
    });
    if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
    if (target.role === 'SUPERADMIN') {
      return res.status(403).json({ error: 'Главную учётную запись нельзя блокировать' });
    }
    if (req.user.role !== 'SUPERADMIN' && target.role !== 'USER') {
      return res.status(403).json({ error: 'Обычный администратор может менять статус только пользователей USER' });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { status },
      select: { id: true, email: true, role: true, status: true }
    });
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

router.patch('/users/:id/role', requireSuperAdmin, async (req, res, next) => {
  try {
    const targetId = Number(req.params.id);
    const { role } = req.body;
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return res.status(400).json({ error: 'Некорректный идентификатор пользователя' });
    }
    if (!['USER', 'ADMIN'].includes(role)) {
      return res.status(422).json({ error: 'Можно назначить только USER или ADMIN' });
    }
    if (targetId === req.user.id) {
      return res.status(403).json({ error: 'Нельзя менять собственную роль главного администратора' });
    }

    const target = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true, email: true, role: true, status: true }
    });
    if (!target) return res.status(404).json({ error: 'Пользователь не найден' });
    if (target.role === 'SUPERADMIN') {
      return res.status(403).json({ error: 'Защищённую роль главного администратора нельзя изменить' });
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { role },
      select: { id: true, email: true, role: true, status: true }
    });
    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

export default router;
