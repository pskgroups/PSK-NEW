// Offline Service - Handles data caching and synchronization
// React Native compatible version using AsyncStorage
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo, { NetInfoState } from "@react-native-community/netinfo";

interface CachedData {
  grns: any[];
  pos: any[];
  suppliers: any[];
  materials: any[];
  inspections: any[];
  lastSync: number;
}

interface PendingAction {
  id: string;
  type: 'create_grn' | 'approve_grn' | 'reject_grn' | 'update_inspection';
  data: any;
  timestamp: number;
  synced: boolean;
}

const STORAGE_KEYS = {
  CACHED_DATA: '@offline_cached_data_',
  PENDING_ACTIONS: '@offline_pending_actions',
  PHOTOS: '@offline_photos_',
  METADATA: '@offline_metadata',
};

class OfflineServiceClass {
  private isOnline: boolean = true;
  private syncInProgress: boolean = false;
  private listeners: Set<(isOnline: boolean) => void> = new Set();
  private unsubscribeNetInfo: (() => void) | null = null;

  constructor() {
    this.setupOnlineListener();
  }

  private setupOnlineListener(): void {
    this.unsubscribeNetInfo = NetInfo.addEventListener((state: NetInfoState) => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? true;

      if (wasOnline !== this.isOnline) {
        this.notifyListeners(this.isOnline);
        if (this.isOnline) {
          this.syncPendingActions();
        }
      }
    });
  }

  // Connection status
  getConnectionStatus(): boolean {
    return this.isOnline;
  }

  async checkConnection(): Promise<boolean> {
    const state = await NetInfo.fetch();
    this.isOnline = state.isConnected ?? true;
    return this.isOnline;
  }

  onConnectionChange(callback: (isOnline: boolean) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private notifyListeners(isOnline: boolean): void {
    this.listeners.forEach(listener => listener(isOnline));
  }

  // Cache data
  async cacheData(key: string, data: any): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_DATA + key, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to cache data:', error);
    }
  }

  async getCachedData(key: string): Promise<any> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_DATA + key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to get cached data:', error);
      return null;
    }
  }

  // Pending actions for offline operations
  async addPendingAction(action: Omit<PendingAction, 'id' | 'timestamp' | 'synced'>): Promise<string> {
    const pendingAction: PendingAction = {
      ...action,
      id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      synced: false,
    };

    try {
      const actions = await this.getPendingActionsFromStorage();
      actions.push(pendingAction);
      await AsyncStorage.setItem(STORAGE_KEYS.PENDING_ACTIONS, JSON.stringify(actions));
      return pendingAction.id;
    } catch (error) {
      console.error('Failed to add pending action:', error);
      throw error;
    }
  }

  private async getPendingActionsFromStorage(): Promise<PendingAction[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PENDING_ACTIONS);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Failed to get pending actions from storage:', error);
      return [];
    }
  }

  async getPendingActions(): Promise<PendingAction[]> {
    try {
      const allActions = await this.getPendingActionsFromStorage();
      return allActions.filter(action => !action.synced);
    } catch (error) {
      console.error('Error in getPendingActions:', error);
      return [];
    }
  }

  async markActionAsSynced(actionId: string): Promise<void> {
    try {
      const actions = await this.getPendingActionsFromStorage();
      const actionIndex = actions.findIndex(a => a.id === actionId);
      if (actionIndex !== -1) {
        actions[actionIndex].synced = true;
        await AsyncStorage.setItem(STORAGE_KEYS.PENDING_ACTIONS, JSON.stringify(actions));
      }
    } catch (error) {
      console.error('Failed to mark action as synced:', error);
    }
  }

  // Photo caching - Store as base64 string
  async cachePhoto(photoId: string, base64Data: string): Promise<void> {
    try {
      const photoData = {
        id: photoId,
        data: base64Data,
        timestamp: Date.now(),
      };
      await AsyncStorage.setItem(STORAGE_KEYS.PHOTOS + photoId, JSON.stringify(photoData));
    } catch (error) {
      console.error('Failed to cache photo:', error);
    }
  }

  async getCachedPhoto(photoId: string): Promise<string | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PHOTOS + photoId);
      if (data) {
        const photoData = JSON.parse(data);
        return photoData.data;
      }
      return null;
    } catch (error) {
      console.error('Failed to get cached photo:', error);
      return null;
    }
  }

  // Sync pending actions
  async syncPendingActions(): Promise<void> {
    if (this.syncInProgress || !this.isOnline) return;

    this.syncInProgress = true;
    try {
      const pendingActions = await this.getPendingActions();

      for (const action of pendingActions) {
        try {
          // Simulate API call - replace with actual API calls
          console.log('Syncing action:', action.type, action.data);
          await new Promise(resolve => setTimeout(resolve, 500));

          await this.markActionAsSynced(action.id);
        } catch (error) {
          console.error('Failed to sync action:', action.id, error);
        }
      }
    } finally {
      this.syncInProgress = false;
    }
  }

  // Get sync status
  async getSyncStatus(): Promise<{ pending: number; lastSync: number | null }> {
    const pendingActions = await this.getPendingActions();
    const metadata = await this.getCachedData('metadata');

    return {
      pending: pendingActions.length,
      lastSync: metadata?.lastSync || null,
    };
  }

  // Update last sync time
  async updateLastSync(): Promise<void> {
    const metadata = await this.getCachedData('metadata') || {};
    metadata.lastSync = Date.now();
    await this.cacheData('metadata', metadata);
  }

  // Cleanup
  destroy(): void {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
    }
    this.listeners.clear();
  }
}

export const OfflineService = new OfflineServiceClass();