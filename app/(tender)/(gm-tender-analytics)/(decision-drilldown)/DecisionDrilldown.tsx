import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
    ArrowLeftIcon, CheckCircle2Icon, XCircleIcon, ClockIcon, BarChart3Icon, TrendingUpIcon,
    SearchIcon, FilterIcon, CalendarIcon, UserIcon, FileTextIcon, ChevronRightIcon
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface TenderDecision {
    id: string; title: string; amount: string; capturedBy: string;
    captureDate: string; decision: 'go' | 'no-go' | 'hold'; decidedDate: string;
    mdNotes: string; source: string;
}

const allTenders: TenderDecision[] = [
    { id: 'T001', title: 'Construction of Multi-Storey Govt Office', amount: '₹45 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Good opportunity, proceed', source: 'Newspaper' },
    { id: 'T002', title: 'Road Development Project - Phase 2', amount: '₹32 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-14', decision: 'go', decidedDate: '2024-02-16', mdNotes: 'Strong technical match', source: 'Newspaper' },
    { id: 'T003', title: 'Water Supply Infrastructure', amount: '₹28 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Approved for bidding', source: 'Newspaper' },
    { id: 'T004', title: 'Bridge Construction - Small Scale', amount: '₹8 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-12', decision: 'no-go', decidedDate: '2024-02-14', mdNotes: 'Too small, not worth effort', source: 'Newspaper' },
    { id: 'T005', title: 'School Building Renovation', amount: '₹15 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-11', decision: 'go', decidedDate: '2024-02-13', mdNotes: 'Good for portfolio', source: 'Newspaper' },
    { id: 'T006', title: 'Sports Complex Development', amount: '₹22 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-10', decision: 'no-go', decidedDate: '2024-02-12', mdNotes: 'Outside our expertise', source: 'Newspaper' },
    { id: 'T007', title: 'Metro Station Construction', amount: '₹65 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-09', decision: 'go', decidedDate: '2024-02-11', mdNotes: 'Strategic opportunity', source: 'Newspaper' },
    { id: 'T009', title: 'Park Development Project', amount: '₹12 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-07', decision: 'hold', decidedDate: '2024-02-09', mdNotes: 'Wait for more details', source: 'Newspaper' },
    { id: 'T013', title: 'TIDEL Park Extension - Building B', amount: '₹85 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Priority project, full resources', source: 'Department' },
    { id: 'T014', title: 'Government Secretariat Complex', amount: '₹120 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-14', decision: 'go', decidedDate: '2024-02-16', mdNotes: 'Major opportunity', source: 'Department' },
    { id: 'T015', title: 'Police Headquarters Building', amount: '₹55 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Good experience match', source: 'Department' },
    { id: 'T019', title: 'Municipal Corporation Building', amount: '₹52 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-09', decision: 'go', decidedDate: '2024-02-11', mdNotes: 'Excellent opportunity', source: 'Department' },
    { id: 'T020', title: 'Fire Station - New Facility', amount: '₹18 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-08', decision: 'no-go', decidedDate: '2024-02-10', mdNotes: 'Limited resources available', source: 'Department' },
    { id: 'T027', title: 'Rural Development Office', amount: '₹22 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-01', decision: 'hold', decidedDate: '2024-02-03', mdNotes: 'Need more information', source: 'Department' },
    { id: 'T028', title: 'Tourism Department Building', amount: '₹28 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-01-31', decision: 'hold', decidedDate: '2024-02-02', mdNotes: 'Under review', source: 'Department' },
    { id: 'T031', title: 'IT Park Development - Phase 3', amount: '₹95 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Strong opportunity', source: 'Internet' },
    { id: 'T032', title: 'Commercial Complex Development', amount: '₹72 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Good potential', source: 'Internet' },
    { id: 'T033', title: 'Industrial Shed Construction', amount: '₹38 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-11', decision: 'no-go', decidedDate: '2024-02-13', mdNotes: 'Not our core expertise', source: 'Internet' },
    { id: 'T037', title: 'Convention Center Building', amount: '₹65 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-03', decision: 'hold', decidedDate: '2024-02-05', mdNotes: 'Need detailed analysis', source: 'Internet' },
    { id: 'T039', title: 'Smart City Infrastructure - Zone A', amount: '₹125 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Major opportunity, full team', source: 'Portal' },
    { id: 'T040', title: 'Highway Development - 50km Stretch', amount: '₹95 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-14', decision: 'go', decidedDate: '2024-02-16', mdNotes: 'Good experience match', source: 'Portal' },
    { id: 'T041', title: 'Airport Terminal Expansion', amount: '₹180 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Premium project', source: 'Portal' },
    { id: 'T044', title: 'Metro Rail Extension - 15km', amount: '₹220 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-10', decision: 'go', decidedDate: '2024-02-12', mdNotes: 'Major infrastructure project', source: 'Portal' },
    { id: 'T047', title: 'Industrial Zone Development', amount: '₹55 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-07', decision: 'no-go', decidedDate: '2024-02-09', mdNotes: 'Outside target geography', source: 'Portal' },
    { id: 'T050', title: 'Expressway Service Area Development', amount: '₹35 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-04', decision: 'hold', decidedDate: '2024-02-06', mdNotes: 'Awaiting partner confirmation', source: 'Portal' },
];

const decisionConfig = {
        go: { color: Colors.success, bg: Colors.green100, border: Colors.green200, icon: <CheckCircle2Icon width={16} height={16} color={Colors.success} />, label: 'Go / Approved', headerColor: Colors.green600 },
    'no-go': { color: Colors.error, bg: Colors.red100, border: Colors.red200, icon: <XCircleIcon width={16} height={16} color={Colors.error} />, label: 'No-Go / Rejected', headerColor: Colors.red600 },
    hold: { color: Colors.warning, bg: '#fef3c7', border: '#fde68a', icon: <ClockIcon width={16} height={16} color={Colors.warning} />, label: 'Hold / Pending', headerColor: '#d97706' },
};

const sourceColors: Record<string, string> = {
    Newspaper: Colors.orange600,
    Department: Colors.blue600,
    Internet: Colors.green600,
    Portal: Colors.purple600,
};

export default function DecisionDrilldownScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ decision?: string }>();
    const [activeDecision, setActiveDecision] = useState<'go' | 'no-go' | 'hold'>(
        (params.decision as 'go' | 'no-go' | 'hold') || 'go'
    );
    const [searchQuery, setSearchQuery] = useState('');
    const [filterSource, setFilterSource] = useState('all');

    const goCount = allTenders.filter(t => t.decision === 'go').length;
    const noGoCount = allTenders.filter(t => t.decision === 'no-go').length;
    const holdCount = allTenders.filter(t => t.decision === 'hold').length;

    const filtered = allTenders.filter(t => {
        if (t.decision !== activeDecision) return false;
        if (searchQuery && !t.title.toLowerCase().includes(searchQuery.toLowerCase()) && !t.id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        if (filterSource !== 'all' && t.source !== filterSource) return false;
        return true;
    });

    const cfg = decisionConfig[activeDecision];
    const sources = ['all', 'Newspaper', 'Department', 'Internet', 'Portal'];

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
        <SafeAreaView style={[styles.safe, { backgroundColor: cfg.headerColor }]} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Decision Drilldown</Text>
                    <Text style={styles.headerSub}>Approval decisions & outcomes</Text>
                </View>
                <BarChart3Icon width={22} height={22} color={Colors.white} />
            </View>

            {/* Decision Tabs */}
            <View style={styles.tabsRow}>
                {([['go', goCount], ['no-go', noGoCount], ['hold', holdCount]] as Array<['go' | 'no-go' | 'hold', number]>).map(([key, count]) => {
                    const c = decisionConfig[key];
                    const active = activeDecision === key;
                    return (
                        <TouchableOpacity
                            key={key}
                            style={[styles.tab, active && { backgroundColor: Colors.white }]}
                            onPress={() => setActiveDecision(key)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.tabCount, { color: active ? c.headerColor : 'rgba(255,255,255,0.8)' }]}>{count}</Text>
                            <Text style={[styles.tabLabel, { color: active ? c.headerColor : 'rgba(255,255,255,0.7)' }]}>
                                {key === 'go' ? 'Go' : key === 'no-go' ? 'No-Go' : 'Hold'}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Status Banner */}
                <View style={[styles.bannerCard, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={[styles.bannerIcon, { backgroundColor: cfg.color + '20' }]}>
                            {cfg.icon}
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: cfg.headerColor, marginBottom: 2 }}>{cfg.label}</Text>
                            <Text style={{ fontSize: 12, color: cfg.headerColor + 'cc' }}>{filtered.length} tenders • Tap to view tender details</Text>
                        </View>
                    </View>
                </View>

                {/* Search */}
                <View style={styles.searchBox}>
                    <SearchIcon width={16} height={16} color={Colors.gray400} />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search by name or ID..."
                        placeholderTextColor={Colors.gray400}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                </View>

                {/* Source Filter */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
                    <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 2 }}>
                        {sources.map(s => (
                            <TouchableOpacity
                                key={s}
                                style={[styles.sourceChip, filterSource === s && { backgroundColor: cfg.color, borderColor: cfg.color }]}
                                onPress={() => setFilterSource(s)}
                            >
                                <Text style={[styles.sourceChipText, filterSource === s && { color: Colors.white }]}>
                                    {s === 'all' ? 'All Sources' : s}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </ScrollView>

                {/* Tender List */}
                {filtered.length === 0 ? (
                    <View style={styles.emptyState}>
                        <FileTextIcon width={40} height={40} color={Colors.gray300} />
                        <Text style={{ fontSize: 14, color: Colors.gray500, marginTop: 10 }}>No tenders found</Text>
                    </View>
                ) : (
                    filtered.map((t) => (
                        <TouchableOpacity
                            key={t.id}
                            style={[styles.tenderCard, { borderLeftColor: cfg.color }]}
                            onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: t.id } })}
                            activeOpacity={0.85}
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.tenderTitle} numberOfLines={2}>{t.title}</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                        <View style={[styles.sourceDot, { backgroundColor: sourceColors[t.source] || Colors.gray400 }]} />
                                        <Text style={{ fontSize: 11, color: Colors.gray500 }}>{t.source}</Text>
                                        <Text style={{ fontSize: 11, color: Colors.gray400 }}>• {t.id}</Text>
                                    </View>
                                </View>
                                <ChevronRightIcon width={18} height={18} color={Colors.gray400} />
                            </View>

                            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 10, color: Colors.gray500 }}>Tender Value</Text>
                                    <Text style={{ fontSize: 14, fontWeight: '700', color: cfg.color }}>{t.amount}</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 10, color: Colors.gray500 }}>Captured By</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                        <UserIcon width={11} height={11} color={Colors.gray500} />
                                        <Text style={{ fontSize: 12, color: Colors.gray700 }}>{t.capturedBy}</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={[styles.notesBox, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
                                <Text style={{ fontSize: 11, color: cfg.headerColor }}>
                                    <Text style={{ fontWeight: '700' }}>MD Notes: </Text>{t.mdNotes}
                                </Text>
                            </View>

                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <CalendarIcon width={11} height={11} color={Colors.gray500} />
                                    <Text style={{ fontSize: 11, color: Colors.gray500 }}>Captured: {t.captureDate}</Text>
                                </View>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                    <CalendarIcon width={11} height={11} color={Colors.gray500} />
                                    <Text style={{ fontSize: 11, color: Colors.gray500 }}>Decided: {t.decidedDate}</Text>
                                </View>
                            </View>
                        </TouchableOpacity>
                    ))
                )}

                {/* Summary */}
                <View style={styles.summaryCard}>
                    <Text style={styles.summaryTitle}>📊 Decision Summary</Text>
                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                        {[
                            { label: 'Go', count: goCount, color: Colors.success },
                            { label: 'No-Go', count: noGoCount, color: Colors.error },
                            { label: 'Hold', count: holdCount, color: Colors.warning },
                        ].map((d, i) => (
                            <View key={i} style={[styles.summaryItem, { borderColor: d.color + '40', borderWidth: 1 }]}>
                                <Text style={{ fontSize: 20, fontWeight: '700', color: d.color }}>{d.count}</Text>
                                <Text style={{ fontSize: 11, color: Colors.gray600 }}>{d.label}</Text>
                            </View>
                        ))}
                    </View>
                    <View style={{ marginTop: 12, gap: 8 }}>
                        <View style={styles.progressBg}>
                            <View style={[styles.progressFill, { width: `${(goCount / allTenders.length) * 100}%` as any, backgroundColor: Colors.success }]} />
                        </View>
                        <Text style={{ fontSize: 11, color: Colors.gray600 }}>
                            Approval rate: {((goCount / allTenders.length) * 100).toFixed(1)}% ({goCount}/{allTenders.length} tenders approved)
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    tabsRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
    tab: { flex: 1, borderRadius: 10, paddingVertical: 8, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)' },
    tabCount: { fontSize: 20, fontWeight: '700' },
    tabLabel: { fontSize: 11, marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 12 },
    bannerCard: { flexDirection: 'row', borderWidth: 1, borderRadius: 12, padding: 12 },
    bannerIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Colors.white, borderRadius: 10, borderWidth: 1, borderColor: Colors.gray200, paddingHorizontal: 12, height: 44 },
    searchInput: { flex: 1, fontSize: 14, color: Colors.gray800 },
    sourceChip: { borderWidth: 1, borderColor: Colors.gray200, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: Colors.white },
    sourceChipText: { fontSize: 12, fontWeight: '600', color: Colors.gray600 },
    emptyState: { alignItems: 'center', paddingVertical: 40 },
    tenderCard: { backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.gray200, borderLeftWidth: 4, padding: 14, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2 },
    tenderTitle: { fontSize: 13, fontWeight: '700', color: Colors.gray800, lineHeight: 18 },
    sourceDot: { width: 8, height: 8, borderRadius: 4 },
    notesBox: { borderWidth: 1, borderRadius: 8, padding: 8 },
    summaryCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    summaryTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    summaryItem: { flex: 1, backgroundColor: Colors.gray50, borderRadius: 10, padding: 12, alignItems: 'center' },
    progressBg: { height: 8, backgroundColor: Colors.gray100, borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 4 },
});
