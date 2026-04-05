# 🤖 AI Agent Prompt Templates — Playwright MCP Server

This file contains ready-to-use prompt templates for AI agents (Claude, ChatGPT, GitHub Copilot) to trigger browser automation via the Playwright MCP Server.

---

## 📌 Format

Every prompt should describe:
1. **What** the agent should do
2. **Where** (URL or page)
3. **With what** (credentials, data, selectors)

The MCP server will translate these into structured Playwright steps automatically.

---

## 🔐 Authentication Prompts

### Prompt 1 — Basic Login
```
Login to the demo app at http://localhost:3000/login.html using username 'admin' and password 'admin123'.
Take a screenshot after logging in.
```

**Mapped MCP Request:**
```json
{
  "action": "login",
  "url": "http://localhost:3000/login.html",
  "steps": [
    { "type": "fill", "selector": "#username", "value": "admin", "label": "Fill username" },
    { "type": "fill", "selector": "#password", "value": "admin123", "label": "Fill password" },
    { "type": "click", "selector": "#loginBtn", "label": "Click Login" }
  ],
  "screenshot": true
}
```

---

### Prompt 2 — Login with Validation Check
```
Navigate to the login page, fill in credentials (admin / admin123), click login, 
then verify the dashboard heading is visible. Return a screenshot.
```

---

### Prompt 3 — Invalid Login Test (Negative Testing)
```
Try logging in with wrong credentials (hacker / wrongpass) and confirm the error 
message appears. The automation should capture a screenshot of the error.
```

### Prompt 4 — Full Signup Process
```
Navigate to /signup and create an account for 'Agent X' with email 'agentX@mcp.com' 
and any password. Verify the success message and then redirect back to login.
```

---

## 📊 Dashboard & Interaction Prompts

### Prompt 4 — Navigate and Capture Dashboard
```
After logging in as admin, navigate to http://localhost:3000/dashboard.html 
and capture a full-page screenshot.
```

### Prompt 5 — Submit Feedback Form
```
Navigate to dashboard and submit the feedback form with:
- Name: "AI Agent"
- Email: "agent@example.com"  
- Rating: 5 stars
- Message: "Automated by Playwright MCP Server"
```

**Mapped MCP Request:**
```json
{
  "action": "submit_feedback",
  "url": "http://localhost:3000/dashboard.html",
  "steps": [
    { "type": "fill", "selector": "#feedbackName", "value": "AI Agent", "label": "Fill name" },
    { "type": "fill", "selector": "#feedbackEmail", "value": "agent@example.com", "label": "Fill email" },
    { "type": "select", "selector": "#feedbackRating", "value": "5", "label": "Select rating" },
    { "type": "fill", "selector": "#feedbackText", "value": "Automated by Playwright MCP Server", "label": "Fill message" },
    { "type": "click", "selector": "#submitFeedback", "label": "Submit form" }
  ],
  "screenshot": true
}
```

---

## 🧪 Testing Prompts

### Prompt 6 — Full E2E Flow
```
Complete the full user journey:
1. Open http://localhost:3000/login.html
2. Login as admin with password admin123
3. Wait for redirect to dashboard
4. Verify the stats section is visible
5. Fill and submit the feedback form
6. Take a final screenshot
```

### Prompt 7 — Retry Validation
```
Run the login automation 3 times, each time with different credentials:
- Run 1: admin / admin123 (should succeed)
- Run 2: user / user123 (should succeed)
- Run 3: bad / wrong (should fail gracefully)
Report results for each run.
```

---

## 🔌 Session Persistence Prompts

### Prompt 8 — Stateful Session
```
Create a new browser session, login as admin, and keep the session open 
(use sessionId: "my-session-001"). Then in a second request, navigate to the 
dashboard within the same session to verify authentication is preserved.
```

**First Request:**
```json
{
  "action": "login",
  "url": "http://localhost:3000/login.html",
  "sessionId": "my-session-001",
  "steps": [
    { "type": "fill", "selector": "#username", "value": "admin" },
    { "type": "fill", "selector": "#password", "value": "admin123" },
    { "type": "click", "selector": "#loginBtn" }
  ]
}
```

**Second Request (reuses session):**
```json
{
  "action": "check_dashboard",
  "url": "http://localhost:3000/dashboard.html",
  "sessionId": "my-session-001",
  "steps": [
    { "type": "waitForSelector", "selector": "#dashboard", "label": "Confirm dashboard visible" }
  ],
  "screenshot": true
}
```

---

## ⚡ Advanced Prompts

### Prompt 9 — JavaScript Evaluation
```
Open the demo app and run a JavaScript snippet to extract all input field 
IDs from the login page, then return them.
```

```json
{
  "action": "extract_selectors",
  "url": "http://localhost:3000/login.html",
  "steps": [
    {
      "type": "evaluate",
      "expression": "JSON.stringify([...document.querySelectorAll('input')].map(i => i.id))",
      "label": "Extract input IDs"
    }
  ]
}
```

### Prompt 10 — Video Recording
```
Record a video of the full login flow starting at http://localhost:3000/login.html.
Use headed mode so the browser is visible. Login as admin/admin123.
```

```json
{
  "action": "recorded_login",
  "url": "http://localhost:3000/login.html",
  "headed": true,
  "video": true,
  "screenshot": true,
  "steps": [
    { "type": "fill", "selector": "#username", "value": "admin" },
    { "type": "fill", "selector": "#password", "value": "admin123" },
    { "type": "click", "selector": "#loginBtn" }
  ]
}
```

---

## 🛠 GitHub Copilot Prompts

Use these as inline comments in your TypeScript files to trigger Copilot:

```ts
// Copilot: Generate Playwright function to fill a form given field/value pairs
// Copilot: Generate an MCP request for logging into any website
// Copilot: Generate a Zod schema for validating MCP step types
// Copilot: Generate a retry wrapper for Playwright .click() with exponential backoff
// Copilot: Generate a function to extract all links from a Playwright page
// Copilot: Generate Playwright keyword-driven test for login, fill, submit patterns
```

---

## 📚 Intent-to-Action Reference

| Natural Language Intent | MCP Action | Steps |
|---|---|---|
| "Login to the app" | `login` | fill username, fill password, click login |
| "Submit the form" | `submit_feedback` | fill fields, click submit |
| "Take a screenshot" | `screenshot` | screenshot step |
| "Navigate to a page" | `navigate` | navigate step |
| "Wait for element" | `wait_for` | waitForSelector step |
| "Evaluate JS" | `evaluate` | evaluate step |
| "Logout" | `logout` | click logout button |
