import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';


export default function ExpenseDetail() {
    const router = useRouter();
    const expense = {
        id: 'EXP-2398', category: 'Machine Rental', amount: '₹8,500', project: 'Tower A Construction',
        date: '25 Jan 2026', status: 'approved', purpose: 'Excavator rental for 2 days',
        description: 'Hired excavator for foundation work on Block C', paymentMode: 'Cash from Happay ATM',
        vendorName: 'K.R. Equipment Rentals', billNumber: 'KR-7821', fundTransferred: true,
        transferType: 'full', transferredAmount: '₹8,500', transferDate: '26 Jan 2026',
        approvalChain: [
            { role: 'Project Manager', approvedBy: 'Vikram Mehta', at: '25 Jan 2026, 04:30 PM', status: 'approved', remarks: 'Approved - Valid equipment expense' },
            { role: 'AGM', approvedBy: 'Anil Kapoor', at: '25 Jan 2026, 06:15 PM', status: 'approved', remarks: 'Approved' },
            { role: 'Technical GM', approvedBy: 'Suresh Raina', at: '25 Jan 2026, 08:10 PM', status: 'approved', remarks: 'OK' },
            { role: 'ERP Auditor', approvedBy: 'Arjun Desai', at: '26 Jan 2026, 09:00 AM', status: 'approved', remarks: 'Compliant' },
            { role: 'HO Admin', approvedBy: 'Deepak Sharma', at: '26 Jan 2026, 10:30 AM', status: 'approved', remarks: 'Approved for transfer' },
            { role: 'HO Accountant', approvedBy: 'Vijay Kumar', at: '26 Jan 2026, 11:45 AM', status: 'transferred', remarks: 'Full payment transferred to Happay' },
        ],
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>Expense Detail</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {/* Status Banner */}
                <View style={styles.successBanner}>
                    <Text style={styles.successIcon}>✅</Text>
                    <View>
                        <Text style={styles.successTitle}>Fully Approved</Text>
                        <Text style={styles.successSub}>Fund transferred to your Happay card</Text>
                    </View>
                </View>

                {/* Summary Card */}
                <View style={styles.card}>
                    <Text style={styles.expCategory}>{expense.category}</Text>
                    <Text style={styles.expAmount}>{expense.amount}</Text>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Project</Text>
                        <Text style={styles.detailValue}>{expense.project}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Date</Text>
                        <Text style={styles.detailValue}>{expense.date}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Payment Mode</Text>
                        <Text style={styles.detailValue}>{expense.paymentMode}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Vendor</Text>
                        <Text style={styles.detailValue}>{expense.vendorName}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Bill #</Text>
                        <Text style={styles.detailValue}>{expense.billNumber}</Text>
                    </View>
                </View>

                {/* Fund Transfer */}
                <View style={styles.transferCard}>
                    <Text style={styles.transferTitle}>💰 Fund Transfer Status</Text>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Transfer Type</Text>
                        <Text style={[styles.detailValue, { color: '#16a34a' }]}>Full Payment</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Amount Transferred</Text>
                        <Text style={[styles.detailValue, { color: '#16a34a' }]}>{expense.transferredAmount}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.detailLabel}>Transfer Date</Text>
                        <Text style={styles.detailValue}>{expense.transferDate}</Text>
                    </View>
                </View>

                {/* Approval Chain */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Approval Chain</Text>
                    {expense.approvalChain.map((step, i) => (
                        <View key={i} style={styles.chainStep}>
                            <View style={styles.chainDot} />
                            {i < expense.approvalChain.length - 1 && <View style={styles.chainLine} />}
                            <View style={styles.chainContent}>
                                <View style={styles.chainHeader}>
                                    <Text style={styles.chainRole}>{step.role}</Text>
                                    <View style={[styles.chainBadge, { backgroundColor: step.status === 'transferred' ? '#dbeafe' : '#dcfce7' }]}>
                                        <Text style={[styles.chainBadgeText, { color: step.status === 'transferred' ? '#1d4ed8' : '#166534' }]}>
                                            {step.status === 'transferred' ? '💰 Transferred' : '✅ Approved'}
                                        </Text>
                                    </View>
                                </View>
                                <Text style={styles.chainBy}>{step.approvedBy}</Text>
                                <Text style={styles.chainTime}>{step.at}</Text>
                                <Text style={styles.chainRemarks}>{step.remarks}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                <View style={{ height: 30 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#374151', paddingTop: 50, paddingBottom: 16, paddingHorizontal: 16 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    closeBtnText: { color: '#fff', fontSize: 16 },
    content: { flex: 1, padding: 16 },
    successBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#f0fdf4', borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 2, borderColor: '#bbf7d0' },
    successIcon: { fontSize: 32 },
    successTitle: { fontSize: 14, fontWeight: '700', color: '#166534' },
    successSub: { fontSize: 12, color: '#16a34a', marginTop: 2 },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
    cardTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 12 },
    expCategory: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 4 },
    expAmount: { fontSize: 28, fontWeight: '800', color: '#2563eb', marginBottom: 12 },
    row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
    detailLabel: { fontSize: 12, color: '#6b7280' },
    detailValue: { fontSize: 12, color: '#111827', fontWeight: '600', flex: 1, textAlign: 'right' },
    transferCard: { backgroundColor: '#ecfdf5', borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 2, borderColor: '#6ee7b7' },
    transferTitle: { fontSize: 14, fontWeight: '700', color: '#065f46', marginBottom: 10 },
    chainStep: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 0 },
    chainDot: { width: 12, height: 12, backgroundColor: '#16a34a', borderRadius: 6, marginTop: 4, marginRight: 12 },
    chainLine: { position: 'absolute', left: 5, top: 16, width: 2, height: '100%', backgroundColor: '#d1fae5' },
    chainContent: { flex: 1, backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginBottom: 8 },
    chainHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    chainRole: { fontSize: 12, fontWeight: '700', color: '#111827' },
    chainBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chainBadgeText: { fontSize: 10, fontWeight: '700' },
    chainBy: { fontSize: 12, color: '#374151', marginTop: 2 },
    chainTime: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    chainRemarks: { fontSize: 11, color: '#6b7280', marginTop: 2, fontStyle: 'italic' },
});