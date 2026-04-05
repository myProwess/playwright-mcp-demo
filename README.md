# ⚡ Playwright MCP Server — AI Automation Bridge

> A production-ready **Model Context Protocol (MCP) Server** that lets AI agents like Claude, ChatGPT, and GitHub Copilot control a real web browser using simple JSON commands — no code required.

---

## 📖 Table of Contents

1. [What is This Project?](#what-is-this-project)
2. [How It Works (Concept)](#how-it-works-concept)
3. [Key Features](#key-features)
4. [Project Folder Structure](#project-folder-structure)
5. [Quick Start Guide](#quick-start-guide)
6. [API Reference](#api-reference)
7. [Demo Application Pages](#demo-application-pages)
8. [Step Types Reference](#step-types-reference)
9. [Self-Healing Selectors Explained](#self-healing-selectors-explained)
10. [Real-Time Live View & Tracing](#real-time-live-view--tracing)
11. [Comparative Study](#comparative-study)
12. [For Beginners: Learning Path](#for-beginners-learning-path)
13. [Usage Guide & Scenarios](#usage-guide--scenarios)

---

## 🤔 What is This Project?

Traditional browser automation requires a developer to write code like:
```typescript
await page.fill('#username', 'admin');
await page.click('#loginBtn');
```

This project flips that model — it creates a **server** that exposes browser automation as a REST API. This means **AI agents** can send browser commands as JSON, without any human writing code whatsoever.

You describe what you want in plain English to your AI:
> *"Login to the app at localhost:3000 with credentials admin/admin123 and take a screenshot."*

The AI agent generates the JSON steps and sends them to this MCP server, which executes them in a real browser.

---

## 🧠 How It Works (Concept)

```
┌─────────────────┐     Natural Language Prompt     ┌─────────────────┐
│   You / User    │ ──────────────────────────────► │   AI Agent      │
│                 │                                  │ (Claude/ChatGPT)│
└─────────────────┘                                  └────────┬────────┘
                                                              │
                                                    Generates JSON Steps
                                                              │
                                                              ▼
                                                    ┌─────────────────┐
                                                    │  MCP Server     │
                                                    │  (Port 4000)    │
                                                    │  POST /execute  │
                                                    └────────┬────────┘
                                                             │
                                                   Playwright executes
                                                             │
                                              ┌──────────────────────────┐
                                              │   Chromium Browser       │
                                              │  - Fills forms           │
                                              │  - Clicks buttons        │
                                              │  - Takes screenshots     │
                                              │  - Records traces        │
                                              └──────────────────────────┘
                                                             │
                                                    Returns JSON Result
                                                             │
                                                             ▼
                                                  ┌──────────────────┐
                                                  │  AI Agent gives  │
                                                  │  you a summary   │
                                                  └──────────────────┘
```

---

## ✨ Key Features

| Feature | Description |
|:---|:---|
| 🤖 **AI-Native REST API** | Any AI agent can call `POST /execute` with step JSON to automate browsers |
| 🛡️ **Self-Healing Selectors** | If a CSS selector fails, the server auto-tries aria-label, placeholder, text, data-testid |
| 📡 **Real-Time Live View** | JPEG frames are streamed via WebSocket to the dashboard as automation runs |
| 🧩 **Playwright Tracing** | Generates `.zip` trace files viewable in [trace.playwright.dev](https://trace.playwright.dev) |
| 🔋 **Stateful Sessions** | Managed sessions allow login state to persist across multiple AI requests |
| 🌐 **Clean URL Demo App** | Built-in playground with `/login`, `/signup`, `/dashboard` (no `.html` extensions) |
| 📹 **Video Recording** | Optional video capture of each automation execution |
| 🔌 **WebSocket Events** | Real-time step progress is broadcast via `ws://localhost:4000/ws` |

---

## 📂 Project Folder Structure

```
playwright-mcp-server/
│
├── server/                        # 🖥️  MCP Server (Express + WebSocket)
│   ├── index.ts                   # Entry point: starts HTTP + WS servers
│   ├── schemas.ts                 # Zod validation schemas for all requests
│   ├── logger.ts                  # Winston structured logger configuration
│   ├── session-store.ts           # In-memory browser session manager
│   ├── controllers/
│   │   └── mcp-controller.ts      # Core logic: launches browser, runs steps, returns result
│   └── routes/
│       ├── execute.ts             # POST /execute — main automation endpoint
│       ├── health.ts              # GET /health — server health check
│       └── sessions.ts            # GET /sessions — list active sessions
│
├── playwright/                    # 🎭  Playwright Automation Engine
│   ├── executor.ts                # Maps step types to Playwright actions, broadcasts events
│   └── utils.ts                  # Self-Healing selector fallback utility
│
├── demo-app/                      # 🌐  Built-in "Automation Playground"
│   ├── server.js                  # Lightweight static file server with Clean URL support
│   ├── index.html                 # Home page
│   ├── login.html                 # Login form (test positive + negative scenarios)
│   ├── signup.html                # Signup form (test registration flow)
│   ├── dashboard.html             # Dashboard with Quick MCP Tester + Live View panel
│   ├── app.js                     # Client-side WebSocket + analytics logic
│   └── styles.css                 # Full design system (dark theme, glassmorphism)
│
├── prompts/
│   └── ai-agent-prompts.md        # Ready-to-copy prompt templates for Claude, ChatGPT, Copilot
│
├── tests/
│   └── sample.spec.ts             # Full E2E test suite using @playwright/test
│
├── artifacts/                     # Auto-created output folder (gitignored)
│   ├── screenshots/               # PNG screenshots from executions
│   ├── videos/                    # Recorded .webm videos
│   └── traces/                    # Playwright .zip trace files
│
├── logs/                          # Server log files (auto-created, gitignored)
├── README.md                      # This file
├── usage_guide.md                 # Detailed real-world scenario guide
├── package.json                   # Scripts + dependencies
└── tsconfig.json                  # TypeScript configuration
```

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher
- npm v8 or higher

### Step 1 — Install
```bash
cd playwright-mcp-server
npm install
npx playwright install chromium
```

### Step 2 — Start Both Servers
Open **two** separate terminals:

**Terminal 1 — MCP Server:**
```bash
npm run dev
# ✅ MCP Server starts on http://localhost:4000
```

**Terminal 2 — Demo App:**
```bash
npm run demo
# ✅ Demo App starts on http://localhost:3000
```

### Step 3 — Verify Everything is Up
```bash
# Should return {"status":"ok"}
curl http://localhost:4000/health
```

### Step 4 — Open the Dashboard
Navigate to **[http://localhost:3000/dashboard](http://localhost:3000/dashboard)** and run your first automation!

---

## 📡 API Reference

### `GET /health`
Checks if the MCP server is running.
```json
{ "status": "ok", "uptime": 128, "sessions": 0 }
```

### `POST /execute`
The main automation endpoint.

**Request Body:**
```jsonc
{
  "action": "my_test",            // Label for this automation
  "url": "http://localhost:3000/login",  // Starting URL
  "screenshot": true,             // Capture final screenshot (default: false)
  "video": false,                 // Record a .webm video (default: false)
  "trace": true,                  // Generate a Playwright trace .zip (default: false)
  "liveView": true,               // Stream JPEG frames via WebSocket (default: false)
  "headed": false,                // Show browser window (default: false)
  "timeout": 30000,               // Step timeout in ms (max 120000)
  "steps": [                      // Array of automation steps
    { "type": "fill", "selector": "#username", "value": "admin", "label": "Enter username" },
    { "type": "fill", "selector": "#password", "value": "admin123", "label": "Enter password" },
    { "type": "click", "selector": "#loginBtn", "label": "Click login" }
  ]
}
```

**Response Body:**
```jsonc
{
  "requestId": "uuid-here",
  "status": "success",            // "success" | "partial" | "error"
  "durationMs": 3800,
  "logs": [
    { "step": 1, "type": "fill", "label": "Enter username", "status": "ok", "durationMs": 45 }
  ],
  "artifacts": {
    "screenshot": "base64-encoded-png-string",
    "video": "artifacts/videos/video.webm",
    "trace": "artifacts/traces/trace-uuid.zip"
  }
}
```

### `GET /sessions`
Lists all active browser sessions.

---

## 🌐 Demo Application Pages

| URL | Description |
|:---|:---|
| `http://localhost:3000` | Home / hero landing page |
| `http://localhost:3000/login` | Login form — test positive & negative scenarios |
| `http://localhost:3000/signup` | Signup form — test user registration flow |
| `http://localhost:3000/dashboard` | Main dashboard with the MCP Tester + Live View panel |

> **ℹ️ Clean URLs**: The demo server supports URLs without `.html` extensions. Both `/login` and `/login.html` work.

---

## 🔩 Step Types Reference

| Type | Description | Key Parameters |
|:---|:---|:---|
| `navigate` | Go to a URL | `url` |
| `click` | Click an element | `selector` |
| `fill` | Type into a field | `selector`, `value` |
| `type` | Slow character-by-character type | `selector`, `value` |
| `select` | Choose a dropdown option | `selector`, `value` |
| `check` | Check a checkbox | `selector` |
| `uncheck` | Uncheck a checkbox | `selector` |
| `hover` | Hover over an element | `selector` |
| `press` | Press a keyboard key | `key` (e.g., `"Enter"`) |
| `wait` | Pause for milliseconds | `duration` |
| `waitForSelector` | Wait until element appears | `selector` |
| `screenshot` | Take a screenshot | — |
| `evaluate` | Run JavaScript in the page | `expression` |

---

## 🛡️ Self-Healing Selectors Explained

> **Problem**: Websites evolve. A developer renames `#loginBtn` to `#signInBtn`. Normally, your automation breaks.

> **Solution**: This server automatically tries alternative strategies before failing.

**How it works step by step:**
1. The AI sends a step with `"selector": "#loginBtn"`.
2. Playwright tries `#loginBtn` — **fails** (element not found).
3. The `healSelector()` utility generates fallbacks:
   - `[aria-label="loginBtn"]`
   - `[placeholder="loginBtn"]`
   - `text=loginBtn`
   - `[data-testid="loginBtn"]`
   - `[role=button][name="loginBtn"]`
4. Each fallback is attempted in order.
5. The first one that succeeds **continues the automation** and logs `(healed)`.
6. The AI receives a successful result, even though the original selector was wrong.

---

## 📡 Real-Time Live View & Tracing

### Live View
When `"liveView": true` is set, every step broadcasts a JPEG screenshot to all connected WebSocket clients at `ws://localhost:4000/ws`.

The **Dashboard** listens for these events and renders each frame in the **"Live Stream" panel** in real-time with a blinking red 🔴 LIVE indicator.

### Playwright Tracing
When `"trace": true` is set:
1. Tracing starts automatically when the browser context opens.
2. Every click, screenshot, network request, and DOM snapshot is captured.
3. When execution finishes, a `.zip` file is saved to `artifacts/traces/`.
4. To inspect it: drag the `.zip` into **[trace.playwright.dev](https://trace.playwright.dev)**.

---

## ⚖️ Comparative Study

| Feature | Traditional Playwright Scripting | Playwright MCP Server |
|:---|:---|:---|
| **Who writes the code?** | Developer | 🤖 AI Agent (you just prompt) |
| **Maintenance burden** | High — breaks when selectors change | 🛡️ Low — Self-healing built-in |
| **Observability** | Static post-run logs | 📡 Real-time Live View stream |
| **Debugging** | Re-run + manual inspect | 🧩 Automatic `.zip` Trace |
| **Session management** | Manual cookie/context setup | 🔋 Built-in Session Store |
| **AI integration** | Complex custom bridge required | ✅ Native REST bridge |

---

## 🎓 For Beginners: Learning Path

New to browser automation or MCP? Follow this suggested learning order:

1. **Understand Playwright basics**: Visit [playwright.dev](https://playwright.dev) to learn about selectors, contexts, and pages.
2. **Read `playwright/executor.ts`**: This file maps JSON step types to actual Playwright calls. It's the heart of the engine.
3. **Read `server/schemas.ts`**: This defines the exact shape of every valid MCP request using Zod validation.
4. **Read `server/controllers/mcp-controller.ts`**: This ties everything together — it receives a request, starts Playwright, runs steps, and returns results.
5. **Explore `demo-app/dashboard.html`**: Look at how the WebSocket events from the server get displayed in the browser as a real-time live stream.
6. **Run your first test**: Open the Dashboard at `localhost:3000/dashboard` and click **"Run Automation"** with the default payload.
7. **Write a custom scenario**: Modify the JSON step array in the dashboard to automate the signup page.

---

## 📘 Documentation

To get the most out of this project with AI agents, refer to these dedicated guides:

| Guide | Purpose | Link |
| :--- | :--- | :--- |
| **🚀 AI Agent Prompts** | Master templates for Claude, ChatGPT, and Copilot | [**`ai-agent-prompts.md`**](./prompts/ai-agent-prompts.md) |
| **🤖 Copilot Integration** | Using GitHub Copilot as the "Brain" and MCP as the "Body" | [**`copilot_guide.md`**](./copilot_guide.md) |
| **📈 Usage scenarios** | Real-world use cases (E2E Testing, Data Extraction) | [**`usage_guide.md`**](./usage_guide.md) |

---

*Built with ❤️ using Node.js, TypeScript, Playwright, and Express.*
