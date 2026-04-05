import { Router, Request, Response } from 'express';
import { sessionStore } from '../session-store';

export const sessionsRoute = Router();

/**
 * GET /sessions
 * List all active browser sessions.
 */
sessionsRoute.get('/', (_req: Request, res: Response) => {
  res.json({ sessions: sessionStore.list() });
});

/**
 * DELETE /sessions/:id
 * Close and destroy a specific browser session.
 */
sessionsRoute.delete('/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  if (!sessionStore.has(id)) {
    return res.status(404).json({ error: `Session '${id}' not found` });
  }
  await sessionStore.close(id);
  return res.json({ message: `Session '${id}' closed successfully` });
});

/**
 * DELETE /sessions
 * Close all active browser sessions.
 */
sessionsRoute.delete('/', async (_req: Request, res: Response) => {
  await sessionStore.closeAll();
  res.json({ message: 'All sessions closed' });
});
