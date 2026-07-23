import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, TextInput, Modal, Platform, BackHandler } from 'react-native';
import {
    CalendarIcon,
    PlusIcon,
    SearchIcon,
    FilterIcon,
    UsersIcon,
    PackageIcon,
    TrendingUpIcon,
    DownloadIcon,
    XIcon,
    ChevronDownIcon,
    ChevronRightIcon,
    BarChart3Icon,
    WrenchIcon,
    ProcessIcon,
    ClipboardListIcon,
    TrendingDownIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
// import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useRouter, router } from 'expo-router';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { refundAmount } from '@/utils/currency';
import { Dropdown } from 'react-native-element-dropdown';

interface Project {
    id: string;
    name: string;
}

interface DailySummary {
    bcategory: string;
    amount: number;
}

interface WorkersToday {
    workerstoday: number;
}

interface EntriesList {
    id: number;
    dpbasicid: string;
    docid: string;
    date: string;
    project: string;
    amount: number;
    subcategory: string;
    eitemid: string;
    description: string;
    addedBy: string;
    time: string;
    category: string;
    status: string;
    net: number;
}

export default function Daybook() {
    const router = useRouter();
    const { user } = useUserContext();
    const [selectedDate, setSelectedDate] = useState(() => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    });

    const formatDateDisplay = (isoDate: string) => {
        const parts = isoDate.split(/[-/]/);
        if (parts.length >= 3) {
            const isYearFirst = parts[0].length === 4;
            const day = (isYearFirst ? parts[2] : parts[0]).padStart(2, '0');
            const month = (isYearFirst ? parts[1] : parts[1]).padStart(2, '0');
            const year = isYearFirst ? parts[0] : parts[2];
            return `${day}/${month}/${year}`;
        }
        return isoDate;
    };
    const [selectedProject, setSelectedProject] = useState('All Projects');
    const [selectedEntry, setSelectedEntry] = useState<any>(null);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [projects, setProjects] = useState<Project[]>([]);
    const [dailySummary, setDailySummary] = useState<DailySummary[]>([]);
    const [workersToday, setWorkersToday] = useState<WorkersToday[]>([]);
    const [entriesList, setEntriesList] = useState<EntriesList[]>([]);

    useEffect(() => {
        if (!user?.mailid || !user?.rolename) return;
        const projectsData = [user.mailid, user.rolename, user.rolename, user.mailid];
        const projRows = selectSiteExpenseByKey('select_pm_role_daybook_projid_filter', projectsData) as { projectmastid: string; projid: string }[];
        setProjects((Array.isArray(projRows) ? projRows : []).map((r) => ({ id: r.projectmastid, name: r.projid })));
        const dailySummaryData = [user.mailid, user.rolename, user.rolename, user.mailid, selectedDate, selectedProject, selectedProject];
        const dailyRows = selectSiteExpenseByKey('select_pm_role_daybook_category_summary', dailySummaryData) as DailySummary[];
        setDailySummary(Array.isArray(dailyRows) ? dailyRows : []);
        const workersTodayData = [user.mailid, user.rolename, user.rolename, user.mailid, selectedDate, selectedProject, selectedProject];
        const workersResult = selectSiteExpenseByKey('select_pm_role_daybook_worker_count', workersTodayData)[0] as WorkersToday[];
        setWorkersToday(Array.isArray(workersResult) ? workersResult : []);
        const projectParam = selectedProject === 'all' || selectedProject === 'All Projects' ? 'All Projects' : selectedProject;
        const entriesListData = [user.mailid, projectParam, projectParam, user.rolename, user.rolename, user.mailid, selectedDate];
        const entries = selectSiteExpenseByKey('select_pm_role_daybook_entries_list', entriesListData) as EntriesList[];
        setEntriesList(Array.isArray(entries) ? entries : []);
    }, [user?.mailid, user?.rolename, selectedDate, selectedProject]);

    const handleClearProject = useCallback((e: any) => {
        e?.stopPropagation?.();
        setSelectedProject('All Projects');
    }, []);

    const projectDropdownData = useMemo(
        () => [
            { label: 'All Projects', value: 'All Projects' },
            ...projects.map((p) => ({ label: p.name, value: p.name })),
        ],
        [projects]
    );

    // console.log('selectedCategory', selectedCategory);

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
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View style={styles.headerTitleRow}>
                        <CalendarIcon color="#fff" width={20} height={20} />
                        <Text style={styles.headerTitle}>Site Day Book</Text>
                    </View>
                    <View style={styles.headerActions}>
                        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
                            <XIcon color="#fff" width={20} height={20} />
                        </TouchableOpacity>
                        {/* <TouchableOpacity style={styles.iconBtn}>
                            <DownloadIcon color="#fff" width={20} height={20} />
                        </TouchableOpacity> */}
                    </View>
                </View>

                {/* Project Filter - first */}
                <View style={styles.headerFilterRow}>
                    <Dropdown
                        style={styles.dropdownFilterHeader}
                        placeholderStyle={styles.placeholderStyleHeader}
                        selectedTextStyle={styles.selectedTextStyleHeader}
                        inputSearchStyle={styles.inputSearchStyle}
                        data={projectDropdownData}
                        value={selectedProject}
                        labelField="label"
                        valueField="value"
                        placeholder="Select Project"
                        search
                        searchPlaceholder="Search..."
                        maxHeight={300}
                        onChange={(item) => setSelectedProject(item.value)}
                        renderLeftIcon={() => (
                            <View style={styles.filterIconWrap}>
                                <FilterIcon color="rgba(255,255,255,0.9)" width={16} height={16} />
                            </View>
                        )}
                        renderRightIcon={(visible) =>
                            selectedProject !== 'All Projects' ? (
                                <TouchableOpacity
                                    onPress={handleClearProject}
                                    style={styles.clearButton}
                                    activeOpacity={0.7}
                                >
                                    <XIcon width={16} height={16} color="rgba(255,255,255,0.9)" />
                                </TouchableOpacity>
                            ) : (
                                <View style={{ transform: [{ rotate: visible ? '180deg' : '0deg' }] }}>
                                    <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.9)" />
                                </View>
                            )
                        }
                    />
                </View>

                {/* Date Selector - second */}
                <TouchableOpacity style={styles.dateSelector} onPress={() => setShowDatePicker(true)}>
                    <Text style={styles.dateText}>{formatDateDisplay(selectedDate)}</Text>
                    <CalendarIcon color="#fff" width={16} height={16} />
                </TouchableOpacity>
            </View>

            {/* Daily Summary, Stats & Filter - no scroll */}
            <View style={styles.topContent}>
                <TouchableOpacity
                    style={styles.summaryCard}
                    onPress={() => router.push({
                        pathname: '/(site-expense)/(daybook)/DayBookDailySummary',
                        params: { 
                        date: selectedDate, 
                        project: selectedProject,
                        totalExpenses: dailySummary?.reduce((acc, row) => acc + row.amount, 0) || 0,
                        entriesCount: entriesList.length,
                        projectDropdownData: projects.map((p) => p.name),
                        },
                    })}
                    activeOpacity={0.9}
                >
                    <View style={styles.summaryHeader}>
                        <Text style={styles.summaryLabel}>Total Expenses Today</Text>
                        <View style={styles.summaryBadge}>
                            <TrendingUpIcon color="#2563eb" width={14} height={14} />
                            <ChevronRightIcon color="#2563eb" width={14} height={14} />
                        </View>
                    </View>
                    <Text style={styles.summaryAmount}>₹{refundAmount(dailySummary?.reduce((acc, row) => acc + row.amount, 0) || 0)}</Text>
                    
                    <ScrollView horizontal showsHorizontalScrollIndicator={true} persistentScrollbar={true} contentContainerStyle={styles.summaryGridScroll}>
                        {dailySummary.map((row, index) => (
                            <React.Fragment key={`${row.bcategory}-${index}`}>
                                <TouchableOpacity
                                    style={styles.gridItem}
                                    onPress={() => router.push({
                                        pathname: './DayBookCategoryDetail',
                                        params: {
                                            category: (row.bcategory || '').trim() || 'Other',
                                            date: selectedDate,
                                            project: selectedProject,
                                            projectDropdownData: projects.map((p) => p.name),
                                        },
                                    })}
                                    activeOpacity={0.8}
                                >
                                    <Text style={styles.gridLabel}>{(row.bcategory || '').trim() || 'Other'}</Text>
                                    <Text style={styles.gridValue}>₹{refundAmount(row.amount || 0)}</Text>
                                </TouchableOpacity>
                                {index < dailySummary.length - 1 && <View style={styles.gridItemSeparator} />}
                            </React.Fragment>
                        ))}
                    </ScrollView>
                </TouchableOpacity>

                {/* Quick Stats */}
                <View style={styles.statsRow}>
                    <View style={[styles.statCard, styles.flex1]}>
                        <UsersIcon color="#2563eb" width={24} height={24} />
                        <Text style={styles.statValue}>{Number(workersToday[0]?.workerstoday) || 0}</Text>
                        <Text style={styles.statLabel}>Workers Today</Text>
                    </View>
                    <View style={[styles.statCard, styles.flex1]}>
                        <TrendingUpIcon color="#16a34a" width={24} height={24} />
                        <Text style={styles.statValue}>{entriesList.length}</Text>
                        <Text style={styles.statLabel}>Transactions</Text>
                </View>
                </View>
            </View>

            {/* Today's Entries - scrollable only */}
            <ScrollView
                style={styles.entriesScroll}
                contentContainerStyle={styles.entriesScrollContent}
                showsVerticalScrollIndicator={true}
                persistentScrollbar={true}
            >
                {/* {entriesList.length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.entriesHorizontalScroll} contentContainerStyle={styles.entriesHorizontalContent}>
                        {entriesList.map((entry) => (
                            <TouchableOpacity
                                key={entry.id}
                                onPress={() => setSelectedEntry(entry)}
                                style={styles.entryChip}
                                activeOpacity={0.8}
                            >
                                <Text style={styles.entryChipCategory} numberOfLines={1}>{entry.category}</Text>
                                <Text style={styles.entryChipAmount}>₹{Number(entry.amount).toLocaleString()}</Text>
                                <Text style={styles.entryChipProject} numberOfLines={1}>{entry.project}</Text>
                    </TouchableOpacity>
                ))}
                    </ScrollView>
                )} */}
                <View style={styles.entriesSection}>
                    <Text style={styles.sectionTitle}>Today's Entries</Text>
                    {entriesList.length === 0 ? (
                        <View style={styles.emptyEntriesWrap}>
                            <View style={styles.emptyEntriesIconWrap}>
                                <ClipboardListIcon color="#2563eb" width={48} height={48} />
            </View>
                            <Text style={styles.emptyEntriesText}>No data found</Text>
                        </View>
                    ) : (
                        entriesList.map((entry) => (
                            <TouchableOpacity
                                key={entry.id}
                                onPress={() => 
                                    router.push({
                                        pathname: '/(site-expense)/(daybook)/DayBookEntryDetail',
                                        params: { 
                                            id: entry.dpbasicid,
                                            docid: entry.docid,
                                            docdate: entry.date,
                                            category: entry.category,
                                            subcategory: entry.subcategory,
                                            amount: entry.amount,
                                            addedBy: entry.addedBy,
                                            time: entry.time,
                                            project: entry.project,
                                            status: entry.status,
                                        },
                                    })
                                }
                                style={styles.entryItem}
                                activeOpacity={0.7}
                            >
                                <View style={styles.entryIconContainer}>
                                    <TrendingDownIcon color="#F36960" width={20} height={20} />
                                </View>

                                <View style={styles.entryContent}>
                                    <View style={styles.entryHeaderRow}>
                                        <View style={styles.flex1}>
                                            <Text style={styles.entryDescription} numberOfLines={2}>{entry.description || entry.subcategory}</Text>
                                            <View style={styles.entryMetaRow}>
                                                <Text style={styles.entryTimeText}>{entry.time}</Text>
                                                <View style={styles.categoryBadge}>
                                                    <Text style={styles.categoryBadgeText}>{entry.category}</Text>
                                                </View>
                                            </View>
                                        </View>
                                        {Number(entry.amount) > 0 && (
                                            <Text style={styles.entryAmountText}>₹{Number(entry.amount).toLocaleString()}</Text>
                                        )}
                                    </View>

                                    <View style={styles.entryFooterRow}>
                                        <View style={styles.entryProjectWrap}>
                                            <Text style={styles.entryProjectText} numberOfLines={5}>{entry.project}</Text>
                                        </View>
                                        <Text style={styles.entryUserText} numberOfLines={1}>by {entry.addedBy}</Text>
                                    </View>
                        </View>

                                <ChevronRightIcon color="#d1d5db" width={18} height={18} />
                            </TouchableOpacity>
                        ))
                    )}
                    </View>
            </ScrollView>

            {/* Floating Action Button */}
            {/* <TouchableOpacity style={styles.fab} activeOpacity={0.8}>
                <PlusIcon color="#fff" width={24} height={24} />
            </TouchableOpacity> */}

            {/* Footer Actions */}
            {/* <View style={styles.footer}>
                <View style={styles.footerGrid}>
                    <TouchableOpacity style={styles.footerBtnSecondary}>
                        <SearchIcon color="#374151" width={16} height={16} />
                        <Text style={styles.footerBtnTextSecondary}>Search</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.footerBtnPrimary}>
                        <DownloadIcon color="#fff" width={16} height={16} />
                        <Text style={styles.footerBtnTextPrimary}>Export PDF</Text>
                    </TouchableOpacity>
                </View>
            </View> */}

            <DatePickerModal
                visible={showDatePicker}
                onClose={() => setShowDatePicker(false)}
                onSelect={(date) => {
                    setSelectedDate(date);
                    setShowDatePicker(false);
                }}
                selectedDate={selectedDate}
                maximumDate={new Date()}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    flex1: { flex: 1 },
    header: {
        backgroundColor: '#2563eb',
        padding: 16,
        // paddingTop: Platform.OS === 'ios' ? 60 : 40,
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        elevation: 0.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    iconBtn: { padding: 4 },
    dateSelector: {
        marginTop: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    dateText: { color: '#fff', fontSize: 14, fontWeight: '500' },
    headerFilterRow: { marginTop: 10, flexDirection: 'row', alignItems: 'center' },
    dropdownFilterHeader: {
        flex: 1,
        minWidth: 0,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        height: 44,
        margin: 0,
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
    },
    placeholderStyleHeader: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    selectedTextStyleHeader: { color: '#fff', fontSize: 14, fontWeight: '500' },
    topContent: { padding: 8 },
    entriesScroll: { flex: 1 },
    entriesScrollContent: { padding: 8 },
    entriesHorizontalScroll: { marginBottom: 8 },
    entriesHorizontalContent: { flexDirection: 'row', gap: 10, paddingHorizontal: 8 },
    entryChip: { minWidth: 120, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)', backgroundColor: '#eff6ff' },
    entryChipCategory: { fontSize: 11, color: '#4b5563', fontWeight: '600', marginBottom: 4 },
    entryChipAmount: { fontSize: 14, fontWeight: 'bold', color: '#111827', marginBottom: 2 },
    entryChipProject: { fontSize: 10, color: '#6b7280' },
    summaryCard: {
        backgroundColor: '#ebf2ff',
        borderRadius: 20,
        padding: 16,
        marginBottom: 8,
        borderWidth: 1,
        borderColor: '#bfdbfe',
    },
    summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    summaryLabel: { fontSize: 13, color: '#4b5563', fontWeight: '500' },
    summaryBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    summaryAmount: { fontSize: 28, fontWeight: 'bold', color: '#2563eb', marginBottom: 4 },
    summaryGrid: { flexDirection: 'row', justifyContent: 'space-between' },
    summaryGridScroll: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: 4 },
    gridItem: { minWidth: 72, alignItems: 'flex-start', paddingVertical: 8, paddingHorizontal: 12 },
    gridItemSeparator: { width: 1, backgroundColor: '#D5D8E0', marginVertical: 4 },
    gridLabel: { fontSize: 11, color: '#6b7280', marginBottom: 4 },
    gridValue: { fontSize: 14, color: 'black', fontWeight: 'bold' },
    statsRow: { flexDirection: 'row', gap: 12, },
    filterStyle: { marginTop: 16 },
    statCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 8,
        alignItems: 'center',
        elevation: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    statValue: { fontSize: 20, fontWeight: 'bold', color: '#111827', marginVertical: 4 },
    statLabel: { fontSize: 11, color: '#6b7280' },
    filterSection: { marginBottom: 0 },
    filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    filterButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        minWidth: 0,
    },
    filterIconWrap: { marginRight: 8, justifyContent: 'center', alignItems: 'center' },
    filterButtonText: {
        fontSize: 14,
        color: '#111827',
        flex: 1,
    },
    clearButton: {
        padding: 2,
        marginLeft: 8,
    },
    dropdownFilter: {
        flex: 1,
        minWidth: 0,
        backgroundColor: '#fff',
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        height: 44,
        margin: 0,
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
    },
    projectDropdown: {
        flex: 1,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#e5e7eb',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    projectDropdownText: { fontSize: 14, color: '#111827', fontWeight: '500' },
    entriesSection: { backgroundColor: '#fff', borderRadius: 20, padding: 12, elevation: 0.5, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
    sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111827', marginBottom: 16 },
    emptyEntriesWrap: { paddingVertical: 20, alignItems: 'center', justifyContent: 'center' },
    emptyEntriesIconWrap: { marginBottom: 12 },
    emptyEntriesText: { fontSize: 15, color: '#6b7280' },
    entryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
        gap: 12,
    },
    entryIconContainer: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F7F2F2' },
    entryContent: { flex: 1 },
    entryHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    entryDescription: { fontSize: 14, fontWeight: '600', color: '#111827', lineHeight: 20 },
    entryMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
    entryTimeText: { fontSize: 12, color: '#6b7280' },
    categoryBadge: { backgroundColor: '#eff6ff', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    categoryBadgeText: { fontSize: 10, color: '#2563eb', fontWeight: 'bold' },
    entryAmountText: { fontSize: 14, fontWeight: 'bold', color: '#111827', marginLeft: 8 },
    entryFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 8, gap: 8 },
    entryProjectWrap: { flex: 1, minWidth: 0 },
    entryProjectText: { fontSize: 11, color: '#9ca3af' },
    entryUserText: { fontSize: 11, color: '#9ca3af', flexShrink: 0, maxWidth: '48%' },
    fab: {
        position: 'absolute',
        bottom: 100,
        right: 20,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#2563eb',
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
    },
    footer: {
        backgroundColor: '#fff',
        padding: 12,
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
    },
    footerGrid: { flexDirection: 'row', gap: 8 },
    footerBtnSecondary: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#f3f4f6',
        paddingVertical: 14,
        borderRadius: 14,
    },
    footerBtnPrimary: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: '#2563eb',
        paddingVertical: 14,
        borderRadius: 14,
    },
    footerBtnTextSecondary: { fontSize: 14, fontWeight: 'bold', color: '#374151' },
    footerBtnTextPrimary: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
    dropdown: {
      margin: 16,
      height: 50,
      backgroundColor: 'white',
      borderRadius: 12,
      padding: 12,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 1,
      },
      shadowOpacity: 0.2,
      shadowRadius: 1.41,

      elevation: 0.5,
    },    
    item: {
      padding: 17,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    textItem: {
      flex: 1,
      fontSize: 16,
    },
    placeholderStyle: {
      fontSize: 16,
    },
    selectedTextStyle: {
      fontSize: 16,
    },
    iconStyle: {
      width: 20,
      height: 20,
    },
    inputSearchStyle: {
      height: 40,
      fontSize: 16,
    },
});
