import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  StatusBar,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeftIcon, PackageIcon, CheckCircleIcon, SearchIcon, FileTextIcon, Building2Icon, ChevronRightIcon } from '@/components/svg';

interface POItem {
  id: string;
  itemCode: string;
  itemName: string;
  orderedQty: number;
  receivedQty: number;
  pendingQty: number;
  unit: string;
  rate: number;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  poDate: string;
  vendor: string;
  totalValue: number;
  status: 'Open' | 'Partial' | 'Closed';
  items: POItem[];
}

type ReceiptMode = 'vehicle' | 'courier' | 'walk-in' | 'bike';

const mockPurchaseOrders: PurchaseOrder[] = [
  {
    id: 'PO001',
    poNumber: 'PO/2024/001',
    poDate: '2024-04-01',
    vendor: 'ABC Suppliers Pvt Ltd',
    totalValue: 450000,
    status: 'Open',
    items: [
      { id: 'item1', itemCode: 'CEM-001', itemName: 'Cement 53 Grade', orderedQty: 100, receivedQty: 0, pendingQty: 100, unit: 'Bags', rate: 450 },
      { id: 'item2', itemCode: 'STL-001', itemName: 'Steel TMT Bars 12mm', orderedQty: 50, receivedQty: 0, pendingQty: 50, unit: 'Tons', rate: 55000 },
      { id: 'item3', itemCode: 'BRK-001', itemName: 'Red Bricks 1st Class', orderedQty: 5000, receivedQty: 0, pendingQty: 5000, unit: 'Nos', rate: 8 },
    ],
  },
  {
    id: 'PO002',
    poNumber: 'PO/2024/002',
    poDate: '2024-04-03',
    vendor: 'XYZ Construction Materials',
    totalValue: 280000,
    status: 'Partial',
    items: [
      { id: 'item4', itemCode: 'SND-001', itemName: 'M-Sand', orderedQty: 200, receivedQty: 80, pendingQty: 120, unit: 'Tons', rate: 800 },
      { id: 'item5', itemCode: 'AGG-001', itemName: '20mm Aggregate', orderedQty: 150, receivedQty: 50, pendingQty: 100, unit: 'Tons', rate: 900 },
    ],
  },
  {
    id: 'PO003',
    poNumber: 'PO/2024/003',
    poDate: '2024-04-05',
    vendor: 'Modern Hardware Store',
    totalValue: 125000,
    status: 'Open',
    items: [
      { id: 'item6', itemCode: 'PNT-001', itemName: 'Asian Paints - Apex Exterior', orderedQty: 50, receivedQty: 0, pendingQty: 50, unit: 'Ltrs', rate: 450 },
      { id: 'item7', itemCode: 'PLY-001', itemName: 'Plywood 18mm BWP Grade', orderedQty: 30, receivedQty: 0, pendingQty: 30, unit: 'Sheets', rate: 1800 },
      { id: 'item8', itemCode: 'CEM-002', itemName: 'White Cement', orderedQty: 20, receivedQty: 0, pendingQty: 20, unit: 'Bags', rate: 550 },
    ],
  },
  {
    id: 'PO004',
    poNumber: 'PO/2024/004',
    poDate: '2024-04-07',
    vendor: 'Steel Industries Ltd',
    totalValue: 680000,
    status: 'Open',
    items: [
      { id: 'item9', itemCode: 'STL-002', itemName: 'Steel TMT Bars 16mm', orderedQty: 80, receivedQty: 0, pendingQty: 80, unit: 'Tons', rate: 56000 },
      { id: 'item10', itemCode: 'STL-003', itemName: 'Steel Plates 6mm', orderedQty: 25, receivedQty: 0, pendingQty: 25, unit: 'Tons', rate: 58000 },
    ],
  },
];

function getStatusStyles(status: string) {
  if (status === 'Open') return { bg: '#DCFCE7', text: '#15803D' };
  if (status === 'Partial') return { bg: '#FEF3C7', text: '#B45309' };
  return { bg: '#F3F4F6', text: '#374151' };
}

function getReceiptModeTitle(mode?: ReceiptMode) {
  if (mode === 'vehicle') return 'Vehicle Receipt';
  if (mode === 'courier') return 'Courier Receipt';
  if (mode === 'walk-in') return 'Walk-in Receipt';
  if (mode === 'bike') return 'Bike Pickup';
  return 'Material Receipt';
}

export default function POSelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const receiptMode = (params.receiptMode as ReceiptMode | undefined) ?? undefined;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showItemSelection, setShowItemSelection] = useState(false);

  const filteredPOs = useMemo(
    () =>
      mockPurchaseOrders.filter(
        (po) =>
          po.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          po.vendor.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    [searchQuery]
  );

  const handlePOSelect = (po: PurchaseOrder) => {
    setSelectedPO(po);
    setShowItemSelection(true);
    setSelectedItems(new Set(po.items.map((item: POItem) => item.id)));
  };

  const handleItemToggle = (itemId: string) => {
    const next = new Set(selectedItems);
    if (next.has(itemId)) next.delete(itemId);
    else next.add(itemId);
    setSelectedItems(next);
  };

  const handleProceed = () => {
    if (!selectedPO || selectedItems.size === 0) return;
    const selectedItemsList = selectedPO.items.filter((item: POItem) => selectedItems.has(item.id));
    // router.push({
    //   pathname: '/grn-creation',
    //   params: {
    //     selectedPO: JSON.stringify(selectedPO),
    //     selectedItems: JSON.stringify(selectedItemsList),
    //     receiptMode: receiptMode ?? '',
    //   },
    // });
    router.push({
      pathname: '/(inventory)/(vehicle-reached)/(new-grn)/NewGRNCreationScreen',
      params: {
        selectedPO: JSON.stringify(selectedPO),
        selectedItems: JSON.stringify(selectedItemsList),
        receiptMode: receiptMode ?? '',
        vehicleData: params.vehicle,
      },
    });

  };

  if (showItemSelection && selectedPO) {
    const statusStyle = getStatusStyles(selectedPO.status);
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" backgroundColor="#003366" />
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => setShowItemSelection(false)} style={styles.backButton}>
              <ArrowLeftIcon color="#fff" width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Select Material Items</Text>
              <Text style={styles.headerSub}>
                {selectedPO.poNumber} - {selectedPO.vendor}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.contentWithBottomPad}>
          <View style={[styles.card, styles.blueCard]}>
            <View style={styles.poSummaryTop}>
              <View>
                <Text style={styles.poSummaryLabel}>Purchase Order</Text>
                <Text style={styles.poSummaryValue}>{selectedPO.poNumber}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>{selectedPO.status}</Text>
              </View>
            </View>
            <View style={styles.poSummaryGrid}>
              <Text style={styles.poSummaryMeta}>
                <Text style={styles.poSummaryMetaLabel}>Date:</Text> {new Date(selectedPO.poDate).toLocaleDateString()}
              </Text>
              <Text style={styles.poSummaryMeta}>
                <Text style={styles.poSummaryMetaLabel}>Value:</Text> Rs {selectedPO.totalValue.toLocaleString()}
              </Text>
            </View>
          </View>

          {receiptMode ? (
            <View style={[styles.card, styles.purpleCard]}>
              <View style={styles.rowCenter}>
                <PackageIcon color="#7C3AED" width={20} height={20} />
                <Text style={styles.receiptModeText}>Receipt Mode: {getReceiptModeTitle(receiptMode)}</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.selectionInfo}>
            <Text style={styles.selectionInfoLabel}>Items Selected</Text>
            <Text style={styles.selectionInfoValue}>
              {selectedItems.size} / {selectedPO.items.length}
            </Text>
          </View>

          {selectedPO.items.map((item) => {
            const isSelected = selectedItems.has(item.id);
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleItemToggle(item.id)}
                activeOpacity={0.9}
                style={[styles.itemCard, isSelected ? styles.itemCardSelected : styles.itemCardDefault]}
              >
                <View style={styles.itemRow}>
                  <View style={[styles.checkbox, isSelected ? styles.checkboxSelected : styles.checkboxDefault]}>
                    {isSelected ? <CheckCircleIcon color="#fff" width={16} height={16} /> : null}
                  </View>

                  <View style={styles.flex1}>
                    <View style={styles.itemTop}>
                      <View>
                        <Text style={styles.itemName}>{item.itemName}</Text>
                        <Text style={styles.itemCode}>{item.itemCode}</Text>
                      </View>
                    </View>

                    <View style={styles.qtyGrid}>
                      <View style={styles.qtyBox}>
                        <Text style={styles.qtyLabel}>Ordered</Text>
                        <Text style={styles.qtyValue}>
                          {item.orderedQty} {item.unit}
                        </Text>
                      </View>
                      <View style={[styles.qtyBox, styles.qtyReceived]}>
                        <Text style={styles.qtyLabelReceived}>Received</Text>
                        <Text style={styles.qtyValueReceived}>
                          {item.receivedQty} {item.unit}
                        </Text>
                      </View>
                      <View style={[styles.qtyBox, styles.qtyPending]}>
                        <Text style={styles.qtyLabelPending}>Pending</Text>
                        <Text style={styles.qtyValuePending}>
                          {item.pendingQty} {item.unit}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.rateText}>
                      Rate: Rs {item.rate.toLocaleString()} per {item.unit}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={handleProceed}
            disabled={selectedItems.size === 0}
            style={[styles.proceedBtn, selectedItems.size === 0 ? styles.proceedBtnDisabled : styles.proceedBtnEnabled]}
          >
            <Text style={[styles.proceedBtnText, selectedItems.size === 0 ? styles.proceedBtnTextDisabled : undefined]}>
              Proceed to GRN Creation ({selectedItems.size} items)
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#003366" />
      <View style={styles.header}>
        <View style={styles.headerRowWithSearch}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeftIcon color="#fff" width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Select Purchase Order</Text>
              <Text style={styles.headerSub}>Choose PO for material receipt</Text>
            </View>
          </View>
          <View style={styles.searchWrap}>
            <View style={styles.searchIcon}>
              <SearchIcon color="#9CA3AF" width={20} height={20} />
            </View>
            <TextInput
              placeholder="Search by PO number or vendor..."
              placeholderTextColor="rgba(255,255,255,0.6)"
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
            />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.contentDefaultPad}>
        {receiptMode ? (
          <View style={[styles.card, styles.purpleCard]}>
            <View style={styles.rowCenter}>
              <PackageIcon color="#7C3AED" width={20} height={20} />
              <Text style={styles.receiptModeText}>Receipt Mode: {getReceiptModeTitle(receiptMode)}</Text>
            </View>
          </View>
        ) : null}

        {filteredPOs.length === 0 ? (
          <View style={[styles.card, styles.emptyCard]}>
            <PackageIcon color="#D1D5DB" width={48} height={48} />
            <Text style={styles.emptyText}>No purchase orders found</Text>
          </View>
        ) : (
          filteredPOs.map((po: PurchaseOrder) => {
            const statusStyle = getStatusStyles(po.status);
            return (
              <TouchableOpacity key={po.id} onPress={() => handlePOSelect(po)} activeOpacity={0.9} style={styles.poCard}>
                <View style={styles.poTop}>
                  <View style={styles.poLeft}>
                    <View style={styles.poIconWrap}>
                      <FileTextIcon color="#fff" width={20} height={20} />
                    </View>
                    <View>
                      <Text style={styles.poNumber}>{po.poNumber}</Text>
                      <View style={styles.vendorRow}>
                        <Building2Icon color="#6B7280" width={14} height={14} />
                        <Text style={styles.vendorText}>{po.vendor}</Text>
                      </View>
                    </View>
                  </View>
                  <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                </View>

                <View style={styles.poStatsGrid}>
                  <View style={styles.poStatBox}>
                    <Text style={styles.poStatLabel}>PO Date</Text>
                    <Text style={styles.poStatValue}>
                      {new Date(po.poDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                    </Text>
                  </View>
                  <View style={styles.poStatBox}>
                    <Text style={styles.poStatLabel}>Total Value</Text>
                    <Text style={styles.poStatValue}>Rs {(po.totalValue / 1000).toFixed(0)}K</Text>
                  </View>
                  <View style={styles.poStatBox}>
                    <Text style={styles.poStatLabel}>Items</Text>
                    <Text style={styles.poStatValue}>{po.items.length}</Text>
                  </View>
                </View>

                <View style={styles.poBottom}>
                  <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>{po.status}</Text>
                  </View>
                  <Text style={styles.tapHint}>Tap to select items</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    backgroundColor: '#003366',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 8 : 44,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  headerRowWithSearch: { gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4, borderRadius: 8 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '600' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  searchWrap: {
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
  },
  searchIcon: { position: 'absolute', left: 10, top: 12 },
  searchInput: { color: '#fff', paddingLeft: 38, paddingRight: 12, paddingVertical: 10, fontSize: 14 },
  contentDefaultPad: { padding: 16, gap: 12, paddingBottom: 20 },
  contentWithBottomPad: { padding: 16, gap: 12, paddingBottom: 100 },
  card: { borderRadius: 10, borderWidth: 1, padding: 12, backgroundColor: '#fff', borderColor: '#E5E7EB' },
  blueCard: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', borderWidth: 2 },
  purpleCard: { backgroundColor: '#F5F3FF', borderColor: '#DDD6FE', borderWidth: 2 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  receiptModeText: { fontSize: 14, fontWeight: '500', color: '#581C87' },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 28, gap: 10 },
  emptyText: { color: '#6B7280' },
  poCard: {
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    padding: 14,
    gap: 12,
  },
  poTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  poLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1, paddingRight: 6 },
  poIconWrap: { backgroundColor: '#003366', borderRadius: 8, padding: 10 },
  poNumber: { fontWeight: '600', color: '#111827', marginBottom: 4 },
  vendorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  vendorText: { color: '#4B5563', fontSize: 13, flexShrink: 1 },
  poStatsGrid: { flexDirection: 'row', gap: 8 },
  poStatBox: { flex: 1, backgroundColor: '#F9FAFB', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6 },
  poStatLabel: { fontSize: 11, color: '#6B7280' },
  poStatValue: { fontSize: 13, color: '#111827', fontWeight: '500', marginTop: 1 },
  poBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusBadgeText: { fontSize: 12, fontWeight: '500' },
  tapHint: { color: '#6B7280', fontSize: 12 },
  poSummaryTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 },
  poSummaryLabel: { fontSize: 13, color: '#1D4ED8', marginBottom: 3 },
  poSummaryValue: { color: '#1E3A8A', fontWeight: '600' },
  poSummaryGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  poSummaryMeta: { fontSize: 13, color: '#1D4ED8' },
  poSummaryMetaLabel: { color: '#3B82F6' },
  selectionInfo: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectionInfoLabel: { fontSize: 14, color: '#4B5563' },
  selectionInfoValue: { fontSize: 20, fontWeight: '600', color: '#003366' },
  itemCard: { borderRadius: 10, borderWidth: 2, padding: 12 },
  itemCardSelected: { borderColor: '#003366', backgroundColor: '#EFF6FF' },
  itemCardDefault: { borderColor: '#E5E7EB', backgroundColor: '#fff' },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxSelected: { backgroundColor: '#003366', borderColor: '#003366' },
  checkboxDefault: { borderColor: '#D1D5DB' },
  flex1: { flex: 1 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  itemName: { fontWeight: '600', color: '#111827' },
  itemCode: { color: '#6B7280', fontSize: 12, marginTop: 2 },
  qtyGrid: { flexDirection: 'row', gap: 8 },
  qtyBox: { flex: 1, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#fff' },
  qtyReceived: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  qtyPending: { backgroundColor: '#FFF7ED', borderColor: '#FDBA74' },
  qtyLabel: { color: '#6B7280', fontSize: 11 },
  qtyValue: { color: '#111827', fontWeight: '600', fontSize: 12, marginTop: 1 },
  qtyLabelReceived: { color: '#16A34A', fontSize: 11 },
  qtyValueReceived: { color: '#15803D', fontWeight: '600', fontSize: 12, marginTop: 1 },
  qtyLabelPending: { color: '#EA580C', fontSize: 11 },
  qtyValuePending: { color: '#C2410C', fontWeight: '600', fontSize: 12, marginTop: 1 },
  rateText: { fontSize: 12, color: '#4B5563', marginTop: 8 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    padding: 16,
  },
  proceedBtn: { height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  proceedBtnEnabled: { backgroundColor: '#003366' },
  proceedBtnDisabled: { backgroundColor: '#D1D5DB' },
  proceedBtnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  proceedBtnTextDisabled: { color: '#6B7280' },
});
