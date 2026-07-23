import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import {
  BellIcon,
  ClipboardCheckIcon,
  BarChart3Icon,
  PlusIcon,
  TrendingUpIcon,
  CheckCheckIcon,
  SearchIcon,
  HomeIcon,
} from '@/components/svg';
import MyMeetingsCard from './(my-meetings-card)/MyMeetingsCard';
import { useUserContext } from '@/context/UserContext';
import { useRouter } from 'expo-router';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { BackHandler } from 'react-native';
import { selectByKey, selectTenderByKey } from '@/services/sqlitedb/db';
import { useSyncListener } from '@/hooks/useSyncListener';
import { DashboardStats } from "@/types";
import AssignTaskDialog from '@/app/(billtrack)/(dashboards)/AssignTaskDialog';

interface TenderTrackCount {
  active: number;
  meetingtoday: number;
  totalsubmitted: number;
}

interface TenderMDAnalytics {
  competitor: number;
  winrate: number;
  missed: number;
}

interface TenderReferences {
  active: number;
  meetingtoday: number;
  totalsubmitted: number;
}

interface TenderGMAnalytics {
  total: number;
  approved: number;
  rejected: number;
  pending: number;
}

interface TenderPendingApprovals {
  total: number;
}

export default function TenderDashboard() {
  const syncCounter = useSyncListener();
  const router = useRouter();
  const { user } = useUserContext();
  const { hasPermission } = useRolePermissions();
  const [showAssignTask, setShowAssignTask] = useState(false);

  const [tenderTrackCount, setTenderTrackCount] = useState<TenderTrackCount>({
    active: 0,
    meetingtoday: 0,
    totalsubmitted: 0,
  });
  const [tenderMDAnalytics, setTenderMDAnalytics] = useState<TenderMDAnalytics>({
    competitor: 0,
    winrate: 0,
    missed: 0,
  });
  const [tenderReferences, setTenderReferences] = useState<TenderReferences>({
    active: 0,
    meetingtoday: 0,
    totalsubmitted: 0,
  });
  const [tenderGMAnalytics, setTenderGMAnalytics] = useState<TenderGMAnalytics>({
    total: 0,
    approved: 0,
    rejected: 0,
    pending: 0,
  });
  const [tenderPendingApprovals, setTenderPendingApprovals] = useState<TenderPendingApprovals>({ total: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const dashboardStatsAdhoc: DashboardStats = selectByKey('select_dashboardstats', [
    user?.rolename, user?.rolename, user?.mailid, user?.mailid,
    'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    'All Projects', 'All Projects',
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
    user?.rolename, user?.rolename, user?.mailid,
  ])[0] || {};

  const loadDashboardData = () => {
    try {
      setTenderTrackCount(
        selectTenderByKey('select_dashboard_tender_track_count', [])[0] || {
          active: 0,
          meetingtoday: 0,
          totalsubmitted: 0,
        }
      );
      setTenderMDAnalytics(
        selectTenderByKey('select_dashboard_tender_md_analytics', [])[0] || {
          competitor: 0,
          winrate: 0,
          missed: 0,
        }
      );
      setTenderReferences(
        selectTenderByKey('select_dashboard_tender_references', [])[0] || {
          active: 0,
          meetingtoday: 0,
          totalsubmitted: 0,
        }
      );
      setTenderGMAnalytics(
        selectTenderByKey('select_dashboard_tender_gm_analytics', [])[0] || {
          total: 0,
          approved: 0,
          rejected: 0,
          pending: 0,
        }
      );
      setTenderPendingApprovals(
        selectTenderByKey('select_dashboard_tender_pending_approvals', [])[0] || { total: 0 }
      );
    } catch {
      // keep previous / initial zeros
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
    setRefreshing(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, [syncCounter]);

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
    <View style={styles.wrapper}>
      {/* Sticky Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.welcomeLabel}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.firstname}</Text>
          </View>
          <View style={styles.headerActions}>
            {/* <TouchableOpacity
              onPress={() => router.push({ pathname: '/(tender)/(tender-notifications)/TenderNotifications', params: { userName: user?.firstname } })}
              style={styles.iconBtn}>
              <BellIcon width={22} height={22} color="#fff" />
              <View style={styles.notifDot}><Text style={styles.notifDotText}>3</Text></View>
            </TouchableOpacity> */}
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/(modules)/modules' })}
              style={styles.iconBtn}>
              <HomeIcon width={22} height={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Scrollable content only */}
      <ScrollView style={styles.container} 
        contentContainerStyle={{ padding: 8, gap: 8 }} 
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >

      {/* Adhoc Tasks - MD only */}
      {hasPermission('HOME', 'H-ADC TASK') && (
        <View style={[styles.moduleCard, styles.mdCard]} 
        >
          <View style={styles.moduleCardRow}>
            <View style={[styles.moduleIcon, { backgroundColor: '#6366f1' }]}>
              <BarChart3Icon width={24} height={24} color="#fff" />
            </View>
            <View style={styles.moduleInfo}>
              <Text style={styles.moduleTitle}>Adhoc Tasks</Text>
              <Text style={styles.moduleSubtitle}>Reports & Insights</Text>
            </View>
            {hasPermission('HOME', 'H-ASSADTASK') && (
              <TouchableOpacity style={[styles.alertBadge, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}
              onPress={() => setShowAssignTask(true)}
              >
                <PlusIcon width={12} height={12} color="#fff" />
                <Text style={styles.alertBadgeText}>Add Task</Text>
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity style={styles.moduleStatsRow}
          onPress={() => router.push({ pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList', params: { moduleType: 'TENDER' } })}
          >
            <View style={styles.moduleStat}>
              <Text style={[styles.moduleStatValue, { color: '#16a34a' }]}>{dashboardStatsAdhoc.pendingAdhoc}</Text>
              <Text style={styles.moduleStatLabel}>Pending</Text>
            </View>
            <View style={styles.moduleStat}>
              <Text style={[styles.moduleStatValue, { color: '#16a34a' }]}>{dashboardStatsAdhoc.completedAdhoc}</Text>
              <Text style={styles.moduleStatLabel}>Total</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Tender Track Module */}
      {hasPermission('HOME', 'H-TDRTRACK') && (
      <TouchableOpacity style={styles.tenderTrackCard}
        onPress={() => router.push({ pathname: '/(tender)/(tender-track)/TenderTrack' })}
        disabled={true}
      >
        <View style={styles.moduleCardRow}>
          <View style={styles.tenderTrackIcon}>
            <CheckCheckIcon width={24} height={24} color="#fff" />
          </View>
          <View style={styles.moduleInfo}>
            <Text style={styles.tenderTrackTitle}>Tender Track</Text>
            <Text style={styles.tenderTrackSubtitle}>Track tenders, meetings & bid submissions</Text>
          </View>
          <View style={styles.tenderTrackBadge}>
            <Text style={styles.alertBadgeText}>{tenderTrackCount.active} Active</Text>
          </View>
        </View>
        <View style={styles.tenderTrackStatsRow}>
          {[[String(tenderTrackCount.active), 'Active Tenders'], [String(tenderTrackCount.meetingtoday), 'Meetings Today'], [String(tenderTrackCount.totalsubmitted), 'Total Submitted']].map(([value, label]) => (
            <View key={label} style={styles.moduleStat}>
              <Text style={styles.tenderTrackStatValue}>{value}</Text>
              <Text style={styles.tenderTrackStatLabel}>{label}</Text>
            </View>
            ))}
          </View>
        </TouchableOpacity>
      )}

      {/* My Meetings */}
      {hasPermission('HOME', 'H-TDMEET') && (
        <MyMeetingsCard />
      )}

      {/* MD Dashboard - MD only */}
      {hasPermission('HOME', 'H-DASHBOARD') && (
        <TouchableOpacity style={[styles.moduleCard, styles.mdCard]} 
        onPress={() => router.push({ pathname: '/(tender)/(analytics-dashboard)/AnalyticsDashboard' })}
        disabled={true}
        >
          <View style={styles.moduleCardRow}>
            <View style={[styles.moduleIcon, { backgroundColor: '#6366f1' }]}>
              <BarChart3Icon width={24} height={24} color="#fff" />
            </View>
            <View style={styles.moduleInfo}>
              <Text style={styles.moduleTitle}>Analytics Dashboard</Text>
              <Text style={styles.moduleSubtitle}>Reports & Insights</Text>
            </View>
            <View style={styles.alertBadge}><Text style={styles.alertBadgeText}>{tenderMDAnalytics.missed} Alerts</Text></View>
          </View>
          <View style={styles.moduleStatsRow}>
            {[[String(tenderMDAnalytics.missed), 'Missed', '#dc2626'], [String(tenderMDAnalytics.competitor), 'Competitors', '#7c3aed'], [String(tenderMDAnalytics.winrate) + '%', 'Win Rate', '#16a34a']].map(([val, label, color]) => (
              <View key={label} style={styles.moduleStat}>
                <Text style={[styles.moduleStatValue, { color }]}>{val}</Text>
                <Text style={styles.moduleStatLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      )}


      {/* Approval Requests - MD only */}
      {hasPermission('HOME', 'H-PENAPP') && (
        <TouchableOpacity style={[styles.moduleCard, styles.approvalCard]} 
        onPress={() => router.push({ pathname: '/(tender)/(pending-approvals)/TenderApprovals' })}
        // disabled={true}
        >
          <View style={styles.moduleCardRow}>
            <View style={[styles.moduleIcon, { backgroundColor: '#f97316' }]}>
              <ClipboardCheckIcon width={24} height={24} color="#fff" />
            </View>
            <View style={styles.moduleInfo}>
              <Text style={styles.moduleTitle}>Pending Approvals</Text>
              <Text style={styles.moduleSubtitle}>Tender approval requests</Text>
            </View>
            {/* {tenderPendingApprovals.total > 0 && ( */}
              <View style={[styles.alertBadge, { backgroundColor: '#ef4444' }]}><Text style={styles.alertBadgeText}>{tenderPendingApprovals.total} New</Text></View>
            {/* )} */}
          </View>
          <Text style={styles.approvalDesc}>Review and approve new tender submissions</Text>
          </TouchableOpacity>
      )}


      {/* GM References - GM only */}
      {hasPermission('HOME', 'H-TDRREF') && (
          <TouchableOpacity style={[styles.moduleCard, styles.gmCard]} 
          onPress={() => router.push({ pathname: '/(tender)/(gm-references)/GMReferences' })}
          disabled={true}
          >  
          <View style={styles.moduleCardRow}>
            <View style={[styles.moduleIcon, { backgroundColor: '#a855f7' }]}>
              <SearchIcon width={24} height={24} color="#fff" />
            </View>
            <View style={styles.moduleInfo}>
              <Text style={styles.moduleTitle}>Tender References</Text>
              <Text style={styles.moduleSubtitle}>From MD for review</Text>
            </View>
            <View style={[styles.alertBadge, { backgroundColor: '#a855f7' }]}><Text style={styles.alertBadgeText}>{tenderReferences.active} New</Text></View>
          </View>
          <View style={styles.moduleStatsRow}>
            {[[String(tenderReferences.active), 'Active', '#2563eb'], [String(tenderReferences.meetingtoday), 'Meetings Today', '#16a34a'], [String(tenderReferences.totalsubmitted), 'Total Submitted', '#1f2937']].map(([val, label, color]) => (
              <View key={label} style={styles.moduleStat}>
                <Text style={[styles.moduleStatValue, { color }]}>{val}</Text>
                <Text style={styles.moduleStatLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      )}

      {/* Executive Dashboard - GM or tender-executive */}
      {hasPermission('HOME', 'H-TDRANLYS') && (
        <TouchableOpacity style={[styles.moduleCard, styles.execCard]} 
        onPress={() => router.push({ pathname: '/(tender)/(gm-tender-analytics)/ExecutiveDashboard' })}
        disabled={true}
        >
          <View style={styles.moduleCardRow}>
            <View style={[styles.moduleIcon, { backgroundColor: '#14b8a6' }]}>
              <TrendingUpIcon width={24} height={24} color="#fff" />
            </View>
            <View style={styles.moduleInfo}>
              <Text style={styles.moduleTitle}>Tender Analytics</Text>
              <Text style={styles.moduleSubtitle}>Source & decision tracking</Text>
            </View>
            <View style={[styles.alertBadge, { backgroundColor: '#14b8a6' }]}><Text style={styles.alertBadgeText}>{tenderGMAnalytics.total} Total</Text></View>
          </View>
          <View style={styles.moduleStatsRow}>
            {[[String(tenderGMAnalytics.approved), 'Approved', '#16a34a'], [String(tenderGMAnalytics.rejected), 'Rejected', '#dc2626'], [String(tenderGMAnalytics.pending), 'Pending', '#d97706']].map(([val, label, color]) => (
              <View key={label} style={styles.moduleStat}>
                <Text style={[styles.moduleStatValue, { color }]}>{val}</Text>
                <Text style={styles.moduleStatLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </TouchableOpacity>
      )}
      
      {/* Add New Tender */}
      {hasPermission('HOME', 'H-NEWTDR') && (
        <TouchableOpacity style={styles.addTenderBtn} onPress={() => router.push({ pathname: '/(tender)/(add-new-tender)/TenderSourceSelection' })}>
          <View style={styles.addTenderIcon}><PlusIcon width={28} height={28} color="#fff" /></View>
          <View style={styles.addTenderText}>
            <Text style={styles.addTenderTitle}>Add New Tender Source</Text>
            <Text style={styles.addTenderSubtitle}>Track a new tender opportunity</Text>
          </View>
          </TouchableOpacity>
      )}

      
      </ScrollView>
      <AssignTaskDialog
        open={showAssignTask}
        onClose={() => setShowAssignTask(false)}
        moduleType="TENDER"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  container: { flex: 1 },
  content: { gap: 8,padding: 8 },
  header: {
    backgroundColor: '#004080',
    padding: 16,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  welcomeLabel: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  userName: { fontSize: 22, fontWeight: '700', color: '#fff', marginTop: 2 },
  userRole: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  logoutBtn: { backgroundColor: 'rgba(255,255,255,0.1)' },
  notifDot: { position: 'absolute', top: -4, right: -4, width: 20, height: 20, backgroundColor: '#ef4444', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  notifDotText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  tenderTrackCard: { backgroundColor: '#b71c1c', borderRadius: 16, padding: 12, borderWidth: 0, },
  tenderTrackIcon: { backgroundColor: 'rgba(255,255,255,0.2)',width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tenderTrackTitle: { fontSize: 15, fontWeight: '600', color: '#fff' },
  tenderTrackSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  tenderTrackBadge: { backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  tenderTrackStatsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)' },
  tenderTrackStatValue: { fontSize: 18, fontWeight: '700', color: '#fff' },
  tenderTrackStatLabel: { fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  moduleCard: { borderRadius: 16, padding: 12, borderWidth: 2 },
  mdCard: { backgroundColor: '#f5f3ff', borderColor: '#c4b5fd' },
  approvalCard: { backgroundColor: '#fff7ed', borderColor: '#fdba74' },
  gmCard: { backgroundColor: '#faf5ff', borderColor: '#ddd6fe' },
  execCard: { backgroundColor: '#f0fdfa', borderColor: '#99f6e4' },
  moduleCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  moduleIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  moduleInfo: { flex: 1 },
  moduleTitle: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
  moduleSubtitle: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
  alertBadge: { backgroundColor: '#6366f1', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  alertBadgeText: { fontSize: 12, color: '#fff', fontWeight: '600' },
  moduleStatsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.06)' },
  moduleStat: { alignItems: 'center' },
  moduleStatValue: { fontSize: 18, fontWeight: '700' },
  moduleStatLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  approvalDesc: { fontSize: 13, color: '#374151', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#fed7aa' },
  addTenderBtn: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#b71c1c', borderRadius: 20, padding: 16 },
  addTenderIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  addTenderText: { flex: 1 },
  addTenderTitle: { fontSize: 16, fontWeight: '600', color: '#fff' },
  addTenderSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
});
