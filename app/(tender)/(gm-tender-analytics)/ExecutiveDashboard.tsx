import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import {
    ArrowLeftIcon,
    FileTextIcon,
    NewspaperIcon,
    Building2Icon,
    GlobeIcon,
    ExternalLinkIcon,
    TrendingUpIcon,
    TrendingDownIcon,
    CheckCircle2Icon,
    XCircleIcon,
    ClockIcon,
    BellIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

const sourceData = [
    {
        source: 'Newspaper',
        icon: NewspaperIcon,
        count: 12,
        go: 8,
        noGo: 3,
        hold: 1,
        color: '#3b82f6', // blue-500
        bgColor: '#eff6ff', // blue-50
        borderColor: '#93c5fd', // blue-300
    },
    {
        source: 'Department',
        icon: Building2Icon,
        count: 18,
        go: 14,
        noGo: 2,
        hold: 2,
        color: '#a855f7', // purple-500
        bgColor: '#f5f3ff', // purple-50
        borderColor: '#d8b4fe', // purple-300
    },
    {
        source: 'Internet',
        icon: GlobeIcon,
        count: 8,
        go: 5,
        noGo: 2,
        hold: 1,
        color: '#22c55e', // green-500
        bgColor: '#f0fdf4', // green-50
        borderColor: '#86efac', // green-300
    },
    {
        source: 'Portal',
        icon: ExternalLinkIcon,
        count: 15,
        go: 11,
        noGo: 3,
        hold: 1,
        color: '#f97316', // orange-500
        bgColor: '#fff7ed', // orange-50
        borderColor: '#fdba74', // orange-300
    },
];

export default function ExecutiveDashboardScreen() {
    const router = useRouter();

    const totalTenders = sourceData.reduce((acc, item) => acc + item.count, 0);
    const totalGo = sourceData.reduce((acc, item) => acc + item.go, 0);
    const totalNoGo = sourceData.reduce((acc, item) => acc + item.noGo, 0);
    const totalHold = sourceData.reduce((acc, item) => acc + item.hold, 0);

    const approvalRate = ((totalGo / totalTenders) * 100).toFixed(1);

    const ProgressBar = ({ percentage, color }: { percentage: string; color: string }) => (
        <View style={styles.progressContainer}>
            <View style={[styles.progressFill, { width: `${percentage}%` as any, backgroundColor: color }]} />
        </View>
    );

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
                <View style={styles.headerContent}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Tender Analytics</Text>
                        <Text style={styles.headerSub}>Source-wise capture & decision tracking</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push({ pathname: '/(tender)/(tender-notifications)/TenderNotifications' })} style={styles.backBtn}>
                        <BellIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Summary Cards */}
                <View style={styles.summaryGrid}>
                    <View style={styles.summaryCard}>
                        <View style={styles.summaryCardTop}>
                            <FileTextIcon width={32} height={32} color="#0066CC" />
                            <View style={styles.badge}><Text style={styles.badgeText}>Total</Text></View>
                        </View>
                        <Text style={styles.summaryVal}>{totalTenders}</Text>
                        <Text style={styles.summaryLabel}>Tenders Captured</Text>
                    </View>

                    <View style={[styles.summaryCard, { backgroundColor: '#f0fdf4', borderColor: '#86efac' }]}>
                        <View style={styles.summaryCardTop}>
                            <CheckCircle2Icon width={32} height={32} color="#16a34a" />
                            <TrendingUpIcon width={20} height={20} color="#16a34a" />
                        </View>
                        <Text style={[styles.summaryVal, { color: '#15803d' }]}>{approvalRate}%</Text>
                        <Text style={[styles.summaryLabel, { color: '#15803d' }]}>Approval Rate</Text>
                    </View>
                </View>

                {/* Overall Decision Status */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Overall Decision Status</Text>
                    <Text style={styles.sectionSub}>Tap any decision to view all tenders</Text>
                    <View style={styles.decisionGrid}>
                        <TouchableOpacity
                            style={[styles.decisionCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}
                            onPress={() => router.push({ pathname: '/(tender)/(gm-tender-analytics)/(decision-drilldown)/DecisionDrilldown', params: { decision: 'go' } })}
                        >
                            <View style={[styles.decisionIcon, { backgroundColor: '#22c55e' }]}><CheckCircle2Icon width={24} height={24} color={Colors.white} /></View>
                            <Text style={[styles.decisionVal, { color: '#15803d' }]}>{totalGo}</Text>
                            <Text style={styles.decisionLabel}>Go / Approved</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.decisionCard, { backgroundColor: '#fef2f2', borderColor: '#fecaca' }]}
                            onPress={() => router.push({ pathname: '/(tender)/(gm-tender-analytics)/(decision-drilldown)/DecisionDrilldown', params: { decision: 'no-go' } })}
                        >
                            <View style={[styles.decisionIcon, { backgroundColor: '#ef4444' }]}><XCircleIcon width={24} height={24} color={Colors.white} /></View>
                            <Text style={[styles.decisionVal, { color: '#b91c1c' }]}>{totalNoGo}</Text>
                            <Text style={styles.decisionLabel}>No-Go / Rejected</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.decisionCard, { backgroundColor: '#fffbeb', borderColor: '#fef3c7' }]}
                            onPress={() => router.push({ pathname: '/(tender)/(gm-tender-analytics)/(decision-drilldown)/DecisionDrilldown', params: { decision: 'hold' } })}
                        >
                            <View style={[styles.decisionIcon, { backgroundColor: '#f59e0b' }]}><ClockIcon width={24} height={24} color={Colors.white} /></View>
                            <Text style={[styles.decisionVal, { color: '#b45309' }]}>{totalHold}</Text>
                            <Text style={styles.decisionLabel}>Hold / Pending</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Source-wise Breakdown */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Source-wise Analysis</Text>
                    <Text style={styles.sectionSub}>Tap any source to view detailed breakdown</Text>
                    {sourceData.map((item) => {
                        const Icon = item.icon;
                        const goPct = ((item.go / item.count) * 100).toFixed(0);
                        const noGoPct = ((item.noGo / item.count) * 100).toFixed(0);
                        const holdPct = ((item.hold / item.count) * 100).toFixed(0);

                        return (
                            <TouchableOpacity
                                key={item.source}
                                style={[styles.sourceCard, { backgroundColor: item.bgColor, borderColor: item.borderColor }]}
                                onPress={() => router.push({ pathname: '/(tender)/(gm-tender-analytics)/(source-drilldown)/SourceDrilldown', params: { source: item.source } })}
                            >
                                <View style={styles.sourceHeader}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                                        <View style={[styles.sourceIconBox, { backgroundColor: item.color }]}><Icon width={20} height={20} color={Colors.white} /></View>
                                        <View>
                                            <Text style={styles.sourceName}>{item.source}</Text>
                                            <Text style={styles.sourceSub}>Total captured</Text>
                                        </View>
                                    </View>
                                    <Text style={styles.sourceCount}>{item.count}</Text>
                                </View>

                                <View style={styles.progressStack}>
                                    <View style={styles.progressRow}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <CheckCircle2Icon width={14} height={14} color="#16a34a" />
                                            <Text style={styles.progressLabel}>Go</Text>
                                        </View>
                                        <Text style={styles.progressVal}>{item.go} ({goPct}%)</Text>
                                    </View>
                                    <ProgressBar percentage={goPct} color="#22c55e" />

                                    <View style={styles.progressRow}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <XCircleIcon width={14} height={14} color="#dc2626" />
                                            <Text style={styles.progressLabel}>No-Go</Text>
                                        </View>
                                        <Text style={styles.progressVal}>{item.noGo} ({noGoPct}%)</Text>
                                    </View>
                                    <ProgressBar percentage={noGoPct} color="#ef4444" />

                                    <View style={styles.progressRow}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <ClockIcon width={14} height={14} color="#d97706" />
                                            <Text style={styles.progressLabel}>Hold</Text>
                                        </View>
                                        <Text style={styles.progressVal}>{item.hold} ({holdPct}%)</Text>
                                    </View>
                                    <ProgressBar percentage={holdPct} color="#f59e0b" />
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* Performance Insights */}
                <View style={[styles.section, { marginBottom: 30 }]}>
                    <Text style={styles.sectionTitle}>Performance Insights</Text>
                    <View style={styles.insightsCard}>
                        <View style={styles.insightItem}>
                            <TrendingUpIcon width={18} height={18} color="#16a34a" />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.insightTitle}>Best Performing Source</Text>
                                <Text style={styles.insightText}>
                                    <Text style={{ fontWeight: '700', color: '#a855f7' }}>Department</Text> - 77.8% approval rate (14 out of 18)
                                </Text>
                            </View>
                        </View>
                        <View style={styles.insightItem}>
                            <TrendingDownIcon width={18} height={18} color="#d97706" />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.insightTitle}>Needs Attention</Text>
                                <Text style={styles.insightText}>
                                    <Text style={{ fontWeight: '700', color: '#a855f7' }}>Internet</Text> - Only 62.5% approval rate
                                </Text>
                            </View>
                        </View>
                        <View style={styles.insightItem}>
                            <FileTextIcon width={18} height={18} color="#0066CC" />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.insightTitle}>Total Contribution</Text>
                                <Text style={styles.insightText}>
                                    You've captured <Text style={{ fontWeight: '700', color: '#a855f7' }}>{totalTenders} tenders</Text> with {totalGo} approved for bidding
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, paddingBottom: 20 },
    headerContent: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, gap: 15 },
    backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 24, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 20 },
    summaryGrid: { flexDirection: 'row', gap: 15, marginTop: -20, marginBottom: 25 },
    summaryCard: { flex: 1, backgroundColor: Colors.white, borderRadius: 18, borderWidth: 2, borderColor: Colors.gray200, padding: 15, shadowColor: Colors.black, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 4 },
    summaryCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    badge: { backgroundColor: '#0066CC', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    badgeText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
    summaryVal: { fontSize: 28, fontWeight: '800', color: Colors.gray800 },
    summaryLabel: { fontSize: 11, color: Colors.gray500, marginTop: 2 },
    section: { marginBottom: 25 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: Colors.gray800, marginBottom: 4 },
    sectionSub: { fontSize: 12, color: Colors.gray500, marginBottom: 12 },
    decisionGrid: { flexDirection: 'row', gap: 10 },
    decisionCard: { flex: 1, borderRadius: 16, borderWidth: 2, padding: 15, alignItems: 'center' },
    decisionIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
    decisionVal: { fontSize: 22, fontWeight: '800' },
    decisionLabel: { fontSize: 10, color: Colors.gray600, textAlign: 'center', marginTop: 2 },
    sourceCard: { borderRadius: 18, borderWidth: 2, padding: 20, marginBottom: 15, shadowColor: Colors.black, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
    sourceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    sourceIconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    sourceName: { fontSize: 16, fontWeight: '700', color: Colors.gray800 },
    sourceSub: { fontSize: 12, color: Colors.gray500 },
    sourceCount: { fontSize: 28, fontWeight: '800', color: Colors.gray800 },
    progressStack: { gap: 10 },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    progressLabel: { fontSize: 13, color: Colors.gray700 },
    progressVal: { fontSize: 13, fontWeight: '700', color: Colors.gray800 },
    progressContainer: { height: 8, backgroundColor: 'rgba(0,0,0,0.05)', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 4 },
    insightsCard: { backgroundColor: '#f5f3ff', borderRadius: 18, borderWidth: 2, borderColor: '#c7d2fe', padding: 12, gap: 10 },
    insightItem: { flexDirection: 'row', gap: 12, padding: 12, backgroundColor: Colors.white, borderRadius: 12 },
    insightTitle: { fontSize: 13, fontWeight: '700', color: Colors.gray800 },
    insightText: { fontSize: 11, color: Colors.gray600, marginTop: 2 },
});
