import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeftIcon, XCircleIcon, AlertCircleIcon, CalendarIcon, EyeIcon, TrendingDownIcon, FileTextIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface LostTender {
    id: string; title: string; referenceNo: string; department: string; category: string;
    estimatedValue: string; submissionDate: string; resultDate: string;
    lostReason: string; lostReasonCategory: 'price' | 'technical' | 'experience' | 'documentation' | 'other';
    ourBidAmount: string; winningBidAmount: string; winnerName: string;
    priceDifference: string; percentageDifference: string;
    meetingsHeld: number; competitorsTracked: number; documentsSubmitted: number;
    boqPrepared: boolean; siteVisitDone: boolean;
    technicalScore?: string; financialScore?: string;
    lessons: string[];
}

const lostTenders: LostTender[] = [
    {
        id: 'T005', title: 'Metro Rail Station - Civil & Structural Works', referenceNo: 'TN/CMRL/2025/089',
        department: 'Chennai Metro Rail', category: 'Metro Infrastructure', estimatedValue: '₹68.5 Cr',
        submissionDate: '2025-12-31', resultDate: '2026-01-15',
        lostReason: 'Our bid price was 8.2% higher than L1 bidder. Technical evaluation passed but lost on financial parameters.',
        lostReasonCategory: 'price', ourBidAmount: '₹68.2 Cr', winningBidAmount: '₹63.0 Cr',
        winnerName: 'L&T Construction', priceDifference: '₹5.2 Cr', percentageDifference: '8.2%',
        meetingsHeld: 3, competitorsTracked: 4, documentsSubmitted: 12, boqPrepared: true, siteVisitDone: true,
        technicalScore: '92/100', financialScore: 'L2',
        lessons: ['Optimize material procurement costs', 'Labor rates estimation needs refinement', 'Negotiate better rates with sub-contractors', 'Consider bulk purchasing agreements'],
    },
    {
        id: 'T007', title: 'Water Supply & Sewage Treatment Plant', referenceNo: 'TN/TWAD/2025/056',
        department: 'TWAD Board', category: 'Water Infrastructure', estimatedValue: '₹52 Cr',
        submissionDate: '2025-12-15', resultDate: '2026-01-05',
        lostReason: 'Failed to meet technical eligibility criteria - similar work experience certificate was not acceptable to tender committee.',
        lostReasonCategory: 'experience', ourBidAmount: '₹49.8 Cr', winningBidAmount: '₹51.2 Cr',
        winnerName: 'VA Tech Wabag', priceDifference: '₹1.4 Cr', percentageDifference: 'N/A - Technical rejection',
        meetingsHeld: 2, competitorsTracked: 5, documentsSubmitted: 10, boqPrepared: true, siteVisitDone: true,
        technicalScore: 'Rejected', financialScore: 'Not evaluated',
        lessons: ['Maintain detailed records of similar completed projects', 'Obtain experience certificates immediately after project completion', 'Build portfolio of water treatment plant projects', 'Establish partnerships with specialized firms'],
    },
    {
        id: 'T008', title: 'Government Industrial Training Institute Building', referenceNo: 'TN/LABOUR/2025/092',
        department: 'Labour & Employment Dept', category: 'Educational Infrastructure', estimatedValue: '₹38.5 Cr',
        submissionDate: '2025-11-30', resultDate: '2025-12-20',
        lostReason: 'Missing critical compliance certificate (ISO 9001:2015). Technical bid was not opened due to non-compliance.',
        lostReasonCategory: 'documentation', ourBidAmount: '₹37.2 Cr', winningBidAmount: '₹36.8 Cr',
        winnerName: 'Shapoorji Pallonji', priceDifference: '₹0.4 Cr', percentageDifference: 'N/A - Documentation issue',
        meetingsHeld: 1, competitorsTracked: 3, documentsSubmitted: 8, boqPrepared: true, siteVisitDone: false,
        technicalScore: 'Not evaluated', financialScore: 'Not evaluated',
        lessons: ['Implement mandatory compliance checklist before submission', 'Ensure all certifications are up-to-date', 'Double-check all documentary requirements', 'Assign dedicated person for document verification'],
    },
];

const getCategoryStyle = (c: string) => {
    if (c === 'price') return { bg: Colors.red100, text: Colors.red700, border: Colors.red200, label: 'Price Issue' };
    if (c === 'technical') return { bg: Colors.orange100, text: Colors.orange700, border: Colors.orange200, label: 'Technical Issue' };
    if (c === 'experience') return { bg: Colors.purple100, text: Colors.purple700, border: Colors.purple200, label: 'Experience Gap' };
    if (c === 'documentation') return { bg: '#fef9c3', text: '#b45309', border: '#fde68a', label: 'Documentation Issue' };
    return { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray200, label: 'Other' };
};

export default function LostTendersDetailScreen() {
    const router = useRouter();
    const fmt = (d: string) => new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

         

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
                    <Text style={styles.headerTitle}>Lost Tenders</Text>
                    <Text style={styles.headerSub}>Analysis & Lessons Learned</Text>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.statsGrid}>
                    {[{ label: 'Total Lost', value: String(lostTenders.length) }, { label: 'Total Value', value: '₹159 Cr' }, { label: 'Lessons', value: '12' }].map((s, i) => (
                        <View key={i} style={styles.statItem}>
                            <Text style={styles.statNum}>{s.value}</Text>
                            <Text style={styles.statLbl}>{s.label}</Text>
                        </View>
                    ))}
                </View>
                <View style={[styles.infoBox, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                    <AlertCircleIcon width={18} height={18} color={Colors.blue600} />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.blue700, marginBottom: 4 }}>Performance Review</Text>
                        <Text style={{ fontSize: 12, color: Colors.blue700, lineHeight: 18 }}>Detailed analysis of lost tenders including reasons, competitor data, and process information.</Text>
                    </View>
                </View>

                {lostTenders.map((t) => {
                    const cs = getCategoryStyle(t.lostReasonCategory);
                    return (
                        <View key={t.id} style={styles.tenderCard}>
                            <View style={styles.cardTop}>
                                <View style={{ flex: 1, marginRight: 8 }}>
                                    <Text style={styles.tTitle}>{t.title}</Text>
                                    <Text style={styles.tRef}>{t.referenceNo}</Text>
                                </View>
                                <View style={[styles.catBadge, { backgroundColor: cs.bg, borderColor: cs.border }]}>
                                    <Text style={[styles.catText, { color: cs.text }]}>{cs.label}</Text>
                                </View>
                            </View>

                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, padding: 12, paddingTop: 8 }}>
                                <FileTextIcon width={12} height={12} color={Colors.gray500} />
                                <Text style={{ fontSize: 12, color: Colors.gray600 }}>{t.department} • {t.category}</Text>
                            </View>

                            {/* Lost Reason */}
                            <View style={[styles.sec, { backgroundColor: Colors.red50, borderColor: Colors.red100 }]}>
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    <AlertCircleIcon width={14} height={14} color={Colors.red600} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.red700, marginBottom: 3 }}>Reason for Loss:</Text>
                                        <Text style={{ fontSize: 12, color: Colors.red700, lineHeight: 18 }}>{t.lostReason}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Financial Comparison */}
                            <View style={[styles.sec, { backgroundColor: Colors.orange50, borderColor: Colors.orange100 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                    <TrendingDownIcon width={14} height={14} color={Colors.red600} />
                                    <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.gray800 }}>Financial Comparison</Text>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                                    <View style={[styles.fBox, { borderColor: Colors.red200 }]}>
                                        <Text style={styles.fLbl}>Our Bid</Text>
                                        <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.red700 }}>{t.ourBidAmount}</Text>
                                    </View>
                                    <View style={[styles.fBox, { borderColor: Colors.green200 }]}>
                                        <Text style={styles.fLbl}>Winning Bid</Text>
                                        <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.success }}>{t.winningBidAmount}</Text>
                                    </View>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
                                    <View style={[styles.fBox, { flex: 1, borderColor: Colors.gray200 }]}><Text style={styles.fLbl}>Price Diff</Text><Text style={styles.diffV}>{t.priceDifference}</Text></View>
                                    <View style={[styles.fBox, { flex: 1, borderColor: Colors.gray200 }]}><Text style={styles.fLbl}>% Gap</Text><Text style={styles.diffV}>{t.percentageDifference}</Text></View>
                                </View>
                                <View style={[styles.fBox, { borderColor: Colors.gray200 }]}><Text style={styles.fLbl}>Winner</Text><Text style={{ fontSize: 13, fontWeight: '600', color: Colors.gray800 }}>{t.winnerName}</Text></View>
                            </View>

                            {/* Eval Scores */}
                            <View style={[styles.sec, { backgroundColor: Colors.gray50, borderColor: Colors.gray200 }]}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.gray800, marginBottom: 8 }}>Evaluation Scores</Text>
                                <View style={{ flexDirection: 'row', gap: 8 }}>
                                    <View style={[styles.fBox, { flex: 1, borderColor: Colors.gray200 }]}>
                                        <Text style={styles.fLbl}>Technical Score</Text>
                                        <Text style={[styles.scoreV, t.technicalScore?.includes('Rejected') && { color: Colors.error }]}>{t.technicalScore}</Text>
                                    </View>
                                    <View style={[styles.fBox, { flex: 1, borderColor: Colors.gray200 }]}>
                                        <Text style={styles.fLbl}>Financial Rank</Text>
                                        <Text style={styles.scoreV}>{t.financialScore}</Text>
                                    </View>
                                </View>
                            </View>

                            {/* Process */}
                            <View style={[styles.sec, { backgroundColor: Colors.blue50, borderColor: Colors.blue100 }]}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                    <EyeIcon width={14} height={14} color={Colors.blue600} />
                                    <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.gray800 }}>Our Process Data</Text>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
                                    {[{ label: 'Meetings', v: t.meetingsHeld }, { label: 'Competitors', v: t.competitorsTracked }, { label: 'Documents', v: t.documentsSubmitted }].map((s, i) => (
                                        <View key={i} style={styles.pBox}>
                                            <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.blue700 }}>{s.v}</Text>
                                            <Text style={{ fontSize: 10, color: Colors.gray600 }}>{s.label}</Text>
                                        </View>
                                    ))}
                                </View>
                                <View style={{ flexDirection: 'row', gap: 6 }}>
                                    {[{ ok: t.boqPrepared, label: `BOQ: ${t.boqPrepared ? '✓ Prepared' : '✗ Not Done'}` }, { ok: t.siteVisitDone, label: `Site Visit: ${t.siteVisitDone ? '✓ Done' : '✗ Not Done'}` }].map((b, i) => (
                                        <View key={i} style={[styles.tagB, { backgroundColor: b.ok ? Colors.green100 : Colors.gray100, borderColor: b.ok ? Colors.green200 : Colors.gray200 }]}>
                                            <Text style={{ fontSize: 11, color: b.ok ? Colors.green700 : Colors.gray600 }}>{b.label}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>

                            {/* Timeline */}
                            <View style={[styles.sec, { backgroundColor: Colors.gray50, borderColor: Colors.gray200, flexDirection: 'row', gap: 10 }]}>
                                {[{ label: 'Submission Date', val: fmt(t.submissionDate) }, { label: 'Result Date', val: fmt(t.resultDate) }].map((d, i) => (
                                    <View key={i} style={{ flex: 1 }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                                            <CalendarIcon width={11} height={11} color={Colors.gray500} />
                                            <Text style={{ fontSize: 10, color: Colors.gray500 }}>{d.label}</Text>
                                        </View>
                                        <Text style={{ fontSize: 12, fontWeight: '600', color: Colors.gray800 }}>{d.val}</Text>
                                    </View>
                                ))}
                            </View>

                            {/* Lessons */}
                            <View style={[styles.sec, { backgroundColor: '#fffbeb', borderColor: '#fde68a' }]}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: '#92400e', marginBottom: 6 }}>💡 Lessons Learned:</Text>
                                {t.lessons.map((l, i) => (
                                    <View key={i} style={{ flexDirection: 'row', gap: 6, marginBottom: 5 }}>
                                        <Text style={{ color: '#b45309', fontWeight: '700' }}>•</Text>
                                        <Text style={{ fontSize: 12, color: '#92400e', flex: 1, lineHeight: 18 }}>{l}</Text>
                                    </View>
                                ))}
                            </View>

                            {/* Buttons */}
                            <View style={{ padding: 12, gap: 8 }}>
                                <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: t.id } })}>
                                    <Text style={styles.primaryBtnTxt}>View Full Tender Details</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.primaryBtn} onPress={() => router.push({ pathname: '/(tender)/(tender-track)/(lost-tenders)/LostTenders', params: { tenderId: t.id } })}>
                                    <Text style={styles.primaryBtnTxt}>Update Tender Details</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    );
                })}

                <View style={[styles.infoBox, { backgroundColor: Colors.purple50, borderColor: Colors.purple100, marginTop: 4 }]}>
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.gray800, marginBottom: 8 }}>📊 Overall Analysis Summary</Text>
                        {[
                            { l: 'Primary Loss Reason', v: 'Price competitiveness (1), Experience docs (1), Compliance issues (1)' },
                            { l: 'Average Price Gap', v: 'Approximately 4–8% higher than winning bids on price-based losses' },
                            { l: 'Action Items', v: 'Update cost estimation models, strengthen portfolio documentation, implement rigorous compliance checklist' },
                        ].map((item, i) => (
                            <Text key={i} style={{ fontSize: 12, color: Colors.gray700, marginBottom: 5, lineHeight: 18 }}>
                                <Text style={{ fontWeight: '700' }}>{item.l}: </Text>{item.v}
                            </Text>
                        ))}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
    statsGrid: { flexDirection: 'row', gap: 6, backgroundColor: Colors.red50, borderRadius: 12, padding: 8, borderWidth: 1, borderColor: Colors.red200 },
    statItem: { flex: 1, backgroundColor: Colors.white, borderRadius: 10, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: Colors.red100 },
    statNum: { fontSize: 20, fontWeight: '700', color: Colors.red700 },
    statLbl: { fontSize: 10, color: Colors.gray600, marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    infoBox: { flexDirection: 'row', gap: 10, borderRadius: 12, borderWidth: 1, padding: 12 },
    tenderCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 2, borderColor: Colors.red200, overflow: 'hidden', shadowColor: Colors.black, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 3 },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', padding: 12, backgroundColor: Colors.red50, borderBottomWidth: 1, borderBottomColor: Colors.red100 },
    tTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray900, lineHeight: 20, marginBottom: 3 },
    tRef: { fontSize: 11, color: Colors.gray600 },
    catBadge: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    catText: { fontSize: 11, fontWeight: '700' },
    sec: { borderWidth: 1, borderRadius: 10, padding: 10, margin: 10, marginTop: 0 },
    fBox: { flex: 1, backgroundColor: Colors.white, padding: 8, borderRadius: 8, borderWidth: 1 },
    fLbl: { fontSize: 10, color: Colors.gray600, marginBottom: 3 },
    diffV: { fontSize: 13, fontWeight: '600', color: Colors.red700 },
    scoreV: { fontSize: 13, fontWeight: '700', color: Colors.gray800 },
    pBox: { flex: 1, backgroundColor: Colors.white, padding: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.blue200, alignItems: 'center' },
    tagB: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
    primaryBtn: { backgroundColor: Colors.primary, borderRadius: 10, height: 42, alignItems: 'center', justifyContent: 'center' },
    primaryBtnTxt: { fontSize: 13, fontWeight: '700', color: Colors.white },
});
