import { chromium } from 'playwright';
import { v4 as uuidv4 } from 'uuid';
import { MCPRequest, MCPResponse } from '../schemas';
import { executeSteps } from '../../playwright/executor';
import { sessionStore } from '../session-store';
import { logger } from '../logger';
import { broadcast } from '../index';

/**
 * handleMCPRequest — Core MCP controller.
 *
 * Orchestrates browser lifecycle, step execution, screenshot capture,
 * and session persistence for each incoming automation request.
 *
 * Copilot: Generate Playwright function to handle full MCP request lifecycle
 *
 * @param requestId  Unique identifier for this request (for tracing)
 * @param mcpReq     Validated MCP request payload
 * @returns          Structured MCPResponse with logs + artifacts
 */
export async function handleMCPRequest(
  requestId: string,
  mcpReq: MCPRequest
): Promise<MCPResponse> {
  const startTime = Date.now();
  let browser = null;
  let context = null;
  let page = null;
  let ownBrowser = false; // whether WE launched the browser or reused a session

  // ── Session management ─────────────────────────────────────────────────────
  if (mcpReq.sessionId && sessionStore.has(mcpReq.sessionId)) {
    logger.info(`[${requestId}] Reusing session: ${mcpReq.sessionId}`);
    const session = sessionStore.get(mcpReq.sessionId)!;
    browser = session.browser;
    context = session.context;
  } else {
    logger.info(`[${requestId}] Launching new Chromium browser (headed=${mcpReq.headed})`);
    browser = await chromium.launch({
      headless: !mcpReq.headed,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const videoDir = `artifacts/videos/${requestId}`;
    context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: mcpReq.video ? { dir: videoDir, size: { width: 1280, height: 720 } } : undefined,
    });

    if (mcpReq.trace) {
      await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
      logger.info(`[${requestId}] Tracing started`);
    }

    ownBrowser = true;

    // Persist session if caller wants it
    if (mcpReq.sessionId) {
      sessionStore.set(mcpReq.sessionId, browser, context);
      ownBrowser = false; // session store owns lifecycle now
    }
  }

  page = await context.newPage();

  // ── Navigate to initial URL ────────────────────────────────────────────────
  let navigationLog = null;
  try {
    await page.goto(mcpReq.url, { timeout: mcpReq.timeout, waitUntil: 'domcontentloaded' });
    logger.info(`[${requestId}] Navigated to ${mcpReq.url}`);
    broadcast({ requestId, event: 'navigate', url: mcpReq.url });
  } catch (err: any) {
    logger.error(`[${requestId}] Navigation failed`, { url: mcpReq.url, error: err.message });
    navigationLog = err.message;
  }

  // ── Execute steps ──────────────────────────────────────────────────────────
  const stepLogs = await executeSteps(page, mcpReq.steps, mcpReq.timeout, async (event: any) => {
    // If liveView is ON, attach a screenshot of the current state of the page to every WS event
    if (mcpReq.liveView && (event.event === 'step_start' || event.event === 'step_done')) {
      try {
        const frame = await page.screenshot({ type: 'jpeg', quality: 50 }); // speed > quality
        event.frame = frame.toString('base64');
      } catch { /* session closed */ }
    }
    broadcast({ requestId, ...event });
  });

  // ── Screenshot ─────────────────────────────────────────────────────────────
  let screenshotB64: string | undefined;
  if (mcpReq.screenshot) {
    try {
      const buf = await page.screenshot({ fullPage: true, type: 'png' });
      screenshotB64 = buf.toString('base64');
      logger.info(`[${requestId}] Screenshot captured (${buf.length} bytes)`);
    } catch (err: any) {
      logger.warn(`[${requestId}] Screenshot failed: ${err.message}`);
    }
  }

  // ── Video & Trace path ────────────────────────────────────────────────────────
  let videoPath: string | undefined;
  let tracePath: string | undefined;

  if (mcpReq.trace && context) {
    tracePath = `artifacts/traces/trace-${requestId}.zip`;
    try {
      await context.tracing.stop({ path: tracePath });
      logger.info(`[${requestId}] Trace saved to ${tracePath}`);
    } catch (err: any) {
      logger.warn(`[${requestId}] Trace stop failed: ${err.message}`);
    }
  }

  if (mcpReq.video) {
    try {
      const video = page.video();
      if (video) videoPath = await video.path();
    } catch { /* ignore */ }
  }

  // ── Cleanup ────────────────────────────────────────────────────────────────
  await page.close();
  if (ownBrowser) {
    await context.close();
    await browser.close();
  }

  // ── Determine overall status ───────────────────────────────────────────────
  const errorCount = stepLogs.filter((s) => s.status === 'error').length;
  const status =
    navigationLog || errorCount === stepLogs.length
      ? 'error'
      : errorCount > 0
      ? 'partial'
      : 'success';

  const durationMs = Date.now() - startTime;
  broadcast({ requestId, event: 'done', status, durationMs });

  return {
    requestId,
    status,
    action: mcpReq.action,
    durationMs,
    logs: stepLogs,
    artifacts: {
      screenshot: screenshotB64,
      video: videoPath,
      trace: tracePath,
    },
    error: navigationLog ?? undefined,
  };
}
