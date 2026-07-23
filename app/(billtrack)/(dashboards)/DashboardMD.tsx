import { useUserContext } from "@/context/UserContext";
import { useRolePermissions } from "@/hooks/useRolePermissions";
import { useSyncListener } from "@/hooks/useSyncListener";
import { selectByKey } from "@/services/sqlitedb/db";
import { Bill, DashboardStats, billwisePendingAmount } from "@/types";
import { useMemo, useState } from "react";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import AssignTaskDialog from "../(dashboards)/AssignTaskDialog";
import AlertTriangleIcon from "../../../components/svg/AlertTriangleIcon";
import BellIcon from "../../../components/svg/BellIcon";
import FileTextIcon from "../../../components/svg/FileTextIcon";
import HomeIcon from "../../../components/svg/HomeIcon";
import PlusIcon from "../../../components/svg/PlusIcon";
import { Button } from "../../../components/ui/button";
import { BillStatus, Notification } from "../../../types";
import { formatIndianAmount } from "../../../utils/currency";
import { useRouter } from "expo-router";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function DashboardMD() {
  // Listen to sync events to refresh data when sync completes
  useSyncListener();

  // Get user data from context (no need to load from storage in every component)
  const { user } = useUserContext();
  const router = useRouter();

  // Get role-based permissions
  const { hasPermission } = useRolePermissions();

  const [showAssignTask, setShowAssignTask] = useState(false);
  // Memoize database queries to prevent re-running on every render
  // Only refresh when sync completes (syncCounter changes)
  // const dashboardStats = useMemo(() => {
  //   const stats = selectByKey('select_dashboardstats', [
  //     user?.rolename,user?.rolename,user?.mailid,
  //     user?.mailid,'All Projects','All Projects',
  //     user?.rolename,user?.rolename,user?.mailid,user?.mobilenumber,
  //     user?.mailid,user?.rolename,user?.rolename,user?.mailid,
  //     user?.mailid,user?.rolename,user?.rolename,user?.mailid,
  //     'All Projects','All Projects',user?.mailid,
  //     user?.rolename, user?.rolename, user?.mailid]);
  //   return (stats[0] || {}) as DashboardStats;
  // }, [user?.rolename,user?.rolename,user?.mailid,user?.rolename,user?.rolename,user?.mailid,user?.rolename,user?.rolename,user?.mailid,'All Projects','All Projects',user?.rolename, user?.rolename, user?.mailid, syncCounter]);

  const dashboardStats: DashboardStats = selectByKey('select_dashboardstats', [
    user?.rolename, user?.rolename, user?.mailid, user?.mailid,
    'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    'All Projects', 'All Projects',
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
    user?.rolename, user?.rolename, user?.mailid,
  ])[0] || {};

  // const bills = useMemo(() => selectByKey('select_bills', [
  //   user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as Bill[], 
  //   [user?.mailid, user?.rolename, user?.rolename, user?.mailid, syncCounter]);

  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as Bill[];

  // const notifications = useMemo(() => selectByKey('select_mobile_notification', [ user?.mailid, user?.rolename]) as Notification[], [user?.mailid, user?.rolename, syncCounter]);

  const notifications: Notification[] = selectByKey('select_mobile_notification', [user?.rolename, user?.rolename, user?.mailid,user?.mailid]) as Notification[];

  // const billwisePendingAmount = useMemo(() => 
  //   selectByKey('select_projectwise_pending_amount', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as billwisePendingAmount[], 
  //   [user?.mailid, user?.rolename]
  // );
  const billwisePendingAmount: billwisePendingAmount[] = selectByKey('select_projectwise_pending_amount', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as billwisePendingAmount[];


  // Memoize computed values
  const overdueCount = useMemo(() =>
    bills.filter(b => b.isOverdue === 'TRUE' && b.status !== 'PAYMENT').length,
    [bills]
  );


  const unreadNotificationCount = useMemo(() =>
    notifications.filter(n => n.isRead === 'false').length,
    [notifications]
  );

  const filteredPendingAmounts = useMemo(() =>
    billwisePendingAmount.filter((item) => item.pending > 0 && item.total > 0),
    [billwisePendingAmount]
  );


  return (
    <View style={styles.container}>
      {/* Header */}
      <View
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Dashboard</Text>
            <Text style={styles.headerSubtitle}>Bill Track</Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => router.push('/(billtrack)/(notifications)/NotificationsList')}
            >
              <BellIcon width={20} height={20} color="#ffffff" />
              {unreadNotificationCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>{unreadNotificationCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.profileButton}
              onPress={() => router.push('/(modules)/modules')}
              activeOpacity={0.7}
            >
              <HomeIcon width={20} height={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          {hasPermission('HOME', 'H-PENBILLS') && (
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push({
                pathname: '/(billtrack)/(bills)/BillList',
                params: { 
                  initialStatusFilter: 'all'
                 }
              })}
              activeOpacity={0.7}
              disabled={(dashboardStats.pendingBills || 0) === 0}
            >
              <Text style={styles.statValue}>{dashboardStats.pendingBills}</Text>
              <Text style={styles.statLabel}>Pending Bills</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-CLBILLS') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={() => onNavigateToBillList?.('PAYMENT')}
              onPress={() => router.push({
                pathname: '/(billtrack)/(bills)/BillList',
                params: { initialStatusFilter: 'PAYMENT' }
              })}
              activeOpacity={0.7}
              disabled={true}
            >
              <Text style={styles.statValue}>{dashboardStats.clearedBills}</Text>
              <Text style={styles.statLabel}>Cleared Bills</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-ADC TASK') && (
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push({
                pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList',
                params: {
                  moduleType: 'BILL',
                }
              })}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>
                {dashboardStats.pendingAdhoc}/
                <Text style={{ fontSize: 15 }}>{dashboardStats.completedAdhoc}</Text>
              </Text>
              <Text style={styles.statLabel}>Adhoc Tasks</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-ESCALATED') && (
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push('/(billtrack)/(dashboards)/(escalated)/EscalatedList')}
              activeOpacity={0.7}
              disabled={(dashboardStats.escalatedCases || 0) === 0}
            >
              <Text style={styles.statValue}>{dashboardStats.escalatedCases}</Text>
              <Text style={styles.statLabel}>Escalated</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-HINDRANCE') && (
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push('/(billtrack)/(dashboards)/(hindrance)/HindranceTaskList')}
              activeOpacity={0.7}
              disabled={(dashboardStats.hindrances || 0) === 0}
            >
              <Text style={styles.statValue}>
                {dashboardStats.hindrances}
              </Text>
              <Text style={styles.statLabel}>Hindrances</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-ABSENT') && (
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push('/(billtrack)/(dashboards)/(absents)/AbsentOfficersList')}
              activeOpacity={0.7}
              disabled={(dashboardStats.absentOfficers || 0) === 0}
            >
              <Text style={styles.statValue}>
                {dashboardStats.absentOfficers}
              </Text>
              <Text style={styles.statLabel}>Absents</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-OFFINFIELD') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={() => router.push('/(billtrack)/(dashboards)/(officersfield)/MapScreen')}
              activeOpacity={0.7}
              // disabled={(dashboardStats.officersinfield || 0) === 0}
            >
              <Text style={styles.statValue}>{dashboardStats.officersinfield}</Text>
              <Text style={styles.statLabel}>Officers in Field</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Assign Task Button */}
          {hasPermission('HOME', 'H-ASSADTASK') && (
            <Button
              style={styles.assignButton}
              onPress={() => setShowAssignTask(true)}
            >
              <View style={styles.assignButtonContent}>
                <PlusIcon width={20} height={20} color="#ffffff" />
                <Text style={styles.assignButtonText}>Assign Adhoc Task</Text>
              </View>
            </Button>
          )}

          {/* Overdue Alert */}
          {overdueCount > 0 && hasPermission('HOME', 'H-PENBILLS') && (
            <TouchableOpacity
              style={styles.alertCard}
              // onPress={() => onNavigateToBillList?.('all', true)}
              onPress={() => router.push({
                pathname: '/(billtrack)/(bills)/BillList',
                params: { initialStatusFilter: 'all', initialOverdueFilter: 'true' }
              })}
              activeOpacity={0.7}
            >
              <AlertTriangleIcon width={20} height={20} color="#dc2626" />
              <Text style={styles.alertText}>
                <Text style={styles.alertBold}>{overdueCount} bills</Text> are overdue and need immediate attention
              </Text>
            </TouchableOpacity>
          )}

          {/* Billwise Pending Amount Card */}
          {hasPermission('HOME', 'H-PRJWSPENAMT') && (
            <View style={styles.pendingAmountCard}>
              <Text style={styles.pendingAmountTitle}>Project-wise Pending Amount</Text>
              {filteredPendingAmounts.length > 0 ? (
                <>
                  <View style={styles.pendingAmountHeader}>
                    <Text style={styles.pendingAmountHeaderText}>Project Name</Text>
                    <Text style={styles.pendingAmountHeaderText}>MOP/Agg/Followup</Text>
                  </View>
                  <ScrollView
                    style={styles.pendingAmountListContainer}
                    contentContainerStyle={styles.pendingAmountListContent}
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled={true}
                  >
                    {filteredPendingAmounts.map((item, index) => {
                      const projectName = item.projectName || 'N/A';
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={styles.pendingAmountItemContainer}
                          // onPress={() => onNavigateToReportsBillList?.(undefined, item.projectName)}
                          onPress={() => router.push({
                            pathname: '/(billtrack)/(reports)/(bills)/BillList',
                            params: {
                              departmentId: undefined,
                              projectId: item.projectName,
                            }
                          })}
                          activeOpacity={0.7}
                        >
                          <View style={styles.pendingAmountRow}>
                            <View style={styles.pendingAmountProjectNameContainer}>
                              <Text style={styles.pendingAmountProjectName} numberOfLines={2}>
                                {projectName}
                              </Text>
                            </View>
                            <View style={styles.pendingAmountValueContainer}>
                              <View>
                                <Text style={styles.pendingAmountValue} numberOfLines={1}>
                                  <Text style={styles.pendingAmountValueText}>
                                    ₹{formatIndianAmount(item.pending)}
                                  </Text>
                                  <Text style={styles.pendingAmountTotalText}>
                                    {' / ₹' + formatIndianAmount(item.total)}
                                  </Text>
                                </Text>
                                <Text style={styles.pendingAmountValue} numberOfLines={1}>
                                  <Text style={[styles.pendingAmountTotalText, { color: '#00A86B', fontWeight: '600' }]}>
                                    {'₹' + formatIndianAmount(item.followupamount)}
                                  </Text>
                                </Text>
                              </View>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </>
              ) : (
                <View style={styles.noDataContainer}>
                  <FileTextIcon width={48} height={48} color="#9CA3AF" />
                  <Text style={styles.noDataText}>No data found</Text>
                </View>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      <AssignTaskDialog
        open={showAssignTask}
        onClose={() => setShowAssignTask(false)}
        moduleType="BILL"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  header: {
    padding: 12,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#ffffff',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  statCard: {
    width: (SCREEN_WIDTH - 50) / 3,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },
  statValue: {
    marginTop: 20,
    fontSize: 25,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 53,
  },
  content: {
    padding: 8,
    paddingBottom: 8,
  },
  assignButton: {
    height: 52,
    backgroundColor: '#F5A623',
    marginBottom: 8,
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
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fef2f2',
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
    borderRadius: 8,
    padding: 15,
    marginBottom: 8,
    borderWidth: 0.5,
    borderColor: '#FACACAFF',
  },
  alertText: {
    flex: 1,
    fontSize: 14,
    color: '#7f1d1d',
  },
  alertBold: {
    fontWeight: '600',
  },
  pendingAmountCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'column',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  pendingAmountTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  pendingAmountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 8,
  },
  pendingAmountHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  pendingAmountListContainer: {
    maxHeight: SCREEN_HEIGHT * 0.35,
  },
  pendingAmountListContent: {
    paddingBottom: 4,
  },
  pendingAmountItemContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  pendingAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  pendingAmountProjectNameContainer: {
    flex: 1,
    marginRight: 12,
    position: 'relative',
  },
  pendingAmountProjectName: {
    fontSize: 14,
    color: '#374151',
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: '#1F2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    minWidth: 100,
    maxWidth: 200,
  },
  tooltipText: {
    fontSize: 12,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  tooltipBottom: {
    top: 24,
  },
  tooltipTop: {
    bottom: 24,
  },
  pendingAmountValueContainer: {
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    minWidth: 160,
    maxWidth: 160,
  },
  pendingAmountValue: {
    fontSize: 14,
    textAlign: 'right',
  },
  pendingAmountValueText: {
    fontWeight: '600',
    color: '#EF4444',
  },
  pendingAmountTotalText: {
    fontWeight: '400',
    color: '#6B7280',
  },
  pendingAmountFollowupRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 10,
    paddingLeft: 0,
  },
  pendingAmountFollowupSpacer: {
    flex: 1,
  },
  pendingAmountFollowup: {
    fontSize: 14,
    fontWeight: '600',
    color: '#00A86B',
    textAlign: 'right',
    minWidth: 140,
    maxWidth: 140,
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  noDataText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9CA3AF',
    marginTop: 12,
    textAlign: 'center',
  },
  userDetailsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userDetailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  userDetailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  userDetailsContent: {
    gap: 10,
  },
  userDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userDetailLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    minWidth: 70,
  },
  userDetailValue: {
    fontSize: 14,
    fontWeight: '400',
    color: '#1F2937',
    flex: 1,
  },
  tableCountsSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  tableCountsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  tableCountsListContainer: {
    maxHeight: SCREEN_HEIGHT * 0.25,
  },
  tableCountsListContent: {
    paddingBottom: 4,
  },
  tableCountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableCountName: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
    marginRight: 12,
    textTransform: 'capitalize',
  },
  tableCountValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#004080',
    minWidth: 40,
    textAlign: 'right',
  },
});