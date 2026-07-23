import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, CheckCircle2Icon, XCircleIcon, AlertCircleIcon, FileTextIcon, UploadIcon, DownloadIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface ChecklistItem {
    id: string; category: string; requirement: string;
    status: 'completed' | 'pending' | 'not-applicable';
    documentRequired: boolean; documentName?: string; remarks?: string;
}

const INITIAL_ITEMS: ChecklistItem[] = [
    { id: '1', category: 'Financial Eligibility', requirement: 'Average annual turnover of ₹50 Cr in last 3 years', status: 'completed', documentRequired: true, documentName: 'Financial Statements (2023-2025).pdf' },
    { id: '2', category: 'Financial Eligibility', requirement: 'Valid GST registration', status: 'completed', documentRequired: true, documentName: 'GST Certificate.pdf' },
    { id: '3', category: 'Financial Eligibility', requirement: 'PAN card of the company', status: 'completed', documentRequired: true, documentName: 'PAN Card.pdf' },
    { id: '4', category: 'Technical Eligibility', requirement: 'Experience in at least 2 similar projects worth ₹40 Cr each', status: 'completed', documentRequired: true, documentName: 'Experience Certificates.pdf' },
    { id: '5', category: 'Technical Eligibility', requirement: 'Valid contractor license', status: 'completed', documentRequired: true, documentName: 'Contractor License.pdf' },
    { id: '6', category: 'Technical Eligibility', requirement: 'ISO 9001:2015 certification', status: 'completed', documentRequired: true, documentName: 'ISO Certificate.pdf' },
    { id: '7', category: 'Legal Compliance', requirement: 'Company registration certificate', status: 'completed', documentRequired: true, documentName: 'Company Registration.pdf' },
    { id: '8', category: 'Legal Compliance', requirement: 'Board resolution for tender participation', status: 'pending', documentRequired: true },
    { id: '9', category: 'Legal Compliance', requirement: 'No litigation certificate', status: 'pending', documentRequired: true },
    { id: '10', category: 'Labor & Safety', requirement: 'EPF & ESI registration', status: 'completed', documentRequired: true, documentName: 'EPF-ESI Registration.pdf' },
    { id: '11', category: 'Labor & Safety', requirement: 'Safety policy and procedures', status: 'completed', documentRequired: true, documentName: 'Safety Policy.pdf' },
    { id: '12', category: 'Labor & Safety', requirement: 'Labor license', status: 'pending', documentRequired: true },
    { id: '13', category: 'Bid Security', requirement: 'EMD of ₹1.71 Cr (Bank Guarantee / DD)', status: 'pending', documentRequired: true, remarks: 'Bank guarantee being processed' },
    { id: '14', category: 'Technical Documents', requirement: 'Technical proposal as per tender format', status: 'completed', documentRequired: true, documentName: 'Technical Proposal.pdf' },
    { id: '15', category: 'Technical Documents', requirement: 'Site visit report', status: 'completed', documentRequired: true, documentName: 'Site Visit Report.pdf' },
    { id: '16', category: 'Technical Documents', requirement: 'Detailed project methodology', status: 'completed', documentRequired: true, documentName: 'Project Methodology.pdf' },
    { id: '17', category: 'Financial Documents', requirement: 'Priced Bill of Quantities (BOQ)', status: 'pending', documentRequired: true, remarks: 'Cost estimation in progress' },
    { id: '18', category: 'Financial Documents', requirement: 'Financial bid in sealed envelope', status: 'pending', documentRequired: true },
];

const STATUS_CYCLE: Array<'completed' | 'pending' | 'not-applicable'> = ['completed', 'pending', 'not-applicable'];

const getStatusColors = (status: string) => {
    switch (status) {
        case 'completed': return { bg: Colors.green100, text: Colors.green700, border: Colors.green200 };
        case 'pending': return { bg: Colors.orange100, text: Colors.orange700, border: Colors.orange200 };
        default: return { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray200 };
    }
};

export default function ComplianceChecklistScreen() {
    const router = useRouter();
    const { tenderId, tenderTitle } = useLocalSearchParams<{ tenderId: string; tenderTitle: string }>();
    const [items, setItems] = useState<ChecklistItem[]>(INITIAL_ITEMS);

    const categories = Array.from(new Set(items.map(i => i.category)));
    const total = items.length;
    const completed = items.filter(i => i.status === 'completed').length;
    const pending = items.filter(i => i.status === 'pending').length;
    const overallPct = Math.round((completed / total) * 100);

    const toggleStatus = (id: string) => {
        setItems(items.map(item => {
            if (item.id !== id) return item;
            const idx = STATUS_CYCLE.indexOf(item.status);
            return { ...item, status: STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length] };
        }));
    };

    const uploadDoc = (id: string) => {
        setItems(items.map(item => item.id === id ? { ...item, status: 'completed', documentName: 'Uploaded Document.pdf' } : item));
        Alert.alert('Success', 'Document uploaded successfully');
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

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            {/* Header */}
            <View style={styles.headerBg}>
                <View style={styles.headerRow}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.headerTitle}>Compliance Checklist</Text>
                        <Text style={styles.headerSub} numberOfLines={1}>{tenderTitle || 'Tender Compliance'}</Text>
                    </View>
                </View>

                {/* Overall Progress */}
                <View style={styles.progressCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                        <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>Overall Completion</Text>
                        <Text style={{ fontSize: 18, fontWeight: '700', color: Colors.white }}>{overallPct}%</Text>
                    </View>
                    <View style={styles.progressBg}>
                        <View style={[styles.progressFill, { width: `${overallPct}%` }]} />
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 }}>
                        {[{ label: 'Completed', value: completed }, { label: 'Pending', value: pending }, { label: 'Total', value: total }].map((s, i) => (
                            <View key={i} style={{ alignItems: 'center' }}>
                                <Text style={{ fontSize: 20, fontWeight: '700', color: Colors.white }}>{s.value}</Text>
                                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.7)' }}>{s.label}</Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Export Button */}
                <TouchableOpacity style={styles.exportBtn} onPress={() => Alert.alert('Export', 'Exporting compliance checklist...')}>
                    <DownloadIcon width={16} height={16} color={Colors.primary} />
                    <Text style={styles.exportBtnText}>Export Checklist</Text>
                </TouchableOpacity>

                {/* Category Groups */}
                {categories.map(category => {
                    const catItems = items.filter(i => i.category === category);
                    const catCompleted = catItems.filter(i => i.status === 'completed').length;
                    const catPct = Math.round((catCompleted / catItems.length) * 100);
                    return (
                        <View key={category} style={styles.card}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                <Text style={styles.cardTitle}>{category}</Text>
                                <View style={[styles.badge, { backgroundColor: Colors.primary }]}>
                                    <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.white }}>{catCompleted}/{catItems.length}</Text>
                                </View>
                            </View>
                            <View style={styles.progressBg}>
                                <View style={[styles.progressFill, { width: `${catPct}%`, backgroundColor: Colors.success }]} />
                            </View>
                            <Text style={styles.pctText}>{catPct}% complete</Text>

                            {catItems.map(item => {
                                const sc = getStatusColors(item.status);
                                return (
                                    <View key={item.id} style={styles.itemBox}>
                                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                                            <Text style={{ fontSize: 13, color: Colors.gray700, flex: 1, lineHeight: 18 }}>{item.requirement}</Text>
                                            <TouchableOpacity onPress={() => toggleStatus(item.id)} style={[styles.statusBadge, { backgroundColor: sc.bg, borderColor: sc.border }]}>
                                                {item.status === 'completed' ? <CheckCircle2Icon width={13} height={13} color={sc.text} /> : item.status === 'pending' ? <AlertCircleIcon width={13} height={13} color={sc.text} /> : <XCircleIcon width={13} height={13} color={sc.text} />}
                                                <Text style={[styles.statusText, { color: sc.text }]}>{item.status.replace('-', ' ')}</Text>
                                            </TouchableOpacity>
                                        </View>

                                        {item.documentRequired && (
                                            <View style={styles.docRow}>
                                                {item.documentName ? (
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                                                        <FileTextIcon width={14} height={14} color={Colors.success} />
                                                        <Text style={{ fontSize: 12, color: Colors.gray700, flex: 1 }} numberOfLines={1}>{item.documentName}</Text>
                                                    </View>
                                                ) : (
                                                    <>
                                                        <Text style={{ fontSize: 12, color: Colors.gray500, fontStyle: 'italic', flex: 1 }}>Document required</Text>
                                                        <TouchableOpacity style={styles.uploadBtn} onPress={() => uploadDoc(item.id)}>
                                                            <UploadIcon width={12} height={12} color={Colors.primary} /><Text style={styles.uploadBtnText}>Upload</Text>
                                                        </TouchableOpacity>
                                                    </>
                                                )}
                                            </View>
                                        )}

                                        {item.remarks && (
                                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 6 }}>
                                                <AlertCircleIcon width={12} height={12} color={Colors.orange600} />
                                                <Text style={{ fontSize: 12, color: Colors.orange700, flex: 1 }}>{item.remarks}</Text>
                                            </View>
                                        )}
                                    </View>
                                );
                            })}
                        </View>
                    );
                })}

                {/* Legend */}
                <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                    <Text style={styles.cardTitle}>Status Legend</Text>
                    {[
                        { icon: <CheckCircle2Icon width={16} height={16} color={Colors.success} />, label: 'Completed', desc: 'Document uploaded and verified' },
                        { icon: <AlertCircleIcon width={16} height={16} color={Colors.orange600} />, label: 'Pending', desc: 'Action required' },
                        { icon: <XCircleIcon width={16} height={16} color={Colors.gray600} />, label: 'Not Applicable', desc: 'Not required for this tender' },
                    ].map((row, i) => (
                        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            {row.icon}
                            <Text style={{ fontSize: 13, color: Colors.gray700 }}><Text style={{ fontWeight: '700' }}>{row.label}:</Text> {row.desc}</Text>
                        </View>
                    ))}
                    <Text style={{ fontSize: 12, color: Colors.blue700, marginTop: 4, fontStyle: 'italic' }}>Tap on status badges to cycle through different states</Text>
                </View>

                {/* Warning / Success */}
                {pending > 0 ? (
                    <View style={[styles.card, { backgroundColor: Colors.orange50, borderColor: Colors.orange200 }]}>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <AlertCircleIcon width={18} height={18} color={Colors.orange600} />
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.orange700, marginBottom: 4 }}>Action Required</Text>
                                <Text style={{ fontSize: 12, color: Colors.orange700 }}>You have {pending} pending item{pending > 1 ? 's' : ''} that need{pending === 1 ? 's' : ''} to be completed before bid submission.</Text>
                            </View>
                        </View>
                    </View>
                ) : (
                    <View style={[styles.card, { backgroundColor: Colors.green50, borderColor: Colors.green200 }]}>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <CheckCircle2Icon width={18} height={18} color={Colors.success} />
                            <View style={{ flex: 1 }}>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.green700, marginBottom: 4 }}>All Set!</Text>
                                <Text style={{ fontSize: 12, color: Colors.green700 }}>All compliance requirements are complete. You're ready to submit the bid.</Text>
                            </View>
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    headerBg: { backgroundColor: Colors.primary, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    progressCard: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 14 },
    progressBg: { height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: '100%', backgroundColor: Colors.amber, borderRadius: 4 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 12 },
    exportBtn: { height: 46, borderRadius: 12, borderWidth: 2, borderColor: Colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.white },
    exportBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 8 },
    pctText: { fontSize: 11, color: Colors.gray500, marginTop: 4, marginBottom: 12 },
    badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    itemBox: { backgroundColor: Colors.gray50, borderRadius: 10, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: Colors.gray200 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
    statusText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
    docRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, borderTopWidth: 1, borderTopColor: Colors.gray200 },
    uploadBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: Colors.blue50 },
    uploadBtnText: { fontSize: 11, fontWeight: '700', color: Colors.primary },
});
