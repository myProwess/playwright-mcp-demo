import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { MCPRequestSchema } from '../schemas';
import { handleMCPRequest } from '../controllers/mcp-controller';
import { logger } from '../logger';

export const executeRoute = Router();

/**
 * POST /execute
 * Main MCP endpoint — accepts a structured automation request and returns results.
 *
 * @example
 * curl -X POST http://localhost:4000/execute \
 *   -H "Content-Type: application/json" \
 *   -d '{"action":"login","url":"http://localhost:3000/login","steps":[...]}'
 */
executeRoute.post('/', async (req: Request, res: Response) => {
  const requestId = uuidv4();
  const startTime = Date.now();

  logger.info(`[${requestId}] Incoming MCP request`, { action: req.body?.action });

  // ── Validate request body ──────────────────────────────────────────────────
  const parsed = MCPRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    logger.warn(`[${requestId}] Validation failed`, { errors: parsed.error.flatten() });
    return res.status(400).json({
      requestId,
      status: 'error',
      error: 'Invalid request body',
      details: parsed.error.flatten(),
    });
  }

  // ── Execute via MCP controller ─────────────────────────────────────────────
  try {
    const result = await handleMCPRequest(requestId, parsed.data);
    const totalMs = Date.now() - startTime;
    logger.info(`[${requestId}] Request completed in ${totalMs}ms`, { status: result.status });
    return res.status(result.status === 'error' ? 500 : 200).json(result);
  } catch (err: any) {
    const totalMs = Date.now() - startTime;
    logger.error(`[${requestId}] Unhandled execution error after ${totalMs}ms`, {
      message: err.message,
    });
    return res.status(500).json({
      requestId,
      status: 'error',
      error: err.message,
      durationMs: totalMs,
      logs: [],
      artifacts: {},
    });
  }
});
