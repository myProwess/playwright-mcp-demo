/**
 * app.js — Demo App Shared Utilities
 * WebSocket real-time event listener + micro-animations
 */

(function () {
  'use strict';

  const WS_URL = 'ws://localhost:4000/ws';
  let ws = null;
  let reconnectTimer = null;

  /** Connect to MCP WebSocket for real-time automation events */
  function connectWS() {
    try {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        console.info('[MCP WS] Connected');
      };

      ws.onmessage = (evt) => {
        try {
          const data = JSON.parse(evt.data);
          handleWSEvent(data);
        } catch { /* ignore parse errors */ }
      };

      ws.onclose = () => {
        console.warn('[MCP WS] Disconnected — retrying in 5s');
        reconnectTimer = setTimeout(connectWS, 5000);
      };

      ws.onerror = () => {
        ws.close();
      };
    } catch { /* WS not available (e.g. file:// origin) */ }
  }

  /**
   * handleWSEvent — React to real-time MCP server events.
   * Dispatches a custom DOM event so individual pages can subscribe.
   */
  function handleWSEvent(data) {
    const event = new CustomEvent('mcp:event', { detail: data, bubbles: true });
    document.dispatchEvent(event);

    // Update server status indicator if it exists
    const dot = document.getElementById('serverStatus');
    const txt = document.getElementById('serverStatusText');
    if (dot && data.event === 'done') {
      dot.style.background = '#22c55e';
      if (txt) txt.textContent = 'Server Online';
    }
  }

  // ─── Card entrance animations ───────────────────────────────────────────
  function animateOnScroll() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('.feature-card, .stat-card, .card').forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
      el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      observer.observe(el);
    });
  }

  // ─── Init ─────────────────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    connectWS();
    animateOnScroll();
  });
})();
