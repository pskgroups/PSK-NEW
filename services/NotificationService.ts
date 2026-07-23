// Notification Service - Push notifications and in-app notifications
// React Native compatible version
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'delivery' | 'approval' | 'rejection' | 'variance' | 'alert' | 'info';
  timestamp: number;
  read: boolean;
  actionUrl?: string;
  data?: any;
}

const NOTIFICATIONS_STORAGE_KEY = '@notifications';

class NotificationServiceClass {
  private notifications: Notification[] = [];
  private listeners: Set<(notification: Notification) => void> = new Set();

  constructor() {
    this.initializeMockNotifications();
  }

  /**
   * Request push notification permission (React Native)
   */
  async requestPermission(): Promise<boolean> {
    // In a real app, use expo-notifications or react-native-push-notification
    // For now, we'll return true as a placeholder
    try {
      // Example with expo-notifications:
      // const { status } = await Notifications.requestPermissionsAsync();
      // return status === 'granted';
      return true;
    } catch (error) {
      console.log('Notification permission error:', error);
      return false;
    }
  }

  /**
   * Subscribe to push notifications
   */
  async subscribeToPush(): Promise<boolean> {
    try {
      // In production, implement with expo-notifications or similar
      // const token = await Notifications.getExpoPushTokenAsync();
      return true;
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error);
      return false;
    }
  }

  /**
   * Show local push notification (React Native)
   */
  async showPushNotification(notification: Notification): Promise<void> {
    try {
      // Example with expo-notifications:
      // await Notifications.scheduleNotificationAsync({
      //   content: {
      //     title: notification.title,
      //     body: notification.message,
      //     data: notification.data,
      //   },
      //   trigger: null,
      // });
      console.log('Push notification:', notification.title);
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  /**
   * Add notification
   */
  addNotification(notification: Omit<Notification, 'id' | 'timestamp' | 'read'>): string {
    const newNotification: Notification = {
      ...notification,
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      read: false,
    };

    this.notifications.unshift(newNotification);

    // Notify listeners
    this.notifyListeners(newNotification);

    // Show push notification
    this.showPushNotification(newNotification);

    // Persist notifications
    this.saveNotifications();

    return newNotification.id;
  }

  /**
   * Get all notifications
   */
  getNotifications(): Notification[] {
    return [...this.notifications];
  }

  /**
   * Get unread notifications
   */
  getUnreadNotifications(): Notification[] {
    return this.notifications.filter(n => !n.read);
  }

  /**
   * Get unread count
   */
  getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  /**
   * Mark notification as read
   */
  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.notifyListeners(notification);
      this.saveNotifications();
    }
  }

  /**
   * Mark all as read
   */
  markAllAsRead(): void {
    this.notifications.forEach(n => n.read = true);
    if (this.notifications[0]) {
      this.notifyListeners(this.notifications[0]);
    }
    this.saveNotifications();
  }

  /**
   * Delete notification
   */
  deleteNotification(notificationId: string): void {
    const index = this.notifications.findIndex(n => n.id === notificationId);
    if (index !== -1) {
      this.notifications.splice(index, 1);
      if (this.notifications[0]) {
        this.notifyListeners(this.notifications[0]);
      }
      this.saveNotifications();
    }
  }

  /**
   * Clear all notifications
   */
  clearAll(): void {
    this.notifications = [];
    this.notifyListeners({} as Notification);
    this.saveNotifications();
  }

  /**
   * Subscribe to notification events
   */
  onNotification(callback: (notification: Notification) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(notification: Notification): void {
    this.listeners.forEach(listener => listener(notification));
  }

  /**
   * Save notifications to AsyncStorage
   */
  private async saveNotifications(): Promise<void> {
    try {
      await AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(this.notifications));
    } catch (error) {
      console.error('Failed to save notifications:', error);
    }
  }

  /**
   * Load notifications from AsyncStorage
   */
  private async loadNotifications(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (stored) {
        this.notifications = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  }

  /**
   * Initialize mock notifications for demo
   */
  private initializeMockNotifications(): void {
    const mockNotifications: Omit<Notification, 'id' | 'timestamp' | 'read'>[] = [
      {
        title: 'New Delivery Arrived',
        message: 'Vehicle MH12AB1234 arrived with PO-2034 materials',
        type: 'delivery',
        data: { poNumber: 'PO-2034', vehicleNumber: 'MH12AB1234' }
      },
      {
        title: 'GRN Awaiting Approval',
        message: 'GRN-1023 submitted by Rajesh Kumar needs approval',
        type: 'approval',
        data: { grnNumber: 'GRN-1023' }
      },
      {
        title: 'Variance Detected',
        message: 'GRN-1021 has quantity variance of -15 MT',
        type: 'variance',
        data: { grnNumber: 'GRN-1021', variance: -15 }
      },
      {
        title: 'Quality Check Required',
        message: 'PO-2035 materials ready for inspection',
        type: 'alert',
        data: { poNumber: 'PO-2035' }
      },
    ];

    mockNotifications.forEach((notif, index) => {
      this.notifications.push({
        ...notif,
        id: `mock_${index}`,
        timestamp: Date.now() - (index * 3600000),
        read: index > 1,
      });
    });
  }

  /**
   * Simulate real-time notifications
   */
  simulateRealtimeNotifications(): void {
    // Simulate new notifications every 30 seconds
    setInterval(() => {
      const types: Array<'delivery' | 'approval' | 'rejection' | 'variance' | 'alert' | 'info'> =
        ['delivery', 'approval', 'variance', 'alert'];
      const randomType = types[Math.floor(Math.random() * types.length)];

      this.addNotification({
        title: `New ${randomType} notification`,
        message: `This is a simulated real-time notification`,
        type: randomType,
      });
    }, 30000);
  }
}

export const NotificationService = new NotificationServiceClass();
