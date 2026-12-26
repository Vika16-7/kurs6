import { prisma } from '../lib/prisma.js';

export async function requireAdmin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, status: true }
    });
    if (!user || user.status !== 'ACTIVE') {
      return res.status(403).json({ error: 'Учётная запись заблокирована' });
    }
    if (!['ADMIN', 'SUPERADMIN'].includes(user.role)) {
      return res.status(403).json({ error: 'Требуются права администратора' });
    }
    req.user.role = user.role;
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function requireSuperAdmin(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { role: true, status: true }
    });
    if (!user || user.status !== 'ACTIVE') {
      return res.status(403).json({ error: 'Учётная запись заблокирована' });
    }
    if (user.role !== 'SUPERADMIN') {
      return res.status(403).json({ error: 'Требуются права главного администратора' });
    }
    req.user.role = user.role;
    return next();
  } catch (error) {
    return next(error);
  }
}
