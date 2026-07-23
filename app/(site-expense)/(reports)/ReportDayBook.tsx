import { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  BackHandler,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useUserContext } from '@/context/UserContext';
import { DatePickerModal } from "../../../components/ui/date-picker-modal";

import {
  ChevronLeftIcon,
  CalendarIcon,
} from '@/components/svg';

import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatDate, formatTime12h } from '@/utils/date';

interface DayBookEntry {  
    id: string;
    BCATEGORY: string;
    CREATED_ON: string;
    DOCDATE: string;
    DOCID: string;
    DPBASICID: string;
    FIRSTNAME: string;
    PROJID: string;
    SUBCATEGORY: string;
    amount: number;
    eitemids: string;
    itemremark: string;
}

interface CardDataList {
    totalentry: number;
    totalamt: number;
}

const formatAmount = (amount: number | null | undefined) => {
    if (amount == null || Number.isNaN(Number(amount))) return '₹0';
    return `₹${Number(amount).toLocaleString('en-IN')}`;
};

export default function ReportDayBook() {

    const router = useRouter();
    const { user } = useUserContext();

    const getCurrentDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, "0");
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const year = today.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const toYYYYMMDD = (dateStr: string) => {
        if (!dateStr) return "";
        // Support both DD/MM/YYYY (initial) and DD-MM-YYYY (after picker)
        const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
        const [dd, mm, yyyy] = parts;
        if (!dd || !mm || !yyyy) return "";
        return `${yyyy}-${mm}-${dd}`;
    };

    const [selectedDate, setSelectedDate] = useState(getCurrentDate());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [dayBookCardData, setDayBookCardData] = useState<CardDataList>({
        totalentry: 0,
        totalamt: 0,
    });
    const [dayBookListData, setDayBookListData] = useState<DayBookEntry[]>([]);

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

    const daybookList = [
        user?.mailid,
        toYYYYMMDD(selectedDate),
        user?.rolename,
        user?.rolename,
        user?.mailid
    ]

    useEffect(() => {
          getdaybookCardData(daybookList);
      }, []);

    

    const getCurrentDateValue = (): string | undefined => {
        const dateStr = selectedDate;
    
        if (!dateStr) return undefined;
    
        // Support both DD/MM/YYYY (initial) and DD-MM-YYYY (after picker) → YYYY-MM-DD
        const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
        const [dd, mm, yyyy] = parts;
        if (!dd || !mm || !yyyy) return undefined;
        return `${yyyy}-${mm}-${dd}`;
    };

    const formatDatePickerDisplay = (dateStr: string) => {
        if (!dateStr) return "";
        const parts = dateStr.split("-");
        if (parts.length !== 3) return dateStr;
        const [dd, mm, yyyy] = parts;
        return `${dd}/${mm}/${yyyy}`;
    };

    const getTodayDate = () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0); // normalize
        return today;
    };

    const openDatePicker = (field: string) => {
        setShowDatePicker(true);
    };

    const handleDateSelect = (date: string) => {
        const [year, month, day] = date.split("-");
        const formattedDate = `${day}/${month}/${year}`;
        setSelectedDate(formattedDate);
        setShowDatePicker(false);
    
        const data = [
          user?.mailid,
          toYYYYMMDD(formattedDate),
          user?.rolename,
          user?.rolename,
          user?.mailid
        ]
        getdaybookCardData(data);
    };

    const getdaybookCardData =  (data: any) => {
        const resultCardCount: CardDataList[] = selectSiteExpenseByKey("Select_Daybook_ReportCard_Data",data) as CardDataList[];
        const resultList: DayBookEntry[] = selectSiteExpenseByKey("Select_Daybook_ReportList",data) as DayBookEntry[];
        
        setDayBookCardData(resultCardCount[0] ?? { totalentry: 0, totalamt: 0 });
        setDayBookListData(resultList ?? []);
    }

    return (
        <View style={styles.screen}>
            <LinearGradient
            colors={['#2563EB', '#1D4ED8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradient}
            >
            <View style={[styles.headerRow, { marginBottom: 12 }]}>
                <TouchableOpacity
                onPress={() => router.back()}
                style={styles.headerBackButton}
                activeOpacity={0.85}
                >
                <ChevronLeftIcon width={20} height={20} color="#ffffff" />
                </TouchableOpacity>
                <View style={styles.headerTitleWrapper}>
                <View style={styles.headerIconCircle}>
                    <CalendarIcon width={24} height={24} color="#ffffff" />
                </View>
                <View>
                    <Text style={styles.headerTitle}>Day Book</Text>
                    <Text style={styles.headerSubtitle}>
                    Daily Activities & Expenses
                    </Text>
                </View>
                </View>
            </View>
            <View style={styles.dateRangeRow}>
                <View style={styles.dateInput}>
                <TouchableOpacity
                    onPress={() => openDatePicker('selectedDate')}
                    style={[styles.input, styles.dateInputRow]}
                >
                    <Text style={[styles.dateText, !selectedDate && styles.datePlaceholder]}>
                    {formatDatePickerDisplay(selectedDate)}
                    </Text>
                    <CalendarIcon width={18} height={18} color="#6B7280" />
                </TouchableOpacity>
                </View>
            </View>          
            </LinearGradient>
            <FlatList
            style={styles.scroll}
            contentContainerStyle={[
                styles.scrollContent,
                styles.listWrapper,
                dayBookListData.length === 0 && { flexGrow: 1 },
            ]}
            showsVerticalScrollIndicator={false}
            data={dayBookListData}
            keyExtractor={(item, index) =>
                item.id ?? item.DPBASICID ?? `daybook-${index}`
            }
            ListHeaderComponent={
                <View style={[styles.summaryWrapper, { backgroundColor: '#EFF6FF' }]}>
                <View style={styles.summaryRow}>
                    <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Total Entries</Text>
                    <Text style={[styles.summaryValue, { color: '#2563EB' }]}>
                        {dayBookCardData.totalentry ?? 0}
                    </Text>
                    </View>
                    <View style={styles.summaryCard}>
                    <Text style={styles.summaryLabel}>Total Amount</Text>
                    <Text style={[styles.summaryValue, { color: '#16A34A' }]}>
                        {formatAmount(dayBookCardData.totalamt)}
                    </Text>
                    </View>
                </View>
                </View>
            }
            ListEmptyComponent={
                <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No data found</Text>
                </View>
            }
            renderItem={({ item: entry }) => (
                <View style={styles.card}>
                <View style={styles.cardHeaderRow}>
                    <View style={{ flex: 1 }}>
                    <View style={styles.badgeRow}>
                        <Text style={[styles.badgeText, { color: '#2563EB' }]}>
                        {formatDate(entry.CREATED_ON)} {formatTime12h(entry.CREATED_ON)}
                        </Text>
                        <Text style={styles.dot}>•</Text>
                        <Text style={styles.badgeSecondaryText}>{entry.DOCID}</Text>
                    </View>
                    <Text style={styles.cardTitle}>{entry.itemremark}</Text>
                    <Text style={styles.cardSubtitle}>{entry.PROJID}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.cardAmount}>
                        {formatAmount(entry.amount)}
                    </Text>
                    </View>
                </View>

                <View style={styles.chipRow}>
                    <View style={[styles.chip, { backgroundColor: '#EFF6FF' }]}>
                    <Text style={[styles.chipText, { color: '#1D4ED8' }]}>
                        {entry.BCATEGORY}
                    </Text>
                    </View>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.chipSecondaryText}>
                    {entry.SUBCATEGORY}
                    </Text>
                </View>

                {entry.eitemids ? (
                    <View style={styles.notesWrapper}>
                    <Text style={styles.notesText}>📝 {entry.eitemids}</Text>
                    </View>
                ) : null}
                </View>
            )}
            />
            <DatePickerModal
            visible={showDatePicker}
            onClose={() => {
                setShowDatePicker(false);
            }}
            onSelect={handleDateSelect}
            selectedDate={getCurrentDateValue()}
            maximumDate={getTodayDate()}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    emptyState: {
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyStateText: {
      fontSize: 14,
      color: "#6B7280",
    },
    
    item: {
      paddingVertical: 12,
      paddingHorizontal: 12,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    screen: {
      flex: 1,
      backgroundColor: '#F9FAFB',
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: 24,
    },
    headerGradient: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 12,
      elevation: 4,
      shadowColor: '#000000',
      shadowOpacity: 0.12,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerBackButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    headerTitleWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    headerIconCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: '#ffffff',
    },
    headerSubtitle: {
      fontSize: 12,
      color: 'rgba(255,255,255,0.9)',
    },
    dateInput: { flex: 1, position: 'relative', overflow: 'visible', zIndex: 1000 },
  
    dateRangeRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 8,
    },
    summaryWrapper: {
      paddingVertical: 12,
    },
    summaryRow: {
      flexDirection: 'row',
      gap: 12,
    },
    summaryCard: {
      flex: 1,
      backgroundColor: '#ffffff',
      borderRadius: 12,
      padding: 12,
      shadowColor: '#000000',
      shadowOpacity: 0.05,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    summaryLabel: {
      fontSize: 12,
      color: '#6B7280',
      marginBottom: 2,
    },
    summaryValue: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111827',
    },
    listWrapper: {
      paddingHorizontal: 16,
      paddingTop: 8,
      paddingBottom: 24,
    },
    card: {
      backgroundColor: '#ffffff',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      padding: 12,
      marginBottom: 12,
    },
    cardHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    cardTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#111827',
    },
    cardSubtitle: {
      fontSize: 12,
      color: '#6B7280',
      marginTop: 2,
    },
    cardAmount: {
      fontSize: 16,
      fontWeight: '700',
      color: '#111827',
    },
    statusText: {
      fontSize: 11,
      marginTop: 2,
    },
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
      flexWrap: 'wrap',
    },
    badgeText: {
      fontSize: 11,
      fontWeight: '500',
    },
    badgeSecondaryText: {
      fontSize: 11,
      color: '#6B7280',
    },
    dot: {
      fontSize: 11,
      color: '#9CA3AF',
      marginHorizontal: 4,
    },
    chipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
    },
    chipRowWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      marginTop: 4,
    },
    chip: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
    },
    chipText: {
      fontSize: 11,
      fontWeight: '500',
    },
    chipSecondaryText: {
      fontSize: 11,
      color: '#6B7280',
    },
    notesWrapper: {
      borderTopWidth: 1,
      borderTopColor: '#E5E7EB',
      marginTop: 8,
      paddingTop: 6,
    },
    notesText: {
      fontSize: 11,
      color: '#4B5563',
    },
    footerRow: {
      borderTopWidth: 1,
      borderTopColor: '#E5E7EB',
      marginTop: 8,
      paddingTop: 6,
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    footerText: {
      fontSize: 11,
      color: '#4B5563',
    },
    progressBarBackground: {
      width: '100%',
      height: 8,
      borderRadius: 999,
      backgroundColor: '#E5E7EB',
      marginBottom: 8,
    },
    progressBarFill: {
      height: 8,
      borderRadius: 999,
      backgroundColor: '#7C3AED',
    },
    subCategoriesWrapper: {
      marginTop: 4,
    },
    subCategoryCard: {
      backgroundColor: '#F9FAFB',
      borderRadius: 10,
      padding: 8,
      marginBottom: 6,
    },
    subCategoryHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    subCategoryName: {
      fontSize: 12,
      fontWeight: '500',
      color: '#111827',
    },
    subCategoryCount: {
      fontSize: 11,
      color: '#6B7280',
    },
    subCategoryAmount: {
      fontSize: 13,
      fontWeight: '600',
      color: '#111827',
    },
    subCategoryPercentage: {
      fontSize: 11,
      color: '#6B7280',
    },
    subProgressBarBackground: {
      width: '100%',
      height: 4,
      borderRadius: 999,
      backgroundColor: '#E5E7EB',
      marginTop: 4,
    },
    subProgressBarFill: {
      height: 4,
      borderRadius: 999,
      backgroundColor: '#A855F7',
    },
    overdueBadge: {
      marginLeft: 6,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
      backgroundColor: '#FEE2E2',
    },
    overdueBadgeText: {
      fontSize: 11,
      color: '#B91C1C',
    },
    missingFooter: {
      borderTopWidth: 1,
      borderTopColor: '#FEF3C7',
      marginTop: 8,
      paddingTop: 6,
    },
    missingReasonRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    missingReasonText: {
      fontSize: 11,
      fontWeight: '500',
      color: '#92400E',
      marginLeft: 4,
    },
    input: { height: 36, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingHorizontal: 12, paddingRight: 36, fontSize: 14, backgroundColor: '#FFFFFF' },
    dateInputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 12 },
    dateText: {
      fontSize: 14,
      color: "#1F2937",
    },
    inputError: {
      borderColor: "#DC2626",
      // borderWidth: 1.5,
    },
    datePlaceholder: {
      color: "#9CA3AF",
    },
    errorText: {
      fontSize: 12,
      color: "#DC2626",
      marginTop: 4,
    },
  });