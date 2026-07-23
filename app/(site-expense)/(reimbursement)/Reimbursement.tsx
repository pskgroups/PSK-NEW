import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function ReimbursementModal() {
    const router = useRouter();
    const reimbursements = [
        { id: 'REIM-001', expenseId: 'EXP-2398', category: 'Machine Rental', amount: '₹8,500', transferType: 'full', transferredAmount: '₹8,500', transferDate: '26 Jan 2026', status: 'Completed', project: 'Tower A Construction' },
        { id: 'REIM-002', expenseId: 'EXP-2397', category: 'Local Material', amount: '₹25,000', transferType: 'partial', transferredAmount: '₹20,000', transferDate: '25 Jan 2026', status: 'Partial', project: 'Tower A Construction', pendingAmount: '₹5,000', reason: 'Budget constraints' },
        { id: 'REIM-003', expenseId: 'EXP-2385', category: 'Establishment Costs', amount: '₹5,400', transferType: 'full', transferredAmount: '₹5,400', transferDate: '23 Jan 2026', status: 'Completed', project: 'Tower A Construction' },
    ];

    const totalReceived = reimbursements.reduce((sum, r) => sum + parseInt(r.transferredAmount.replace(/[^0-9]/g, '')), 0);
    const pending = reimbursements.filter(r => r.transferType === 'partial').reduce((sum, r) => sum + parseInt((r.pendingAmount || '0').replace(/[^0-9]/g, '')), 0);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>💸 Reimbursement History</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.summaryCard}>
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Total Received</Text>
                    <Text style={styles.summaryValue}>₹{(totalReceived / 1000).toFixed(1)}K</Text>
                </View>
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Pending</Text>
                    <Text style={[styles.summaryValue, { color: '#fbbf24' }]}>₹{(pending / 1000).toFixed(1)}K</Text>
                </View>
                <View style={styles.summaryItem}>
                    <Text style={styles.summaryLabel}>Total Expenses</Text>
                    <Text style={styles.summaryValue}>{reimbursements.length}</Text>
                </View>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {reimbursements.map((r) => (
                    <View key={r.id} style={[styles.reimCard, { borderLeftColor: r.transferType === 'full' ? '#16a34a' : '#d97706', borderLeftWidth: 4 }]}>
                        <View style={styles.rowBetween}>
                            <Text style={styles.reimId}>{r.expenseId}</Text>
                            <View style={[styles.typeBadge, { backgroundColor: r.transferType === 'full' ? '#dcfce7' : '#fef9c3' }]}>
                                <Text style={[styles.typeBadgeText, { color: r.transferType === 'full' ? '#166534' : '#a16207' }]}>{r.transferType === 'full' ? '✅ Full' : '⚡ Partial'}</Text>
                            </View>
                        </View>
                        <Text style={styles.reimCat}>{r.category}</Text>
                        <Text style={styles.reimProject}>{r.project}</Text>
                        <View style={styles.rowBetween}>
                            <View>
                                <Text style={styles.reimLabel}>Original Amount</Text>
                                <Text style={styles.reimAmt}>{r.amount}</Text>
                            </View>
                            <View style={{ alignItems: 'flex-end' }}>
                                <Text style={styles.reimLabel}>Transferred</Text>
                                <Text style={[styles.reimAmt, { color: '#16a34a' }]}>{r.transferredAmount}</Text>
                            </View>
                        </View>
                        {r.transferType === 'partial' && r.pendingAmount && (
                            <View style={styles.pendingNote}>
                                <Text style={styles.pendingNoteText}>⚠️ Pending: {r.pendingAmount} — {r.reason}</Text>
                            </View>
                        )}
                        <Text style={styles.reimDate}>💰 Transferred: {r.transferDate}</Text>
                    </View>
                ))}
                <View style={{ height: 30 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#059669', paddingTop: 50, paddingBottom: 16, paddingHorizontal: 16 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    closeBtnText: { color: '#fff', fontSize: 16 },
    summaryCard: { flexDirection: 'row', backgroundColor: '#065f46', padding: 16, justifyContent: 'space-around' },
    summaryItem: { alignItems: 'center' },
    summaryLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 11 },
    summaryValue: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 4 },
    content: { flex: 1, padding: 16 },
    reimCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    reimId: { fontSize: 11, color: '#9ca3af' },
    typeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    typeBadgeText: { fontSize: 11, fontWeight: '700' },
    reimCat: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 2 },
    reimProject: { fontSize: 12, color: '#6b7280', marginBottom: 8 },
    reimLabel: { fontSize: 11, color: '#9ca3af', marginBottom: 2 },
    reimAmt: { fontSize: 14, fontWeight: '700', color: '#111827' },
    pendingNote: { backgroundColor: '#fffbeb', borderRadius: 8, padding: 8, marginTop: 8, borderWidth: 1, borderColor: '#fde047' },
    pendingNoteText: { fontSize: 12, color: '#92400e' },
    reimDate: { fontSize: 12, color: '#059669', fontWeight: '600', marginTop: 8 },
});
