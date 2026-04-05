import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { executeRoute } from './routes/execute';
import { healthRoute } from './routes/health';
import { sessionsRoute } from './routes/sessions';
import { logger } from './logger';
import { sessionStore } from './session-store';
import fs from 'fs';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 4000;

// ─── Middleware ────────────────────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'DELETE'] }));
app.use(express.json({ limit: '10mb' }));
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    message: { error: 'Rate limit exceeded. Max 60 requests/minute.' },
  })
);

// ─── Request logger ────────────────────────────────────────────────────────────
app.use((req, _res, next) => {
  logger.info({ method: req.method, url: req.url, body: req.body });
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/health', healthRoute);
app.use('/execute', executeRoute);
app.use('/sessions', sessionsRoute);

// ─── 404 handler ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// ─── Global error handler ─────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled error', { message: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ─── HTTP + WebSocket server ───────────────────────────────────────────────────
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

wss.on('connection', (ws) => {
  logger.info('WebSocket client connected');

  ws.on('message', async (raw) => {
    try {
      const payload = JSON.parse(raw.toString());
      // Echo the command back for real-time updates — executor publishes events here
      ws.send(JSON.stringify({ type: 'ack', payload }));
    } catch {
      ws.send(JSON.stringify({ type: 'error', message: 'Invalid JSON' }));
    }
  });

  ws.on('close', () => logger.info('WebSocket client disconnected'));
});

// Broadcast helper (exported so executor can emit progress events)
export function broadcast(data: object): void {
  const json = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(json);
  });
}

// ─── Ensure Artifacts Folders ────────────────────────────────────────────────
const dirs = ['logs', 'artifacts', 'artifacts/screenshots', 'artifacts/videos', 'artifacts/traces'];
dirs.forEach(d => {
  const p = path.resolve(process.cwd(), d);
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
});

// ─── Start ────────────────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  logger.info(`🚀 Playwright MCP Server running on http://localhost:${PORT}`);
  logger.info(`🔌 WebSocket endpoint: ws://localhost:${PORT}/ws`);
  logger.info(`📖 Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received — shutting down gracefully');
  await sessionStore.closeAll();
  process.exit(0);
});
process.on('SIGINT', async () => {
  logger.info('SIGINT received — shutting down gracefully');
  await sessionStore.closeAll();
  process.exit(0);
});
