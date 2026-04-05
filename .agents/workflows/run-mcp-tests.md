---
description: How to verify and test the Playwright MCP Server end-to-end
---

### 🚀 E2E Verification Workflow

This workflow is used to confirm that both the **MCP Server** and the **Demo App** are healthy and communicating.

// turbo
1. Install all system dependencies (if not already installed).
```powershell
npm install
npx playwright install --with-deps
```

2. Start the Demo Application in the background.
```powershell
npm run demo
```

3. Start the MCP Automation Server in the background.
```powershell
npm run dev
```

4. Verify the Health endpoint.
```powershell
curl http://localhost:4000/health
```

5. Run the Playwright test suite to confirm the E2E flow.
```powershell
npx playwright test
```

### 💡 Expected Outcomes:
-   **Demo App** should be listening on `http://localhost:3000`.
-   **MCP Server** should be listening on `http://localhost:4000`.
-   **Tests** should all pass (11+ tests) across Chrome/Chromium.
-   **Artifacts** (screenshots/traces) should generate in the `artifacts/` folder.
