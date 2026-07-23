import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, FlatList, BackHandler } from 'react-native';
import { useRouter,useLocalSearchParams } from 'expo-router';
import { BellIcon, CheckCheckIcon, Trash2Icon, FileTextIcon, AlertTriangleIcon, ListTodoIcon, ClipboardCheckIcon, CheckCircle2Icon, XCircleIcon, PauseIcon, ArrowLeftIcon } 
from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

type FilterType = 'all' | 'unread' | 'task' | 'bill' | 'escalation' | 'approval';
type NotifType = 'task' | 'bill' | 'escalation' | 'approval-go' | 'approval-no-go' | 'approval-hold' | 'approval-pending';

interface Notification { id: string; title: string; message: string; type: NotifType; date: string; isRead: boolean; }

const MOCK_NOTIFICATIONS: Notification[] = [
    { id: 'N1', title: 'New Task Assigned', message: 'You have been assigned to prepare the BOQ for TIDEL Park Phase 2 tender', type: 'task', date: '2026-01-28T09:30:00', isRead: false },
    { id: 'N2', title: 'Tender Approved', message: 'Your submission for Govt Hospital - 500 Bed Facility has been approved by MD', type: 'approval-go', date: '2026-01-27T14:00:00', isRead: false },
    { id: 'N3', title: 'Deadline Alert', message: 'TIDEL Park Phase 2 tender submission deadline is in 3 days', type: 'escalation', date: '2026-01-27T10:00:00', isRead: true },
    { id: 'N4', title: 'Document Required', message: 'Please upload the financial statements for Compliance Checklist item #3', type: 'task', date: '2026-01-26T16:00:00', isRead: true },
    { id: 'N5', title: 'Bid Rejected', message: 'Metro Rail Station bid was rejected. Please review GL report for details', type: 'approval-no-go', date: '2026-01-25T11:00:00', isRead: true },
    { id: 'N6', title: 'Approval Pending', message: 'Waiting for MD approval on ₹85.5 Cr bid for Govt Office Complex', type: 'approval-pending', date: '2026-01-24T09:00:00', isRead: false },
    { id: 'N7', title: 'Bid On Hold', message: 'Decision on Smart City Phase 2 bid has been placed on hold pending review', type: 'approval-hold', date: '2026-01-23T15:00:00', isRead: true },
];

const getIcon = (type: NotifType) => {
    switch (type) {
        case 'task': return <ListTodoIcon width={20} height={20} color={Colors.blue600} />;
        case 'bill': return <FileTextIcon width={20} height={20} color={Colors.success} />;
        case 'escalation': return <AlertTriangleIcon width={20} height={20} color={Colors.error} />;
        case 'approval-go': return <CheckCircle2Icon width={20} height={20} color={Colors.success} />;
        case 'approval-no-go': return <XCircleIcon width={20} height={20} color={Colors.error} />;
        case 'approval-hold': return <PauseIcon width={20} height={20} color={Colors.orange600} />;
        case 'approval-pending': return <ClipboardCheckIcon width={20} height={20} color={Colors.blue600} />;
        default: return <BellIcon width={20} height={20} color={Colors.gray600} />;
    }
};

const getBgColors = (type: NotifType, isRead: boolean) => {
    if (isRead) return { bg: Colors.white, border: Colors.gray200 };
    switch (type) {
        case 'task': case 'approval-pending': return { bg: Colors.blue50, border: Colors.blue200 };
        case 'bill': case 'approval-go': return { bg: Colors.green50, border: Colors.green200 };
        case 'escalation': case 'approval-no-go': return { bg: Colors.red50, border: Colors.red200 };
        case 'approval-hold': return { bg: Colors.orange50, border: Colors.orange200 };
        default: return { bg: Colors.white, border: Colors.gray200 };
    }
};

const formatTime = (dateString: string) => {
    const diff = Date.now() - new Date(dateString).getTime();
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (hours < 1) return 'Just now';
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(dateString).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};

const FILTERS: { key: FilterType; label: string; color: string }[] = [
    { key: 'all', label: 'All', color: Colors.primary },
    { key: 'unread', label: 'Unread', color: Colors.primary },
    { key: 'task', label: 'Tasks', color: Colors.blue600 },
    { key: 'bill', label: 'Bills', color: Colors.success },
    { key: 'escalation', label: 'Escalations', color: Colors.error },
    { key: 'approval', label: 'Approvals', color: Colors.orange600 },
];

export default function TenderNotificationsList() {
    const router = useRouter();
    const { userName } = useLocalSearchParams();
    const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
    const [filter, setFilter] = useState<FilterType>('all');

    const unreadCount = notifications.filter(n => !n.isRead).length;

    const filtered = notifications.filter(n => {
        if (filter === 'all') return true;
        if (filter === 'unread') return !n.isRead;
        if (filter === 'approval') return n.type.startsWith('approval-');
        return n.type === filter;
    });

    const markRead = (id: string) => setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    const markAllRead = () => setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    const deleteNotif = (id: string) => setNotifications(prev => prev.filter(n => n.id !== id));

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

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.bellBox}>
                    <BellIcon width={24} height={24} color={Colors.white} />
                    {unreadCount > 0 && (
                        <View style={styles.unreadBubble}>
                            <Text style={styles.unreadBubbleText}>{unreadCount}</Text>
                        </View>
                    )}
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Notifications</Text>
                    <Text style={styles.headerSub}>{unreadCount} unread</Text>
                </View>
                {unreadCount > 0 && (
                    <TouchableOpacity style={styles.markAllBtn} onPress={markAllRead}>
                        <CheckCheckIcon width={16} height={16} color={Colors.white} />
                        <Text style={{ fontSize: 12, color: Colors.white }}>Mark all</Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Filter Tabs */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingVertical: 10 }}>
                {FILTERS.map(f => {
                    const count = f.key === 'all' ? notifications.length : f.key === 'unread' ? unreadCount : notifications.filter(n => f.key === 'approval' ? n.type.startsWith('approval-') : n.type === f.key).length;
                    return (
                        <TouchableOpacity key={f.key} style={[styles.filterChip, { backgroundColor: filter === f.key ? f.color : Colors.white, borderColor: f.color }]} onPress={() => setFilter(f.key)}>
                            <Text style={[styles.filterChipText, { color: filter === f.key ? Colors.white : f.color }]}>{f.label} ({count})</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {filtered.length === 0 ? (
                    <View style={styles.emptyState}>
                        <BellIcon width={56} height={56} color={Colors.gray300} />
                        <Text style={styles.emptyTitle}>No notifications</Text>
                        <Text style={styles.emptySub}>{filter === 'unread' ? "You're all caught up!" : 'No notifications in this category'}</Text>
                    </View>
                ) : (
                    filtered.map(notif => {
                        const bc = getBgColors(notif.type, notif.isRead);
                        return (
                            <View key={notif.id} style={[styles.notifCard, { backgroundColor: bc.bg, borderColor: bc.border }]}>
                                {!notif.isRead && <View style={styles.unreadDot} />}
                                <View style={{ flexDirection: 'row', gap: 12 }}>
                                    <View style={{ paddingTop: 2 }}>{getIcon(notif.type)}</View>
                                    <View style={{ flex: 1 }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                                            <Text style={styles.notifTitle} numberOfLines={1}>{notif.title}</Text>
                                            <Text style={styles.notifTime}>{formatTime(notif.date)}</Text>
                                        </View>
                                        <Text style={styles.notifMessage}>{notif.message}</Text>
                                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                                            {!notif.isRead && (
                                                <TouchableOpacity style={styles.actionBtn} onPress={() => markRead(notif.id)}>
                                                    <CheckCheckIcon width={13} height={13} color={Colors.gray700} />
                                                    <Text style={styles.actionBtnText}>Mark as read</Text>
                                                </TouchableOpacity>
                                            )}
                                            <TouchableOpacity style={[styles.actionBtn, { borderColor: Colors.red200 }]} onPress={() => deleteNotif(notif.id)}>
                                                <Trash2Icon width={13} height={13} color={Colors.error} />
                                                <Text style={[styles.actionBtnText, { color: Colors.error }]}>Delete</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        );
                    })
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    bellBox: { width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', position: 'relative' },
    unreadBubble: { position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: Colors.error, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
    unreadBubbleText: { fontSize: 11, fontWeight: '700', color: Colors.white },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
    markAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10 },
    filterRow: { backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.gray200 },
    filterChip: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
    filterChipText: { fontSize: 12, fontWeight: '700' },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 10 },
    notifCard: { borderRadius: 14, borderWidth: 1, padding: 14, position: 'relative', shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
    unreadDot: { position: 'absolute', top: 14, right: 14, width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.blue600 },
    notifTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, flex: 1 },
    notifTime: { fontSize: 11, color: Colors.gray500 },
    notifMessage: { fontSize: 13, color: Colors.gray600, lineHeight: 18 },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: Colors.gray300, backgroundColor: Colors.white },
    actionBtnText: { fontSize: 12, color: Colors.gray700, fontWeight: '500' },
    emptyState: { alignItems: 'center', paddingVertical: 60 },
    emptyTitle: { fontSize: 18, fontWeight: '700', color: Colors.gray700, marginTop: 16, marginBottom: 8 },
    emptySub: { fontSize: 14, color: Colors.gray500 },
});
