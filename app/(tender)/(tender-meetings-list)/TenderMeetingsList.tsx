import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    BackHandler,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
    ArrowLeftIcon,
    CalendarIcon,
    ClockIcon,
    UsersIcon,
    MapPinIcon,
    BellIcon,
    PlusIcon,
    VideoIcon,
    CheckCircle2Icon,
    AlertCircleIcon,
    ChevronRightIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface Meeting {
    id: string;
    tenderId: string;
    tenderTitle: string;
    meetingType: string;
    stage: string;
    date: string;
    time: string;
    duration: number;
    location?: string;
    isVirtual: boolean;
    attendees: string[];
    organizer: string;
    status: 'upcoming' | 'today' | 'completed' | 'cancelled';
    daysUntil?: number;
    hoursUntil?: number;
    hasTask: boolean;
    taskStatus?: 'pending' | 'in-progress' | 'completed';
}

const meetings: Meeting[] = [
    { id: 'M001', tenderId: 'T001', tenderTitle: 'Construction of Multi-Storey Government Office Complex', meetingType: 'Pre-Bid Meeting', stage: 'Pre-Bid Stage', date: '2026-01-28', time: '10:00 AM', duration: 120, location: 'PWD Head Office, Conference Hall A', isVirtual: false, attendees: ['Arun Venkat', 'Meera Reddy', 'Technical Team'], organizer: 'Arun Venkat', status: 'today', hoursUntil: 3, hasTask: true, taskStatus: 'in-progress' },
    { id: 'M002', tenderId: 'T002', tenderTitle: 'TIDEL Park Phase 2 - IT Infrastructure Development', meetingType: 'Site Inspection Meeting', stage: 'Pre-Bid Stage', date: '2026-01-29', time: '02:00 PM', duration: 180, location: 'TIDEL Park - Phase 2 Site', isVirtual: false, attendees: ['Site Engineer', 'Arun Venkat', 'Technical Team'], organizer: 'Meera Reddy', status: 'upcoming', daysUntil: 1, hasTask: true, taskStatus: 'pending' },
    { id: 'M003', tenderId: 'T001', tenderTitle: 'Construction of Multi-Storey Government Office Complex', meetingType: 'Technical Evaluation Meeting (TEM)', stage: 'Bid Evaluation', date: '2026-02-01', time: '10:30 AM', duration: 180, isVirtual: true, attendees: ['Technical Team', 'Arun Venkat', 'QA Team', 'Rajesh Kumar'], organizer: 'Arun Venkat', status: 'upcoming', daysUntil: 4, hasTask: true, taskStatus: 'pending' },
    { id: 'M004', tenderId: 'T003', tenderTitle: 'Smart City - Road Infrastructure & Street Lighting', meetingType: 'Clarification Meeting', stage: 'Pre-Bid Stage', date: '2026-02-03', time: '11:00 AM', duration: 120, isVirtual: true, attendees: ['Arun Venkat', 'Technical Team', 'Commercial Team'], organizer: 'Meera Reddy', status: 'upcoming', daysUntil: 6, hasTask: true, taskStatus: 'pending' },
    { id: 'M005', tenderId: 'T001', tenderTitle: 'Construction of Multi-Storey Government Office Complex', meetingType: 'Pre-Tender Meeting', stage: 'Pre-Bid Stage', date: '2026-01-20', time: '03:00 PM', duration: 90, location: 'Office Conference Room', isVirtual: false, attendees: ['Arun Venkat', 'Technical Team'], organizer: 'Arun Venkat', status: 'completed', hasTask: true, taskStatus: 'completed' },
];

export default function TenderMeetingsList() {
    const router = useRouter();

    const todayMeetings = meetings.filter(m => m.status === 'today');
    const upcomingMeetings = meetings.filter(m => m.status === 'upcoming');
    const completedMeetings = meetings.filter(m => m.status === 'completed');

    const getStatusBadge = (status: string, hoursUntil?: number, daysUntil?: number) => {
        if (status === 'today') return { label: hoursUntil ? `In ${hoursUntil}h` : 'Today', bg: Colors.red100, text: Colors.red700 };
        if (status === 'upcoming') {
            if (daysUntil && daysUntil <= 1) return { label: 'Tomorrow', bg: Colors.orange100, text: Colors.orange500 };
            return { label: `${daysUntil} days`, bg: Colors.blue100, text: Colors.blue700 };
        }
        if (status === 'completed') return { label: 'Completed', bg: Colors.green100, text: Colors.green700 };
        return null;
    };

    const getTaskStatus = (taskStatus?: string) => {
        switch (taskStatus) {
            case 'completed': return { label: 'Task Done', color: Colors.success };
            case 'in-progress': return { label: 'In Progress', color: Colors.orange500 };
            case 'pending': return { label: 'Pending', color: Colors.gray500 };
            default: return null;
        }
    };

         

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

    const MeetingCard = ({ meeting, borderColor }: { meeting: Meeting; borderColor: string }) => {
        const badge = getStatusBadge(meeting.status, meeting.hoursUntil, meeting.daysUntil);
        const taskStatus = getTaskStatus(meeting.taskStatus);
        return (
            <TouchableOpacity
                style={[styles.card, { borderLeftColor: borderColor, borderLeftWidth: 4 }]}
                onPress={() => router.push({ pathname: '/(tender)/(my-meetings)/TenderMeetingDetail', params: { meetingId: meeting.id } })}
                activeOpacity={0.85}
            >
                <View style={styles.cardTop}>
                    <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                            <Text style={styles.meetingType}>{meeting.meetingType}</Text>
                            {badge && (
                                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                                    <Text style={[styles.badgeText, { color: badge.text }]}>{badge.label}</Text>
                                </View>
                            )}
                        </View>
                        <Text style={styles.tenderTitle} numberOfLines={1}>{meeting.tenderTitle}</Text>
                        <Text style={styles.stage}>{meeting.stage}</Text>
                    </View>
                    <ChevronRightIcon width={20} height={20} color={Colors.gray400} />
                </View>
                <View style={{ gap: 6, marginBottom: 8 }}>
                    <View style={styles.metaRow}>
                        <CalendarIcon width={14} height={14} color={Colors.gray500} />
                        <Text style={styles.metaText}>{meeting.date} • {meeting.time} ({meeting.duration} mins)</Text>
                    </View>
                    {meeting.isVirtual ? (
                        <View style={styles.metaRow}>
                            <VideoIcon width={14} height={14} color={Colors.blue600} />
                            <Text style={[styles.metaText, { color: Colors.blue600 }]}>Virtual Meeting</Text>
                        </View>
                    ) : meeting.location ? (
                        <View style={styles.metaRow}>
                            <MapPinIcon width={14} height={14} color={Colors.gray500} />
                            <Text style={styles.metaText} numberOfLines={1}>{meeting.location}</Text>
                        </View>
                    ) : null}
                    <View style={styles.metaRow}>
                        <UsersIcon width={14} height={14} color={Colors.gray500} />
                        <Text style={styles.metaText}>{meeting.attendees.length} attendees</Text>
                    </View>
                </View>
                {meeting.hasTask && taskStatus && (
                    <View style={[styles.taskRow, { borderTopColor: Colors.gray100 }]}>
                        <Text style={[styles.taskText, { color: taskStatus.color }]}>• {taskStatus.label}</Text>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.titleText}>Tender Meetings</Text>
                        <Text style={styles.subtitleText}>{upcomingMeetings.length + todayMeetings.length} upcoming meetings</Text>
                    </View>
                    <BellIcon width={22} height={22} color={Colors.white} />
                </View>
            </View>

            <FlatList
                data={[]}
                renderItem={() => null}
                contentContainerStyle={styles.content}
                ListHeaderComponent={() => (
                    <View>
                        {/* Schedule New */}
                        <TouchableOpacity
                            style={styles.scheduleBtn}
                            onPress={() => router.push({ pathname: '/(tender)/(tender-meeting-scheduler)/TenderMeetingScheduler' })}
                            activeOpacity={0.85}
                        >
                            <PlusIcon width={22} height={22} color={Colors.primary} />
                            <Text style={styles.scheduleBtnText}>Schedule New Meeting</Text>
                        </TouchableOpacity>

                        {/* Summary */}
                        <View style={styles.summaryRow}>
                            {[
                                { label: 'Today', value: todayMeetings.length, bg: Colors.red50, text: Colors.red700, border: Colors.red200 },
                                { label: 'Upcoming', value: upcomingMeetings.length, bg: Colors.blue50, text: Colors.blue700, border: Colors.blue200 },
                                { label: 'Completed', value: completedMeetings.length, bg: Colors.green50, text: Colors.green700, border: Colors.green100 },
                            ].map((s, idx) => (
                                <View key={idx} style={[styles.summaryCard, { backgroundColor: s.bg, borderColor: s.border }]}>
                                    <Text style={[styles.summaryVal, { color: s.text }]}>{s.value}</Text>
                                    <Text style={styles.summaryLabel}>{s.label}</Text>
                                </View>
                            ))}
                        </View>

                        {/* Today */}
                        {todayMeetings.length > 0 && (
                            <View style={{ marginBottom: 16 }}>
                                <Text style={styles.sectionTitle}>Today's Meetings</Text>
                                {todayMeetings.map(m => <MeetingCard key={m.id} meeting={m} borderColor={Colors.red500} />)}
                            </View>
                        )}

                        {/* Upcoming */}
                        {upcomingMeetings.length > 0 && (
                            <View style={{ marginBottom: 16 }}>
                                <Text style={styles.sectionTitle}>Upcoming Meetings</Text>
                                {upcomingMeetings.map(m => <MeetingCard key={m.id} meeting={m} borderColor={Colors.blue500} />)}
                            </View>
                        )}

                        {/* Completed */}
                        {completedMeetings.length > 0 && (
                            <View>
                                <Text style={styles.sectionTitle}>Completed Meetings</Text>
                                {completedMeetings.map(m => <MeetingCard key={m.id} meeting={m} borderColor={Colors.success} />)}
                            </View>
                        )}
                    </View>
                )}
            />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    content: { padding: 16, backgroundColor: Colors.gray50, flexGrow: 1, paddingBottom: 40 },
    scheduleBtn: { height: 56, backgroundColor: Colors.amber, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 14, shadowColor: Colors.black, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6, elevation: 3 },
    scheduleBtnText: { fontSize: 16, fontWeight: '700', color: Colors.primary },
    summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
    summaryCard: { flex: 1, borderRadius: 12, borderWidth: 2, padding: 12, alignItems: 'center' },
    summaryVal: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
    summaryLabel: { fontSize: 12, color: Colors.gray600 },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.gray800, marginBottom: 10 },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 14, marginBottom: 10, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
    meetingType: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    tenderTitle: { fontSize: 12, color: Colors.gray600 },
    stage: { fontSize: 11, color: Colors.gray500, marginTop: 2 },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    metaText: { fontSize: 12, color: Colors.gray600, flex: 1 },
    taskRow: { borderTopWidth: 1, paddingTop: 8 },
    taskText: { fontSize: 12, fontWeight: '600' },
});
