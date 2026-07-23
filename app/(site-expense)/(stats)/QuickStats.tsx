import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function QuickStatsModal() {
    const router = useRouter();
    const stats = [
        { label: 'Total Expenses This Month', value: '₹2.8L', icon: '📊', color: '#2563eb', bg: '#eff6ff' },
        { label: 'Approved Expenses', value: '₹2.1L (75%)', icon: '✅', color: '#16a34a', bg: '#f0fdf4' },
        { label: 'Pending Approval', value: '₹0.5L (18%)', icon: '⏰', color: '#ea580c', bg: '#fff7ed' },
        { label: 'Rejected', value: '₹0.2L (7%)', icon: '❌', color: '#dc2626', bg: '#fef2f2' },
        { label: 'Budget Utilization', value: '93%', icon: '💰', color: '#9333ea', bg: '#faf5ff' },
        { label: 'Avg Approval Time', value: '2.3 days', icon: '⏱️', color: '#0891b2', bg: '#ecfeff' },
    ];

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>📊 Quick Stats</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
            </View>
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.grid}>
                    {stats.map((s, i) => (
                        <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
                            <Text style={styles.statIcon}>{s.icon}</Text>
                            <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                            <Text style={styles.statLabel}>{s.label}</Text>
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
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1d4ed8', paddingTop: 50, paddingBottom: 16, paddingHorizontal: 16 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    closeBtnText: { color: '#fff', fontSize: 16 },
    content: { flex: 1, padding: 16 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    statCard: { flex: 1, minWidth: '45%', borderRadius: 16, padding: 16, alignItems: 'center' },
    statIcon: { fontSize: 28, marginBottom: 8 },
    statValue: { fontSize: 18, fontWeight: '700', marginBottom: 4, textAlign: 'center' },
    statLabel: { fontSize: 11, color: '#6b7280', textAlign: 'center', lineHeight: 16 },
});
