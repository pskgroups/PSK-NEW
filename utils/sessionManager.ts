import { clearTokens, getTokens, isTokenExpired } from './storage';

/**
 * Session Manager - Handles automatic logout on session expiration
 */
class SessionManager {
  private logoutCallback: (() => void) | null = null;
  private sessionCheckInterval: NodeJS.Timeout | null = null;

  /**
   * Set the logout callback function
   */
  setLogoutCallback(callback: () => void) {
    this.logoutCallback = callback;
  }

  /**
   * Clear the logout callback
   */
  clearLogoutCallback() {
    this.logoutCallback = null;
  }

  /**
   * Check if session is expired and logout if needed
   */
  async checkSessionAndLogout(): Promise<boolean> {
    try {
      const tokens = await getTokens();

      if (!tokens) {
        // No tokens found, trigger logout
        await this.triggerLogout();
        return true;
      }

      // Check if token is expired
      if (isTokenExpired(tokens.expiresAt)) {
        console.warn('Session expired. Logging out...');
        await this.triggerLogout();
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error checking session:', error);
      await this.triggerLogout();
      return true;
    }
  }

  /**
   * Trigger logout - clears tokens and calls logout callback
   */
  async triggerLogout() {
    try {
      // Clear tokens
      await clearTokens();

      // Call logout callback if set
      if (this.logoutCallback) {
        this.logoutCallback();
      }
    } catch (error) {
      console.error('Error during logout:', error);
    }
  }

  /**
   * Start periodic session checking
   */
  startSessionCheck(intervalMs: number = 60000) {
    // Clear existing interval if any
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
    }

    // Check session periodically
    this.sessionCheckInterval = setInterval(() => {
      this.checkSessionAndLogout().catch(error => {
        console.error('Error in session check interval:', error);
      });
    }, intervalMs) as unknown as NodeJS.Timeout;
  }

  /**
   * Stop periodic session checking
   */
  stopSessionCheck() {
    if (this.sessionCheckInterval) {
      clearInterval(this.sessionCheckInterval);
      this.sessionCheckInterval = null;
    }
  }
}

// Export singleton instance
export const sessionManager = new SessionManager();