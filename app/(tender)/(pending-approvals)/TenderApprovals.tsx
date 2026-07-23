import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, ScrollView, Animated, Linking, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeftIcon, FileTextIcon, UserIcon, ClockIcon, CalendarIcon, ChevronRightIcon, AlertTriangleIcon, SearchIcon, PauseIcon, ExternalLinkIcon } from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { refundAmount } from '@/utils/currency';
import { useSyncListener } from '@/hooks/useSyncListener';

interface ApprovalRequest {
    id: string;
    tenderTitle: string;
    referenceNo: string;
    department: string;
    estimatedValue: string;
    submissionDeadline: string;
    submittedBy: string;
    submittedDate: string;
    urgency: 'HIGH Priority' | 'MEDIUM Priority' | 'LOW Priority';
    source: string;
    daysLeft: number;
    notes: string;
    category: string;
    approvalStatus: string;
    portalUrl?: string;
    earnestMoney?: string;
    docupload?: string;
    docuploadfilename?: string;
    docupload2?: string;
    docupload2filename?: string;
    docupload3?: string;
    docupload3filename?: string;
}

// const requests: ApprovalRequest[] = [
//     { id: 'APR001', tenderTitle: 'Construction of Multi-Storey Government Office Complex', referenceNo: 'TN/PWD/2026/001', department: 'Public Works Department', category: 'Building Construction', estimatedValue: '₹85.5 Cr', submissionDeadline: '2026-02-15', submittedBy: 'Arun Venkat', submittedDate: '2026-01-31', urgency: 'HIGH Priority', source: 'portal', daysLeft: 15 },
//     { id: 'APR002', tenderTitle: 'Smart City - Road Infrastructure & Street Lighting', referenceNo: 'TN/TNUDF/2026/045', department: 'TN Urban Development', category: 'Infrastructure', estimatedValue: '₹45.8 Cr', submissionDeadline: '2026-02-25', submittedBy: 'Meera Reddy', submittedDate: '2026-01-30', urgency: 'MEDIUM Priority', source: 'department', daysLeft: 25 },
//     { id: 'APR003', tenderTitle: 'Educational Campus - Engineering College Complex', referenceNo: 'TN/DOTE/2026/034', department: 'Directorate of Technical Education', category: 'Educational Infrastructure', estimatedValue: '₹72 Cr', submissionDeadline: '2026-03-05', submittedBy: 'Arun Venkat', submittedDate: '2026-01-29', urgency: 'MEDIUM Priority', source: 'newspaper', daysLeft: 33 },
//     { id: 'APR004', tenderTitle: 'Metro Rail Station - Platform Extension Works', referenceNo: 'TN/CMRL/2026/102', department: 'Chennai Metro Rail', category: 'Metro Infrastructure', estimatedValue: '₹38.5 Cr', submissionDeadline: '2026-02-08', submittedBy: 'Meera Reddy', submittedDate: '2026-01-31', urgency: 'HIGH Priority', source: 'internet', daysLeft: 8 },
//     { id: 'APR005', tenderTitle: 'Government Hospital - OPD Block Construction', referenceNo: 'TN/HEALTH/2026/067', department: 'Health & Family Welfare', category: 'Healthcare', estimatedValue: '₹28.3 Cr', submissionDeadline: '2026-03-15', submittedBy: 'Arun Venkat', submittedDate: '2026-01-28', urgency: 'LOW Priority', source: 'portal', daysLeft: 43 },
// ];

const urgencyColors: Record<string, { bg: string; text: string }> = {
    'HIGH Priority': { bg: Colors.red100, text: Colors.red700 },
    'MEDIUM Priority': { bg: Colors.orange100, text: Colors.orange700 },
    'LOW Priority': { bg: Colors.green100, text: Colors.green700 },
};

const sourceColors: Record<string, { bg: string; text: string }> = {
    Newspaper: { bg: Colors.orange50, text: Colors.orange700 },
    Department: { bg: Colors.blue100, text: Colors.blue700 },
    Internet: { bg: Colors.purple100, text: Colors.purple700 },
    Portal: { bg: Colors.green100, text: Colors.green700 },
};

const defaultBadgeStyle = { bg: Colors.gray100, text: Colors.gray700 };

export default function TenderApprovalRequestsScreen() {
    const router = useRouter();
    const [search, setSearch] = useState('');
    const [filterUrgency, setFilterUrgency] = useState('all');
    const [requests, setRequests] = useState<ApprovalRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const syncCounter = useSyncListener();

    const loadApprovals = useCallback(() => {
        try {
            const data: ApprovalRequest[] = selectTenderByKey('select_tender_pending_approvals', ['all', 'all']) || [];
            setRequests(data);
        } catch (_) {
            setRequests([]);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            try {
                loadApprovals();
            } finally {
                setLoading(false);
            }
        }, [loadApprovals])
    );

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        loadApprovals();
        setRefreshing(false);
    }, [loadApprovals]);

    const filtered = useMemo(() => {
        const q = (search || '').toLowerCase();
        return requests.filter(r => {
            const title = (r.tenderTitle ?? '').toLowerCase();
            const refNo = (r.referenceNo ?? '').toLowerCase();
            const dept = (r.department ?? '').toLowerCase();
            const by = (r.submittedBy ?? '').toLowerCase();
            const src = (r.source ?? '').toLowerCase();
            const matchSearch = title.includes(q) || refNo.includes(q) || dept.includes(q) || by.includes(q) || src.includes(q);
            const matchUrgency = filterUrgency === 'all' || r.urgency === filterUrgency;
            return matchSearch && matchUrgency;
        });
    }, [requests, search, filterUrgency]);

    const stats = useMemo(() => ({
        total: requests.length,
        high: requests.filter(r => r.urgency === 'HIGH Priority').length,
        medium: requests.filter(r => r.urgency === 'MEDIUM Priority').length,
        low: requests.filter(r => r.urgency === 'LOW Priority').length,
    }), [requests]);

    const renderApprovalCard = useCallback(({ item: req }: { item: ApprovalRequest }) => {
        const uc: { bg: string; text: string } = (req.urgency && urgencyColors[req.urgency]) || defaultBadgeStyle;
        const sc: { bg: string; text: string } = (req.source && sourceColors[req.source]) || sourceColors['Portal'] || defaultBadgeStyle;
        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => router.push({ pathname: '/(tender)/(pending-approvals)/TenderApprovalsDetail', params: { request: JSON.stringify(req) } })}
                activeOpacity={0.85}
            >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                    <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                            <Text style={styles.cardTitle} numberOfLines={2}>{req.tenderTitle? req.tenderTitle : req.notes}</Text>
                        </View>
                        <Text style={styles.refNo}>{req.referenceNo}</Text>
                    </View>
                    {req.urgency === 'HIGH Priority' && <View style={styles.urgentBadge}><Text style={styles.urgentText}>URGENT</Text></View>}
                    <ChevronRightIcon width={20} height={20} color={Colors.gray400} />
                </View>

                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <View style={[styles.badge, { backgroundColor: uc.bg }]}>
                        <Text style={[styles.badgeText, { color: uc.text }]}>{req.urgency}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: sc.bg }]}>
                        <Text style={[styles.badgeText, { color: sc.text }]}>{req.source}</Text>
                    </View>
                    {req.approvalStatus === 'HOLD' && (
                        <View style={styles.holdBadge}>
                            <PauseIcon width={12} height={12} color={Colors.white} />
                            <Text style={styles.urgentText}>HOLD</Text>
                        </View>
                    )}
                </View>

                {/* <Text style={{ fontSize: 13, color: Colors.gray600, marginBottom: 8 }}>{req.department}</Text> */}

                <View style={{ marginBottom: 6 }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Department</Text>
                        <Text style={{ fontSize: 13, color: Colors.gray700 }}>{req.department ?? ''}</Text>
                </View>
                <View style={{ marginBottom: 8 }}>
                    <Text style={{ fontSize: 10, color: Colors.gray500 }}>Category</Text>
                    <Text style={{ fontSize: 13, color: Colors.gray700 }}>{req.category ?? ''}</Text>
                </View>

                {(req.source === 'Internet' || req.source === 'Portal') && (
                    <View style={{ marginBottom: 8 }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Portal URL</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 2 }}>
                            <View style={{ marginTop: 2 }}>
                                <ExternalLinkIcon width={16} height={16} color={Colors.gray500} />
                            </View>
                            {req.portalUrl && req.portalUrl.trim() !== '' ? (
                                <View style={{ flex: 1, minWidth: 0 }}>
                                    <TouchableOpacity
                                        onPress={(e) => {
                                            e.stopPropagation();
                                            const url = req.portalUrl!.trim();
                                            const toOpen = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
                                            Linking.openURL(toOpen);
                                        }}
                                        activeOpacity={0.7}
                                        style={{ alignSelf: 'flex-start' }}
                                    >
                                        <Text style={{ fontSize: 13, color: Colors.primary, textDecorationLine: 'underline' }} numberOfLines={1}>
                                            {req.portalUrl}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <Text style={{ fontSize: 13, color: Colors.gray700 }}>N/A</Text>
                            )}
                        </View>
                    </View>
                )}

                <View style={[styles.submittedRow, { justifyContent: 'space-between' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <UserIcon width={14} height={14} color={Colors.blue600} />
                        <View style={{ justifyContent: 'center' }}>
                            <Text style={{ fontSize: 10, color: Colors.gray500 }}>Submitted by</Text>
                            <Text style={styles.submittedText}>{req.submittedBy ?? ''}</Text>
                        </View>
                    </View>
                    <Text style={[styles.submittedDate, { alignSelf: 'center' }]}>{formatDate(req.submittedDate)}</Text>
                </View>

                <View style={{ flexDirection: 'row', gap: 12, marginTop: 10, borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 10 }}>
                    <View>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Estimated Value</Text>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: "#003366" }}>₹ {refundAmount(Number(req.estimatedValue) || 0)}</Text>
                    </View>
                    <View style={{ marginLeft: 'auto' }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Days to Deadline</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <ClockIcon width={12} height={12} color={req.daysLeft <= 10 ? Colors.error : Colors.gray500} />
                            <Text style={[{ fontSize: 14, fontWeight: '700' }, req.daysLeft <= 10 ? { color: Colors.error } : { color: Colors.gray700 }]}>
                                {req.daysLeft} days
                            </Text>
                        </View>
                    </View>
                </View>

                <View style={[styles.deadlineRow, req.daysLeft <= 10 ? { backgroundColor: Colors.red50, borderColor: Colors.red200 } : { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                    <CalendarIcon width={14} height={14} color={req.daysLeft <= 10 ? Colors.red600 : Colors.blue600} />
                    <View style={{ flex: 1 }}>
                        <Text style={[{ fontSize: 10, color: Colors.gray500 }]}>Submission Deadline</Text>
                        <Text style={[{ fontSize: 12, fontWeight: '600' }, req.daysLeft <= 10 ? { color: Colors.red700 } : { color: Colors.blue700 }]}>{formatDate(req.submissionDeadline)}</Text>
                    </View>
                    {req.daysLeft <= 10 && <View style={{ marginLeft: 'auto' }}><AlertTriangleIcon width={16} height={16} color={Colors.red600} /></View>}
                </View>
            </TouchableOpacity>
        );
    }, [router]);

    const renderListEmpty = () => {
        if (loading) return null;

        return (
            <View style={styles.emptyCard}>
                <FileTextIcon width={48} height={48} color={Colors.gray300} />
                <Text style={styles.emptyTitle}>No approval requests found</Text>
                <Text style={styles.emptySubtitle}>
                    Try adjusting your filters or search query
                </Text>
            </View>
        );
    };

    return (
        <View style={styles.safe}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.titleText}>Tender Approvals</Text>
                        <Text style={styles.subtitleText}>Pending MD Review</Text>
                    </View>
                </View>
            </View>

            {/* Fixed: stats above search, then search, then filter */}
            <View style={styles.fixedSection}>
                    <View style={styles.statsRow}>
                        {loading ? (
                            <StatsSkeleton />
                        ) : (
                            [
                                { label: 'Total', value: stats.total, bg: Colors.gray200 },
                                { label: 'High', value: stats.high, bg: Colors.red100 },
                                { label: 'Medium', value: stats.medium, bg: Colors.orange100 },
                                { label: 'Low', value: stats.low, bg: Colors.green100 },
                            ].map((s, i) => (
                                <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
                                    <Text style={styles.statNumLight}>{s.value}</Text>
                                    <Text style={styles.statLabelLight}>{s.label}</Text>
                                </View>
                            ))
                        )}
                </View>

                <View style={styles.filterCard}>
                    <View style={styles.searchAndFilterRow}>
                        <View style={styles.searchRow}>
                            <SearchIcon width={20} height={20} color="#9ca3af" />
                            <TextInput
                                style={styles.searchInput}
                                value={search}
                                onChangeText={setSearch}
                                placeholder="Search by title, department, or submitter..."
                                placeholderTextColor="#9ca3af"
                                numberOfLines={1}
                            />
                        </View>
                    </View>

                    <View style={styles.filterCardSeparator} />
                    <View style={styles.filterChipsRow}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterScrollContent}>
                            {[
                                { value: 'all', label: 'All Urgency' },
                                { value: 'HIGH Priority', label: 'High Priority' },
                                { value: 'MEDIUM Priority', label: 'Medium Priority' },
                                { value: 'LOW Priority', label: 'Low Priority' },
                            ].map(({ value, label }) => {
                                const isActive = filterUrgency === value;
                                const chipColor = value === 'all' ? Colors.primary : value === 'HIGH Priority' ? '#dc2626' : value === 'MEDIUM Priority' ? '#ea580c' : '#16a34a';
                                return (
                                    <TouchableOpacity
                                        key={value}
                                        style={[styles.filterChip, isActive && { backgroundColor: chipColor, borderColor: chipColor }]}
                                        onPress={() => setFilterUrgency(value)}
                                    >
                                        <Text style={[styles.filterChipText, isActive && { color: '#fff' }]}>{label}</Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>
                    </View>
                </View>
            </View>

            {loading ? (
                <FlatList
                    data={Array(5).fill(null)}
                    keyExtractor={(_, i) => `skeleton-${i}`}
                    renderItem={() => <SkeletonCard />}
                    contentContainerStyle={styles.content}
                    style={styles.list}
                    showsVerticalScrollIndicator={false}
                    ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                />
            ) : (
                <FlatList
                    data={filtered}
                    renderItem={renderApprovalCard}
                    keyExtractor={(item) => item.id}
                    ListEmptyComponent={renderListEmpty}
                    contentContainerStyle={[
                        styles.content,
                        filtered.length === 0 && styles.listEmptyContainer,
                    ]}
                    style={styles.list}
                    showsVerticalScrollIndicator={false}
                    ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                />
            )}
        </View>
    );
}

function StatsSkeleton() {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
                Animated.timing(anim, { toValue: 0, duration: 800, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [anim]);
    const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0.8] });
    return (
        <>
            {[1, 2, 3, 4].map((i) => (
                <View key={i} style={[styles.statCard, styles.skeletonStatCard]}>
                    <Animated.View style={[styles.skeletonStatBlock, { opacity }]} />
                    <Animated.View style={[styles.skeletonStatLabel, { opacity }]} />
                </View>
            ))}
        </>
    );
}

function SkeletonCard() {
    const anim = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(anim, { toValue: 1, duration: 1000, useNativeDriver: true }),
                Animated.timing(anim, { toValue: 0, duration: 1000, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [anim]);
    const opacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.7] });
    return (
        <View style={styles.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Animated.View style={[styles.skeletonLine, { width: '70%', height: 18, opacity }]} />
                <Animated.View style={[styles.skeletonLine, { width: 20, height: 20, borderRadius: 10, opacity }]} />
            </View>
            <Animated.View style={[styles.skeletonLine, { width: '50%', height: 12, marginBottom: 10, opacity }]} />
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                <Animated.View style={[styles.skeletonBadge, { width: 100, height: 24, opacity }]} />
                <Animated.View style={[styles.skeletonBadge, { width: 80, height: 24, opacity }]} />
            </View>
            <Animated.View style={[styles.skeletonLine, { width: '90%', height: 12, marginBottom: 8, opacity }]} />
            <View style={[styles.submittedRow, { backgroundColor: Colors.gray100 }]}>
                <Animated.View style={[styles.skeletonLine, { width: 80, height: 14, opacity }]} />
                <Animated.View style={[styles.skeletonLine, { width: 60, height: 12, opacity }]} />
            </View>
            <View style={{ flexDirection: 'row', marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.gray100 }}>
                <Animated.View style={[styles.skeletonLine, { width: 70, height: 14, opacity }]} />
                <Animated.View style={[styles.skeletonLine, { width: 60, height: 14, marginLeft: 'auto', opacity }]} />
            </View>
            <Animated.View style={[styles.skeletonLine, { width: '100%', height: 36, marginTop: 8, borderRadius: 8, opacity }]} />
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, padding: 16 },
    headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    statsCard: { backgroundColor: Colors.white, borderRadius: 12, padding: 10, marginBottom: 8, borderWidth: 1, borderColor: Colors.gray200 },
    statsRow: { flexDirection: 'row', gap: 4, marginBottom: 8 },
    statCard: { flex: 1, borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: Colors.gray200 },
    statNum: { fontSize: 20, fontWeight: '700', color: Colors.white },
    statLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
    statNumLight: { fontSize: 20, fontWeight: '700', color: Colors.gray800 },
    statLabelLight: { fontSize: 10, color: Colors.gray600, marginTop: 2 },
    filterCard: { backgroundColor: Colors.white, borderRadius: 10, padding: 6, borderWidth: 1, borderColor: '#e5e7eb' },
    searchAndFilterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    searchRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 10 },
    filterCardSeparator: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 6 },
    filterChipsRow: { flexDirection: 'row', alignItems: 'center' },
    filterScroll: { flex: 1 },
    filterScrollContent: { paddingRight: 2 },
    filterChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', marginRight: 4 },
    filterChipText: { fontSize: 12, color: '#374151' },
    fixedSection: { padding: 8, backgroundColor: Colors.gray50 },
    list: { flex: 1, backgroundColor: Colors.gray50 },
    content: { paddingHorizontal: 8,paddingBottom: 8 },
    listEmptyContainer: { flexGrow: 1 },
    searchInput: { flex: 1, fontSize: 13, color: '#1f2937' },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 8, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    cardTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, lineHeight: 20, flex: 1 },
    urgentBadge: { backgroundColor: Colors.error, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    urgentText: { fontSize: 10, fontWeight: '700', color: Colors.white },
    holdBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.orange500, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    refNo: { fontSize: 11, color: Colors.gray500 },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    submittedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.blue50, borderRadius: 8, padding: 8 },
    submittedText: { fontSize: 13, fontWeight: '600', color: Colors.gray800, flex: 1 },
    submittedDate: { fontSize: 11, color: Colors.gray500 },
    deadlineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, borderWidth: 1, marginTop: 8 },
    emptyCard: { alignItems: 'center', paddingVertical: 48, backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200 },
    emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.gray700, marginTop: 12 },
    emptySubtitle: { fontSize: 13, color: Colors.gray500, marginTop: 6 },
    skeletonStatCard: { backgroundColor: Colors.gray100 },
    skeletonStatBlock: { width: 32, height: 20, backgroundColor: Colors.gray300, borderRadius: 4, marginBottom: 4 },
    skeletonStatLabel: { width: 40, height: 10, backgroundColor: Colors.gray300, borderRadius: 4 },
    skeletonLine: { backgroundColor: Colors.gray200, borderRadius: 4 },
    skeletonBadge: { backgroundColor: Colors.gray200, borderRadius: 8 },
});
