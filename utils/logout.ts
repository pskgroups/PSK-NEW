import { syncScheduler } from '../services/sqlitedb/SyncScheduler';
import { sessionManager } from './sessionManager';
import { clearTokens } from './storage';

/**
 * Performs full app logout: clear tokens, stop sync scheduler, stop session check.
 * Call this before redirecting to login (e.g. before router.replace('/') or parent state update).
 */
export async function doAppLogout(): Promise<void> {
  await clearTokens();
  syncScheduler.stop();
  sessionManager.stopSessionCheck();
}
