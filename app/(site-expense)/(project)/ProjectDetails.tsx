import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';

export default function ProjectDetailsModal() {
    const router = useRouter();
    const projects = [
        { id: 'PROJ-001', name: 'Tower A Construction', location: 'Sector 15, Gurugram', status: 'Active', budget: '₹85,00,000', spent: '₹45,20,000', progress: 53, pm: 'Vikram Mehta', executives: ['Rajesh Kumar', 'Priya Sharma'] },
        { id: 'PROJ-002', name: 'Parking Complex', location: 'Block B, Site 3', status: 'Active', budget: '₹32,00,000', spent: '₹18,60,000', progress: 58, pm: 'Sanjay Reddy', executives: ['Priya Sharma'] },
        { id: 'PROJ-003', name: 'Site Infrastructure', location: 'Sector 18, Gurugram', status: 'Active', budget: '₹18,00,000', spent: '₹12,30,000', progress: 68, pm: 'Vikram Mehta', executives: ['Rajesh Kumar'] },
        { id: 'PROJ-004', name: 'Landscaping Phase 1', location: 'East Wing', status: 'Planned', budget: '₹8,00,000', spent: '₹0', progress: 0, pm: 'Sanjay Reddy', executives: [] },
    ];

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.headerTitle}>🏗️ Project Details</Text>
                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {projects.map((p) => (
                    <View key={p.id} style={styles.projectCard}>
                        <View style={styles.rowBetween}>
                            <Text style={styles.projectName}>{p.name}</Text>
                            <View style={[styles.statusBadge, { backgroundColor: p.status === 'Active' ? '#dcfce7' : '#f3f4f6' }]}>
                                <Text style={[styles.statusText, { color: p.status === 'Active' ? '#166534' : '#6b7280' }]}>{p.status}</Text>
                            </View>
                        </View>
                        <Text style={styles.projectMeta}>📍 {p.location}</Text>
                        <Text style={styles.projectMeta}>👷 PM: {p.pm}</Text>
                        {p.executives.length > 0 && (
                            <Text style={styles.projectMeta}>👤 {p.executives.join(', ')}</Text>
                        )}

                        <View style={styles.budgetRow}>
                            <View>
                                <Text style={styles.budgetLabel}>Budget</Text>
                                <Text style={styles.budgetValue}>{p.budget}</Text>
                            </View>
                            <View>
                                <Text style={styles.budgetLabel}>Spent</Text>
                                <Text style={[styles.budgetValue, { color: '#ea580c' }]}>{p.spent}</Text>
                            </View>
                            <View>
                                <Text style={styles.budgetLabel}>Progress</Text>
                                <Text style={[styles.budgetValue, { color: '#2563eb' }]}>{p.progress}%</Text>
                            </View>
                        </View>

                        <View style={styles.progressBar}>
                            <View style={[styles.progressFill, { width: `${p.progress}%` as any }]} />
                        </View>
                    </View>
                ))}
                <View style={{ height: 30 }} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#0f766e', paddingTop: 50, paddingBottom: 16, paddingHorizontal: 16 },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    closeBtnText: { color: '#fff', fontSize: 16 },
    content: { flex: 1, padding: 16 },
    projectCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 3 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
    projectName: { fontSize: 14, fontWeight: '700', color: '#111827', flex: 1 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 11, fontWeight: '700' },
    projectMeta: { fontSize: 12, color: '#6b7280', marginBottom: 3 },
    budgetRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10, marginBottom: 8 },
    budgetLabel: { fontSize: 11, color: '#9ca3af', marginBottom: 2 },
    budgetValue: { fontSize: 14, fontWeight: '700', color: '#111827' },
    progressBar: { height: 8, backgroundColor: '#f3f4f6', borderRadius: 4, overflow: 'hidden' },
    progressFill: { height: 8, backgroundColor: '#2563eb', borderRadius: 4 },
});
