import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  BackHandler,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useUserContext } from '@/context/UserContext';
import { DatePickerModal } from "../../../components/ui/date-picker-modal";

import {
  ChevronLeftIcon,
  CalendarIcon,
  PieChart2Icon,
} from '@/components/svg';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';

interface CategorySummaryItem {
    name: string;
    amount: number;
    count: number;
    percentage: number;
}

interface CategorySummary {
    category: string;
    subCategories: CategorySummaryItem[];
    total: number;
    percentage: number;
    count: number;


    bcategory: string;
    category_amount: number;
    category_percent: number;
    category_transactions: number;
    sub_amount: number;
    sub_percent: number;
    sub_transactions: number;
    subcategory: string;
}

/** Flat row returned by Select_CategoryWise_SummaryList (one per subcategory) */
interface CategoryWiseSummaryRow {
    bcategory: string;
    category_amount: number;
    category_percent: number;
    category_transactions: number;
    sub_amount: number;
    sub_percent: number;
    sub_transactions: number;
    subcategory: string;
}
  
/** Grouped by bcategory: one entry per category with subcategory[] */
interface CategoryWiseSubItem {
    sub_amount: number;
    sub_percent: number;
    sub_transactions: number;
    subcategory: string;
}
  
interface CategoryWiseGroupedItem {
    bcategory: string;
    category_amount: number;
    category_percent: number;
    category_transactions: number;
    subcategory: CategoryWiseSubItem[];
}

function groupCategoryWiseByBcategory(
    rows: CategoryWiseSummaryRow[],
  ): CategoryWiseGroupedItem[] {
    const map = new Map<string, CategoryWiseGroupedItem>();
    for (const row of rows ?? []) {
      const key = row.bcategory;
      if (!map.has(key)) {
        map.set(key, {
          bcategory: row.bcategory,
          category_amount: row.category_amount,
          category_percent: row.category_percent,
          category_transactions: row.category_transactions,
          subcategory: [],
        });
      }
      const group = map.get(key)!;
      group.subcategory.push({
        sub_amount: row.sub_amount,
        sub_percent: row.sub_percent,
        sub_transactions: row.sub_transactions,
        subcategory: row.subcategory,
      });
    }
    return Array.from(map.values());
}

const formatAmount = (amount: number | null | undefined) => {
    if (amount == null || Number.isNaN(Number(amount))) return '₹0';
    return `₹${Number(amount).toLocaleString('en-IN')}`;
};


export default function ReportCategoryWiseExpSummary() {

    const getCurrentDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, "0");
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const year = today.getFullYear();
        return `${day}-${month}-${year}`;
    };
    const getYearStartDate = () => {
        const today = new Date(); // current date
        const yearStart = new Date(today.getFullYear(), 0, 1); // Jan 1st
    
        const dd = String(yearStart.getDate()).padStart(2, "0");
        const mm = String(yearStart.getMonth() + 1).padStart(2, "0");
        const yyyy = yearStart.getFullYear();
    
        return `${dd}-${mm}-${yyyy}`;
    };

    const toYYYYMMDD = (dateStr: string) => {
        if (!dateStr) return "";
        // Support both DD/MM/YYYY (initial) and DD-MM-YYYY (after picker)
        const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
        const [dd, mm, yyyy] = parts;
        if (!dd || !mm || !yyyy) return "";
        return `${yyyy}-${mm}-${dd}`;
    };



    const router = useRouter();
    const { user } = useUserContext();
    const [showDatePickerFromToDate, setShowDatePickerFromToDate] = useState(false);
    const [activePickerFieldFromToDate, setActivePickerFieldFromToDate] = useState<'start' | 'end' | null>(null);
    const [startDate, setStartDate] = useState(getYearStartDate());
    const [endDate, setEndDate] = useState(getCurrentDate());
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [categoryWiseGroupedData, setCategoryWiseGroupedData] = useState<CategoryWiseGroupedItem[]>([]);

    const categoryWiseList = [
        user?.mailid,
        toYYYYMMDD(startDate),
        toYYYYMMDD(endDate),
        user?.rolename,
        user?.rolename,
        user?.mailid
    ]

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
    
    useEffect(() => {
          getcategoryWiseSummaryList(categoryWiseList);
    }, [ startDate, endDate]);

    const parseDDMMYYYY = (dateStr: string) => {
        const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
        const [dd, mm, yyyy] = parts;
        return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    };

    const handleDateSelectFromToDate = (date: string) => {
        const [year, month, day] = date.split("-");
        const formattedDate = `${day}-${month}-${year}`;
        if (activePickerFieldFromToDate === 'start') {
          if (endDate) {
            const newStart = parseDDMMYYYY(formattedDate);
            const existingEnd = parseDDMMYYYY(endDate);
    
            if (newStart > existingEnd) {
              alert("Start date cannot be after end date");
              return;
            }
          }
          setStartDate(formattedDate);
        }
        if (activePickerFieldFromToDate === 'end') {
          if (startDate) {
            const newEnd = parseDDMMYYYY(formattedDate);
            const existingStart = parseDDMMYYYY(startDate);
    
            if (newEnd < existingStart) {
              alert("End date cannot be before start date");
              return;
            }
          }
          setEndDate(formattedDate);
        }
    
        setShowDatePickerFromToDate(false);
        setActivePickerFieldFromToDate(null);
        
    };
    const getCurrentDateValueFromToDate = (): string | undefined => {
        const dateStr =
          activePickerFieldFromToDate === "start" ? startDate :
            activePickerFieldFromToDate === "end" ? endDate :
              undefined;
    
        if (!dateStr) return undefined;
    
        // Support both DD/MM/YYYY (initial) and DD-MM-YYYY (after picker) → YYYY-MM-DD
        const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
        const [dd, mm, yyyy] = parts;
        if (!dd || !mm || !yyyy) return undefined;
        return `${yyyy}-${mm}-${dd}`;
    };

    const getTodayDate = () => {
        const today = new Date();
        today.setHours(0, 0, 0, 0); // normalize
        return today;
    };

    const openDatePickerFromToDate = (field: 'start' | 'end') => {
        setActivePickerFieldFromToDate(field);
        setShowDatePickerFromToDate(true);
    };

    const formatDatePickerDisplay = (dateStr: string) => {
        if (!dateStr) return "";
        const parts = dateStr.split("-");
        if (parts.length !== 3) return dateStr;
        const [dd, mm, yyyy] = parts;
        return `${dd}/${mm}/${yyyy}`;
    };

    const getcategoryWiseSummaryList = (data: any) => {
        const resultList = selectSiteExpenseByKey("Select_CategoryWise_SummaryList", data) as CategoryWiseSummaryRow[];
        const grouped = groupCategoryWiseByBcategory(resultList ?? []);
        setCategoryWiseGroupedData(grouped);
    };

    return (
        <View style={styles.screen}>
        <LinearGradient
          colors={['#7C3AED', '#6D28D9']}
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
                <PieChart2Icon width={24} height={24} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Category Wise Summary</Text>
                <Text style={styles.headerSubtitle}>Expense Breakdown</Text>
              </View>
            </View>
          </View>

          {/* Date Range - same as Expense Register */}
          <View style={styles.dateRangeRow}>
            <View style={styles.dateInput}>
              <TouchableOpacity
                onPress={() => openDatePickerFromToDate('start')}
                style={[styles.input, styles.dateInputRow, errors.startDate && styles.inputError]}
              >
                <Text style={[styles.dateText, !startDate && styles.datePlaceholder]}>
                  {formatDatePickerDisplay(startDate) || "Start Date"}
                </Text>
                <CalendarIcon width={18} height={18} color="#6B7280" />
              </TouchableOpacity>
              {errors.startDate && (
                <Text style={styles.errorText}>{errors.startDate}</Text>
              )}
            </View>
            <View style={styles.dateInput}>
              <TouchableOpacity
                onPress={() => openDatePickerFromToDate('end')}
                style={[styles.input, styles.dateInputRow, errors.endDate && styles.inputError]}
              >
                <Text style={[styles.dateText, !endDate && styles.datePlaceholder]}>
                  {formatDatePickerDisplay(endDate) || "End Date"}
                </Text>
                <CalendarIcon width={18} height={18} color="#6B7280" />
              </TouchableOpacity>
              {errors.endDate && (
                <Text style={styles.errorText}>{errors.endDate}</Text>
              )}
            </View>
          </View>
        </LinearGradient>

        <FlatList
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            styles.listWrapper,
            categoryWiseGroupedData.length === 0 && { flexGrow: 1 },
          ]}
          showsVerticalScrollIndicator={false}
          data={categoryWiseGroupedData}
          keyExtractor={(item, index) =>
            item.bcategory ?? `category-${index}`
          }
          ListHeaderComponent={
            <View
              style={[styles.summaryWrapper]}
            >
              <View style={styles.summaryCardFull}>
                <View style={{ alignItems: 'center', marginBottom: 8 }}>
                  <Text style={styles.summaryLabel}>Total Expenses</Text>
                  <Text style={[styles.summaryValue, { color: '#7C3AED' }]}>
                    {formatAmount(categoryWiseGroupedData.reduce((acc, cat) => acc + cat.category_amount, 0,))}
                  </Text>
                </View>
                <View style={styles.summaryRow}>
                  <View style={styles.summaryColumn}>
                    <Text style={styles.summaryLabel}>Categories</Text>
                    <Text style={styles.summaryValue}>
                      {categoryWiseGroupedData.length}
                    </Text>
                  </View>
                  <View style={styles.summaryColumn}>
                    <Text style={styles.summaryLabel}>Total Transactions</Text>
                    <Text style={styles.summaryValue}>
                      {categoryWiseGroupedData.reduce((acc, cat) => acc + cat.category_transactions, 0,)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No data found</Text>
            </View>
          }
          renderItem={({ item: category }) => (
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>{category.bcategory}</Text>
                  <View style={styles.badgeRow}>
                    <Text style={styles.badgeSecondaryText}>
                      {category.category_transactions} transactions
                    </Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.badgeSecondaryText}>
                      {category.category_percent}% of total
                    </Text>
                  </View>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.cardAmount}>
                    {formatAmount(category.category_amount)}
                  </Text>
                </View>
              </View>

              <View style={styles.progressBarBackground}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${category.category_percent}%` },
                  ]}
                />
              </View>

              <View style={styles.subCategoriesWrapper}>
                {category.subcategory.map((sub, subIndex) => (
                  <View
                    key={sub.subcategory ?? `sub-${subIndex}`}
                    style={styles.subCategoryCard}
                  >
                    <View style={styles.subCategoryHeaderRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.subCategoryName}>
                          {sub.subcategory}
                        </Text>
                        <Text style={styles.subCategoryCount}>
                          ({sub.sub_transactions})
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.subCategoryAmount}>
                          {formatAmount(sub.sub_amount)}
                        </Text>
                        <Text style={styles.subCategoryPercentage}>
                          {sub.sub_percent}%
                        </Text>
                      </View>
                    </View>
                    <View style={styles.subProgressBarBackground}>
                      <View
                        style={[
                          styles.subProgressBarFill,
                          { width: `${sub.sub_percent}%` },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
        />
        <DatePickerModal
          visible={showDatePickerFromToDate}
          onClose={() => {
            setShowDatePickerFromToDate(false);
            setActivePickerFieldFromToDate(null);
          }}
          onSelect={handleDateSelectFromToDate}
          selectedDate={getCurrentDateValueFromToDate()}
          maximumDate={getTodayDate()}
        />
      </View>
    )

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
    footerIcon: {
      width: 18,
      height: 18,
      marginRight: 4,
      paddingTop: 5,
    },
    dropdown: {
      borderWidth: 1,
      borderColor: "#d9d9d9",
      borderRadius: 8,
      minHeight: 44,        // not fixed height
      paddingVertical: 8,
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fff",
    },
    dropdownContainer: {
      width: "100%",        // ✅ IMPORTANT
      borderRadius: 10,
      marginTop: 6,
      paddingVertical: 6,
      maxHeight: 550,
      left: 0,
      right: 0,
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 6,
    },
  
    selectedText: {
      fontSize: 14,
      color: "#1F2937",
      flexWrap: "wrap",     // 👈 allow wrapping
      flexShrink: 1,
      lineHeight: 18,
    },
    
    item: {
      paddingVertical: 12,
      paddingHorizontal: 12,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    itemLabel: {
      fontSize: 14,
      color: "#1F2937",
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
    iconCircleSmall: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 8,
    },
    menuContent: {
      paddingHorizontal: 16,
      paddingVertical: 16,
      paddingBottom: 24,
    },
    menuCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#ffffff',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#E5E7EB',
      padding: 16,
      marginBottom: 12,
    },
    menuCardWarning: {
      borderColor: '#FBBF24',
    },
    menuCardIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 16,
    },
    menuCardTextWrapper: {
      flex: 1,
    },
    menuCardTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#111827',
    },
    menuCardSubtitle: {
      fontSize: 12,
      color: '#6B7280',
      marginTop: 2,
    },
    pendingBadge: {
      marginTop: 4,
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 8,
      backgroundColor: '#FEF3C7',
    },
    pendingBadgeText: {
      fontSize: 11,
      color: '#92400E',
      fontWeight: '500',
    },
    // dateInput: {
    //   marginTop: 8,
    //   borderRadius: 8,
    //   borderWidth: 1,
    //   borderColor: 'rgba(255,255,255,0.4)',
    //   paddingHorizontal: 12,
    //   paddingVertical: 8,
    //   color: '#ffffff',
    //   fontSize: 14,
    //   backgroundColor: 'rgba(255,255,255,0.1)',
    // },
    dateInput: { flex: 1, position: 'relative', overflow: 'visible', zIndex: 1000 },
  
    dateRangeRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 8,
    },
    dateRangeColumn: {
      flex: 1,
    },
    dateRangeLabel: {
      fontSize: 12,
      color: 'rgba(255,255,255,0.9)',
      marginBottom: 4,
    },
    dateInputSmall: {
      borderRadius: 8,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.4)',
      paddingHorizontal: 10,
      paddingVertical: 6,
      color: '#ffffff',
      fontSize: 12,
      backgroundColor: 'rgba(255,255,255,0.1)',
    },
    summaryWrapper: {
      // paddingHorizontal: 10,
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
    summarySingleCard: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      backgroundColor: '#ffffff',
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: '#E5E7EB',
    },
    summaryCardFull: {
      backgroundColor: '#ffffff',
      borderRadius: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: '#E5E7EB',
    },
    summaryColumn: {
      flex: 1,
      alignItems: 'center',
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
    warningBorder: {
      borderWidth: 2,
      borderColor: '#FBBF24',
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
  