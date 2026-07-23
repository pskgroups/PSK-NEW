import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function ProjectSelectionModal() {
    const router = useRouter();
    const params = useLocalSearchParams<{ mode?: string }>();
    const [projectSelectionMode] = useState<'budget' | 'expense'>(params.mode === 'budget' ? 'budget' : 'expense');

    const handleSelectProject = (p: { id: string; name: string }) => {
        const path =
            projectSelectionMode === 'budget'
                ? { pathname: '/(site-expense)/(budget)/BudgetRequest', params: { selectedProjectId: p.id, selectedProjectName: p.name } }
                : { pathname: '/(site-expense)/(expenses)/ExpenseSubmission', params: { selectedProjectId: p.id, selectedProjectName: p.name } };
        router.replace(path as any);
    };

    const projects = [
        { id: 'PROJ-001', name: 'Tower A Construction', location: 'Sector 15, Gurugram', budget: '₹85L', status: 'Active' },
        { id: 'PROJ-002', name: 'Parking Complex', location: 'Block B, Site 3', budget: '₹32L', status: 'Active' },
        { id: 'PROJ-003', name: 'Site Infrastructure', location: 'Sector 18, Gurugram', budget: '₹18L', status: 'Active' },
        { id: 'PROJ-004', name: 'Landscaping Phase 1', location: 'East Wing', budget: '₹8L', status: 'Planned' },
    ];

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>🏗️ Select Project</Text>
                    <Text style={styles.headerSub}>For {projectSelectionMode === 'budget' ? 'budget request' : 'expense submission'}</Text>
                </View>
                <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                    <Text style={styles.closeBtnText}>✕</Text>
                </TouchableOpacity>
            </View>
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {projects.map((p) => (
                    <TouchableOpacity key={p.id} style={styles.projectCard} onPress={() => handleSelectProject(p)}>
                        <View style={styles.rowBetween}>
                            <Text style={styles.projectName}>{p.name}</Text>
                            <View style={[styles.statusBadge, { backgroundColor: p.status === 'Active' ? '#dcfce7' : '#f3f4f6' }]}>
                                <Text style={[styles.statusText, { color: p.status === 'Active' ? '#166534' : '#9ca3af' }]}>{p.status}</Text>
                            </View>
                        </View>
                        <Text style={styles.projectMeta}>📍 {p.location}</Text>
                        <Text style={styles.projectBudget}>Budget: {p.budget}</Text>
                    </TouchableOpacity>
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
    headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    closeBtnText: { color: '#fff', fontSize: 16 },
    content: { flex: 1, padding: 16 },
    projectCard: { backgroundColor: '#fff', borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    projectName: { fontSize: 14, fontWeight: '700', color: '#111827', flex: 1 },
    statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    statusText: { fontSize: 11, fontWeight: '700' },
    projectMeta: { fontSize: 12, color: '#6b7280', marginTop: 4 },
    projectBudget: { fontSize: 12, color: '#2563eb', fontWeight: '700', marginTop: 4 },
});
