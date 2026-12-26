import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import openapi from './openapi.js';
import authRoutes from './routes/auth.js';
import userCardsRoutes from './routes/userCards.js';
import dictionaryRoutes from './routes/dictionary.js';
import decksRoutes from './routes/decks.js';
import reviewsRoutes from './routes/reviews.js';
import testsRoutes from './routes/tests.js';
import statsRoutes from './routes/stats.js';
import adminRoutes from './routes/admin.js';
import usersRoutes from './routes/users.js';
import { metricsMiddleware, metricsRegistry } from './observability.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

export const app = express();

// Swagger UI и API работают по HTTP на localhost, поэтому принудительный переход на HTTPS отключён.
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } } }));
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.use(morgan((tokens, req, res) => JSON.stringify({ level: 'info', method: tokens.method(req, res), path: tokens.url(req, res).split('?')[0], status: Number(tokens.status(req, res)), responseTimeMs: Number(tokens['response-time'](req, res)) })));
app.use(metricsMiddleware);
app.get('/metrics', async (_req, res) => { res.set('Content-Type', metricsRegistry.contentType); res.end(await metricsRegistry.metrics()); });

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/docs.json', (req, res) => res.json(openapi));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapi, {
  customSiteTitle: 'Говорю красиво — API',
  swaggerOptions: { persistAuthorization: true }
}));
app.use('/api/auth', authRoutes);
app.use('/api/userCards', userCardsRoutes);
app.use('/api/dictionary', dictionaryRoutes);
app.use('/api/decks', decksRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/tests', testsRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', usersRoutes);
app.use(notFound);
app.use(errorHandler);