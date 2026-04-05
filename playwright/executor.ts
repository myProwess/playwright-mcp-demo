import { Page } from 'playwright';
import { Step, StepLog, StepType } from '../server/schemas';
import { logger } from '../server/logger';
import { healSelector } from './utils';

type BroadcastFn = (event: object) => void | Promise<void>;

/**
 * executeSteps — Core Playwright step executor.
 *
 * Iterates through each step in the MCP request, maps it to a Playwright action,
 * handles errors gracefully, and returns structured logs for each step.
 *
 * Copilot: Generate Playwright action dispatcher for all supported step types
 *
 * @param page       Playwright page instance
 * @param steps      Ordered list of automation steps
 * @param timeout    Default timeout in ms for each step
 * @param broadcast  Optional callback to push real-time events to WebSocket clients
 * @returns          Array of StepLog — one per step
 */
export async function executeSteps(
  page: Page,
  steps: Step[],
  timeout = 30_000,
  broadcast?: BroadcastFn
): Promise<StepLog[]> {
  const logs: StepLog[] = [];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const stepTimeout = step.timeout ?? timeout;
    const label = step.label ?? `${step.type}${step.selector ? ` [${step.selector}]` : ''}`;
    const t0 = Date.now();

    logger.info(`Step ${i + 1}/${steps.length}: ${label}`);
    await broadcast?.({ event: 'step_start', step: i + 1, type: step.type, label });

    try {
      await dispatchAction(page, step, stepTimeout);
      const durationMs = Date.now() - t0;
      const log: StepLog = { step: i + 1, type: step.type as StepType, label, status: 'ok', durationMs };
      logs.push(log);
      await broadcast?.({ event: 'step_done', ...log });
    } catch (err: any) {
      const durationMs = Date.now() - t0;
      logger.warn(`Step ${i + 1} failed: ${err.message}. Attempting selector healing...`);

      // ── Self-healing: try alternate selector strategies ─────────────────────
      if (step.selector) {
        const healed = healSelector(step.selector);
        let recovered = false;
        for (const alt of healed) {
          try {
            await dispatchAction(page, { ...step, selector: alt }, stepTimeout);
            recovered = true;
            logger.info(`Self-healing succeeded with selector: ${alt}`);
            break;
          } catch { /* try next */ }
        }

        if (recovered) {
          const durationMs = Date.now() - t0;
          const log: StepLog = { step: i + 1, type: step.type as StepType, label: `${label} (healed)`, status: 'ok', durationMs };
          logs.push(log);
          await broadcast?.({ event: 'step_done', ...log });
          continue;
        }
      }

      const log: StepLog = {
        step: i + 1,
        type: step.type as StepType,
        label,
        status: 'error',
        durationMs,
        error: err.message,
      };
      logs.push(log);
      await broadcast?.({ event: 'step_error', ...log });
    }
  }

  return logs;
}

/**
 * dispatchAction — Maps a Step to the correct Playwright API call.
 *
 * Copilot: Generate Playwright dispatch for click, fill, select, check, navigate,
 *          wait, evaluate, hover, press, screenshot, and scroll actions
 */
async function dispatchAction(page: Page, step: Step, timeout: number): Promise<void> {
  const opts = { timeout };

  switch (step.type) {
    case 'navigate':
      if (!step.url) throw new Error('navigate step requires a url');
      await page.goto(step.url, { timeout, waitUntil: 'domcontentloaded' });
      break;

    case 'click':
      if (!step.selector) throw new Error('click step requires a selector');
      await page.locator(step.selector).click(opts);
      break;

    case 'fill':
      if (!step.selector) throw new Error('fill step requires a selector');
      await page.locator(step.selector).fill(step.value ?? '', opts);
      break;

    case 'type':
      if (!step.selector) throw new Error('type step requires a selector');
      await page.locator(step.selector).pressSequentially(step.value ?? '', { delay: 50 });
      break;

    case 'clear':
      if (!step.selector) throw new Error('clear step requires a selector');
      await page.locator(step.selector).clear(opts);
      break;

    case 'select':
      if (!step.selector) throw new Error('select step requires a selector');
      await page.locator(step.selector).selectOption(step.value ?? '', opts);
      break;

    case 'check':
      if (!step.selector) throw new Error('check step requires a selector');
      await page.locator(step.selector).check(opts);
      break;

    case 'uncheck':
      if (!step.selector) throw new Error('uncheck step requires a selector');
      await page.locator(step.selector).uncheck(opts);
      break;

    case 'hover':
      if (!step.selector) throw new Error('hover step requires a selector');
      await page.locator(step.selector).hover(opts);
      break;

    case 'focus':
      if (!step.selector) throw new Error('focus step requires a selector');
      await page.locator(step.selector).focus(opts);
      break;

    case 'press':
      if (!step.selector) throw new Error('press step requires a selector');
      await page.locator(step.selector).press(step.key ?? 'Enter', opts);
      break;

    case 'wait':
      await page.waitForTimeout(step.timeout ?? 1000);
      break;

    case 'waitForSelector':
      if (!step.selector) throw new Error('waitForSelector requires a selector');
      await page.waitForSelector(step.selector, opts);
      break;

    case 'screenshot':
      await page.screenshot({
        path: step.value ?? `artifacts/screenshots/step-${Date.now()}.png`,
        fullPage: true,
      });
      break;

    case 'evaluate':
      if (!step.expression) throw new Error('evaluate step requires an expression');
      await page.evaluate(step.expression);
      break;

    case 'scrollTo':
      await page.evaluate(`window.scrollTo(${step.x ?? 0}, ${step.y ?? 0})`);
      break;

    default:
      throw new Error(`Unsupported step type: ${(step as Step).type}`);
  }
}
