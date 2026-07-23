import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeftIcon, TrophyIcon, ChevronRightIcon } from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { refundAmount } from '@/utils/currency';

type WonTender = {
    id: string;
    title: string;
    refNo: string;
    dept: string;
    awardDate: string;
    bidAmount?: string;
    contractValue: string;
    startDate: string;
    workStartDate?: string;
    completionDate: string;
    status?: string;
    mobilizationStatus?: string;
    progress?: number;
    [key: string]: unknown;
};

// const wonTenders: WonTender[] = [
//     { id: 'TW001', title: 'District Hospital Extension - Civil Works', refNo: 'TN/TNMSC/2025/089', dept: 'TNMSC', awardDate: '2025-12-15', bidAmount: '₹48.2 Cr', estimatedValue: '₹52 Cr', startDate: '2026-02-01', completionDate: '2027-08-31' },
//     { id: 'TW002', title: 'Smart City Command Center - IT Works', refNo: 'TN/SMC/2025/034', dept: 'Smart City SPV', awardDate: '2025-11-28', bidAmount: '₹22.5 Cr', estimatedValue: '₹25 Cr', startDate: '2026-01-15', completionDate: '2026-12-31' },
//     { id: 'TW003', title: 'Government Quarters - 200 Units', refNo: 'TN/TNHB/2025/124', dept: 'TN Housing Board', awardDate: '2025-10-10', bidAmount: '₹35.8 Cr', estimatedValue: '₹38 Cr', startDate: '2025-12-01', completionDate: '2027-06-30' },
// ];

function getStatusBadgeStyle(status: string | undefined): { bg: string; text: string } {
    if (!status) return { bg: Colors.gray100, text: Colors.gray700 };
    const s = status.toLowerCase();
    if (s.includes('progress') || s.includes('execution')) return { bg: Colors.blue100, text: Colors.blue700 };
    if (s.includes('complete')) return { bg: Colors.green100, text: Colors.green700 };
    return { bg: Colors.gray100, text: Colors.gray700 };
}

export default function WonTendersDetailScreen() {
    const router = useRouter();
    const [wonTenders, setWonTenders] = useState<WonTender[]>([]);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            try {
                const data: WonTender[] = selectTenderByKey('select_tender_list_won', []) || [];
                // console.log('data', data);
                setWonTenders(data);
            } catch (_) {
                setWonTenders([]);
            } finally {
                setLoading(false);
            }
        }, [])
    );

    const totalContractValue = wonTenders.reduce((sum, t) => {
        return sum + (parseFloat(t.contractValue) || 0);
    }, 0);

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
                <View style={styles.headerTitle}>
                    <Text style={styles.titleText}>Won Tenders</Text>
                    <Text style={styles.subtitleText}>{wonTenders.length} awarded projects</Text>
                </View>
                <TrophyIcon width={24} height={24} color={Colors.amber} />
            </View>

            <View style={styles.mainContent}>
                {/* Won Tenders Status - fixed above ScrollView */}
                <View style={styles.statusInfoCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <TrophyIcon width={16} height={16} color={Colors.green600} />
                        <Text style={styles.statusInfoTitle}>Won Tenders Status</Text>
                    </View>
                    <Text style={styles.statusInfoDesc}>
                        Projects awarded to us. Track mobilization and execution progress.
                    </Text>
                </View>

                <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Stats: Total Contract Value + In Execution */}
                <View style={styles.statsGrid}>
                    <View style={[styles.statCard, styles.statCardGreen]}>
                        <Text style={styles.statValueGreen}>
                            ₹{refundAmount(totalContractValue)} 
                        </Text>
                        <Text style={styles.statLabel}>Total Contract Value</Text>
                    </View>
                    <View style={[styles.statCard, styles.statCardBlue]}>
                        <Text style={styles.statValueBlue}>
                            {wonTenders.filter(t => t.status === 'Work in Progress').length}
                        </Text>
                        <Text style={styles.statLabel}>In Execution</Text>
                    </View>
                </View>

                {wonTenders.map((tender) => {
                    const statusStyle = getStatusBadgeStyle(tender.status);
                    return (
                        <TouchableOpacity
                            key={tender.id}
                            style={styles.tenderCard}
                            onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: tender.id } })}
                            activeOpacity={0.98}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                        <TrophyIcon width={20} height={20} color={Colors.green600} />
                                        {tender.status != null && tender.status !== '' && (
                                            <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                                                <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>{tender.status}</Text>
                                            </View>
                                        )}
                                    </View>
                                    <Text style={styles.tenderTitle}>{tender.title}</Text>
                                    <Text style={[styles.refNo, { marginBottom: 4 }]}>{tender.refNo}</Text>
                                    <Text style={{ fontSize: 13, color: Colors.gray600 }}>{tender.dept}</Text>
                                </View>
                                <ChevronRightIcon width={20} height={20} color={Colors.gray400} />
                            </View>

                            <View style={styles.contractValueBox}>
                                <Text style={styles.contractValueLabel}>Contract Value</Text>
                                <Text style={styles.contractValueText}>{refundAmount(tender.contractValue)}</Text>
                            </View>

                            <View style={styles.datesGrid}>
                                <View style={styles.dateCell}>
                                    <Text style={styles.dateLabel}>Award Date</Text>
                                    <Text style={styles.dateValue}>{formatDate(tender.awardDate)}</Text>
                                </View>
                                <View style={styles.dateCell}>
                                    <Text style={styles.dateLabel}>Start Date</Text>
                                    <Text style={styles.dateValue}>{formatDate(tender.startDate)}</Text>
                                </View>
                                <View style={styles.dateCell}>
                                    <Text style={styles.dateLabel}>Completion</Text>
                                    <Text style={styles.dateValue}>{formatDate(tender.completionDate)}</Text>
                                </View>
                            </View>

                            {/* <View style={styles.mobilizationRow}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <Text style={styles.mobilizationLabel}>Mobilization</Text>
                                    {tender.mobilizationStatus != null && tender.mobilizationStatus !== '' && (
                                        <View style={[
                                            styles.mobilizationBadge,
                                            tender.mobilizationStatus === 'Complete' ? styles.mobilizationComplete : styles.mobilizationPending,
                                        ]}>
                                            <Text style={[
                                                styles.mobilizationBadgeText,
                                                tender.mobilizationStatus === 'Complete' ? { color: Colors.green700 } : { color: Colors.orange700 },
                                            ]}>
                                                {tender.mobilizationStatus}
                                            </Text>
                                        </View>
                                    )}
                                </View>
                                {tender.progress != null && (
                                    <View style={{ marginTop: 8 }}>
                                        <View style={styles.progressTrack}>
                                            <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, tender.progress))}%` }]} />
                                        </View>
                                        <Text style={styles.progressLabel}>{tender.progress}% complete</Text>
                                    </View>
                                )}
                            </View> */}
                        </TouchableOpacity>
                    );
                })}
                </ScrollView>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    mainContent: { flex: 1, backgroundColor: Colors.gray50 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    statusInfoCard: { padding: 8, backgroundColor: Colors.green50, borderWidth: 1, borderColor: Colors.green200, marginHorizontal: 8, marginTop: 8,  borderRadius: 12 },
    statusInfoTitle: { fontSize: 14, fontWeight: '600', color: Colors.gray800 },
    statusInfoDesc: { fontSize: 12, color: Colors.gray600, lineHeight: 18 },
    statsGrid: { flexDirection: 'row', gap: 8 },
    statCard: { flex: 1, padding: 8, borderRadius: 12, borderWidth: 2 },
    statCardGreen: { backgroundColor: Colors.green50, borderColor: Colors.green200 },
    statCardBlue: { backgroundColor: Colors.blue50, borderColor: Colors.blue200 },
    statValueGreen: { fontSize: 22, fontWeight: '700', color: Colors.green700, marginBottom: 4 },
    statValueBlue: { fontSize: 22, fontWeight: '700', color: Colors.blue700, marginBottom: 4 },
    statLabel: { fontSize: 12, color: Colors.gray700 },
    tenderCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderLeftWidth: 4, borderColor: Colors.gray200, borderLeftColor: Colors.green500, padding: 8, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    tenderTitle: { fontSize: 15, fontWeight: '600', color: Colors.gray800, lineHeight: 20, marginBottom: 2 },
    refNo: { fontSize: 12, color: Colors.gray500 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'transparent' },
    statusBadgeText: { fontSize: 12, fontWeight: '600' },
    contractValueBox: { padding: 12, backgroundColor: Colors.green50, borderRadius: 10, borderWidth: 1, borderColor: Colors.green200, marginBottom: 12 },
    contractValueLabel: { fontSize: 12, color: Colors.gray600, marginBottom: 4 },
    contractValueText: { fontSize: 22, fontWeight: '700', color: Colors.green700 },
    datesGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    dateCell: { flex: 1 },
    dateLabel: { fontSize: 11, color: Colors.gray500, marginBottom: 2 },
    dateValue: { fontSize: 12, fontWeight: '600', color: Colors.gray800 },
    mobilizationRow: { paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.gray200 },
    mobilizationLabel: { fontSize: 12, color: Colors.gray600 },
    mobilizationBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    mobilizationComplete: { backgroundColor: Colors.green100 },
    mobilizationPending: { backgroundColor: Colors.orange100 },
    mobilizationBadgeText: { fontSize: 12, fontWeight: '600' },
    progressTrack: { height: 8, backgroundColor: Colors.gray200, borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: Colors.green500, borderRadius: 4 },
    progressLabel: { fontSize: 11, color: Colors.gray500, marginTop: 4, textAlign: 'right' },
});
