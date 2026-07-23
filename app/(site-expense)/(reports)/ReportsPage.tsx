import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  BackHandler,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ChevronLeftIcon,
  FileTextIcon,
  CalendarIcon,
  AlertCircleIcon,
  ChevronRightIcon,
  PieChart2Icon,
  AlertTriangleIcon,
  PlusIcon,
} from '@/components/svg';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { Button } from '@/components/ui/button';
import AssignTaskDialog from '@/app/(billtrack)/(dashboards)/AssignTaskDialog';

interface MissingBillsCount {
  amount: number;
  total: number;
}

export default function ReportsPage() {
  const router = useRouter();
  const { user } = useUserContext();
  const [missingBillsCount, setMissingBillsCount] = useState<MissingBillsCount>({
    amount: 0,
    total: 0,
  });

  const { hasPermission } = useRolePermissions();

  const [showAssignTask, setShowAssignTask] = useState(false);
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
    getMissingBillsListCount(missingBillsList);
  }, []);

  const getMissingBillsListCount = (data: any) => {
    const resultList: MissingBillsCount[] = selectSiteExpenseByKey("Select_Missing_Bills_List_Count", data) as MissingBillsCount[];
    setMissingBillsCount(resultList[0] ?? { amount: 0, total: 0 });
  }

  return (
    <View style={styles.screen} >
      <LinearGradient
        colors={['#2563EB', '#1D4ED8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.headerBackButton}
            activeOpacity={0.85}
          >
            <ChevronLeftIcon width={20} height={20} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrapper}>
            <View style={styles.headerIconCircle}>
              <FileTextIcon width={24} height={24} color="#ffffff" />
            </View>
            <View>
              <Text style={styles.headerTitle}>Reports</Text>
              <Text style={styles.headerSubtitle}>Site Reports</Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.menuContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Day Book */}
        <TouchableOpacity
          onPress={() => router.push('/(site-expense)/(reports)/ReportDayBook')}
          activeOpacity={0.9}
          style={styles.menuCard}
        >
          <View
            style={[
              styles.menuCardIconCircle,
              { backgroundColor: '#EFF6FF' },
            ]}
          >
            <CalendarIcon width={24} height={24} color="#2563EB" />
          </View>
          <View style={styles.menuCardTextWrapper}>
            <Text style={styles.menuCardTitle}>Day Book</Text>
            <Text style={styles.menuCardSubtitle}>
              Daily site activities & expenses
            </Text>
          </View>
          <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* Site Expense Register */}
        <TouchableOpacity
          onPress={() => router.push('/(site-expense)/(reports)/ReportSiteExpenseRegister')}
          activeOpacity={0.9}
          style={styles.menuCard}
        >
          <View
            style={[
              styles.menuCardIconCircle,
              { backgroundColor: '#ECFEFF' },
            ]}
          >
            <FileTextIcon width={24} height={24} color="#0D9488" />
          </View>
          <View style={styles.menuCardTextWrapper}>
            <Text style={styles.menuCardTitle}>Site Expense Register</Text>
            <Text style={styles.menuCardSubtitle}>
              Complete expense transaction log
            </Text>
          </View>
          <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* Site Expense Lifeline Report */}
        <TouchableOpacity
          onPress={() => router.push('/(site-expense)/(reports)/ReportSiteExpenseLifelineRegister')}
          activeOpacity={0.9}
          style={[styles.menuCard, styles.menuCardWarning]}
        >
          <View
            style={[
              styles.menuCardIconCircle,
              { backgroundColor: '#FEF3C7' },
            ]}
          >
            <AlertTriangleIcon width={24} height={24} color="#D97706" />
          </View>
          <View style={styles.menuCardTextWrapper}>
            <Text style={styles.menuCardTitle}>Site Expense Lifeline Report</Text>
            <Text style={styles.menuCardSubtitle}>
              Track expenses and their lifecycle
            </Text>
          </View>
          <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* Category Wise Expense Summary */}
        <TouchableOpacity
          onPress={() => router.push('/(site-expense)/(reports)/ReportCategoryWiseExpSummary')}
          activeOpacity={0.9}
          style={styles.menuCard}
        >
          <View
            style={[
              styles.menuCardIconCircle,
              { backgroundColor: '#F5F3FF' },
            ]}
          >
            <PieChart2Icon width={24} height={24} color="#7C3AED" />
          </View>
          <View style={styles.menuCardTextWrapper}>
            <Text style={styles.menuCardTitle}>
              Category Wise Expense Summary
            </Text>
            <Text style={styles.menuCardSubtitle}>
              Breakdown by expense categories
            </Text>
          </View>
          <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* Expenses with Missing Bills */}
        <TouchableOpacity
          onPress={() => router.push('/(site-expense)/(reports)/ReportMissingBills')}
          activeOpacity={0.9}
          style={[styles.menuCard, styles.menuCardWarning]}
        >
          <View
            style={[
              styles.menuCardIconCircle,
              { backgroundColor: '#FFFBEB' },
            ]}
          >
            <AlertCircleIcon width={24} height={24} color="#D97706" />
          </View>
          <View style={styles.menuCardTextWrapper}>
            <Text style={styles.menuCardTitle}>
              Expenses with Missing Bills
            </Text>
            <Text style={styles.menuCardSubtitle}>
              Track expenses pending bill submission
            </Text>
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>
                {missingBillsCount.total} Pending
              </Text>
            </View>
          </View>
          <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
        </TouchableOpacity>

      </ScrollView>
      {/* {hasPermission('HOME', 'H-ASSADTASK') && ( */}
      <View style={styles.menuContent}>
        <Button
          style={styles.assignButton}
          onPress={() => setShowAssignTask(true)}
        >
          <View style={styles.assignButtonContent}>
            <PlusIcon width={20} height={20} color="#ffffff" />
            <Text style={styles.assignButtonText}>Assign Adhoc Task</Text>
          </View>
        </Button>
      </View>
      {/* )} */}
      <AssignTaskDialog
        open={showAssignTask}
        onClose={() => setShowAssignTask(false)}
        moduleType="BILL"
      />

    </View>
  );

}

const styles = StyleSheet.create({
  assignButton: {
    height: 52,
    backgroundColor: '#F5A623',
    // marginBottom: 8,
  },
  assignButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  assignButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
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