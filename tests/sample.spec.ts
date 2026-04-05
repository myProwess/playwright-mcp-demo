import { test, expect } from '@playwright/test';

/**
 * Sample E2E test suite for the Playwright MCP Demo Application.
 *
 * Copilot: Generate Playwright test for login, dashboard navigation, and form submission
 *
 * Prerequisites:
 *   1. npm run demo   → starts demo app on http://localhost:3000
 *   2. npm run dev    → starts MCP server on http://localhost:4000
 */

const BASE_URL = 'http://localhost:3000';
const MCP_URL = 'http://localhost:4000';

// ─── MCP Server health check ───────────────────────────────────────────────────
test('MCP Server health endpoint returns ok', async ({ request }) => {
  const resp = await request.get(`${MCP_URL}/health`);
  expect(resp.ok()).toBeTruthy();
  const body = await resp.json();
  expect(body.status).toBe('ok');
});

// ─── Demo App: Login flow ─────────────────────────────────────────────────────
test.describe('Login page', () => {
  test('renders login form', async ({ page }) => {
    await page.goto(`${BASE_URL}/login.html`);
    await expect(page.locator('#username')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();
    await expect(page.locator('#loginBtn')).toBeVisible();
  });

  test('shows error on invalid credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/login.html`);
    await page.fill('#username', 'wrong');
    await page.fill('#password', 'wrong');
    await page.click('#loginBtn');
    await expect(page.locator('#alert-box')).toContainText('Invalid');
  });

  test('redirects to dashboard on valid credentials', async ({ page }) => {
    await page.goto(`${BASE_URL}/login.html`);
    await page.fill('#username', 'admin');
    await page.fill('#password', 'admin123');
    await page.click('#loginBtn');
    await page.waitForURL(`${BASE_URL}/dashboard.html`);
    await expect(page).toHaveURL(`${BASE_URL}/dashboard.html`);
  });
});

// ─── Demo App: Dashboard ───────────────────────────────────────────────────────
test.describe('Dashboard page', () => {
  test.beforeEach(async ({ page }) => {
    // Inject session so auth guard passes
    await page.goto(`${BASE_URL}/login.html`);
    await page.evaluate(() => sessionStorage.setItem('mcp_user', 'admin'));
    await page.goto(`${BASE_URL}/dashboard.html`);
  });

  test('displays stats cards', async ({ page }) => {
    await expect(page.locator('#stat-executions')).toBeVisible();
    await expect(page.locator('#stat-success')).toBeVisible();
    await expect(page.locator('#stat-sessions')).toBeVisible();
  });

  test('quick MCP tester form is visible', async ({ page }) => {
    await expect(page.locator('#automation-tester')).toBeVisible();
    await expect(page.locator('#runAutomation')).toBeVisible();
    await expect(page.locator('#testSteps')).toBeVisible();
  });

  test('feedback form submits successfully', async ({ page }) => {
    await page.fill('#feedbackName', 'Test User');
    await page.fill('#feedbackEmail', 'test@example.com');
    await page.selectOption('#feedbackRating', '5');
    await page.fill('#feedbackText', 'Great automation tool!');
    await page.click('#submitFeedback');
    await expect(page.locator('#feedbackResult')).toContainText('Thanks');
  });
});

// ─── MCP API: POST /execute ───────────────────────────────────────────────────
test.describe('MCP /execute API', () => {
  test('validates malformed request', async ({ request }) => {
    const resp = await request.post(`${MCP_URL}/execute`, {
      data: { action: '', url: 'not-a-url', steps: [] },
    });
    expect(resp.status()).toBe(400);
    const body = await resp.json();
    expect(body.status).toBe('error');
  });

  test('executes a navigation-only automation', async ({ request }) => {
    const resp = await request.post(`${MCP_URL}/execute`, {
      data: {
        action: 'navigate_test',
        url: `${BASE_URL}/index.html`,
        steps: [
          { type: 'wait', timeout: 500, label: 'brief pause' },
        ],
        screenshot: true,
        headed: false,
      },
    });
    expect(resp.ok()).toBeTruthy();
    const body = await resp.json();
    expect(['success', 'partial']).toContain(body.status);
    expect(body.logs).toHaveLength(1);
    expect(body.artifacts.screenshot).toBeTruthy();
  });

  test('full login automation via MCP', async ({ request }) => {
    const resp = await request.post(`${MCP_URL}/execute`, {
      data: {
        action: 'login',
        url: `${BASE_URL}/login.html`,
        steps: [
          { type: 'fill', selector: '#username', value: 'admin', label: 'Fill username' },
          { type: 'fill', selector: '#password', value: 'admin123', label: 'Fill password' },
          { type: 'click', selector: '#loginBtn', label: 'Click login button' },
          { type: 'wait', timeout: 1500, label: 'Wait for redirect' },
        ],
        screenshot: true,
        headed: false,
      },
    });

    const body = await resp.json();
    console.log('Login automation result:', JSON.stringify(body.logs, null, 2));
    expect(['success', 'partial']).toContain(body.status);
    expect(body.durationMs).toBeGreaterThan(0);
  });
});

// ─── Session management API ───────────────────────────────────────────────────
test('GET /sessions returns session list', async ({ request }) => {
  const resp = await request.get(`${MCP_URL}/sessions`);
  expect(resp.ok()).toBeTruthy();
  const body = await resp.json();
  expect(Array.isArray(body.sessions)).toBeTruthy();
});
