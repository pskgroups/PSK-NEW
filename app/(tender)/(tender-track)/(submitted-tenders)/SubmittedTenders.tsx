import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Alert,
    BackHandler,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowLeftIcon, Building2Icon, CalendarIcon, ChevronRightIcon, FileTextIcon, TrendingUpIcon } from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { refundAmount } from '@/utils/currency';

  interface tenderData {
    id: string;
    title: string;
    referenceNo: string;
    department: string;
    estimatedValue: string;
    ourBidAmount: string;
    submittedDate: string;
    resultDate: string;
    daysToResult: number;
    stage: string;
    confidence: string;
}

export default function SubmittedTendersDetailScreen() {
    const router = useRouter();
    const [submittedTenders, setSubmittedTenders] = useState<tenderData[]>([]);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            try {
                const data: tenderData[] = selectTenderByKey('select_tender_list_submitted', []) || [];
                // console.log('data', data);
                setSubmittedTenders(data);
            } catch (_) {
                setSubmittedTenders([]);
            } finally {
                setLoading(false);
            }
        }, [])
    );

    const stats = useMemo(() => ({
        totalbidvalue: submittedTenders.reduce(
            (sum, t) => sum + parseFloat(t.ourBidAmount || '0'),
            0
        ),
    }), [submittedTenders]);

    // const check = selectByKey('select_tender_list_submitted', []);
    // console.log('check', check);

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
                    <Text style={styles.titleText}>Submitted Tenders</Text>
                    <Text style={styles.subtitleText}>{submittedTenders.length} bids under evaluation</Text>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>          

                {/* Submitted Tenders Tracking info card */}
                <View style={[styles.trackingCard, { backgroundColor: Colors.purple50, borderColor: Colors.purple200 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                        <FileTextIcon width={16} height={16} color={Colors.purple600} />
                        <Text style={styles.trackingCardTitle}>Submitted Tenders Tracking</Text>
                    </View>
                    <Text style={styles.trackingCardText}>
                        Monitor evaluation progress and maintain regular follow-up with departments for status updates.
                    </Text>
                </View>
                {/* Summary */}
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
                    <View style={[styles.summaryCard, { backgroundColor: Colors.green50, borderColor: Colors.green200 }]}>
                        <Text style={[styles.summaryCardNum, { color: Colors.green700 }]}>
                            {submittedTenders.filter((t) => t.confidence === 'High').length}
                        </Text>
                        <Text style={styles.summaryCardLabel}>High Confidence</Text>
                    </View>
                    <View style={[styles.summaryCard, { backgroundColor: Colors.orange50, borderColor: Colors.orange200 }]}>
                        <Text style={[styles.summaryCardNum, { color: Colors.orange700 }]}>
                            {submittedTenders.filter((t) => t.confidence === 'Medium').length}
                        </Text>
                        <Text style={styles.summaryCardLabel}>Medium</Text>
                    </View>
                    <View style={[styles.summaryCard, { backgroundColor: Colors.purple50, borderColor: Colors.purple200 }]}>
                        <Text style={[styles.summaryCardNum, { color: Colors.purple700 }]}>
                            ₹{refundAmount(stats.totalbidvalue)}
                        </Text>
                        <Text style={styles.summaryCardLabel}>Total Bid Value</Text>
                    </View>
                </View>

                {submittedTenders.map((tender) => {
                    const stageColors: Record<string, { bg: string; text: string }> = {
                        'Technical Evaluation': { bg: Colors.orange100, text: Colors.orange700 },
                        'Commercial Bid Opening': { bg: Colors.purple100, text: Colors.purple700 },
                        'Awaiting Result': { bg: Colors.gray100, text: Colors.gray700 },
                    };
                    const confidenceColors: Record<string, { bg: string; text: string }> = {
                        High: { bg: Colors.green100, text: Colors.green700 },
                        Medium: { bg: Colors.orange100, text: Colors.orange700 },
                        Low: { bg: Colors.red100, text: Colors.red700 },
                    };
                    const sc = stageColors[tender.stage] || stageColors['Technical Evaluation'];
                    const cc = confidenceColors[tender.confidence] || confidenceColors['Medium'];
                    return (
                        <TouchableOpacity
                            key={tender.id}
                            style={[styles.tenderCard, { borderLeftWidth: 4, borderLeftColor: Colors.purple500 }]}
                            onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: tender.id } })}
                            activeOpacity={0.98}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.tenderTitle}>{tender.title}</Text>
                                    <Text style={[styles.refNo, { marginBottom: 8 }]}>{tender.referenceNo}</Text>
                                    <Text style={styles.dept}>{tender.department}</Text>
                                </View>
                                <ChevronRightIcon width={20} height={20} color={Colors.gray400} />
                            </View>

                            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 11, color: Colors.gray500 }}>Est. Value</Text>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.gray800 }}>{refundAmount(Number(tender.estimatedValue) || 0)}</Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 11, color: Colors.gray500 }}>Our Bid</Text>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.purple700 }}>{refundAmount(Number(tender.ourBidAmount) || 0)}</Text>
                                </View>
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                                <View>
                                    <Text style={{ fontSize: 11, color: Colors.gray500 }}>Submitted</Text>
                                    <Text style={{ fontSize: 13, color: Colors.gray700 }}>{formatDate(tender.submittedDate)}</Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={{ fontSize: 11, color: Colors.gray500 }}>Result Expected</Text>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.gray800 }}>{formatDate(tender.resultDate)}</Text>
                                    <Text style={{ fontSize: 11, color: Colors.orange600 }}>{tender.daysToResult} days</Text>
                                </View>
                            </View>

                            {/* <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.gray200, gap: 8 }}>
                                <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                                    <Text style={[styles.statusText, { color: sc.text }]}>{tender.stage}</Text>
                                </View>
                                <View style={[styles.confidenceBadge, { backgroundColor: cc.bg }]}>
                                    <Text style={[styles.confidenceText, { color: cc.text }]}>{tender.confidence} Confidence</Text>
                                </View>
                            </View> */}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>

            
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    card: { borderRadius: 14, padding: 8, borderWidth: 1 },
    summaryCard: { flex: 1, borderRadius: 10, padding: 12, borderWidth: 2 },
    summaryCardNum: { fontSize: 20, fontWeight: '700', marginBottom: 4 },
    summaryCardLabel: { fontSize: 11, color: Colors.gray700 },
    summaryNum: { fontSize: 20, fontWeight: '700', color: Colors.white, marginBottom: 4 },
    summaryLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },
    tenderCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 8, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    tenderTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, lineHeight: 20, marginBottom: 4 },
    refNo: { fontSize: 11, color: Colors.gray500 },
    dept: { fontSize: 12, color: Colors.gray600 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 11, fontWeight: '700' },
    confidenceBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    confidenceText: { fontSize: 11, fontWeight: '600' },
    l1Badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    trackingCard: { padding: 16, borderRadius: 14, borderWidth: 1 },
    trackingCardTitle: { fontSize: 14, fontWeight: '600', color: Colors.gray800 },
    trackingCardText: { fontSize: 12, color: Colors.gray600 },
});
