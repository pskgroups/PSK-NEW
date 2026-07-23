import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
    ArrowLeftIcon, NewspaperIcon, Building2Icon, GlobeIcon, ExternalLinkIcon,
    CheckCircle2Icon, XCircleIcon, ClockIcon, SearchIcon, FilterIcon, IndianRupeeIcon,
    ChevronRightIcon, CalendarIcon, UserIcon, FileTextIcon
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface TenderItem {
    id: string;
    title: string;
    amount: string;
    capturedBy: string;
    captureDate: string;
    decision: 'go' | 'no-go' | 'hold';
    decidedDate: string;
    mdNotes: string;
}

const tenderData: Record<string, TenderItem[]> = {
    'Newspaper': [
        { id: 'T001', title: 'Construction of Multi-Storey Govt Office', amount: '₹45 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Good opportunity, proceed' },
        { id: 'T002', title: 'Road Development Project - Phase 2', amount: '₹32 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-14', decision: 'go', decidedDate: '2024-02-16', mdNotes: 'Strong technical match' },
        { id: 'T003', title: 'Water Supply Infrastructure', amount: '₹28 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Approved for bidding' },
        { id: 'T004', title: 'Bridge Construction - Small Scale', amount: '₹8 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-12', decision: 'no-go', decidedDate: '2024-02-14', mdNotes: 'Too small, not worth effort' },
        { id: 'T005', title: 'School Building Renovation', amount: '₹15 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-11', decision: 'go', decidedDate: '2024-02-13', mdNotes: 'Good for portfolio' },
        { id: 'T006', title: 'Sports Complex Development', amount: '₹22 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-10', decision: 'no-go', decidedDate: '2024-02-12', mdNotes: 'Outside our expertise' },
    ],
    'Department': [
        { id: 'T013', title: 'TIDEL Park Extension - Building B', amount: '₹85 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Priority project, full resources' },
        { id: 'T014', title: 'Government Secretariat Complex', amount: '₹120 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-14', decision: 'go', decidedDate: '2024-02-16', mdNotes: 'Major opportunity' },
        { id: 'T015', title: 'Police Headquarters Building', amount: '₹55 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Good experience match' },
    ],
    'Internet': [
        { id: 'T031', title: 'IT Park Development - Phase 3', amount: '₹95 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Strong opportunity' },
        { id: 'T032', title: 'Commercial Complex Development', amount: '₹72 Cr', capturedBy: 'Arun Venkat', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Good potential' },
    ],
    'Portal': [
        { id: 'T039', title: 'Smart City Infrastructure - Zone A', amount: '₹125 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-15', decision: 'go', decidedDate: '2024-02-17', mdNotes: 'Major opportunity, full team' },
        { id: 'T041', title: 'Airport Terminal Expansion', amount: '₹180 Cr', capturedBy: 'Meera Reddy', captureDate: '2024-02-13', decision: 'go', decidedDate: '2024-02-15', mdNotes: 'Premium project' },
    ]
};

const sourceConfigs: Record<string, any> = {
    'Newspaper': { icon: NewspaperIcon, color: '#3b82f6', bg: '#eff6ff', border: '#93c5fd' },
    'Department': { icon: Building2Icon, color: '#a855f7', bg: '#f5f3ff', border: '#d8b4fe' },
    'Internet': { icon: GlobeIcon, color: '#22c55e', bg: '#f0fdf4', border: '#86efac' },
    'Portal': { icon: ExternalLinkIcon, color: '#f97316', bg: '#fff7ed', border: '#fdba74' },
};

export default function SourceDrilldownScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ source: string }>();
    const source = params.source || 'Newspaper';

    const [searchQuery, setSearchQuery] = useState('');
    const [filterDecision, setFilterDecision] = useState('all');

    const tenders = tenderData[source] || [];
    const config = sourceConfigs[source] || sourceConfigs['Newspaper'];
    const Icon = config.icon;

    const filteredTenders = tenders.filter(t => {
        const matchesSearch = searchQuery === '' ||
            t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.id.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesDecision = filterDecision === 'all' || t.decision === filterDecision;
        return matchesSearch && matchesDecision;
    });

    const totalValue = filteredTenders.reduce((acc, t) => {
        const val = parseFloat(t.amount.replace('₹', '').replace(' Cr', ''));
        return acc + val;
    }, 0);

    const goCount = filteredTenders.filter(t => t.decision === 'go').length;
    const noGoCount = filteredTenders.filter(t => t.decision === 'no-go').length;
    const holdCount = filteredTenders.filter(t => t.decision === 'hold').length;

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
        <SafeAreaView style={[styles.safe, { backgroundColor: config.color }]} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>{source}</Text>
                    <Text style={styles.headerSub}>Source-wise tender drilldown</Text>
                </View>
                <View style={styles.headerIconBox}>
                    <Icon width={20} height={20} color={Colors.white} />
                </View>
            </View>

            <View style={styles.container}>
                <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                    {/* Summary Stats */}
                    <View style={styles.statsGrid}>
                        <View style={styles.statCard}>
                            <Text style={styles.statVal}>{filteredTenders.length}</Text>
                            <Text style={styles.statLabel}>Total Tenders</Text>
                        </View>
                        <View style={styles.statCard}>
                            <Text style={styles.statVal}>₹{totalValue}Cr</Text>
                            <Text style={styles.statLabel}>Total Value</Text>
                        </View>
                    </View>

                    {/* Decision Summary */}
                    <View style={styles.decisionRow}>
                        <View style={[styles.decisionBox, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
                            <CheckCircle2Icon width={16} height={16} color="#16a34a" />
                            <Text style={[styles.decisionText, { color: '#15803d' }]}>{goCount} Approved</Text>
                        </View>
                        <View style={[styles.decisionBox, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}>
                            <XCircleIcon width={16} height={16} color="#ef4444" />
                            <Text style={[styles.decisionText, { color: '#b91c1c' }]}>{noGoCount} Rejected</Text>
                        </View>
                        <View style={[styles.decisionBox, { backgroundColor: '#fffbeb', borderColor: '#fef3c7' }]}>
                            <ClockIcon width={16} height={16} color="#f59e0b" />
                            <Text style={[styles.decisionText, { color: '#b45309' }]}>{holdCount} Pending</Text>
                        </View>
                    </View>

                    {/* Search & Filters */}
                    <View style={styles.filterSection}>
                        <View style={styles.searchBox}>
                                <SearchIcon width={18} height={18} color={Colors.gray400} />
                            <TextInput
                                style={styles.searchInput}
                                placeholder="Search tenders..."
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                placeholderTextColor={Colors.gray400}
                            />
                        </View>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
                            {['all', 'go', 'no-go', 'hold'].map(d => (
                                <TouchableOpacity
                                    key={d}
                                    onPress={() => setFilterDecision(d)}
                                    style={[
                                        styles.filterChip,
                                        filterDecision === d && { backgroundColor: config.color, borderColor: config.color }
                                    ]}
                                >
                                    <Text style={[styles.chipText, filterDecision === d && { color: Colors.white }]}>
                                        {d === 'all' ? 'All Decisions' : d === 'go' ? 'Approved' : d === 'no-go' ? 'Rejected' : 'On Hold'}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    {/* Tender List */}
                    {filteredTenders.map((item) => (
                        <TouchableOpacity
                            key={item.id}
                            style={styles.tenderCard}
                            onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: item.id } })}
                        >
                            <View style={styles.cardHeader}>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                        <View style={styles.idBadge}><Text style={styles.idText}>{item.id}</Text></View>
                                        <View style={[
                                            styles.statusBadge,
                                            { backgroundColor: item.decision === 'go' ? '#22c55e20' : item.decision === 'no-go' ? '#ef444420' : '#f59e0b20' }
                                        ]}>
                                            <Text style={[
                                                styles.statusText,
                                                { color: item.decision === 'go' ? '#16a34a' : item.decision === 'no-go' ? '#dc2626' : '#d97706' }
                                            ]}>
                                                {item.decision.toUpperCase()}
                                            </Text>
                                        </View>
                                    </View>
                                    <Text style={styles.tenderTitle}>{item.title}</Text>
                                </View>
                                <Text style={styles.tenderAmount}>{item.amount}</Text>
                            </View>

                            <View style={styles.detailsGrid}>
                                <View style={styles.detailItem}>
                                    <UserIcon width={12} height={12} color={Colors.gray500} />
                                    <Text style={styles.detailLabel}>Captured By: <Text style={styles.detailVal}>{item.capturedBy}</Text></Text>
                                </View>
                                <View style={styles.detailItem}>
                                    <CalendarIcon width={12} height={12} color={Colors.gray500} />
                                    <Text style={styles.detailLabel}>Capture Date: <Text style={styles.detailVal}>{item.captureDate}</Text></Text>
                                </View>
                                <View style={styles.detailItem}>
                                    <ClockIcon width={12} height={12} color={Colors.gray500} />
                                    <Text style={styles.detailLabel}>Decision Date: <Text style={styles.detailVal}>{item.decidedDate}</Text></Text>
                                </View>
                            </View>

                            <View style={styles.notesContainer}>
                                <Text style={styles.notesTitle}>MD's Notes:</Text>
                                <Text style={styles.notesText}>"{item.mdNotes}"</Text>
                            </View>

                            <View style={styles.cardFooter}>
                                <Text style={styles.footerText}>Tap for full details</Text>
                                <ChevronRightIcon width={16} height={16} color={Colors.gray400} />
                            </View>
                        </TouchableOpacity>
                    ))}

                    {filteredTenders.length === 0 && (
                        <View style={styles.emptyState}>
                            <FileTextIcon width={48} height={48} color={Colors.gray300} />
                            <Text style={styles.emptyText}>No tenders found for this filter</Text>
                        </View>
                    )}
                </ScrollView>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1 },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 15, gap: 15 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', marginLeft: -5 },
    headerTitle: { fontSize: 22, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    headerIconBox: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1, backgroundColor: Colors.gray50, borderTopLeftRadius: 30, borderTopRightRadius: 30, marginTop: 10 },
    content: { padding: 20, paddingBottom: 40 },
    statsGrid: { flexDirection: 'row', gap: 15, marginBottom: 20 },
    statCard: { flex: 1, backgroundColor: Colors.white, padding: 15, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
    statVal: { fontSize: 22, fontWeight: '800', color: Colors.gray800 },
    statLabel: { fontSize: 11, color: Colors.gray500, marginTop: 4 },
    decisionRow: { flexDirection: 'row', gap: 8, marginBottom: 25 },
    decisionBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, borderWidth: 1, justifyContent: 'center' },
    decisionText: { fontSize: 10, fontWeight: '700' },
    filterSection: { marginBottom: 20, gap: 12 },
    searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: 15, paddingHorizontal: 15, height: 48, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 2 },
    searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: Colors.gray800 },
    chipScroll: { flexDirection: 'row' },
    filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.gray200, marginRight: 8 },
    chipText: { fontSize: 12, fontWeight: '600', color: Colors.gray600 },
    tenderCard: { backgroundColor: Colors.white, borderRadius: 22, padding: 20, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 12, elevation: 4 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 15 },
    idBadge: { backgroundColor: Colors.gray800, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    idText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    statusText: { fontSize: 9, fontWeight: '800' },
    tenderTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray900, lineHeight: 22, marginTop: 4 },
    tenderAmount: { fontSize: 18, fontWeight: '800', color: Colors.gray900 },
    detailsGrid: { gap: 8, marginBottom: 15 },
    detailItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    detailLabel: { fontSize: 11, color: Colors.gray500 },
    detailVal: { fontWeight: '700', color: Colors.gray700 },
    notesContainer: { backgroundColor: Colors.gray50, borderRadius: 12, padding: 12, marginBottom: 15, borderLeftWidth: 4, borderLeftColor: Colors.gray200 },
    notesTitle: { fontSize: 11, fontWeight: '700', color: Colors.gray600, marginBottom: 4 },
    notesText: { fontSize: 12, color: Colors.gray700, fontStyle: 'italic' },
    cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.gray100 },
    footerText: { fontSize: 11, fontWeight: '600', color: Colors.blue600, textTransform: 'uppercase', letterSpacing: 0.5 },
    emptyState: { alignItems: 'center', paddingVertical: 40 },
    emptyText: { fontSize: 14, color: Colors.gray500, marginTop: 10 },
});
