import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, UsersIcon, IndianRupeeIcon, FileTextIcon, CheckCircle2Icon, AlertCircleIcon, PlusIcon, Trash2Icon, UploadIcon, CalendarIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface TeamMember { id: string; name: string; role: string; }
interface CostItem { id: string; description: string; quantity: string; unit: string; rate: string; amount: string; }
interface UploadedDoc { id: string; name: string; type: string; uploadedBy: string; }

const STEPS = [
    { id: 1, title: 'Team & Planning', icon: UsersIcon },
    { id: 2, title: 'Cost Estimate', icon: IndianRupeeIcon },
    { id: 3, title: 'Documents', icon: FileTextIcon },
    { id: 4, title: 'Review & Submit', icon: CheckCircle2Icon },
];

const formatCurrency = (value: number) => {
    if (isNaN(value)) return '₹0';
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(2)} Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)} L`;
    return `₹${value.toLocaleString('en-IN')}`;
};

export default function BidPreparationScreen() {
    const router = useRouter();
    const { tenderId } = useLocalSearchParams<{ tenderId: string }>();
    const [activeStep, setActiveStep] = useState(1);
    const [bidAmount, setBidAmount] = useState('');
    const [completionPeriod, setCompletionPeriod] = useState('');
    const [technicalApproach, setTechnicalApproach] = useState('');
    const [remarks, setRemarks] = useState('');

    const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
        { id: '1', name: 'Arun Venkat', role: 'Project Manager' },
        { id: '2', name: 'Suresh Kumar', role: 'Site Supervisor' },
    ]);
    const [costItems, setCostItems] = useState<CostItem[]>([
        { id: '1', description: 'Civil Works', quantity: '1', unit: 'LS', rate: '45000000', amount: '45000000' },
        { id: '2', description: 'Electrical Works', quantity: '1', unit: 'LS', rate: '15000000', amount: '15000000' },
        { id: '3', description: 'Plumbing & Sanitary', quantity: '1', unit: 'LS', rate: '8000000', amount: '8000000' },
    ]);
    const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([
        { id: '1', name: 'Technical Proposal.pdf', type: 'Technical', uploadedBy: 'Arun Venkat' },
        { id: '2', name: 'Company Profile.pdf', type: 'Company', uploadedBy: 'Arun Venkat' },
        { id: '3', name: 'Financial Statements.pdf', type: 'Financial', uploadedBy: 'Priya Sharma' },
    ]);

    const totalCost = costItems.reduce((sum, item) => sum + parseFloat(item.amount || '0'), 0);

    const handleSubmitBid = () => {
        if (!bidAmount) { Alert.alert('Error', 'Please enter bid amount'); return; }
        if (!completionPeriod) { Alert.alert('Error', 'Please enter completion period'); return; }
        Alert.alert('Success', 'Bid submitted successfully!', [{ text: 'OK', onPress: () => router.back() }]);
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
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Bid Preparation</Text>
                    <Text style={styles.headerSub}>Tender {tenderId || 'T001'}</Text>
                </View>
            </View>

            {/* Step Progress */}
            <View style={styles.stepsRow}>
                {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const isActive = activeStep >= step.id;
                    return (
                        <View key={step.id} style={{ flex: 1, alignItems: 'center' }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                                {idx > 0 && <View style={[styles.stepLine, { backgroundColor: activeStep > step.id ? Colors.amber : 'rgba(255,255,255,0.3)' }]} />}
                                <View style={[styles.stepCircle, { backgroundColor: isActive ? Colors.amber : 'rgba(255,255,255,0.2)' }]}>
                                    <Icon width={18} height={18} color={isActive ? Colors.primary : 'rgba(255,255,255,0.6)'} />
                                </View>
                                {idx < STEPS.length - 1 && <View style={[styles.stepLine, { backgroundColor: activeStep > step.id ? Colors.amber : 'rgba(255,255,255,0.3)' }]} />}
                            </View>
                            <Text style={[styles.stepLabel, { color: isActive ? Colors.white : 'rgba(255,255,255,0.6)' }]}>{step.title}</Text>
                        </View>
                    );
                })}
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

                {/* Step 1: Team & Planning */}
                {activeStep === 1 && (
                    <View style={{ gap: 14 }}>
                        <View style={styles.card}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                                <Text style={styles.cardTitle}>Project Team</Text>
                                <TouchableOpacity style={styles.addBtn} onPress={() => setTeamMembers([...teamMembers, { id: Date.now().toString(), name: '', role: '' }])}>
                                    <PlusIcon width={14} height={14} color={Colors.white} />
                                    <Text style={styles.addBtnText}>Add Member</Text>
                                </TouchableOpacity>
                            </View>
                            {teamMembers.map(member => (
                                <View key={member.id} style={styles.memberRow}>
                                    <View style={styles.avatar}>
                                        <Text style={styles.avatarText}>{member.name ? member.name.split(' ').map(n => n[0]).join('') : '?'}</Text>
                                    </View>
                                    <View style={{ flex: 1, gap: 6 }}>
                                        <TextInput style={styles.input} value={member.name} placeholder="Name" placeholderTextColor={Colors.gray400} editable={false} />
                                        <TextInput style={styles.input} value={member.role} placeholder="Role" placeholderTextColor={Colors.gray400} editable={false} />
                                    </View>
                                    <TouchableOpacity onPress={() => setTeamMembers(teamMembers.filter(m => m.id !== member.id))}>
                                        <Trash2Icon width={18} height={18} color={Colors.error} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>

                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Project Timeline</Text>
                            <View style={styles.field}>
                                <Text style={styles.label}>Proposed Completion Period <Text style={{ color: Colors.error }}>*</Text></Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, backgroundColor: Colors.white, gap: 8 }}>
                                    <CalendarIcon width={16} height={16} color={Colors.gray400} />
                                    <TextInput style={{ flex: 1, fontSize: 14, color: Colors.gray800 }} value={completionPeriod} onChangeText={setCompletionPeriod} placeholder="e.g., 24 months" placeholderTextColor={Colors.gray400} />
                                </View>
                            </View>
                            <View style={styles.field}>
                                <Text style={styles.label}>Technical Approach</Text>
                                <TextInput style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 10 }]} value={technicalApproach} onChangeText={setTechnicalApproach} placeholder="Describe your technical approach and methodology..." placeholderTextColor={Colors.gray400} multiline />
                            </View>
                        </View>

                        <TouchableOpacity style={styles.primaryBtn} onPress={() => setActiveStep(2)}>
                            <Text style={styles.primaryBtnText}>Next: Cost Estimate</Text>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Step 2: Cost Estimate */}
                {activeStep === 2 && (
                    <View style={{ gap: 14 }}>
                        <View style={[styles.card, { backgroundColor: Colors.primary }]}>
                            <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 }}>Total Estimated Cost</Text>
                            <Text style={{ fontSize: 26, fontWeight: '700', color: Colors.white }}>{formatCurrency(totalCost)}</Text>
                        </View>

                        <View style={styles.card}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                                <Text style={styles.cardTitle}>Cost Breakdown</Text>
                                <TouchableOpacity style={styles.addBtn} onPress={() => setCostItems([...costItems, { id: Date.now().toString(), description: '', quantity: '', unit: '', rate: '', amount: '0' }])}>
                                    <PlusIcon width={14} height={14} color={Colors.white} /><Text style={styles.addBtnText}>Add Item</Text>
                                </TouchableOpacity>
                            </View>
                            {costItems.map(item => (
                                <View key={item.id} style={[styles.card, { backgroundColor: Colors.gray50, marginBottom: 10 }]}>
                                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                                        <TextInput style={[styles.input, { flex: 1 }]} value={item.description} placeholder="Description" placeholderTextColor={Colors.gray400} editable={false} />
                                        <TouchableOpacity onPress={() => setCostItems(costItems.filter(c => c.id !== item.id))}>
                                            <Trash2Icon width={18} height={18} color={Colors.error} />
                                        </TouchableOpacity>
                                    </View>
                                    <View style={{ flexDirection: 'row', gap: 6 }}>
                                        {[item.quantity, item.unit, item.rate, formatCurrency(parseFloat(item.amount))].map((val, i) => (
                                            <TextInput key={i} style={[styles.input, { flex: 1, fontSize: 12 }]} value={val} editable={false} placeholderTextColor={Colors.gray400} placeholder={['Qty', 'Unit', 'Rate', 'Amt'][i]} />
                                        ))}
                                    </View>
                                </View>
                            ))}
                        </View>

                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Final Bid Amount</Text>
                            <View style={styles.field}>
                                <Text style={styles.label}>Quoted Amount <Text style={{ color: Colors.error }}>*</Text></Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, backgroundColor: Colors.white, gap: 6 }}>
                                    <IndianRupeeIcon width={16} height={16} color={Colors.gray400} />
                                    <TextInput style={{ flex: 1, fontSize: 14, color: Colors.gray800 }} value={bidAmount} onChangeText={setBidAmount} placeholder="Enter bid amount" placeholderTextColor={Colors.gray400} keyboardType="numeric" />
                                </View>
                                <Text style={{ fontSize: 12, color: Colors.gray500, marginTop: 4 }}>Suggested: {formatCurrency(totalCost)}</Text>
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => setActiveStep(1)}><Text style={styles.secondaryBtnText}>Previous</Text></TouchableOpacity>
                            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => setActiveStep(3)}><Text style={styles.primaryBtnText}>Next: Documents</Text></TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* Step 3: Documents */}
                {activeStep === 3 && (
                    <View style={{ gap: 14 }}>
                        <View style={styles.card}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                                <Text style={styles.cardTitle}>Required Documents</Text>
                                <TouchableOpacity style={styles.addBtn} onPress={() => setUploadedDocs([...uploadedDocs, { id: Date.now().toString(), name: 'New Document.pdf', type: 'Other', uploadedBy: 'Current User' }])}>
                                    <UploadIcon width={14} height={14} color={Colors.white} /><Text style={styles.addBtnText}>Upload</Text>
                                </TouchableOpacity>
                            </View>
                            {uploadedDocs.map(doc => (
                                <View key={doc.id} style={styles.docRow}>
                                    <View style={styles.docIcon}><CheckCircle2Icon width={18} height={18} color={Colors.success} /></View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.docName} numberOfLines={1}>{doc.name}</Text>
                                        <Text style={styles.docMeta}>{doc.type} • Uploaded by {doc.uploadedBy}</Text>
                                    </View>
                                    <TouchableOpacity onPress={() => setUploadedDocs(uploadedDocs.filter(d => d.id !== doc.id))}>
                                        <Trash2Icon width={16} height={16} color={Colors.error} />
                                    </TouchableOpacity>
                                </View>
                            ))}
                        </View>

                        <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <AlertCircleIcon width={18} height={18} color={Colors.blue600} />
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.blue700, marginBottom: 6 }}>Document Checklist</Text>
                                    {['Technical Proposal', 'Company Profile & Registrations', 'Financial Documents (3 years)', 'Experience Certificates', 'ISO Certifications', 'PAN & GST Documents'].map((item, i) => (
                                        <Text key={i} style={{ fontSize: 12, color: Colors.blue700, marginBottom: 3 }}>• {item}</Text>
                                    ))}
                                </View>
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => setActiveStep(2)}><Text style={styles.secondaryBtnText}>Previous</Text></TouchableOpacity>
                            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={() => setActiveStep(4)}><Text style={styles.primaryBtnText}>Next: Review</Text></TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* Step 4: Review & Submit */}
                {activeStep === 4 && (
                    <View style={{ gap: 14 }}>
                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Bid Summary</Text>
                            {[
                                { label: 'Bid Amount', value: bidAmount ? formatCurrency(parseFloat(bidAmount)) : '—', large: true },
                                { label: 'Completion Period', value: completionPeriod || '—', large: false },
                                { label: 'Team Members', value: String(teamMembers.length), large: false },
                                { label: 'Documents Uploaded', value: String(uploadedDocs.length), large: false },
                            ].map((row, i) => (
                                <View key={i} style={styles.summaryRow}>
                                    <Text style={styles.summaryLabel}>{row.label}</Text>
                                    <Text style={[styles.summaryValue, row.large && { color: Colors.primary, fontSize: 18 }]}>{row.value}</Text>
                                </View>
                            ))}
                        </View>

                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Additional Remarks</Text>
                            <TextInput style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 10, marginTop: 8 }]} value={remarks} onChangeText={setRemarks} placeholder="Add any final remarks or notes..." placeholderTextColor={Colors.gray400} multiline />
                        </View>

                        <View style={[styles.card, { backgroundColor: Colors.orange50, borderColor: Colors.orange200 }]}>
                            <View style={{ flexDirection: 'row', gap: 8 }}>
                                <AlertCircleIcon width={18} height={18} color={Colors.orange600} />
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.orange700, marginBottom: 4 }}>Important</Text>
                                    <Text style={{ fontSize: 12, color: Colors.orange700 }}>Please review all information carefully before submitting. Once submitted, the bid cannot be modified.</Text>
                                </View>
                            </View>
                        </View>

                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={() => setActiveStep(3)}><Text style={styles.secondaryBtnText}>Previous</Text></TouchableOpacity>
                            <TouchableOpacity style={[styles.submitBtn, { flex: 1 }]} onPress={handleSubmitBid}>
                                <CheckCircle2Icon width={18} height={18} color={Colors.primary} />
                                <Text style={styles.submitBtnText}>Submit Bid</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    stepsRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 16 },
    stepCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
    stepLine: { flex: 1, height: 2, marginTop: -19 },
    stepLabel: { fontSize: 10, textAlign: 'center', marginTop: 4 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40 },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 12 },
    field: { marginBottom: 12 },
    label: { fontSize: 13, fontWeight: '600', color: Colors.gray700, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, color: Colors.gray800, backgroundColor: Colors.white },
    memberRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12, backgroundColor: Colors.gray50, borderRadius: 12, padding: 10 },
    avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 13, fontWeight: '700', color: Colors.white },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.primary, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 8 },
    addBtnText: { fontSize: 12, fontWeight: '700', color: Colors.white },
    primaryBtn: { height: 50, backgroundColor: Colors.primary, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    primaryBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },
    secondaryBtn: { height: 50, borderRadius: 12, borderWidth: 2, borderColor: Colors.gray300, alignItems: 'center', justifyContent: 'center' },
    secondaryBtnText: { fontSize: 15, fontWeight: '600', color: Colors.gray700 },
    submitBtn: { height: 50, backgroundColor: Colors.amber, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    submitBtnText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
    docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, backgroundColor: Colors.gray50, borderRadius: 10, marginBottom: 8 },
    docIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: Colors.green100, alignItems: 'center', justifyContent: 'center' },
    docName: { fontSize: 13, fontWeight: '600', color: Colors.gray800 },
    docMeta: { fontSize: 11, color: Colors.gray500 },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, backgroundColor: Colors.gray50, borderRadius: 10, marginBottom: 8 },
    summaryLabel: { fontSize: 13, color: Colors.gray600 },
    summaryValue: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
});
