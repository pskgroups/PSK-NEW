import { ArrowLeftIcon } from '@/components/svg';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { initDB, selectByKey } from '@/services/sqlitedb/db';
import {
  assignHeldGrn,
  deleteHeldGrn,
  getHeldGrn,
  listHeldGrns,
  type HeldGrnListItem,
} from '@/services/sqlitedb/grnHold';
import { runForceSync } from '@/services/forceSyncFunc';
import dayjs from 'dayjs';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const STEP_LABELS: Record<string, string> = {
  'receipt-mode-selection': 'Receipt Mode',
  'vehicle-verification': 'Step 1 · Vehicle Verification',
  'loaded-weighbridge': 'Step 2 · Loaded Weighbridge',
  'unloading-process': 'Step 3 · Unloading',
  'documents-check': 'Step 4 · Documents',
  'empty-weighbridge': 'Step 5 · Empty Weighbridge',
  'item-selection': 'Step 6 · Select Materials',
  'material-details': 'Step 7 · Material Details',
  'quality-check': 'Step 8 · Quality Check',
  'review': 'Step 9 · Review & Submit',
};

/** Roles allowed to see/manage ALL held GRNs and assign them to project site staff. */
const HELD_GRN_MANAGER_ROLES = ['PM ROLE', 'GM ROLE', 'GMT ROLE', 'MD ROLE', 'AGM ROLE'];

interface AssignableUser {
  loginid: string;
  empname: string;
}

export default function HeldGRNList() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();
  const [items, setItems] = useState<HeldGrnListItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Assignment dialog state
  const [assignTarget, setAssignTarget] = useState<HeldGrnListItem | null>(null);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([]);

  const roleUpper = (user?.rolename ?? '').trim().toUpperCase();
  const canManage = HELD_GRN_MANAGER_ROLES.includes(roleUpper);
  const myLogin = (user?.mailid ?? '').trim().toLowerCase();

  const load = useCallback(async () => {
    try {
      await initDB();
      setItems(listHeldGrns());
    } catch (e) {
      console.error('Failed to load held GRNs:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh every time the screen gains focus (e.g. after holding/resuming).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Back (header arrow AND hardware button) always returns to the
  // Site Inventory dashboard — never to the PO screen or user dashboard.
  const goToInventoryDashboard = useCallback(() => {
    router.replace('/(inventory)/(dashboard)/SiteInventory' as any);
  }, [router]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goToInventoryDashboard();
      return true;
    });
    return () => sub.remove();
  }, [goToInventoryDashboard]);

  /**
   * Held GRN process is restricted:
   * - PM / GM / MD / AGM see ALL held GRNs and can assign them.
   * - Everyone else (site accountant / site engineer) sees the ones
   *   assigned to them OR held by themselves.
   */
  const visibleItems = useMemo(() => {
    if (canManage) return items;
    if (!myLogin) return [];
    return items.filter(
      (i) =>
        (i.assignedto ?? '').trim().toLowerCase() === myLogin ||
        (i.heldby ?? '').trim().toLowerCase() === myLogin
    );
  }, [items, canManage, myLogin]);

  const onResume = (grnbasicid: string) => {
    // Replay the ORIGINAL navigation context (receiptMode, vehicleType, PO payload,
    // owner/registration details…) saved in the hold snapshot, so every part of
    // CreateGRN that reads route params works exactly as before the hold.
    let routeParams: Record<string, string> = {};
    try {
      const { basic } = getHeldGrn(grnbasicid);
      const snapRaw = basic?.holdsnapshot ? String(basic.holdsnapshot) : '';
      if (snapRaw) {
        const snap = JSON.parse(snapRaw);
        const rp = snap?.routeParams ?? {};
        for (const [k, v] of Object.entries(rp)) {
          if (v != null && k !== 'resumeId') routeParams[k] = String(v);
        }
      }
    } catch (e) {
      console.error('Could not read hold snapshot for resume:', e);
      routeParams = {};
    }
    router.push({
      pathname: '/(inventory)/(vehicles_reached-site)/CreateGRN',
      params: { ...routeParams, resumeId: grnbasicid },
    });
  };

  const onDiscard = (grnbasicid: string) => {
    Alert.alert(
      'Discard held GRN?',
      'This removes the paused GRN from this device. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: () => {
            try {
              deleteHeldGrn(grnbasicid);
              setItems((prev) => prev.filter((i) => i.GRNBASICID !== grnbasicid));
            } catch (e) {
              console.error('Failed to discard held GRN:', e);
            }
          },
        },
      ]
    );
  };

  /** Load site staff mapped to this held GRN's project. */
  const openAssignDialog = (item: HeldGrnListItem) => {
    try {
      const projId = item.projid ? String(item.projid) : '';
      const users = selectByKey('select_grn_assignable_users', [projId, projId]) as AssignableUser[];
      setAssignableUsers(users ?? []);
      setAssignTarget(item);
    } catch (e) {
      console.error('Failed to load assignable users:', e);
      setAssignableUsers([]);
      setAssignTarget(item);
    }
  };

  const onAssignSelect = (selected: any) => {
    if (!assignTarget || !selected) {
      setAssignTarget(null);
      return;
    }
    const loginid = typeof selected === 'string' ? selected : selected.id ?? '';
    const empname = typeof selected === 'string' ? selected : selected.label ?? '';
    try {
      assignHeldGrn(assignTarget.GRNBASICID, loginid, empname, user?.mailid ?? '');
      setAssignTarget(null);
      load();
      // Push the assignment to the ERP in the background.
      runForceSync().catch(() => {});
      Alert.alert('Assigned', `Held GRN assigned to ${empname}.`);
    } catch (e) {
      console.error('Failed to assign held GRN:', e);
      Alert.alert('Error', 'Could not assign this held GRN. Please try again.');
    }
  };

  const renderItem = ({ item }: { item: HeldGrnListItem }) => {
    const synced = String(item.syncstatus) === '1';
    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <Text style={styles.reason} numberOfLines={1}>{item.holdreason || 'On hold'}</Text>
          <View style={[styles.badge, synced ? styles.badgeSynced : styles.badgePending]}>
            <Text style={[styles.badgeText, synced ? styles.badgeTextSynced : styles.badgeTextPending]}>
              {synced ? 'Synced' : 'Pending sync'}
            </Text>
          </View>
        </View>

        <Text style={styles.step}>{STEP_LABELS[item.holdstep || ''] || item.holdstep || '—'}</Text>

        <View style={styles.metaRow}>
          {!!item.vchno && <Text style={styles.meta}>🚚 {item.vchno}</Text>}
          {!!item.drivername && <Text style={styles.meta}>👤 {item.drivername}</Text>}
        </View>

        <Text style={styles.heldMeta}>
          Held by {item.heldby || '—'}
          {item.heldon ? ` · ${dayjs(item.heldon).format('DD MMM YYYY, hh:mm A')}` : ''}
        </Text>

        {!!item.assignedto && (
          <View style={styles.assignedRow}>
            <Text style={styles.assignedText}>
              📌 Assigned to {item.assignedtoname || item.assignedto}
              {item.assignedby ? ` by ${item.assignedby}` : ''}
            </Text>
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity style={[styles.btn, styles.discardBtn]} onPress={() => onDiscard(item.GRNBASICID)}>
            <Text style={styles.discardText}>Discard</Text>
          </TouchableOpacity>
          {canManage && (
            <TouchableOpacity style={[styles.btn, styles.assignBtn]} onPress={() => openAssignDialog(item)}>
              <Text style={styles.assignText}>{item.assignedto ? 'Re-assign' : 'Assign'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={[styles.btn, styles.resumeBtn]} onPress={() => onResume(item.GRNBASICID)}>
            <Text style={styles.resumeText}>Resume</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={goToInventoryDashboard} style={styles.backButton}>
          <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Held GRNs</Text>
          <Text style={styles.headerSubtitle}>
            {canManage
              ? 'Paused GRNs — resume or assign to project site staff'
              : 'Held GRNs assigned to you'}
          </Text>
        </View>
      </View>

      <FlatList
        data={visibleItems}
        keyExtractor={(i) => i.GRNBASICID}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>
                {canManage ? 'No held GRNs' : 'Nothing assigned to you'}
              </Text>
              <Text style={styles.emptyText}>
                {canManage
                  ? 'When a GRN is paused, it will appear here to resume or assign.'
                  : 'Held GRNs assigned to you by PM/GM/MD/AGM will appear here.'}
              </Text>
            </View>
          ) : null
        }
      />

      <DropdownModal
        visible={!!assignTarget}
        onClose={() => setAssignTarget(null)}
        title="Assign held GRN to (project site staff)"
        items={assignableUsers.map((u) => ({ id: u.loginid, label: u.empname }))}
        onSelect={onAssignSelect}
        selectedValue={assignTarget?.assignedto ?? ''}
        showSearch
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  header: { backgroundColor: '#004080', paddingHorizontal: 12, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  listContent: { padding: 12, paddingBottom: 32 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  reason: { flex: 1, fontSize: 15, fontWeight: '700', color: '#1F2937', marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgePending: { backgroundColor: '#FEF3C7' },
  badgeSynced: { backgroundColor: '#DCFCE7' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  badgeTextPending: { color: '#92400E' },
  badgeTextSynced: { color: '#166534' },
  step: { fontSize: 13, color: '#004080', fontWeight: '600', marginBottom: 6 },
  metaRow: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  meta: { fontSize: 13, color: '#374151' },
  heldMeta: { fontSize: 12, color: '#6B7280', marginTop: 6 },
  assignedRow: { marginTop: 6, backgroundColor: '#EFF6FF', borderRadius: 8, padding: 8 },
  assignedText: { fontSize: 12, color: '#1D4ED8', fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  discardBtn: { backgroundColor: '#F3F4F6' },
  discardText: { color: '#B91C1C', fontSize: 14, fontWeight: '600' },
  assignBtn: { backgroundColor: '#FEF3C7' },
  assignText: { color: '#92400E', fontSize: 14, fontWeight: '700' },
  resumeBtn: { backgroundColor: '#004080' },
  resumeText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 6 },
  emptyText: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
});
