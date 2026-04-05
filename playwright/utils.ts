/**
 * Playwright Utilities — helper functions for selector generation,
 * step validation, screenshot utilities, and AI self-healing selectors.
 *
 * Copilot: Generate Playwright utilities for selector healing and step validation
 */

// ─── Selector Healing ──────────────────────────────────────────────────────────

/**
 * healSelector — Generate alternative selectors when the primary one fails.
 *
 * Strategy priority:
 * 1. Try as aria label
 * 2. Try as placeholder
 * 3. Try as text content
 * 4. Try as data-testid attribute
 * 5. Try as name attribute
 *
 * @param selector  The original (failing) selector
 * @returns         Array of alternative selectors to try
 */
export function healSelector(selector: string): string[] {
  const alternatives: string[] = [];

  // Extract the meaningful part (strip # or . prefix)
  const raw = selector.replace(/^[#.\[\]"']+/, '').replace(/["'\]]+$/, '');

  alternatives.push(`[aria-label="${raw}"]`);
  alternatives.push(`[placeholder="${raw}"]`);
  alternatives.push(`text=${raw}`);
  alternatives.push(`[data-testid="${raw}"]`);
  alternatives.push(`[name="${raw}"]`);
  alternatives.push(`role=button[name="${raw}"]`);
  alternatives.push(`input[type="submit"]`); // last-resort for buttons

  return alternatives;
}

// ─── Step Validation ───────────────────────────────────────────────────────────

/**
 * validateSelector — Checks if a CSS selector string looks syntactically valid.
 *
 * @param selector  Selector string to validate
 * @returns         true if the selector appears valid
 */
export function validateSelector(selector: string): boolean {
  if (!selector || selector.trim() === '') return false;
  // Playwright locator syntax: text=, role=, etc. — allow these through
  if (/^(text|role|placeholder|label|title|alt|testid)=/.test(selector)) return true;
  // In Node.js context (no DOM), just verify non-empty
  return selector.length > 0;
}

// ─── Logging Utilities ─────────────────────────────────────────────────────────

/**
 * formatDuration — Convert milliseconds to a human-readable duration string.
 *
 * @param ms  Duration in milliseconds
 * @returns   Formatted string (e.g. "1.23s" or "850ms")
 */
export function formatDuration(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`;
}

// ─── Intent-to-Action Mapping ──────────────────────────────────────────────────

type IntentAction = {
  action: string;
  url?: string;
  steps: Array<{ type: string; selector?: string; value?: string; label?: string }>;
};

/**
 * Prompt-to-MCP intent map — maps natural language high-level intents to
 * structured MCP commands. AI agent bridge layer entry point.
 *
 * Copilot: Generate intent-to-MCP action mappings for common web automation tasks
 */
export const intentMap: Record<string, IntentAction> = {
  login: {
    action: 'login',
    steps: [
      { type: 'fill', selector: '#username', label: 'Fill username' },
      { type: 'fill', selector: '#password', label: 'Fill password' },
      { type: 'click', selector: '#loginBtn', label: 'Click Login' },
      { type: 'waitForSelector', selector: '#dashboard', label: 'Wait for dashboard' },
    ],
  },
  logout: {
    action: 'logout',
    steps: [
      { type: 'click', selector: '#logoutBtn', label: 'Click Logout' },
    ],
  },
  submit_feedback: {
    action: 'submit_feedback',
    steps: [
      { type: 'fill', selector: '#feedbackText', label: 'Fill feedback' },
      { type: 'click', selector: '#submitFeedback', label: 'Submit feedback' },
    ],
  },
};

/**
 * resolveIntent — Maps a natural language description to an MCP command template.
 *
 * @param prompt  High-level instruction (e.g. "login to the app")
 * @returns       Matched IntentAction or null
 */
export function resolveIntent(prompt: string): IntentAction | null {
  const lower = prompt.toLowerCase();
  for (const [key, action] of Object.entries(intentMap)) {
    if (lower.includes(key.replace('_', ' ')) || lower.includes(key)) {
      return action;
    }
  }
  return null;
}

// ─── Screenshot Utilities ──────────────────────────────────────────────────────

/**
 * base64ToBuffer — Convert a base64 string back to a Buffer.
 * Useful for saving screenshots received from the API.
 *
 * @param b64  Base64 string
 * @returns    Node.js Buffer
 */
export function base64ToBuffer(b64: string): Buffer {
  return Buffer.from(b64, 'base64');
}

/**
 * bufferToBase64 — Convert a Buffer to a base64 string.
 *
 * @param buf  Node.js Buffer
 * @returns    Base64 string
 */
export function bufferToBase64(buf: Buffer): string {
  return buf.toString('base64');
}
