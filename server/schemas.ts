import { z } from 'zod';

// ─── Individual step schema ────────────────────────────────────────────────────

/** Supported Playwright step types */
export const StepTypeSchema = z.enum([
  'navigate',
  'click',
  'fill',
  'select',
  'check',
  'uncheck',
  'hover',
  'press',
  'wait',
  'waitForSelector',
  'screenshot',
  'evaluate',
  'scrollTo',
  'focus',
  'clear',
  'type',
]);

export type StepType = z.infer<typeof StepTypeSchema>;

export const StepSchema = z.object({
  /** The type of Playwright action to perform */
  type: StepTypeSchema,
  /** CSS selector or Playwright locator (e.g. "#username", "text=Login") */
  selector: z.string().optional(),
  /** Value to fill, type, or select */
  value: z.string().optional(),
  /** Key to press (e.g. "Enter", "Tab") */
  key: z.string().optional(),
  /** URL to navigate to (for 'navigate' steps) */
  url: z.string().url().optional(),
  /** Timeout override in milliseconds */
  timeout: z.number().int().positive().max(60_000).optional(),
  /** JavaScript expression to evaluate in page context */
  expression: z.string().optional(),
  /** Pixel coordinates for scrollTo */
  x: z.number().optional(),
  y: z.number().optional(),
  /** Human-readable label for logs */
  label: z.string().optional(),
});

export type Step = z.infer<typeof StepSchema>;

// ─── Top-level MCP request schema ─────────────────────────────────────────────

export const MCPRequestSchema = z.object({
  /** Descriptive action label (e.g. "login", "submit_form") */
  action: z.string().min(1).max(100),
  /** Initial URL to open before executing steps */
  url: z.string().url(),
  /** Ordered list of automation steps */
  steps: z.array(StepSchema).min(1).max(100),
  /** Use headed browser (visible window) — default false */
  headed: z.boolean().optional().default(false),
  /** Capture a final screenshot — default true */
  screenshot: z.boolean().optional().default(true),
  /** Record a video of the session */
  video: z.boolean().optional().default(false),
  /** Global step timeout in ms */
  timeout: z.number().int().positive().max(120_000).optional().default(30_000),
  /** Re-use an existing browser session */
  sessionId: z.string().uuid().optional(),
  /** Enable Playwright Tracing (generates .zip file) */
  trace: z.boolean().optional().default(false),
  /** Stream real-time screenshots after every step via WebSocket */
  liveView: z.boolean().optional().default(false),
});

export type MCPRequest = z.infer<typeof MCPRequestSchema>;

// ─── MCP response schema ───────────────────────────────────────────────────────

export interface StepLog {
  step: number;
  type: StepType;
  label?: string;
  status: 'ok' | 'error' | 'skipped';
  durationMs: number;
  error?: string;
}

export interface MCPResponse {
  requestId: string;
  status: 'success' | 'partial' | 'error';
  action: string;
  durationMs: number;
  logs: StepLog[];
  artifacts: {
    screenshot?: string; // base64-encoded PNG
    video?: string;      // file path
    trace?: string;      // file path to .zip
  };
  error?: string;
}
