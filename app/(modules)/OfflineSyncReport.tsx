import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import {
  initDB,
  selectByKey,
  selectSiteExpenseByKey,
  selectTenderByKey,
} from '@/services/sqlitedb/db';
import { runForceSync } from '@/services/forceSyncFunc';

/**
 * Offline Sync Report — ONE place to see, for ALL modules, the offline
 * entries still waiting on this device and confirm they sync once the
 * internet is available (counts drop to zero after a successful sync).
 */

interface PendingRow {
  label: string;
  count: number;
}

interface ModuleGroup {
  module: string;
  icon: string;
  rows: PendingRow[];
}

const countOf = (fn: () => any[]): number => {
  try {
    return (fn() ?? []).length;
  } catch {
    return 0;
  }
};

export default function OfflineSyncReport() {
  const insets = useSafeAreaInsets();
  const [groups, setGroups] = useState<ModuleGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      await initDB();
      const billtrack: PendingRow[] = [
        { label: 'Task Follow-ups', count: countOf(() => selectByKey('force_sync_tfubasic_post', [])) },
        { label: 'Hindrance / Delay Reasons', count: countOf(() => selectByKey('force_sync_tallbasic_post', [])) },
        { label: 'MD Escalations', count: countOf(() => selectByKey('force_sync_escalatemd_post', [])) },
        { label: 'Adhoc Tasks', count: countOf(() => selectByKey('force_sync_adhtcbasic_post', [])) },
      ];
      const inventory: PendingRow[] = [
        { label: 'GRN Entries (incl. held)', count: countOf(() => selectByKey('force_sync_grn_post', [])) },
        { label: 'Quality Inspections', count: countOf(() => selectByKey('force_sync_qcEntry_post', [])) },
        { label: 'Direct Purchases', count: countOf(() => selectByKey('force_sync_directpurchase_post', [])) },
        { label: 'Direct Purchase Approvals', count: countOf(() => selectByKey('force_sync_directPurchaseApprove_post', [])) },
        { label: 'GRN Approvals', count: countOf(() => selectByKey('force_sync_grnApprovalDetail_post', [])) },
        { label: 'Stock Issue Requests', count: countOf(() => selectByKey('force_sync_stockissuerequest_post', [])) },
        { label: 'Hindrance Tasks', count: countOf(() => selectByKey('force_sync_hindrance_task_post', [])) },
      ];
      const siteExpense: PendingRow[] = [
        { label: 'Expense Submissions', count: countOf(() => selectSiteExpenseByKey('force_sync_expensesubmission_post', [])) },
        { label: 'Budget Requests', count: countOf(() => selectSiteExpenseByKey('force_sync_unplanexpbasic_post', [])) },
        { label: 'Budget Approvals', count: countOf(() => selectSiteExpenseByKey('force_sync_unplanexpbasic_approval_post', [])) },
        { label: 'Expense Approvals', count: countOf(() => selectSiteExpenseByKey('force_sync_expensesubmission_approval_post', [])) },
      ];
      const tender: PendingRow[] = [
        { label: 'Department Tenders', count: countOf(() => selectTenderByKey('force_sync_tender_department', [])) },
        { label: 'Internet Tenders', count: countOf(() => selectTenderByKey('force_sync_tender_internet', [])) },
        { label: 'Newspaper Tenders', count: countOf(() => selectTenderByKey('force_sync_tender_newspaper', [])) },
        { label: 'Portal Tenders', count: countOf(() => selectTenderByKey('force_sync_tender_portal', [])) },
        { label: 'Tender Approvals', count: countOf(() => selectTenderByKey('force_sync_tender_approval', [])) },
      ];
      setGroups([
        { module: 'Bill Track', icon: 'receipt-outline', rows: billtrack },
        { module: 'Site Inventory', icon: 'cube-outline', rows: inventory },
        { module: 'Site Expense', icon: 'cash-outline', rows: siteExpense },
        { module: 'Tender', icon: 'documents-outline', rows: tender },
      ]);
      setLastChecked(new Date());
    } catch (e) {
      console.error('Offline sync report load failed:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onSyncNow = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncStatus('Starting sync…');
    try {
      await runForceSync({ onStatus: setSyncStatus });
    } catch (e) {
      console.error('Sync failed:', e);
    } finally {
      setIsSyncing(false);
      await load();
    }
  };

  const totalPending = groups.reduce(
    (sum, g) => sum + g.rows.reduce((s, r) => s + r.count, 0),
    0
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Offline Sync Report</Text>
            <Text style={styles.headerSub}>Pending offline entries — all modules</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 110 }}>
        {/* Summary */}
        <View style={[styles.summary, totalPending === 0 ? styles.summaryOk : styles.summaryPending]}>
          <Ionicons
            name={totalPending === 0 ? 'checkmark-circle' : 'cloud-upload-outline'}
            size={30}
            color={totalPending === 0 ? '#16a34a' : '#b45309'}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle}>
              {totalPending === 0
                ? 'All data synced'
                : `${totalPending} entr${totalPending === 1 ? 'y' : 'ies'} waiting to sync`}
            </Text>
            <Text style={styles.summarySub}>
              {totalPending === 0
                ? 'Every offline entry has reached the server.'
                : 'These will sync automatically when internet is available, or sync now below.'}
              {lastChecked ? `  (checked ${dayjs(lastChecked).format('hh:mm:ss A')})` : ''}
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} size="large" color="#003366" />
        ) : (
          groups.map((g) => {
            const groupTotal = g.rows.reduce((s, r) => s + r.count, 0);
            return (
              <View key={g.module} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Ionicons name={g.icon as any} size={18} color="#003366" />
                  <Text style={styles.cardTitle}>{g.module}</Text>
                  <View style={[styles.badge, groupTotal === 0 ? styles.badgeOk : styles.badgePending]}>
                    <Text style={[styles.badgeText, groupTotal === 0 ? styles.badgeTextOk : styles.badgeTextPending]}>
                      {groupTotal === 0 ? 'Synced' : `${groupTotal} pending`}
                    </Text>
                  </View>
                </View>
                {g.rows.map((r) => (
                  <View key={r.label} style={styles.row}>
                    <Text style={styles.rowLabel}>{r.label}</Text>
                    <Text style={[styles.rowCount, r.count > 0 && styles.rowCountPending]}>
                      {r.count}
                    </Text>
                  </View>
                ))}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Sync now */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        {!!syncStatus && isSyncing && <Text style={styles.syncStatus}>{syncStatus}</Text>}
        <TouchableOpacity
          style={[styles.syncBtn, isSyncing && { opacity: 0.6 }]}
          onPress={onSyncNow}
          disabled={isSyncing}
        >
          {isSyncing ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Ionicons name="sync-outline" size={20} color="#fff" />
          )}
          <Text style={styles.syncBtnText}>{isSyncing ? 'Syncing…' : 'Sync Now'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#003366', paddingHorizontal: 14, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { padding: 4 },
  headerTitle: { color: '#fff', fontSize: 19, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1 },
  summaryOk: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  summaryPending: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  summaryTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  summarySub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#e5e7eb' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  cardTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: '#003366' },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  badgeOk: { backgroundColor: '#dcfce7' },
  badgePending: { backgroundColor: '#fef3c7' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  badgeTextOk: { color: '#166534' },
  badgeTextPending: { color: '#92400e' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  rowLabel: { fontSize: 13, color: '#374151' },
  rowCount: { fontSize: 13, fontWeight: '700', color: '#9ca3af' },
  rowCountPending: { color: '#b45309' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb', padding: 12 },
  syncStatus: { textAlign: 'center', fontSize: 12, color: '#6b7280', marginBottom: 8 },
  syncBtn: { backgroundColor: '#003366', borderRadius: 12, height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  syncBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
