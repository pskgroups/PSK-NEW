import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeftIcon, ClockIcon, IndianRupeeIcon, ChevronRightIcon, AlertCircleIcon } from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { refundAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';

// const activeTenders = [
//     { id: 'T001', title: 'Construction of Multi-Storey Government Office Complex', referenceNo: 'TN/PWD/2026/001', department: 'Public Works Department', estimatedValue: '₹85.5 Cr', earnestMoney: '₹1.71 Cr', submissionDeadline: '2026-02-15', daysLeft: 19, isUrgent: false, prepStatus: 'In Progress', completionPercent: 65 },
//     { id: 'T002', title: 'TIDEL Park Phase 2 - IT Infrastructure Development', referenceNo: 'TN/ELCOT/2026/012', department: 'ELCOT', estimatedValue: '₹125 Cr', earnestMoney: '₹2.5 Cr', submissionDeadline: '2026-01-30', daysLeft: 3, isUrgent: true, prepStatus: 'Critical', completionPercent: 40 },
//     { id: 'T006', title: 'Metro Rail Station - Civil Works Package', referenceNo: 'TN/CMRL/2026/034', department: 'Chennai Metro Rail Ltd', estimatedValue: '₹156 Cr', earnestMoney: '₹3.12 Cr', submissionDeadline: '2026-02-20', daysLeft: 24, isUrgent: false, prepStatus: 'Just Started', completionPercent: 15 },
//     { id: 'T007', title: 'Water Treatment Plant - 50 MLD Capacity', referenceNo: 'TN/TWAD/2026/089', department: 'TWAD Board', estimatedValue: '₹68.3 Cr', earnestMoney: '₹1.37 Cr', submissionDeadline: '2026-02-18', daysLeft: 22, isUrgent: false, prepStatus: 'On Track', completionPercent: 55 },
//     { id: 'T008', title: 'Govt School Infrastructure - 25 Schools', referenceNo: 'TN/EDU/2026/156', department: 'School Education Department', estimatedValue: '₹42.8 Cr', earnestMoney: '₹85.6 Lakh', submissionDeadline: '2026-02-10', daysLeft: 14, isUrgent: false, prepStatus: 'On Track', completionPercent: 70 },
// ];

interface tenderData {
    id: string;
    title: string;
    referenceNo: string;
    department: string;
    estimatedValue: string;
    earnestMoney: string;
    submissionDeadline: string;
    daysLeft: number;
    priority: string;
    isUrgent: boolean;
    prepStatus: string;
    completionPercent: number;
}

const getUrgencyColors = (daysLeft: number) => {
    if (daysLeft <= 5) return { bg: Colors.red50, text: Colors.red600, border: Colors.red200 };
    if (daysLeft <= 10) return { bg: Colors.orange50, text: Colors.orange600, border: Colors.orange200 };
    return { bg: Colors.blue50, text: Colors.blue600, border: Colors.blue200 };
};

const getStatusStyle = (status: string): { bg: string; text: string; border: string } => {
    switch (status) {
        case 'Critical': return { bg: Colors.red100, text: Colors.red700, border: Colors.red200 };
        case 'In Progress': return { bg: Colors.blue100, text: Colors.blue700, border: Colors.blue200 };
        case 'On Track': return { bg: Colors.green100, text: Colors.green700, border: Colors.green200 };
        default: return { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray300 };
    }
};

const getProgressColor = (pct: number) => pct < 40 ? Colors.red500 : pct < 70 ? Colors.orange500 : Colors.success;

export default function ActiveTendersDetailScreen() {
    const router = useRouter();
    const [activeTenders, setActiveTenders] = useState<tenderData[]>([]);
    const [loading, setLoading] = useState(true);

    // console.log('activeTenders', activeTenders);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            try {
                const data: tenderData[] = selectTenderByKey('select_tender_list_active', []) || [];
                // console.log('data', data);
                setActiveTenders(data);
            } catch (_) {
                setActiveTenders([]);
            } finally {
                setLoading(false);
            }
        }, [])
    );


    const stats = useMemo(() => ({
        critical: activeTenders.filter(t => t.daysLeft <= 5).length,
        urgent: activeTenders.filter(t => t.daysLeft > 5 && t.daysLeft <= 10).length,
        normal: activeTenders.filter(t => t.daysLeft > 10).length,
    }), [activeTenders]);
    const { critical, urgent, normal } = stats;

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
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Active Tenders</Text>
                    <Text style={styles.headerSub}>{activeTenders.length} tenders requiring bid preparation</Text>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Summary Stats */}
                <View style={styles.statsRow}>
                    <View style={[styles.statCard, { backgroundColor: Colors.red50, borderColor: Colors.red200 }]}>
                        <Text style={[styles.statNum, { color: Colors.red700 }]}>{critical}</Text>
                        <Text style={styles.statLabel}>Critical (≤5 days)</Text>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: Colors.orange50, borderColor: Colors.orange200 }]}>
                        <Text style={[styles.statNum, { color: Colors.orange700 }]}>{urgent}</Text>
                        <Text style={styles.statLabel}>Urgent (≤10 days)</Text>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                        <Text style={[styles.statNum, { color: Colors.blue700 }]}>{normal}</Text>
                        <Text style={styles.statLabel}>Normal (&gt;10 days)</Text>
                    </View>
                </View>

                {/* Tender List */}
                {activeTenders.map(tender => {
                    const uc = getUrgencyColors(tender.daysLeft);
                    const sc = getStatusStyle(tender.priority);
                    return (
                        <TouchableOpacity
                            key={tender.id}
                            style={[styles.card, tender.priority === 'Urgent' && { borderLeftWidth: 4, borderLeftColor: Colors.red500 }, tender.priority === 'Critical' && { borderLeftWidth: 4, borderLeftColor: Colors.orange500 }, tender.priority === 'Normal' && { borderLeftWidth: 4, borderLeftColor: Colors.blue500 }]}
                            onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: tender.id } })}
                            activeOpacity={0.85}
                        >
                            {/* Title Row */}
                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 4 }}>
                                        <Text style={styles.tenderTitle} numberOfLines={2}>{tender.title}</Text>
                                        {tender.priority === 'Urgent' && (
                                            <View style={styles.urgentBadge}>
                                                <Text style={styles.urgentBadgeText}>URGENT</Text>
                                            </View>
                                        )}
                                    </View>
                                    <Text style={styles.refNo}>{tender.referenceNo}</Text>
                                    <Text style={styles.dept}>{tender.department}</Text>
                                </View>
                                <ChevronRightIcon width={20} height={20} color={Colors.gray400} />
                            </View>

                            {/* Value Row */}
                            <View style={styles.valueRow}>
                                <View style={styles.valueItem}>
                                    <IndianRupeeIcon width={14} height={14} color={Colors.success} />
                                    <View>
                                        <Text style={styles.valueLabel}>Est. Value</Text>
                                        <Text style={styles.valueNum}>{refundAmount(tender.estimatedValue? parseFloat(tender.estimatedValue) : 0, 2)}</Text>
                                    </View>
                                </View>
                                <View style={styles.valueItem}>
                                    <IndianRupeeIcon width={14} height={14} color={Colors.orange600} />
                                    <View>
                                        <Text style={styles.valueLabel}>EMD</Text>
                                        <Text style={styles.valueNum}>{refundAmount(tender.earnestMoney? parseFloat(tender.earnestMoney) : 0, 2)}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Deadline Box */}
                            <View style={[styles.deadlineBox, { backgroundColor: uc.bg, borderColor: uc.border }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                    <ClockIcon width={16} height={16} color={uc.text} />
                                    <View>
                                        <Text style={{ fontSize: 11, color: uc.text }}>Submission Deadline</Text>
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: uc.text }}>{formatDate(tender.submissionDeadline)}</Text>
                                    </View>
                                </View>
                                <View>
                                    <Text style={{ fontSize: 26, fontWeight: '700', color: uc.text, textAlign: 'center' }}>{tender.daysLeft}</Text>
                                    <Text style={{ fontSize: 11, color: uc.text }}>days left</Text>
                                </View>
                            </View>

                            {/* Progress */}
                            {/* <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.gray200 }}>
                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                                    <Text style={{ fontSize: 12, color: Colors.gray600 }}>Bid Preparation</Text>
                                    <View style={[styles.statusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                                        <Text style={[styles.statusBadgeText, { color: sc.text }]}>{tender.prepStatus}</Text>
                                    </View>
                                </View>
                                <View style={styles.progressBg}>
                                    <View style={[styles.progressFill, { width: `${tender.completionPercent}%`, backgroundColor: getProgressColor(tender.completionPercent) }]} />
                                </View>
                                <Text style={{ fontSize: 11, color: Colors.gray500, marginTop: 4, textAlign: 'right' }}>{tender.completionPercent}% complete</Text>
                            </View> */}
                        </TouchableOpacity>
                    );
                })}

                {/* Info Card */}
                <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                        <AlertCircleIcon width={16} height={16} color={Colors.blue600} />
                        <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.gray800 }}>Active Tenders Status</Text>
                    </View>
                    <Text style={{ fontSize: 12, color: Colors.gray600, marginBottom: 6 }}>These tenders are currently open for bidding and require immediate attention for bid preparation.</Text>
                    {['• Red tenders have critical deadlines (≤5 days)', '• Complete BOQ estimation and technical documentation', '• Ensure all compliance requirements are met', '• Arrange earnest money deposit before submission'].map((tip, i) => (
                        <Text key={i} style={{ fontSize: 12, color: Colors.gray600, marginTop: 3 }}>{tip}</Text>
                    ))}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, borderRadius: 12, borderWidth: 2, padding: 12, alignItems: 'center' },
    statNum: { fontSize: 22, fontWeight: '700', marginBottom: 4 },
    statLabel: { fontSize: 11, color: Colors.gray700, textAlign: 'center' },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 8, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    tenderTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, lineHeight: 20, flex: 1 },
    urgentBadge: { backgroundColor: Colors.red600, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
    urgentBadgeText: { fontSize: 10, fontWeight: '700', color: Colors.white },
    refNo: { fontSize: 11, color: Colors.gray500, marginBottom: 2 },
    dept: { fontSize: 13, color: Colors.gray600 },
    valueRow: { flexDirection: 'row', gap: 16, marginBottom: 10,justifyContent: 'space-between' },
    valueItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    valueLabel: { fontSize: 11, color: Colors.gray500 },
    valueNum: { fontSize: 13, fontWeight: '700', color: Colors.gray800 },
    deadlineBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 10, borderWidth: 1, padding: 10 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1 },
    statusBadgeText: { fontSize: 11, fontWeight: '700' },
    progressBg: { height: 8, backgroundColor: Colors.gray200, borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', borderRadius: 4 },
});
