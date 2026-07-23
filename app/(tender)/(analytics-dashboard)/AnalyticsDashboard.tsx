import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    BackHandler,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
    ArrowLeftIcon,
    BellIcon,
    UserIcon,
    TrendingUpIcon,
    TrendingDownIcon,
    AlertTriangleIcon,
    FileTextIcon,
    IndianRupeeIcon,
    UsersIcon,
    ClockIcon,
    BarChart3Icon,
    PieChartIcon,
    ActivityIcon,
    AwardIcon,
    BriefcaseIcon,
    Building2Icon,
    ChevronRightIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import Dropdown from '@/components/ui/dropdown';
// import { Select } from '@/components/ui/select';
import { useUserContext } from '@/context/UserContext';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MissedDeadline {
    id: string;
    tenderTitle: string;
    referenceNo: string;
    deadlineDate: string;
    daysMissed: number;
    assignedTo: string;
    status: 'missed-submission' | 'missed-document' | 'missed-meeting';
    severity: 'critical' | 'high' | 'medium';
}

interface CompetitorData {
    name: string;
    encounterCount: number;
    winRate: number;
    avgBidDifference: string;
    recentTenders: string[];
    strength: 'high' | 'medium' | 'low';
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const stats = {
    totalTenders: 48,
    activeTenders: 8,
    submittedTenders: 12,
    wonTenders: 18,
    lostTenders: 10,
    pendingApprovals: 5,
    totalValue: '₹425 Cr',
    winRate: 64.3,
    avgBidValue: '₹23.6 Cr',
};

const missedDeadlines: MissedDeadline[] = [
    {
        id: 'MD001',
        tenderTitle: 'Smart City Phase 2 - Infrastructure Development',
        referenceNo: 'TN/TNUDF/2026/089',
        deadlineDate: '2026-01-28',
        daysMissed: 3,
        assignedTo: 'Meera Reddy',
        status: 'missed-submission',
        severity: 'critical',
    },
    {
        id: 'MD002',
        tenderTitle: 'District Hospital - Emergency Block',
        referenceNo: 'TN/HEALTH/2026/054',
        deadlineDate: '2026-01-29',
        daysMissed: 2,
        assignedTo: 'Arun Venkat',
        status: 'missed-document',
        severity: 'high',
    },
    {
        id: 'MD003',
        tenderTitle: 'Government College - Library Building',
        referenceNo: 'TN/DOTE/2026/023',
        deadlineDate: '2026-01-30',
        daysMissed: 1,
        assignedTo: 'Meera Reddy',
        status: 'missed-meeting',
        severity: 'medium',
    },
];

const competitors: CompetitorData[] = [
    {
        name: 'L&T Construction',
        encounterCount: 24,
        winRate: 41.7,
        avgBidDifference: '-3.2%',
        recentTenders: ['TIDEL Park Phase 3', 'Metro Rail Extension', 'Smart City Project'],
        strength: 'high',
    },
    {
        name: 'NCC Limited',
        encounterCount: 18,
        winRate: 55.6,
        avgBidDifference: '+2.8%',
        recentTenders: ['Government Hospital', 'Educational Campus'],
        strength: 'medium',
    },
    {
        name: 'Shapoorji Pallonji',
        encounterCount: 15,
        winRate: 60.0,
        avgBidDifference: '+5.1%',
        recentTenders: ['Office Complex', 'Road Infrastructure'],
        strength: 'medium',
    },
    {
        name: 'Hindustan Construction',
        encounterCount: 12,
        winRate: 75.0,
        avgBidDifference: '+8.4%',
        recentTenders: ['Bridge Project', 'Water Treatment Plant'],
        strength: 'low',
    },
    {
        name: 'Gammon India',
        encounterCount: 10,
        winRate: 70.0,
        avgBidDifference: '+6.7%',
        recentTenders: ['Metro Station', 'Flyover Construction'],
        strength: 'low',
    },
];

const performanceData = {
    thisMonth: { submissions: 4, wins: 2, losses: 1, pending: 3 },
    lastMonth: { submissions: 5, wins: 3, losses: 2, pending: 0 },
    trend: 'up',
};

const categoryAnalysis = [
    { category: 'Building Construction', count: 15, value: '₹185 Cr', winRate: 73.3 },
    { category: 'Infrastructure', count: 12, value: '₹142 Cr', winRate: 66.7 },
    { category: 'Metro Projects', count: 8, value: '₹76 Cr', winRate: 50.0 },
    { category: 'Educational', count: 7, value: '₹54 Cr', winRate: 71.4 },
    { category: 'Healthcare', count: 6, value: '₹48 Cr', winRate: 66.7 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const getSeverityStyle = (severity: string): { bg: string; text: string; border: string } => {
    switch (severity) {
        case 'critical': return { bg: Colors.red100, text: Colors.red700, border: Colors.red200 };
        case 'high': return { bg: Colors.orange100, text: Colors.orange700, border: Colors.orange200 };
        case 'medium': return { bg: '#fef9c3', text: '#854d0e', border: '#fef08a' };
        default: return { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray300 };
    }
};

const getStrengthColor = (strength: string): string => {
    switch (strength) {
        case 'high': return Colors.red600;
        case 'medium': return Colors.orange600;
        case 'low': return Colors.green600;
        default: return Colors.gray600;
    }
};

// ─── Progress Bar Component ───────────────────────────────────────────────────

const ProgressBar = ({ value, height = 8, color = Colors.primary }: { value: number; height?: number; color?: string }) => (
    <View style={[styles.progressBg, { height }]}>
        <View style={[styles.progressFill, { width: `${Math.min(value, 100)}%`, height, backgroundColor: color }]} />
    </View>
);

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function MDDashboardScreen() {
    const router = useRouter();
    const [timeFilter, setTimeFilter] = useState('month');
    const { user } = useUserContext();
      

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
        <View style={styles.safe}>
            {/* ── Header ── */}
            <View style={styles.headerGradient}>
                {/* Top row */}
                <View style={styles.headerTopRow}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>

                    <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.headerTitle}>MD Dashboard</Text>
                        <Text style={styles.headerSub}>Analytics &amp; Reports</Text>
                    </View>
                </View>
            </View>

            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* ── Key Metrics Grid ── */}
                <View style={styles.metricsGrid}>
                    {/* Total Tenders */}
                    <View style={[styles.metricCard, { backgroundColor: Colors.blue600 }]}>
                        <View style={styles.metricTopRow}>
                            <FileTextIcon width={28} height={28} color="rgba(255,255,255,0.8)" />
                            <TrendingUpIcon width={18} height={18} color="rgba(255,255,255,0.6)" />
                        </View>
                        <Text style={styles.metricValue}>{stats.totalTenders}</Text>
                        <Text style={styles.metricLabel}>Total Tenders</Text>
                    </View>

                    {/* Won Tenders */}
                    <View style={[styles.metricCard, { backgroundColor: Colors.green600 }]}>
                        <View style={styles.metricTopRow}>
                            <AwardIcon width={28} height={28} color="rgba(255,255,255,0.8)" />
                            <View style={styles.winRatePill}>
                                <Text style={styles.winRatePillText}>{stats.winRate}%</Text>
                            </View>
                        </View>
                        <Text style={styles.metricValue}>{stats.wonTenders}</Text>
                        <Text style={styles.metricLabel}>Won Tenders</Text>
                    </View>

                    {/* Total Value */}
                    <View style={[styles.metricCard, { backgroundColor: Colors.purple600 }]}>
                        <View style={styles.metricTopRow}>
                            <IndianRupeeIcon width={28} height={28} color="rgba(255,255,255,0.8)" />
                            <TrendingUpIcon width={18} height={18} color="rgba(255,255,255,0.6)" />
                        </View>
                        <Text style={styles.metricValue}>{stats.totalValue}</Text>
                        <Text style={styles.metricLabel}>Total Value</Text>
                    </View>

                    {/* Active Tenders */}
                    <View style={[styles.metricCard, { backgroundColor: Colors.orange600 }]}>
                        <View style={styles.metricTopRow}>
                            <ClockIcon width={28} height={28} color="rgba(255,255,255,0.8)" />
                            <View style={styles.winRatePill}>
                                <Text style={styles.winRatePillText}>{stats.pendingApprovals}</Text>
                            </View>
                        </View>
                        <Text style={styles.metricValue}>{stats.activeTenders}</Text>
                        <Text style={styles.metricLabel}>Active Tenders</Text>
                    </View>
                </View>

                {/* ── Pending Approvals Alert ── */}
                {stats.pendingApprovals > 0 && (
                    <TouchableOpacity
                        style={styles.approvalAlert}
                        onPress={() => router.push({ pathname: '/(tender)/(pending-approvals)/TenderApprovals' })}
                        activeOpacity={0.85}
                    >
                        <View style={styles.approvalAlertIcon}>
                            <BriefcaseIcon width={20} height={20} color={Colors.white} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.approvalAlertTitle}>Pending Approvals</Text>
                            <Text style={styles.approvalAlertSub}>
                                {stats.pendingApprovals} tender submissions awaiting your review
                            </Text>
                        </View>
                        <ChevronRightIcon width={20} height={20} color={Colors.orange600} />
                    </TouchableOpacity>
                )}

                {/* ── Missed Deadlines ── */}
                <View style={styles.card}>
                    {/* Section header */}
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionHeaderLeft}>
                            <View style={[styles.sectionIconBox, { backgroundColor: Colors.red100 }]}>
                                <AlertTriangleIcon width={18} height={18} color={Colors.red600} />
                            </View>
                            <View>
                                <Text style={styles.cardTitle}>Missed Deadlines</Text>
                                <Text style={styles.cardSub}>{missedDeadlines.length} alerts</Text>
                            </View>
                        </View>
                        <View style={[styles.countBadge, { backgroundColor: Colors.red100 }]}>
                            <Text style={[styles.countBadgeText, { color: Colors.red700 }]}>
                                {missedDeadlines.length}
                            </Text>
                        </View>
                    </View>

                    {/* Deadline items */}
                    <View style={{ gap: 10 }}>
                        {missedDeadlines.map((deadline) => {
                            const sc = getSeverityStyle(deadline.severity);
                            return (
                                <View
                                    key={deadline.id}
                                    style={[styles.deadlineItem, { backgroundColor: Colors.red50, borderColor: Colors.red200 }]}
                                >
                                    {/* Title + severity badge */}
                                    <View style={styles.deadlineTopRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.deadlineTitle} numberOfLines={2}>
                                                {deadline.tenderTitle}
                                            </Text>
                                            <Text style={styles.deadlineRef}>{deadline.referenceNo}</Text>
                                        </View>
                                        <View style={[styles.severityBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                                            <Text style={[styles.severityText, { color: sc.text }]}>
                                                {deadline.severity.toUpperCase()}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Meta info */}
                                    <View style={styles.deadlineMeta}>
                                        <View style={styles.deadlineMetaItem}>
                                            <ClockIcon width={12} height={12} color={Colors.gray600} />
                                            <Text style={styles.deadlineMetaText}>
                                                Missed by {deadline.daysMissed} day{deadline.daysMissed > 1 ? 's' : ''}
                                            </Text>
                                        </View>
                                        <View style={styles.deadlineMetaItem}>
                                            <UserIcon width={12} height={12} color={Colors.gray600} />
                                            <Text style={styles.deadlineMetaText}>{deadline.assignedTo}</Text>
                                        </View>
                                    </View>

                                    {/* Overdue progress bar */}
                                    <View style={styles.deadlineProgressRow}>
                                        <View style={styles.deadlineProgressBg}>
                                            <View style={styles.deadlineProgressFill} />
                                        </View>
                                        <Text style={styles.overdueText}>Overdue</Text>
                                    </View>
                                </View>
                            );
                        })}
                    </View>
                </View>

                {/* ── Competitor Intelligence ── */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <View style={styles.sectionHeaderLeft}>
                            <View style={[styles.sectionIconBox, { backgroundColor: Colors.purple100 }]}>
                                <UsersIcon width={18} height={18} color={Colors.purple600} />
                            </View>
                            <View>
                                <Text style={styles.cardTitle}>Competitor Analysis</Text>
                                <Text style={styles.cardSub}>From meeting records</Text>
                            </View>
                        </View>
                        <View style={[styles.countBadge, { backgroundColor: Colors.purple100 }]}>
                            <Text style={[styles.countBadgeText, { color: Colors.purple700 }]}>
                                {competitors.length}
                            </Text>
                        </View>
                    </View>

                    <View style={{ gap: 10 }}>
                        {competitors.map((competitor, index) => (
                            <View key={index} style={styles.competitorCard}>
                                {/* Name + threat badge */}
                                <View style={styles.competitorTopRow}>
                                    <View style={{ flex: 1 }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                            <Building2Icon width={15} height={15} color={Colors.gray600} />
                                            <Text style={styles.competitorName}>{competitor.name}</Text>
                                        </View>
                                        <Text style={styles.competitorEncounters}>
                                            Encountered in {competitor.encounterCount} tenders
                                        </Text>
                                    </View>
                                    <View style={[styles.threatBadge, { borderColor: getStrengthColor(competitor.strength) + '50', backgroundColor: getStrengthColor(competitor.strength) + '15' }]}>
                                        <Text style={[styles.threatText, { color: getStrengthColor(competitor.strength) }]}>
                                            {competitor.strength.toUpperCase()} THREAT
                                        </Text>
                                    </View>
                                </View>

                                {/* Win rate + bid difference */}
                                <View style={styles.competitorStats}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.competitorStatLabel}>Our Win Rate</Text>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                                            <View style={{ flex: 1 }}>
                                                <ProgressBar
                                                    value={competitor.winRate}
                                                    height={6}
                                                    color={competitor.winRate >= 50 ? Colors.success : Colors.error}
                                                />
                                            </View>
                                            <Text style={styles.competitorStatValue}>{competitor.winRate}%</Text>
                                        </View>
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.competitorStatLabel}>Avg Bid Difference</Text>
                                        <Text style={[
                                            styles.bidDiffValue,
                                            { color: competitor.avgBidDifference.startsWith('+') ? Colors.success : Colors.error }
                                        ]}>
                                            {competitor.avgBidDifference}
                                        </Text>
                                    </View>
                                </View>

                                {/* Recent tenders */}
                                <View style={styles.recentTendersRow}>
                                    <Text style={styles.recentTendersLabel}>Recent Encounters:</Text>
                                    <View style={styles.recentTenderTags}>
                                        {competitor.recentTenders.map((tender, idx) => (
                                            <View key={idx} style={styles.tenderTag}>
                                                <Text style={styles.tenderTagText}>{tender}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>

                {/* ── Performance Trends ── */}
                <View style={styles.card}>
                    <View style={[styles.sectionHeader, { marginBottom: 14 }]}>
                        <View style={styles.sectionHeaderLeft}>
                            <View style={[styles.sectionIconBox, { backgroundColor: Colors.blue100 }]}>
                                <ActivityIcon width={18} height={18} color={Colors.blue600} />
                            </View>
                            <View>
                                <Text style={styles.cardTitle}>Performance Trends</Text>
                                <Text style={styles.cardSub}>Month-over-month comparison</Text>
                            </View>
                        </View>
                    </View>

                    {/* This month vs Last month */}
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        {/* This Month */}
                        <View style={[styles.perfBox, { backgroundColor: Colors.blue50 }]}>
                            <Text style={styles.perfBoxTitle}>This Month</Text>
                            {[
                                { label: 'Submissions', value: performanceData.thisMonth.submissions, color: Colors.gray800 },
                                { label: 'Wins', value: performanceData.thisMonth.wins, color: Colors.green600 },
                                { label: 'Losses', value: performanceData.thisMonth.losses, color: Colors.red600 },
                            ].map((row, idx) => (
                                <View key={idx} style={styles.perfRow}>
                                    <Text style={styles.perfLabel}>{row.label}</Text>
                                    <Text style={[styles.perfValue, { color: row.color }]}>{row.value}</Text>
                                </View>
                            ))}
                        </View>

                        {/* Last Month */}
                        <View style={[styles.perfBox, { backgroundColor: Colors.gray50 }]}>
                            <Text style={styles.perfBoxTitle}>Last Month</Text>
                            {[
                                { label: 'Submissions', value: performanceData.lastMonth.submissions, color: Colors.gray800 },
                                { label: 'Wins', value: performanceData.lastMonth.wins, color: Colors.green600 },
                                { label: 'Losses', value: performanceData.lastMonth.losses, color: Colors.red600 },
                            ].map((row, idx) => (
                                <View key={idx} style={styles.perfRow}>
                                    <Text style={styles.perfLabel}>{row.label}</Text>
                                    <Text style={[styles.perfValue, { color: row.color }]}>{row.value}</Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    {/* Trend indicator */}
                    <View style={styles.trendBanner}>
                        <TrendingUpIcon width={16} height={16} color={Colors.green600} />
                        <Text style={styles.trendText}>
                            Win rate improved by 8.3% compared to last month
                        </Text>
                    </View>
                </View>

                {/* ── Category-wise Analysis ── */}
                <View style={styles.card}>
                    <View style={[styles.sectionHeader, { marginBottom: 14 }]}>
                        <View style={styles.sectionHeaderLeft}>
                            <View style={[styles.sectionIconBox, { backgroundColor: Colors.indigo100 }]}>
                                <PieChartIcon width={18} height={18} color={Colors.indigo500} />
                            </View>
                            <View>
                                <Text style={styles.cardTitle}>Category Analysis</Text>
                                <Text style={styles.cardSub}>Performance by tender type</Text>
                            </View>
                        </View>
                    </View>

                    <View style={{ gap: 10 }}>
                        {categoryAnalysis.map((category, index) => (
                            <View key={index} style={styles.categoryItem}>
                                <View style={styles.categoryTopRow}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.categoryName}>{category.category}</Text>
                                        <Text style={styles.categoryMeta}>
                                            {category.count} tenders • {category.value}
                                        </Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={styles.categoryWinRate}>{category.winRate}%</Text>
                                        <Text style={styles.categoryWinRateLabel}>Win Rate</Text>
                                    </View>
                                </View>
                                <ProgressBar
                                    value={category.winRate}
                                    height={8}
                                    color={category.winRate >= 70 ? Colors.success : category.winRate >= 55 ? Colors.blue600 : Colors.orange500}
                                />
                            </View>
                        ))}
                    </View>
                </View>

                {/* ── Quick Actions ── */}
                <View style={styles.quickActionsCard}>
                    <Text style={styles.quickActionsTitle}>Quick Actions</Text>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <TouchableOpacity
                            style={styles.quickActionBtn}
                            onPress={() => router.push({ pathname: '/(tender)/(pending-approvals)/TenderApprovals' })}
                            activeOpacity={0.8}
                        >
                            <BriefcaseIcon width={20} height={20} color={Colors.white} />
                            <Text style={styles.quickActionLabel}>Review Approvals</Text>
                            <Text style={styles.quickActionSub}>{stats.pendingApprovals} pending</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.quickActionBtn}
                            onPress={() => router.push({ pathname: '/(tender)/(analytics-dashboard)/(reports-listing)/ReportsListing' })}
                            activeOpacity={0.8}
                        >
                            <BarChart3Icon width={20} height={20} color={Colors.white} />
                            <Text style={styles.quickActionLabel}>View Reports</Text>
                            <Text style={styles.quickActionSub}>Detailed analytics</Text>
                        </TouchableOpacity> 
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    safe: {
        flex: 1,
        backgroundColor: Colors.primary,
    },

    // ── Header ──
    headerGradient: {
        backgroundColor: Colors.primary,
        padding: 16,
    },
    headerTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: Colors.white,
    },
    headerSub: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.75)',
        marginTop: 2,
    },
    notifDot: {
        position: 'absolute',
        top: 6,
        right: 6,
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: Colors.red500,
    },
    headerFilterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    welcomeText: {
        fontSize: 13,
        color: 'rgba(255,255,255,0.7)',
    },
    selectOverride: {
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderColor: 'rgba(255,255,255,0.25)',
        borderRadius: 8,
        height: 38,
    },

    // ── Layout ──
    container: {
        flex: 1,
        backgroundColor: Colors.gray50,
    },
    content: {
        padding: 8,
        gap: 8,
    },

    // ── Key Metrics Grid ──
    metricsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    metricCard: {
        width: '47%',
        borderRadius: 16,
        padding: 16,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 0.5,
    },
    metricTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    metricValue: {
        fontSize: 26,
        fontWeight: '700',
        color: Colors.white,
        marginBottom: 4,
    },
    metricLabel: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
    },
    winRatePill: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
    },
    winRatePillText: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.white,
    },

    // ── Pending Approvals Alert ──
    approvalAlert: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        backgroundColor: Colors.white,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: Colors.orange200,
        padding: 14,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 0.5,
    },
    approvalAlertIcon: {
        width: 42,
        height: 42,
        borderRadius: 12,
        backgroundColor: Colors.orange500,
        alignItems: 'center',
        justifyContent: 'center',
    },
    approvalAlertTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.gray800,
        marginBottom: 2,
    },
    approvalAlertSub: {
        fontSize: 12,
        color: Colors.gray600,
    },

    // ── Card ──
    card: {
        backgroundColor: Colors.white,
        borderRadius: 16,
        padding: 8,
        borderWidth: 1,
        borderColor: Colors.gray200,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 0.5,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
    },
    sectionHeaderLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    sectionIconBox: {
        width: 36,
        height: 36,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.gray800,
    },
    cardSub: {
        fontSize: 11,
        color: Colors.gray500,
        marginTop: 2,
    },
    countBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 10,
        minWidth: 32,
        alignItems: 'center',
    },
    countBadgeText: {
        fontSize: 13,
        fontWeight: '700',
    },

    // ── Missed Deadlines ──
    deadlineItem: {
        borderRadius: 12,
        borderWidth: 1,
        padding: 12,
    },
    deadlineTopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        marginBottom: 8,
    },
    deadlineTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.gray800,
        lineHeight: 18,
    },
    deadlineRef: {
        fontSize: 11,
        color: Colors.gray500,
        marginTop: 2,
    },
    severityBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
    },
    severityText: {
        fontSize: 10,
        fontWeight: '700',
    },
    deadlineMeta: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 8,
    },
    deadlineMetaItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    deadlineMetaText: {
        fontSize: 12,
        color: Colors.gray600,
    },
    deadlineProgressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    deadlineProgressBg: {
        flex: 1,
        height: 4,
        backgroundColor: Colors.red200,
        borderRadius: 2,
        overflow: 'hidden',
    },
    deadlineProgressFill: {
        height: '100%',
        width: '100%',
        backgroundColor: Colors.red600,
        borderRadius: 2,
    },
    overdueText: {
        fontSize: 11,
        fontWeight: '700',
        color: Colors.red700,
    },

    // ── Competitor Cards ──
    competitorCard: {
        borderRadius: 12,
        borderWidth: 1,
        borderColor: Colors.gray200,
        padding: 12,
        backgroundColor: Colors.gray50,
    },
    competitorTopRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: 10,
    },
    competitorName: {
        fontSize: 14,
        fontWeight: '700',
        color: Colors.gray800,
    },
    competitorEncounters: {
        fontSize: 11,
        color: Colors.gray500,
        marginTop: 2,
    },
    threatBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 8,
        borderWidth: 1,
    },
    threatText: {
        fontSize: 10,
        fontWeight: '700',
    },
    competitorStats: {
        flexDirection: 'row',
        gap: 16,
        marginBottom: 10,
    },
    competitorStatLabel: {
        fontSize: 11,
        color: Colors.gray500,
    },
    competitorStatValue: {
        fontSize: 12,
        fontWeight: '700',
        color: Colors.gray700,
    },
    bidDiffValue: {
        fontSize: 15,
        fontWeight: '700',
        marginTop: 4,
    },
    recentTendersRow: {
        borderTopWidth: 1,
        borderTopColor: Colors.gray200,
        paddingTop: 8,
    },
    recentTendersLabel: {
        fontSize: 11,
        color: Colors.gray500,
        marginBottom: 6,
    },
    recentTenderTags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    tenderTag: {
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.gray200,
        borderRadius: 8,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    tenderTagText: {
        fontSize: 11,
        color: Colors.gray700,
    },

    // ── Performance Trends ──
    perfBox: {
        flex: 1,
        borderRadius: 12,
        padding: 12,
    },
    perfBoxTitle: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.gray600,
        marginBottom: 8,
    },
    perfRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 6,
    },
    perfLabel: {
        fontSize: 12,
        color: Colors.gray600,
    },
    perfValue: {
        fontSize: 14,
        fontWeight: '700',
    },
    trendBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 12,
        backgroundColor: Colors.green50,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.green200,
        padding: 10,
    },
    trendText: {
        fontSize: 12,
        fontWeight: '600',
        color: Colors.green700,
        flex: 1,
    },

    // ── Category Analysis ──
    categoryItem: {
        backgroundColor: Colors.gray50,
        borderRadius: 12,
        padding: 12,
        gap: 8,
    },
    categoryTopRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    categoryName: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.gray800,
        marginBottom: 2,
    },
    categoryMeta: {
        fontSize: 11,
        color: Colors.gray500,
    },
    categoryWinRate: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.primary,
    },
    categoryWinRateLabel: {
        fontSize: 10,
        color: Colors.gray500,
        marginTop: 1,
    },

    // ── Quick Actions ──
    quickActionsCard: {
        backgroundColor: Colors.primary,
        borderRadius: 16,
        padding: 16,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    quickActionsTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: Colors.white,
        marginBottom: 12,
    },
    quickActionBtn: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.12)',
        borderRadius: 12,
        padding: 14,
        gap: 4,
    },
    quickActionLabel: {
        fontSize: 13,
        fontWeight: '700',
        color: Colors.white,
        marginTop: 6,
    },
    quickActionSub: {
        fontSize: 11,
        color: 'rgba(255,255,255,0.7)',
    },

    // ── Progress Bar ──
    progressBg: {
        width: '100%',
        backgroundColor: Colors.gray200,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressFill: {
        borderRadius: 4,
    },
});
