import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { RelativePathString, useRouter } from 'expo-router';
import { ArrowLeftIcon, BarChart3Icon, TrendingUpIcon, UsersIcon, Building2Icon, FileTextIcon, PieChartIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

const reports = [
    {
        id: 'R001', title: 'Financial Performance Report', subtitle: 'Revenue, win rate & bid analysis',
        icon: <BarChart3Icon width={24} height={24} color={Colors.white} />, bg: Colors.primary, path: '/(app)/financial-performance-report' as const,
    },
    {
        id: 'R002', title: 'Team Performance Report', subtitle: 'Team wise tender tracking & workload',
        icon: <UsersIcon width={24} height={24} color={Colors.white} />, bg: Colors.blue600, path: '/(app)/team-performance-report' as const,
    },
    {
        id: 'R003', title: 'Department Analysis', subtitle: 'Win/loss by government department',
        icon: <Building2Icon width={24} height={24} color={Colors.white} />, bg: Colors.success, path: '/(app)/department-analysis-report' as const,
    },
    {
        id: 'R004', title: 'Source Drilldown', subtitle: 'Tenders by source: portal, newspaper etc.',
        icon: <PieChartIcon width={24} height={24} color={Colors.white} />, bg: Colors.purple600, path: '/(app)/source-drilldown' as const,
    },
    {
        id: 'R005', title: 'Decision Analysis', subtitle: 'Approval decisions and outcome tracking',
        icon: <FileTextIcon width={24} height={24} color={Colors.white} />, bg: Colors.orange600, path: '/(app)/decision-drilldown' as const,
    },
    {
        id: 'R006', title: 'GM References', subtitle: 'Notes and references by GM/management',
        icon: <TrendingUpIcon width={24} height={24} color={Colors.white} />, bg: Colors.teal600, path: '/(app)/gm-references' as const,
    },
];

export default function ReportsListing() {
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
                    <Text style={styles.titleText}>Reports & Analytics</Text>
                    <Text style={styles.subtitleText}>Comprehensive tender insights</Text>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={[styles.infoCard]}>
                    <BarChart3Icon width={20} height={20} color={Colors.primary} />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '700', color: Colors.primary, fontSize: 14 }}>Data-Driven Insights</Text>
                        <Text style={{ fontSize: 12, color: Colors.gray600, marginTop: 2 }}>All reports reflect live data from your tender operations. Use insights to improve bid strategy.</Text>
                    </View>
                </View>

                {reports.map((report) => (
                    <TouchableOpacity
                        key={report.id}
                        style={styles.reportCard}
                        onPress={() => router.push(report.path as RelativePathString)}
                        activeOpacity={0.85}
                    >
                        <View style={[styles.reportIcon, { backgroundColor: report.bg }]}>
                            {report.icon}
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.reportTitle}>{report.title}</Text>
                            <Text style={styles.reportSubtitle}>{report.subtitle}</Text>
                        </View>
                        <View style={[styles.arrowBtn, { backgroundColor: report.bg + '15' }]}>
                            <BarChart3Icon width={16} height={16} color={report.bg} />
                        </View>
                    </TouchableOpacity>
                ))}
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
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 12 },
    infoCard: { flexDirection: 'row', gap: 12, backgroundColor: Colors.blue50, borderRadius: 14, borderWidth: 1, borderColor: Colors.blue200, padding: 14, alignItems: 'flex-start' },
    reportCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    reportIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    reportTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 4 },
    reportSubtitle: { fontSize: 12, color: Colors.gray500 },
    arrowBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
});
