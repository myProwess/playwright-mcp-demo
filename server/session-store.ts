import { Browser, BrowserContext } from 'playwright';
import { logger } from './logger';

interface Session {
  browser: Browser;
  context: BrowserContext;
  createdAt: Date;
  lastUsedAt: Date;
}

/**
 * In-memory browser session store.
 * Allows AI agents to maintain stateful sessions across multiple requests
 * (e.g. stay logged in between automation calls).
 */
class SessionStore {
  private sessions = new Map<string, Session>();

  /** Register a new session */
  set(id: string, browser: Browser, context: BrowserContext): void {
    this.sessions.set(id, {
      browser,
      context,
      createdAt: new Date(),
      lastUsedAt: new Date(),
    });
    logger.info(`Session created: ${id}`);
  }

  /** Retrieve an existing session */
  get(id: string): Session | undefined {
    const session = this.sessions.get(id);
    if (session) {
      session.lastUsedAt = new Date();
    }
    return session;
  }

  /** Check if a session exists */
  has(id: string): boolean {
    return this.sessions.has(id);
  }

  /** List all active session IDs with metadata */
  list(): Array<{ id: string; createdAt: Date; lastUsedAt: Date }> {
    return Array.from(this.sessions.entries()).map(([id, s]) => ({
      id,
      createdAt: s.createdAt,
      lastUsedAt: s.lastUsedAt,
    }));
  }

  /** Close and remove a session */
  async close(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      try {
        await session.context.close();
        await session.browser.close();
      } catch (err) {
        logger.warn(`Error closing session ${id}`, { err });
      }
      this.sessions.delete(id);
      logger.info(`Session closed: ${id}`);
    }
  }

  /** Close all sessions (called on graceful shutdown) */
  async closeAll(): Promise<void> {
    logger.info(`Closing ${this.sessions.size} active sessions`);
    for (const id of this.sessions.keys()) {
      await this.close(id);
    }
  }
}

export const sessionStore = new SessionStore();
