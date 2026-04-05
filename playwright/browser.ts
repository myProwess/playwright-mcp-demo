import { chromium, Browser, BrowserContext } from 'playwright';
import { logger } from '../server/logger';

export interface BrowserOptions {
  headed?: boolean;
  slowMo?: number;
  timeout?: number;
  viewport?: { width: number; height: number };
  video?: boolean;
  videoDir?: string;
}

/**
 * launchBrowser — Factory for launching a configured Playwright browser.
 *
 * Copilot: Generate Playwright browser launcher with configurable headed/headless modes
 *
 * @param options  Browser launch options
 * @returns        { browser, context } tuple
 */
export async function launchBrowser(options: BrowserOptions = {}): Promise<{
  browser: Browser;
  context: BrowserContext;
}> {
  const {
    headed = false,
    slowMo = 0,
    timeout = 30_000,
    viewport = { width: 1280, height: 720 },
    video = false,
    videoDir = 'artifacts/videos',
  } = options;

  logger.info('Launching Chromium', { headed, slowMo, viewport });

  const browser = await chromium.launch({
    headless: !headed,
    slowMo,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });

  const context = await browser.newContext({
    viewport,
    ignoreHTTPSErrors: true,
    recordVideo: video ? { dir: videoDir, size: viewport } : undefined,
  });

  context.setDefaultTimeout(timeout);
  context.setDefaultNavigationTimeout(timeout);

  return { browser, context };
}

/**
 * closeBrowser — Safely closes a browser context and browser instance.
 *
 * @param browser  Playwright browser to close
 * @param context  Playwright context to close
 */
export async function closeBrowser(browser: Browser, context: BrowserContext): Promise<void> {
  try {
    await context.close();
    await browser.close();
    logger.info('Browser closed');
  } catch (err: any) {
    logger.warn('Error during browser close', { message: err.message });
  }
}
