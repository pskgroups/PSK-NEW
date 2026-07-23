import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, MapPinIcon, CameraIcon, CalendarIcon, PlusIcon, ChevronRightIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

const siteVisits = [
    { id: 'SV001', tenderId: 'T001', tenderTitle: 'Construction of Government Office Complex', visitDate: '2026-01-25', visitedBy: 'Arun Venkat', location: 'Anna Salai, Chennai', status: 'completed', photosCount: 14 },
    { id: 'SV002', tenderId: 'T002', tenderTitle: 'TIDEL Park Phase 2 - IT Infrastructure', visitDate: '2026-01-28', visitedBy: 'Meera Reddy', location: 'Tidel Park, Taramani', status: 'scheduled', photosCount: 0 },
    { id: 'SV003', tenderId: 'T003', tenderTitle: 'Smart City Road Works', visitDate: '2026-01-22', visitedBy: 'Suresh Kumar', location: 'Outer Ring Road, Perungudi', status: 'completed', photosCount: 22 },
    { id: 'SV004', tenderId: 'T004', tenderTitle: 'Metro Station Extension', visitDate: '2026-02-01', visitedBy: 'Pending Assignment', location: 'Koyambedu Metro, Chennai', status: 'pending', photosCount: 0 },
];

const statusConfig = {
    completed: { bg: Colors.green100, text: Colors.green700 },
    scheduled: { bg: Colors.blue100, text: Colors.blue700 },
    pending: { bg: Colors.orange100, text: Colors.orange700 },
};

export default function SiteVisitManagementScreen() {
    const router = useRouter();     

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
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerTitle}>
                    <Text style={styles.titleText}>Site Visit Management</Text>
                    <Text style={styles.subtitleText}>{siteVisits.length} site visits</Text>
                </View>
                <TouchableOpacity
                    style={styles.addBtn}
                    onPress={() => router.push({ pathname: '/(tender)/(site-visit)/SiteVisitReport', params: { tenderId: 'new' } })}
                >
                    <PlusIcon width={20} height={20} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Summary */}
                <View style={styles.summaryCard}>
                    {[
                        { label: 'Completed', value: siteVisits.filter(v => v.status === 'completed').length },
                        { label: 'Scheduled', value: siteVisits.filter(v => v.status === 'scheduled').length },
                        { label: 'Pending', value: siteVisits.filter(v => v.status === 'pending').length },
                    ].map((s, i) => (
                        <View key={i} style={{ alignItems: 'center', flex: 1 }}>
                            <Text style={styles.summaryNum}>{s.value}</Text>
                            <Text style={styles.summaryLabel}>{s.label}</Text>
                        </View>
                    ))}
                </View>

                {siteVisits.map((visit) => {
                    const sc = statusConfig[visit.status as keyof typeof statusConfig];
                    return (
                        <TouchableOpacity
                            key={visit.id}
                            style={styles.card}
                            onPress={() => router.push({ pathname: '/(tender)/(site-visit)/SiteVisitReport', params: { tenderId: visit.tenderId } })}
                            activeOpacity={0.85}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
                                <View style={styles.visitIcon}>
                                    <MapPinIcon width={18} height={18} color={Colors.primary} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.visitTitle} numberOfLines={2}>{visit.tenderTitle}</Text>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                                        <MapPinIcon width={11} height={11} color={Colors.gray500} />
                                        <Text style={styles.visitLocation}>{visit.location}</Text>
                                    </View>
                                </View>
                                <ChevronRightIcon width={20} height={20} color={Colors.gray400} />
                            </View>

                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                                <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                                    <Text style={[styles.statusText, { color: sc.text }]}>{visit.status.charAt(0).toUpperCase() + visit.status.slice(1)}</Text>
                                </View>
                                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                                    {visit.photosCount > 0 && (
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                            <CameraIcon width={12} height={12} color={Colors.gray500} />
                                            <Text style={{ fontSize: 11, color: Colors.gray500 }}>{visit.photosCount}</Text>
                                        </View>
                                    )}
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                                        <CalendarIcon width={12} height={12} color={Colors.gray500} />
                                        <Text style={{ fontSize: 11, color: Colors.gray500 }}>{visit.visitDate}</Text>
                                    </View>
                                </View>
                            </View>

                            <Text style={{ fontSize: 12, color: Colors.gray600, marginTop: 6 }}>By: {visit.visitedBy}</Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.amber, alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 12 },
    summaryCard: { backgroundColor: Colors.primary, borderRadius: 14, padding: 20, flexDirection: 'row', justifyContent: 'space-around' },
    summaryNum: { fontSize: 24, fontWeight: '700', color: Colors.white, marginBottom: 4 },
    summaryLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)' },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    visitIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.blue50, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    visitTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, lineHeight: 20 },
    visitLocation: { fontSize: 12, color: Colors.gray500 },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    statusText: { fontSize: 11, fontWeight: '700' },
});
