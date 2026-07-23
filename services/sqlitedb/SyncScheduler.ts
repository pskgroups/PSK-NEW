import { syncService } from './SyncService';

/**
 * Event listener type for sync completion
 */
type SyncEventListener = () => void;

/**
 * Background Sync Scheduler
 * 
 * Manages periodic background synchronization of data.
 * Runs sync every 10 minutes while the app is active.
 * Emits events when sync completes to notify UI components.
 */
class SyncScheduler {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private isRunning: boolean = false;
  private syncInterval: number = 10 * 60 * 1000; // 10 minutes in milliseconds
  private deviceId: string | undefined;
  private listeners: Set<SyncEventListener> = new Set();
  private isSyncing: boolean = false; // Track if a sync is currently in progress

  /**
   * Start the background sync scheduler
   * @param deviceId - Optional device ID to use for sync. If not provided, SyncService will use its default.
   * @param intervalMinutes - Optional interval in minutes (default: 10)
   * @param skipInitialSync - If true, skip the immediate sync and wait for the first interval (default: false)
   */
  start(deviceId?: string, intervalMinutes: number = 10, skipInitialSync: boolean = false): void {
    if (this.isRunning) {
      console.log('⚠️ Sync scheduler is already running');
      return;
    }

    this.deviceId = deviceId;
    this.syncInterval = intervalMinutes * 60 * 1000;

    console.log(`🔄 Starting background sync scheduler (interval: ${intervalMinutes} minutes)`);

    // Perform initial sync immediately only if not skipped
    if (!skipInitialSync) {
      this.performSync();
    } else {
      console.log('⏭️ Skipping initial sync, will wait for interval');
    }

    // Set up interval for periodic sync
    this.intervalId = setInterval(() => {
      this.performSync();
    }, this.syncInterval);

    this.isRunning = true;
  }

  /**
   * Stop the background sync scheduler
   */
  stop(): void {
    if (!this.isRunning) {
      console.log('⚠️ Sync scheduler is not running');
      return;
    }

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.isRunning = false;
    this.isSyncing = false; // Reset sync flag when stopping
    console.log('🛑 Background sync scheduler stopped');
  }

  /**
   * Perform a manual sync (can be called independently)
   */
  async performSync(): Promise<void> {
    // Prevent multiple syncs from running simultaneously
    if (this.isSyncing) {
      console.log('⚠️ Sync already in progress, skipping...');
      return;
    }

    this.isSyncing = true;
    try {
      console.log('🔄 Starting background sync...');
      const startTime = Date.now();
      await syncService.sync(this.deviceId);
      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`✅ Background sync completed successfully in ${duration}s`);
      
      // Notify all listeners that sync completed
      this.notifyListeners();
    } catch (error) {
      console.error('❌ Background sync failed:', error);
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Subscribe to sync completion events
   * @param listener - Callback function to be called when sync completes
   * @returns Unsubscribe function
   */
  onSyncComplete(listener: SyncEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Notify all listeners that sync has completed
   */
  private notifyListeners(): void {
    // Use setTimeout to ensure notifications happen asynchronously
    // This prevents blocking the UI thread
    setTimeout(() => {
      this.listeners.forEach(listener => {
        try {
          listener();
        } catch (error) {
          console.error('Error in sync listener:', error);
        }
      });
    }, 0);
  }

  /**
   * Check if the scheduler is currently running
   */
  getStatus(): boolean {
    return this.isRunning;
  }

  /**
   * Update the sync interval without restarting
   * @param intervalMinutes - New interval in minutes
   */
  updateInterval(intervalMinutes: number): void {
    if (!this.isRunning) {
      console.log('⚠️ Cannot update interval: scheduler is not running');
      return;
    }

    const wasRunning = this.isRunning;
    this.stop();
    this.syncInterval = intervalMinutes * 60 * 1000;
    
    if (wasRunning) {
      // Skip initial sync when updating interval since we're just changing timing
      this.start(this.deviceId, intervalMinutes, true);
    }
  }
}

// Export singleton instance
export const syncScheduler = new SyncScheduler();

