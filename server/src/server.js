import 'dotenv/config';
import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { app } from './app.js';
import jwt from 'jsonwebtoken';
import { prisma } from './lib/prisma.js';
import { addRealtimeClient } from './lib/events.js';


const port = Number(process.env.PORT) || 4000;
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET должен содержать не менее 32 символов');
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', async (socket, request) => {
  try {
    const token = new URL(request.url, 'http://localhost').searchParams.get('token');
    if (!token) return socket.close(1008, 'JWT required');
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const userId = Number(payload.sub);
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } });
    if (!user || user.status !== 'ACTIVE') return socket.close(1008, 'Account unavailable');
    addRealtimeClient(userId, socket);
    socket.send(JSON.stringify({ type: 'connected', message: 'Канал обновлений активен' }));
  } catch { socket.close(1008, 'Invalid token'); }
});
server.listen(port, () => console.log(JSON.stringify({ level: 'info', message: 'API запущен', port, environment: process.env.NODE_ENV || 'development' })));
