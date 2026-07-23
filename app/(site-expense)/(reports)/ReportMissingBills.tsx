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

import {
  ChevronLeftIcon,
  AlertCircleIcon,
} from '@/components/svg';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatDate, formatTime12h } from '@/utils/date';

interface MissingBillsItem {
  BCATEGORY: string;
  DOCDATE: string;
  DOCID: string;
  DPBASICID: string;
  PROJID: string;
  SUBCATEGORY: string;
  accountant: string;
  amount: number;
  duedays: string;
  eitemids: string;
  itemremarks: string;
  remarks: string;
  submittedon: string;
}

const formatAmount = (amount: number | null | undefined) => {
    if (amount == null || Number.isNaN(Number(amount))) return '₹0';
    return `₹${Number(amount).toLocaleString('en-IN')}`;
};

export default function ReportMissingBills() {
  const router = useRouter();
  const { user } = useUserContext();
  const [missingBillsListData, setMissingBillsListData] = useState<MissingBillsItem[]>([]);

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

  const missingBillsList = [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
  ]

  useEffect(() => {
    getMissingBillsList(missingBillsList);
  }, []);

  const getMissingBillsList = (data: any) => {
    const resultList: MissingBillsItem[] = selectSiteExpenseByKey("Select_Missing_Bills_List",data) as MissingBillsItem[];
    setMissingBillsListData(resultList);
  }

  return (
      <View style={styles.screen}>
      <LinearGradient
        colors={['#F59E0B', '#D97706']}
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
              <AlertCircleIcon width={24} height={24} color="#ffffff" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Missing Bills</Text>
              <Text style={styles.headerSubtitle}>
                Expenses Pending Bill Submission
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <FlatList
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        data={missingBillsListData}
        keyExtractor={(expense, index) => expense.DPBASICID ?? `missing-${index}`}
        ListHeaderComponent={
          <View style={[styles.summaryWrapper, { backgroundColor: '#FFFBEB' }]}>
            <View style={[styles.summarySingleCard, styles.warningBorder]}>
              <View>
                <Text style={styles.summaryLabel}>Total Amount</Text>
                <Text style={[styles.summaryValue, { color: '#D97706' }]}>
                  {formatAmount(missingBillsListData.reduce((acc, exp) => acc + Number(exp.amount), 0, ))}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.summaryLabel}>Pending Bills</Text>
                <Text style={styles.summaryValue}>
                  {missingBillsListData.length}
                </Text>
              </View>
            </View>
          </View>
        }
        renderItem={({ item: expense, index }) => (
          <View
            style={[
              { paddingHorizontal: 10 },
              index === 0 ? { paddingTop: 8 } : null,
              index === missingBillsListData.length - 1 ? { paddingBottom: 24 } : null,
            ]}
          >
            <View style={[styles.card, styles.warningBorder]}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flex: 1 }}>
                  <View style={styles.badgeRow}>
                    <Text style={[styles.badgeText, { color: '#D97706' }]}>
                      {expense.DOCID}
                    </Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={styles.badgeSecondaryText}>
                      {formatDate(expense.submittedon)} {formatTime12h(expense.submittedon)}
                    </Text>
                    <View style={styles.overdueBadge}>
                      <Text style={styles.overdueBadgeText}>
                        {expense.duedays}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.cardTitle}>{expense.SUBCATEGORY}</Text>
                  <Text style={styles.cardSubtitle}>{expense.PROJID}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.cardAmount}>
                    {formatAmount(expense.amount)}
                  </Text>
                </View>
              </View>

              <View style={styles.chipRowWrap}>
                <View
                  style={[
                    styles.chip,
                    { backgroundColor: '#F3F4F6', marginBottom: 4 },
                  ]}
                >
                  <Text style={[styles.chipText, { color: '#374151' }]}>
                    {expense.BCATEGORY}
                  </Text>
                </View>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.chipSecondaryText}>
                  {expense.itemremarks}
                </Text>
              </View>

              <View style={styles.missingFooter}>
                {expense.remarks && (
                  <View style={styles.missingReasonRow}>
                    <AlertCircleIcon width={14} height={14} color="#D97706" />
                    <Text style={styles.missingReasonText}>
                      Reason: {expense.remarks}
                    </Text>
                  </View>
                )}
                <Text style={styles.footerText}>
                  Submitted by: {expense.accountant}
                </Text>
              </View>
            </View>
          </View>
        )}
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
      paddingHorizontal: 10,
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
      paddingHorizontal: 10,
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