import { Router, Request, Response } from 'express';

export const healthRoute = Router();

/**
 * GET /health
 * Returns server health status and uptime.
 * Used by load balancers, k8s probes, and monitoring tools.
 */
healthRoute.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'playwright-mcp-server',
    version: '1.0.0',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    memory: process.memoryUsage(),
  });
});
