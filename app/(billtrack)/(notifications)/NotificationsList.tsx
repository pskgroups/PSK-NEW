
import ClockIcon from '@/components/svg/ClockIcon';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, FlatList, InteractionManager, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AlertTriangleIcon from '../../../components/svg/AlertTriangleIcon';
import ArrowLeftIcon from '../../../components/svg/ArrowLeftIcon';
import BellIcon from '../../../components/svg/BellIcon';
import CheckCheckIcon from '../../../components/svg/CheckCheckIcon';
import FileTextIcon from '../../../components/svg/FileTextIcon';
import ListTodoIcon from '../../../components/svg/ListTodoIcon';
import SearchIcon from '../../../components/svg/SearchIcon';
import Trash2Icon from '../../../components/svg/Trash2Icon';
import { BottomToast, BottomToastType } from '../../../components/ui/bottom-toast';
import { Card } from '../../../components/ui/card';
import { ConfirmationModal } from '../../../components/ui/confirmation-modal';
import { deleteNotificationAPI, markAsReadNotificationAPI } from '../../../services/api/postAPI';
import { selectByKey } from '../../../services/sqlitedb/db';
import { Notification } from '../../../types';
import { formatDate } from '../../../utils/date';
import { useRouter } from 'expo-router';
import { getRouteFromData } from '@/utils/notificationRoutes';

export default function NotificationsList() {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  const [filter, setFilter] = useState<
    'all' | 'unread' | 'task' | 'adhoc' | 'escalation' | 'expense' | 'budget'
  >('unread');
  const [isLoading, setIsLoading] = useState(false);
  const filterScrollViewRef = useRef<ScrollView>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showMarkAllModal, setShowMarkAllModal] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<BottomToastType | null>(null);

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true; // prevent default behavior
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => backHandler.remove();
  }, []);

  // Get user data from context
  const { user } = useUserContext();

  const normalizeNotification = (notification: Notification) => {
    // ✅ support both TABLENAME and tablename
    const tableName = String(
      notification.TABLENAME ||
      notification.tablename ||
      ''
    )
      .toLowerCase()
      .trim();

    const rawType = String(notification.type || '')
      .toLowerCase()
      .trim();

    let normalizedType:
      | 'task'
      | 'adhoc'
      | 'expense'
      | 'budget'
      | 'escalation' = 'task';

    // Expense
    if (
      ['expense detail', 'expense'].includes(tableName)
    ) {
      normalizedType = 'expense';
    }

    // Budget
    else if (
      [
        'site expense budget request',
        'budget approval',
        'budget request',
        'dpappdetail',
      ].includes(tableName)
    ) {
      normalizedType = 'budget';
    }

    // Leave
    // else if (
    //   rawType === 'leave' ||
    //   tableName.includes('leave')
    // ) {
    //   normalizedType = 'leave';
    // }

    // Bill
    else if (
      rawType === 'adhoc'
    ) {
      normalizedType = 'adhoc';
    }

    // Escalation
    else if (
      rawType === 'escalation'
    ) {
      normalizedType = 'escalation';
    }

    // Task 
    else if (
      rawType === 'task' ||
      tableName.includes('task')
    ) {
      normalizedType = 'task';
    }
   
    return {
      ...notification,
      originalType: rawType,
      type: normalizedType,
      isRead: String(notification.isRead || '')
        .toLowerCase()
        .trim(),
    };
  };

  const thirtyDaysAgoDate = new Date();
  thirtyDaysAgoDate.setDate(thirtyDaysAgoDate.getDate() - 30);
  thirtyDaysAgoDate.setHours(0, 0, 0, 0);

  const notifications = ((((
    selectByKey('select_mobile_notification', [
      user?.rolename,
      user?.rolename,
      user?.mailid,
      user?.mailid,
    ]) || []
  ) as Notification[])
    .map(normalizeNotification))
    .filter((n) => {
      const isRead = n.isRead === 'true';
      const createdDate = new Date(n.createdOn);
      createdDate.setHours(0, 0, 0, 0);
      return !(isRead && createdDate < thirtyDaysAgoDate);
    })
    .sort((a, b) => {
      return (
        new Date(b.createdOn).getTime() -
        new Date(a.createdOn).getTime()
      );
    }));

  // console.log('Notification data', notifications);
    

  // Calculate unread count
  const unreadCount = notifications.filter(
    n => n.isRead !== 'true'
  ).length;

  const taskcount = notifications.filter(n => n.title === 'task').length;
  const adhoccount = notifications.filter(n => n.title === 'adhoc task').length;
  const expensecount = notifications.filter(n => n.title === 'expense').length;
  const budgetcount = notifications.filter(n => n.title === 'budget request').length;
  const escalationcount = notifications.filter(n => n.title === 'escalation').length;

  // Calculate filtered notifications
  const filteredNotifications = notifications.filter(notification => {
    const type = notification.type;
    const isUnread = notification.isRead !== 'true';
    const isTask = notification.title === 'task';
    const isAdhoc = notification.title === 'adhoc task';
    const isExpense = notification.title === 'expense';
    const isBudget = notification.title === 'budget request';
    const isEscalation = notification.title === 'escalation';

    // Filter matching
    let matchesFilter = false;

    switch (filter) {
      case 'all':
        matchesFilter = true;
        break;

      case 'unread':
        matchesFilter = isUnread;
        break;

      case 'task':
        matchesFilter = isTask;
        break;
      case 'adhoc':
        matchesFilter = isAdhoc;
        break;
      case 'expense':
        matchesFilter = isExpense;
        break;
      case 'budget':
        matchesFilter = isBudget;
        break;
      case 'escalation':
        matchesFilter = isEscalation;
        break;
        // matchesFilter = type === filter;
        break;

      default:
        matchesFilter = true;
    }

    // Search matching
    if (!searchQuery.trim()) {
      return matchesFilter;
    }

    const query = searchQuery.toLowerCase();

    const matchesSearch =
      String(notification.title || '')
        .toLowerCase()
        .includes(query) ||
      String(notification.message || '')
        .toLowerCase()
        .includes(query);

    return matchesFilter && matchesSearch;
  });
  // Get current time in IST format: "DD-MM-YYYY HH:MM:SS"
  const getCurrentISTTime = useCallback(() => {
    const now = new Date();
    const ist = now.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour12: false,
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    // Format: "DD-MM-YYYY HH:MM:SS"
    // ist format is like "07/01/2026, 17:53:15"
    const [datePart, timePart] = ist.split(', ');
    const [day, month, year] = datePart.split('/');
    return `${day}/${month}/${year} ${timePart}`;
  }, []);

  const showToast = useCallback((message: string, type: BottomToastType) => {
    setToastMessage(message);
    setToastType(type);
  }, []);

  const hideToast = useCallback(() => {
    setToastMessage(null);
    setToastType(null);
  }, []);

  const handleMarkAsRead = useCallback(async (id: string) => {
    try {
      const requestBody = {
        id: id,
        read_time: getCurrentISTTime(),
      };

      const response = await markAsReadNotificationAPI(requestBody);

      if (response) {
        showToast('Notification marked as read', 'success');
      } else {
        showToast('Failed to mark notification as read', 'error');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      showToast('Failed to mark notification as read', 'error');
    }
  }, [getCurrentISTTime, showToast]);

  const handleMarkAllAsRead = useCallback(() => {
    setShowMarkAllModal(true);
  }, []);

  const confirmMarkAllAsRead = useCallback(async () => {
    const unreadNotifications = notifications.filter(n => n.isRead === 'false');
    const currentTime = getCurrentISTTime();

    try {
      setShowMarkAllModal(false);

      // Call API for each unread notification
      const promises = unreadNotifications.map(notification =>
        markAsReadNotificationAPI({
          id: notification.id,
          read_time: currentTime,
        })
      );

      const results = await Promise.all(promises);
      const allSuccess = results.every(response => response !== null && response !== false);

      if (allSuccess) {
        showToast('All messages marked as read', 'success');
      } else {
        showToast('Failed to mark some notifications as read', 'error');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      showToast('Failed to mark all notifications as read', 'error');
    }
  }, [notifications, getCurrentISTTime, showToast]);

  const handleDelete = useCallback(async (id: string) => {
    try {
      const requestBody = {
        id: id,
        delete_time: getCurrentISTTime(),
      };

      const response = await deleteNotificationAPI(requestBody);

      if (response) {
        showToast('Notification deleted', 'success');
      } else {
        showToast('Failed to delete notification', 'error');
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      showToast('Failed to delete notification', 'error');
    }
  }, [getCurrentISTTime, showToast]);

  const handleDeleteAll = useCallback(() => {
    setShowDeleteAllModal(true);
  }, []);

  const confirmDeleteAll = useCallback(async () => {
    const allNotifications = [...notifications];
    const currentTime = getCurrentISTTime();

    try {
      setShowDeleteAllModal(false);

      // Call API for each notification
      const promises = allNotifications.map(notification =>
        deleteNotificationAPI({
          id: notification.id,
          delete_time: currentTime,
        })
      );

      const results = await Promise.all(promises);
      const allSuccess = results.every(response => response !== null && response !== false);

      if (allSuccess) {
        showToast('All messages deleted', 'success');
      } else {
        showToast('Failed to delete some notifications', 'error');
      }
    } catch (error) {
      console.error('Error deleting all notifications:', error);
      showToast('Failed to delete all notifications', 'error');
    }
  }, [notifications, getCurrentISTTime, showToast]);

  const getNotificationIcon = useCallback((type: Notification['type']) => {
    switch (type) {
      case 'task':
        return <ListTodoIcon width={20} height={20} color="#2563EB" />;
      case 'adhoc':
        return <FileTextIcon width={20} height={20} color="#16A34A" />;
      case 'escalation':
        return <AlertTriangleIcon width={20} height={20} color="#DC2626" />;
      case 'expense':
        return <FileTextIcon width={20} height={20} color="#7C3AED" />;
      case 'budget':
        return <FileTextIcon width={20} height={20} color="#0EA5E9" />;
    }
  }, []);

  const getNotificationBgColor = useCallback((type: Notification['type'], isRead: string) => {
    if (isRead === 'true') {
      return {
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
      };
    }
    switch (type) {
      case 'task':
        return { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' };
      case 'adhoc':
        return { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' };
      case 'escalation':
        return { backgroundColor: '#FEF2F2', borderColor: '#FECACA' };
      case 'expense':
        return { backgroundColor: '#F5F3FF', borderColor: '#DDD6FE' };
      case 'budget':
        return { backgroundColor: '#EFF6FF', borderColor: '#BAE6FD' };
      default:
        return { backgroundColor: '#FFFFFF', borderColor: '#E5E7EB' };
    }
  }, []);

  const formatTime = useCallback((dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  }, []);

  // Calculate filter buttons
  const baseFilterButtons = [
    { key: 'unread', label: `Unread (${unreadCount})`, color: '#003366' },
    { key: 'task', label: `Tasks (${taskcount})`, color: '#2563EB' },
    { key: 'adhoc', label: `Adhoc (${adhoccount})`, color: '#16A34A' },
    { key: 'expense', label: `Expenses (${expensecount})`, color: '#7C3AED' },   // ✅ added
    { key: 'budget', label: `Budget (${budgetcount})`, color: '#0EA5E9' },     // ✅ added
    { key: 'escalation', label: `Escalations (${escalationcount})`, color: '#DC2626' },
    // { key: 'leave', label: 'Leave', color: '#F97316' },
  ];

  // Reorder: All first, then selected filter (if not 'all'), then remaining filters
  const selectedFilterButton = filter !== 'all'
    ? baseFilterButtons.find(btn => btn.key === filter)
    : null;

  const filterButtons = [
    { key: 'all', label: `All (${notifications.length})`, color: '#003366' },
    ...(selectedFilterButton ? [selectedFilterButton] : []),
    ...baseFilterButtons.filter(btn => btn.key !== filter),
  ];

  // Scroll to show selected filter when it changes
  useEffect(() => {
    if (filterScrollViewRef.current) {
      // Use InteractionManager for smooth animation after interactions complete
      InteractionManager.runAfterInteractions(() => {
        requestAnimationFrame(() => {
          filterScrollViewRef.current?.scrollTo({ x: 0, animated: true });
        });
      });
    }
  }, [filter]);
  // Render notification item
  const renderNotificationItem = useCallback(({ item: notification }: { item: Notification }) => {
    const bgStyle = getNotificationBgColor(notification.type, notification.isRead);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={async () => {
          // console.log("Notification clicked:", notification);

          if (notification.isRead! === 'false') {
            await handleMarkAsRead(notification.id);
          }

          const tableNameByType: Partial<Record<Notification['type'], string>> = {
            expense: 'expense',
            budget: 'budget request',
            adhoc: 'adhoc task',
            task: 'task',
          };

          const tableName =
            notification.tablename ||
            notification.TABLENAME ||
            tableNameByType[notification.type] ||
            '';

          const data = {
            recordId: notification.recordId,
            billNo: notification.billNo,
            status: notification.status,
            firstname: notification.firstname || user?.firstname || '',
            tableName,
          };

          const route = getRouteFromData(data, user);

          if (route) {
            router.push(route as Parameters<typeof router.push>[0]);
          } else {
            console.log("No matching route for:", notification.type, tableName);
          }
        }}
      >
        <Card style={[styles.notificationCard, bgStyle]}>
          {/* Unread Indicator */}
          {notification.isRead !== 'true' && (
            <View style={styles.unreadDot} />
          )}

          <View style={styles.notificationContent}>
            {/* Icon */}
            <View style={styles.iconContainer}>
              {getNotificationIcon(notification.type)}
            </View>

            {/* Content */}
            <View style={styles.flex1}>
              <View style={styles.notificationHeader}>
                <Text
                  style={styles.notificationTitle}
                  numberOfLines={1}
                >
                  {notification.title}
                </Text>

                <Text style={styles.notificationTime}>
                  {formatDate(notification.createdOn)}
                </Text>
              </View>

              <Text style={styles.notificationMessage}>
                {notification.message}
              </Text>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                {notification.isRead !== 'true' && (
                  <TouchableOpacity
                    onPress={() =>
                      handleMarkAsRead(notification.id)
                    }
                    style={styles.actionButton}
                  >
                    <CheckCheckIcon
                      width={12}
                      height={12}
                      color="#6B7280"
                    />
                    <Text style={styles.actionButtonText}>
                      Mark as read
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={() => handleDelete(notification.id)}
                  style={[
                    styles.actionButton,
                    styles.deleteButton,
                  ]}
                >
                  <Trash2Icon
                    width={12}
                    height={12}
                    color="#DC2626"
                  />
                  <Text style={styles.deleteButtonText}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Card>
      </TouchableOpacity >
    );
  }, [getNotificationIcon, getNotificationBgColor, handleMarkAsRead, handleDelete, router, user]);

  // List header component (filter tabs and search)
  const renderListHeader = useCallback(() => (
    <View style={styles.content}>
      {/* Filter Tabs */}
      <Card style={styles.filterCard}>
        <ScrollView
          ref={filterScrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
        >
          <View style={styles.filterRow}>
            {filterButtons.map((btn) => (
              <TouchableOpacity
                key={btn.key}
                onPress={() => setFilter(btn.key as typeof filter)}
                style={[
                  styles.filterButton,
                  filter === btn.key && { backgroundColor: btn.color },
                ]}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.filterButtonText,
                  filter === btn.key && styles.filterButtonTextActive,
                ]}>
                  {btn.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </Card>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <SearchIcon width={20} height={20} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notifications..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  ), [filterButtons, filter, searchQuery]);

  // List empty component
  const renderListEmpty = useCallback(() => (
    <View style={styles.content}>
      <Card style={styles.emptyCard}>
        <BellIcon width={64} height={64} color="#D1D5DB" />
        <Text style={styles.emptyTitle}>No notifications</Text>
        <Text style={styles.emptySubtitle}>
          {filter === 'unread'
            ? "You're all caught up!"
            : 'No notifications in this category'}
        </Text>
      </Card>
    </View>
  ), [filter]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSubtitle}>{notifications.length} notifications</Text>
          </View>
          <View style={styles.headerRight}>
            {unreadCount > 0 && (
              <TouchableOpacity onPress={handleMarkAllAsRead} style={styles.headerActionButton}>
                <CheckCheckIcon width={16} height={16} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            {notifications.length > 0 && (
              <TouchableOpacity onPress={handleDeleteAll} style={styles.headerActionButton}>
                <Trash2Icon width={16} height={16} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#004080" />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredNotifications}
          renderItem={renderNotificationItem}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderListEmpty}
          contentContainerStyle={filteredNotifications.length === 0 ? styles.emptyListContainer : styles.listContainer}
          showsVerticalScrollIndicator={false}
          style={styles.scrollContent}
        />
      )}

      {/* Mark All as Read Confirmation Modal */}
      <ConfirmationModal
        visible={showMarkAllModal}
        onClose={() => setShowMarkAllModal(false)}
        onConfirm={confirmMarkAllAsRead}
        title="Mark All as Read"
        message="Do you want to mark all messages as read?"
        type="success"
      />

      {/* Delete All Confirmation Modal */}
      <ConfirmationModal
        visible={showDeleteAllModal}
        onClose={() => setShowDeleteAllModal(false)}
        onConfirm={confirmDeleteAll}
        title="Delete All"
        message="Do you want to delete all messages?"
        type="danger"
      />

      {/* Toast Notification */}
      <BottomToast
        message={toastMessage}
        type={toastType}
        onHide={hideToast}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 12,
    backgroundColor: '#004080',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 12,
  },
  headerActionButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollContent: {
    flex: 1,
  },
  content: {
    padding: 0,
  },
  listContainer: {
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 8,
  },
  emptyListContainer: {
    flexGrow: 1,
    paddingHorizontal: 8,
    paddingTop: 8,
  },
  filterCard: {
    padding: 8,
    marginBottom: 6,
  },
  searchContainer: {
    marginBottom: 6,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 14,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    padding: 0,
  },
  clearButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 4,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  notificationCard: {
    padding: 16,
    marginBottom: 8,
    position: 'relative',
    borderWidth: 1,
  },
  unreadDot: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  notificationContent: {
    flexDirection: 'row',
    gap: 12,
  },
  iconContainer: {
    marginTop: 4,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
    paddingRight: 16,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  notificationTime: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  notificationMessage: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  actionButtonText: {
    fontSize: 12,
    color: '#6B7280',
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
  },
  deleteButtonText: {
    fontSize: 12,
    color: '#DC2626',
  },
  emptyCard: {
    padding: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
});
