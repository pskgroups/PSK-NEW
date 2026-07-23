import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import ChevronDownIcon from '@/components/svg/ChevronDownIcon';
import IndianRupeeIcon from '@/components/svg/IndianRupeeIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import PhoneIcon from '@/components/svg/PhoneIcon';
import XIcon from '@/components/svg/XIcon';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { refundAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, FlatList, Linking, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

interface POArrival {
  pobasicid: string;
  id: string;
  poNumber: string;
  vendor: string;
  vendorContact: string;
  itemCount: number;
  expectedTime: string;
  status: 'on-time' | 'delayed' | 'arrived' | 'in-transit';
  vehicleNumber?: string;
  driverName?: string;
  driverContact?: string;
  currentLocation?: string;
  estimatedArrival?: string;
  totalValue: string;
  materials: string[];
}

interface ItemList {
  grnqty: string;
  QTY: string;
  pendingqty: string;
  item: string;
}


export default function POArrivalsTodayList() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [displayCount, setDisplayCount] = useState(10);
  const [showItemListModal, setShowItemListModal] = useState(false);
  const [itemList, setItemList] = useState<ItemList[]>([]);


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

  const projectFilter =
    user?.mailid && user?.rolename
      ? selectByKey('select_store_management_projid_filter', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
      : [];

  const approvedCounts =
    user?.mailid && user?.rolename
      ? selectByKey('select_inventory_dashboard_total_po_project_count', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
      : [];

  const approvedCountMap = React.useMemo(() => {
    const map: Record<string, number> = {};

    approvedCounts.forEach((item: any) => {
      const id = String(item.projid ?? item.PROJID ?? '');
      const cnt = Number(item.count ?? item.COUNT ?? 0);
      if (id) map[id] = cnt;
    });

    return map;
  }, [approvedCounts]);

  const selectedProject = projectFilter.find(
    (p: any) => String(p.projectmastid ?? p.PROJECTMASTID ?? '') === projectId
  );
  const listProjid = selectedProject
    ? String(selectedProject.projid ?? selectedProject.PROJID ?? '')
    : '';

  const rawRows =
    listProjid && user?.mailid && user?.rolename
      ? selectByKey('select_inventory_dashboard_total_po_list', [
          user.mailid,
          listProjid,
          user.rolename,
          user.rolename,
          user.mailid,
        ]) || []
      : [];

  // Query already groups by PO, and returns:
  // pobasicid, projid, pono (docid), podate (docdate), supplier, item (count), createdby, created_on
  const poArrivals: POArrival[] = rawRows.map((r: any, idx: number) => ({
    id: String(r.pobasicid ?? r.POBASICID ?? r.pono ?? idx),
    poNumber: String(r.pono ?? r.PONO ?? ''),
    vendor: String(r.supplier ?? r.SUPPLIER ?? ''),
    vendorContact: '', // Not returned by the current query
    itemCount: Number(r.item ?? r.ITEM ?? 0),
    expectedTime: String(r.podate ?? r.PODATE ?? ''),
    status: 'arrived',
    materials: [],
    totalValue: '0', // Not returned by the current query
    pobasicid: String(r.pobasicid ?? r.POBASICID ?? ''),
  }));

  const paginatedTasks = poArrivals.slice(0, displayCount);
  const hasMore = poArrivals.length > displayCount;
  const todayDate = new Date().toISOString().split('T')[0];

  useEffect(() => {
    setDisplayCount(10);
  }, [projectId]);

  const handleProjectSelect = useCallback((item: any) => {
    if (item && typeof item !== 'string') {
      setProjectId(String(item.id || ''));
    } else if (typeof item === 'string') {
      setProjectId(item);
    } else if (item === null) {
      setProjectId(null);
    }
    setShowProjectDropdown(false);
  }, []);

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setProjectId(null);
  }, []);

  const handleMaterialInfo = (pobasicid: string) => {
    const data = [user?.mailid, pobasicid, user?.rolename, user?.rolename, user?.mailid];
    const items: ItemList[] = selectByKey("select_inventory_total_po_item_list", data) as ItemList[];
    setItemList(items ?? []);
    setShowItemListModal(true);
  };

  const renderItem = ({ item: po, index }: { item: POArrival; index: number }) => (
    <>
    {/* <View style={styles.poHeader}>
      <Text style={styles.poHeaderLeft}>{index + 1}</Text>
    </View> */}
    <TouchableOpacity
      style={styles.poCard}
      activeOpacity={1}
      disabled={true}
    >
      <View style={styles.poHeader}>
        <View style={styles.poHeaderLeft}>
          <Text style={styles.poNumber}>{index + 1}. {po.poNumber}</Text>
          <Text style={styles.vendor} numberOfLines={1}>{po.vendor}</Text>
        </View>
        {/* <ChevronRightIcon width={20} height={20} color="#9CA3AF" /> */}
      </View>

      <View style={styles.materialsSection}>
        <TouchableOpacity style={styles.materialInfo} onPress={() => handleMaterialInfo(po.pobasicid)}>
          <View style={styles.materialInfoContent}>
            <View style={styles.materialNameRow}>
              <PackageIcon color="#2563EB" width={20} height={20} />
              <Text style={styles.materialName} numberOfLines={1}>Material Count : {po.itemCount}</Text>
            </View>
          </View>
        </TouchableOpacity>
        {/* <Text style={styles.materialsLabel}>Materials ({po.itemCount}):</Text>
        <View style={styles.materialsContainer}>
          {po.materials.slice(0, 3).map((material, idx) => (
            <View key={idx} style={styles.materialBadge}>
              <Text style={styles.materialText} numberOfLines={1}>{material}</Text>
            </View>
          ))}
          {po.materials.length > 3 && (
            <View style={styles.moreBadge}>
              <Text style={styles.moreText}>+{po.materials.length - 3} more</Text>
            </View>
          )}
        </View> */}
      </View>

      {/* <View style={styles.amountContainer}>
        <IndianRupeeIcon width={16} height={16} color="#1F2937" />
        <Text style={styles.totalValue}>{refundAmount(Number(po.totalValue))}</Text>
      </View> */}

      {po.vendorContact && (
        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => Linking.openURL(`tel:${po.vendorContact}`)}
        >
          <PhoneIcon width={14} height={14} color="#004080" />
          <Text style={styles.contactText}>Contact: {po.vendorContact}</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
    </>
  );

  return (
    <>
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Total PO's</Text>
            {/* <Text style={styles.headerSubtitle}>{formatDate(todayDate)}</Text> */}
          </View>
          {poArrivals.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{poArrivals.length}</Text>
            </View>
          )}
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowProjectDropdown(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {projectId
                ? projectFilter.find(p => String(p.projectmastid) === projectId)?.projid
                : 'Select Project'}
            </Text>
            {projectId ? (
              <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {!projectId ? (
        <View style={styles.noProjectSelected}>
          <PackageIcon width={64} height={64} color="#004080" />
          <Text style={styles.noProjectText}>Please select a project to view arrivals</Text>
          <TouchableOpacity style={styles.selectProjectBtn} onPress={() => setShowProjectDropdown(true)}>
            <Text style={styles.selectProjectBtnText}>Select Project</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={paginatedTasks}
          keyExtractor={(item, index) => `${item.id}_${index}`}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          showsVerticalScrollIndicator={true}
          style={{ marginRight: 6 }}
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount(prev => Math.min(prev + 10, poArrivals.length));
            }
          }}
          onEndReachedThreshold={0.8}
          ListHeaderComponent={
            <>
              {/* <View style={styles.summaryGrid}>
          <View style={[styles.summaryCard, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
            <Text style={[styles.summaryNumber, { color: '#047857' }]}>{arrivedCount}</Text>
            <Text style={styles.summaryLabel}>Arrived</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }]}>
            <Text style={[styles.summaryNumber, { color: '#1D4ED8' }]}>{inTransitCount}</Text>
            <Text style={styles.summaryLabel}>In Transit</Text>
          </View>
          <View style={[styles.summaryCard, { backgroundColor: '#FEE2E2', borderColor: '#FECACA' }]}>
            <Text style={[styles.summaryNumber, { color: '#DC2626' }]}>{delayedCount}</Text>
            <Text style={styles.summaryLabel}>Delayed</Text>
          </View>
        </View> */}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <PackageIcon width={64} height={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No PO Arrivals Today</Text>
              <Text style={styles.emptyText}>No matching records found for this project today.</Text>
            </View>
          }
          ListFooterComponent={hasMore ? <Text style={styles.loadingMore}>Loading more...</Text> : null}
        />
      )}

      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={projectFilter.map((project) => {
          const pid = String(project.projectmastid ?? project.PROJECTMASTID ?? '');
          const projCode = String(project.projid ?? project.PROJID ?? '');
          const count = approvedCountMap[projCode] || 0;
          return {
            id: pid,
            label: project.projid ?? project.PROJID,
            value: pid,
            approved_count: count,
          };
        })}
        selectedValue={projectId || ''}
        onSelect={handleProjectSelect}
        title="Select Project"
        renderItem={(item, isSelected) => {
          if (typeof item === 'string') return null;

          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
              }}
            >
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: isSelected ? '#1D4ED8' : '#374151',
                  fontWeight: isSelected ? '600' : '400',
                }}
              >
                {item.label}
              </Text>
              <View
                style={{
                  backgroundColor:
                    item.approved_count > 0 ? '#008236' : '#E5E7EB',
                  minWidth: 32,
                  height: 24,
                  borderRadius: 12,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: 12,
                }}
              >
                <Text
                  style={{
                    color: item.approved_count > 0 ? '#FFFFFF' : '#6B7280',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {item.approved_count}
                </Text>
              </View>
            </View>
          );
        }}
      />
    </View>
    <Modal
    visible={showItemListModal}
    transparent
    animationType="fade"
    onRequestClose={() => setShowItemListModal(false)}
  >
    <View style={styles.modalOverlay}>
      <Pressable style={styles.modalBackdrop} onPress={() => setShowItemListModal(false)} />
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>PO Items</Text>
          <TouchableOpacity onPress={() => setShowItemListModal(false)} style={styles.modalCloseBtn}>
            <Ionicons name="close" size={24} color="#1F2937" />
          </TouchableOpacity>
        </View>
        {itemList.length === 0 ? (
          <Text style={styles.emptyText}>No items found</Text>
        ) : (
          <FlatList
            data={itemList}
            keyExtractor={(_, index) => `item-${index}`}
            style={styles.modalList}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            renderItem={({ item }) => (
              <View style={styles.modalItemRow}>
                <Text style={styles.modalItemName} numberOfLines={2}>{item.item}</Text>
                <View style={styles.modalItemDetails}>
                  <Text style={styles.modalItemDetail}>Ordered Qty: {parseFloat(item.QTY).toFixed(2)}</Text>
                  <Text style={styles.modalItemDetail}>Received Qty: {parseFloat(item.grnqty).toFixed(2)}</Text>
                  <Text style={styles.modalItemDetail}>Pending Qty: {parseFloat(item.pendingqty).toFixed(2)}</Text>
                  {/* <Text style={styles.modalItemDetail}>Rate: {parseFloat(item.RATE).toFixed(2)}</Text>
                  <Text style={styles.modalItemAmount}>₹{item.amount ? refundAmount(item.amount) : '0'}</Text> */}
                </View>
              </View>
            )}
          />
        )}
      </View>
    </View>
  </Modal>
  </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 12 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' },
  countBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  }, countBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  filterContainer: { marginTop: 12 },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  filterButtonText: { fontSize: 14, color: '#FFFFFF', flex: 1 },
  clearButton: { padding: 2, marginLeft: 8 },
  noProjectSelected: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  noProjectText: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginTop: 16, marginBottom: 24, paddingHorizontal: 40 },
  selectProjectBtn: { backgroundColor: '#004080', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  selectProjectBtnText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  poCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3B82F6',
    marginHorizontal: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  poHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  poHeaderLeft: { flex: 1 },
  poNumber: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 2 },
  vendor: { fontSize: 14, color: '#6B7280' },
  materialsSection: { marginBottom: 12 },
  materialsLabel: { fontSize: 12, color: '#6B7280', marginBottom: 6 },
  materialsContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  materialBadge: { backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: '#E5E7EB', maxWidth: '45%' },
  materialText: { fontSize: 11, color: '#374151' },
  moreBadge: { backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: '#E5E7EB' },
  moreText: { fontSize: 11, color: '#6B7280', fontWeight: '600' },
  amountContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  totalValue: { fontSize: 18, fontWeight: '700', color: '#1F2937', marginTop: -3 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  contactText: { fontSize: 13, color: '#004080', fontWeight: '500' },
  emptyState: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#6B7280', marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#9CA3AF', textAlign: 'center', paddingHorizontal: 40 },
  loadingMore: { textAlign: 'center', padding: 16, color: '#6B7280' },
  materialInfo: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
    // marginBottom: 8,
  },
  materialInfoContent: {
    flexDirection: 'column',
    gap: 4,
  },
  materialNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  materialName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalList: {
    maxHeight: 400,
  },
  modalItemRow: {
    paddingVertical: 10,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalItemDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalItemDetail: {
    fontSize: 12,
    color: '#6B7280',
  },
  modalItemAmount: {
    fontSize: 12,
    fontWeight: '900',
    color: '#047857',
  },
});