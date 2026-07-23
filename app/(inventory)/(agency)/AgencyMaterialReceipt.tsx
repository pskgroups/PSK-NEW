import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import {
  AGENCIES,
  AGENCY_ITEMS,
  AGENCY_WORK_ORDERS,
  APPROVAL_LEVELS,
  COMPANIES,
  CURRENCIES,
  VEHICLE_REGISTRY,
  WAREHOUSES,
  type Agency,
  type AgencyWorkOrder,
} from '@/constants/agencyData';

/**
 * Agency Material Receipt
 *
 * Records materials received against an Agency Work Order.
 * Header: Company / Supplier-Agency / Warehouse / Currency
 * Tabs:   Item Details · Document Details · Vehicle Detail · Approval Details
 *
 * Styled to match the existing inventory screens (navy #003366 header,
 * StyleSheet, DatePickerModal, useToast, expo-image-picker, Ionicons).
 * Uses sample data from constants/agencyData.ts.
 */

type TabKey = 'items' | 'documents' | 'vehicle' | 'approval';

const TABS: { key: TabKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'items', label: 'Item Details', icon: 'cube-outline' },
  { key: 'documents', label: 'Document Details', icon: 'document-text-outline' },
  { key: 'vehicle', label: 'Vehicle Detail', icon: 'car-outline' },
  { key: 'approval', label: 'Approval Details', icon: 'checkmark-done-outline' },
];

interface ReceiptItemRow {
  itemId: string;
  receivedQty: string;
  remarks: string;
}

interface PickerOption {
  value: string;
  label: string;
  sub?: string;
}

export default function AgencyMaterialReceipt() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();

  /* ---------------- Header selections ---------------- */
  const [companyId, setCompanyId] = useState(COMPANIES[0].id);
  const [agencyId, setAgencyId] = useState(AGENCIES[0].id);
  const [warehouseId, setWarehouseId] = useState(WAREHOUSES[0].id);
  const [currencyCode, setCurrencyCode] = useState(CURRENCIES[0].code);

  /* ---------------- Tabs ---------------- */
  const [activeTab, setActiveTab] = useState<TabKey>('items');

  /* ---------------- Work order + items ---------------- */
  const [workOrderId, setWorkOrderId] = useState('');
  const [itemRows, setItemRows] = useState<ReceiptItemRow[]>([]);

  /* ---------------- Document details ---------------- */
  const [docNumber, setDocNumber] = useState('');
  const [docDate, setDocDate] = useState('');
  const [ewayBillNo, setEwayBillNo] = useState('');
  const [showDocDatePicker, setShowDocDatePicker] = useState(false);
  const [docImageUri, setDocImageUri] = useState<string | null>(null);

  /* ---------------- Vehicle details ---------------- */
  const [vehicleId, setVehicleId] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');

  /* ---------------- Approval ---------------- */
  const [approvalRemarks, setApprovalRemarks] = useState('');

  /* ---------------- Generic picker modal ---------------- */
  const [picker, setPicker] = useState<{
    title: string;
    options: PickerOption[];
    onSelect: (value: string) => void;
  } | null>(null);

  /* ---------------- Derived data ---------------- */
  const company = COMPANIES.find((c) => c.id === companyId)!;
  const agency = AGENCIES.find((a) => a.id === agencyId)!;
  const warehouse = WAREHOUSES.find((w) => w.id === warehouseId)!;
  const currency = CURRENCIES.find((c) => c.code === currencyCode)!;

  const warehousesForCompany = useMemo(
    () => WAREHOUSES.filter((w) => w.companyId === companyId),
    [companyId],
  );

  const workOrdersForAgency = useMemo(
    () => AGENCY_WORK_ORDERS.filter((wo) => wo.agencyId === agencyId),
    [agencyId],
  );

  const selectedWorkOrder = AGENCY_WORK_ORDERS.find((wo) => wo.id === workOrderId) || null;

  const openPicker = (
    title: string,
    options: PickerOption[],
    onSelect: (value: string) => void,
  ) => setPicker({ title, options, onSelect });

  /* ---------------- Handlers ---------------- */
  const onSelectCompany = (id: string) => {
    setCompanyId(id);
    const firstWh = WAREHOUSES.find((w) => w.companyId === id);
    if (firstWh) setWarehouseId(firstWh.id);
  };

  const onSelectAgency = (id: string) => {
    setAgencyId(id);
    // Reset work order + items when the agency changes.
    setWorkOrderId('');
    setItemRows([]);
  };

  const onSelectWorkOrder = (wo: AgencyWorkOrder) => {
    setWorkOrderId(wo.id);
    setCurrencyCode(wo.currency);
    setItemRows(
      wo.items.map((li) => ({ itemId: li.itemId, receivedQty: '', remarks: '' })),
    );
    showToast(`Loaded ${wo.items.length} item(s) from ${wo.woNumber}`, 'success');
  };

  const updateItemRow = (itemId: string, field: 'receivedQty' | 'remarks', value: string) => {
    setItemRows((prev) =>
      prev.map((r) => (r.itemId === itemId ? { ...r, [field]: value } : r)),
    );
  };

  const pickDocumentImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permission to attach a document.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      setDocImageUri(result.assets[0].uri);
      showToast('Document attached', 'success');
    }
  };

  const captureDocumentImage = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permission to capture a document.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled && result.assets[0]) {
      setDocImageUri(result.assets[0].uri);
      showToast('Document captured', 'success');
    }
  };

  const onSelectVehicle = (id: string) => {
    setVehicleId(id);
    const v = VEHICLE_REGISTRY.find((veh) => veh.id === id);
    if (v) {
      setVehicleNumber(v.registrationNumber);
      setDriverName(v.driverName);
      setDriverPhone(v.driverPhone);
    }
  };

  const handleSubmit = () => {
    if (!selectedWorkOrder) {
      setActiveTab('items');
      showToast('Please select an Agency Work Order', 'error');
      return;
    }
    const anyQty = itemRows.some((r) => parseFloat(r.receivedQty) > 0);
    if (!anyQty) {
      setActiveTab('items');
      showToast('Enter received quantity for at least one item', 'error');
      return;
    }
    if (!docNumber.trim() || !docDate) {
      setActiveTab('documents');
      showToast('Enter document number and date', 'error');
      return;
    }
    if (!vehicleNumber.trim()) {
      setActiveTab('vehicle');
      showToast('Enter vehicle number', 'error');
      return;
    }
    Alert.alert(
      'Material Receipt Submitted',
      `Receipt against ${selectedWorkOrder.woNumber} recorded successfully.`,
    );
  };

  /* ---------------- Render helpers ---------------- */
  const renderField = (label: string, value: string, onPress: () => void, sub?: string) => (
    <TouchableOpacity style={styles.selectField} activeOpacity={0.7} onPress={onPress}>
      <View style={{ flex: 1 }}>
        <Text style={styles.selectLabel}>{label}</Text>
        <Text style={styles.selectValue} numberOfLines={1}>
          {value}
        </Text>
        {!!sub && (
          <Text style={styles.selectSub} numberOfLines={1}>
            {sub}
          </Text>
        )}
      </View>
      <Ionicons name="chevron-down" size={18} color="#9ca3af" />
    </TouchableOpacity>
  );

  return (
    <View style={styles.screen}>
      {/* ---------------- Header ---------------- */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Agency Material Receipt</Text>
          <Text style={styles.headerSub}>Receive materials against an agency work order</Text>
        </View>
      </View>

      {/* ---------------- Header info card ---------------- */}
      <View style={styles.headerCard}>
        <View style={styles.headerGrid}>
          <View style={styles.headerGridItem}>
            {renderField(
              'Company',
              company.name,
              () =>
                openPicker(
                  'Select Company',
                  COMPANIES.map((c) => ({ value: c.id, label: c.name, sub: c.gstin })),
                  onSelectCompany,
                ),
              company.gstin,
            )}
          </View>
          <View style={styles.headerGridItem}>
            {renderField(
              'Supplier / Agency',
              agency.name,
              () =>
                openPicker(
                  'Select Agency',
                  AGENCIES.map((a) => ({ value: a.id, label: a.name, sub: a.code })),
                  onSelectAgency,
                ),
              agency.code,
            )}
          </View>
          <View style={styles.headerGridItem}>
            {renderField(
              'Warehouse',
              warehouse.name,
              () =>
                openPicker(
                  'Select Warehouse',
                  warehousesForCompany.map((w) => ({ value: w.id, label: w.name, sub: w.location })),
                  setWarehouseId,
                ),
              warehouse.location,
            )}
          </View>
          <View style={styles.headerGridItem}>
            {renderField(
              'Currency',
              `${currency.code} (${currency.symbol})`,
              () =>
                openPicker(
                  'Select Currency',
                  CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} (${c.symbol})`, sub: c.name })),
                  setCurrencyCode,
                ),
              currency.name,
            )}
          </View>
        </View>
      </View>

      {/* ---------------- Tabs ---------------- */}
      <View style={styles.tabBar}>
        {TABS.map((t) => {
          const active = t.key === activeTab;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.tab, active && styles.tabActive]}
              onPress={() => setActiveTab(t.key)}
              activeOpacity={0.7}
            >
              <Ionicons name={t.icon} size={18} color={active ? '#003366' : '#9ca3af'} />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]} numberOfLines={1}>
                {t.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: insets.bottom + 90 }}>
        {activeTab === 'items' && (
          <ItemDetailsTab
            currencySymbol={currency.symbol}
            workOrder={selectedWorkOrder}
            itemRows={itemRows}
            onPickWorkOrder={() =>
              openPicker(
                'Select Agency Work Order',
                workOrdersForAgency.map((wo) => ({
                  value: wo.id,
                  label: wo.woNumber,
                  sub: `${wo.project} · ${wo.date}`,
                })),
                (id) => {
                  const wo = AGENCY_WORK_ORDERS.find((w) => w.id === id);
                  if (wo) onSelectWorkOrder(wo);
                },
              )
            }
            onChangeQty={(id, v) => updateItemRow(id, 'receivedQty', v)}
            onChangeRemarks={(id, v) => updateItemRow(id, 'remarks', v)}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentDetailsTab
            docNumber={docNumber}
            setDocNumber={setDocNumber}
            docDate={docDate}
            onPickDate={() => setShowDocDatePicker(true)}
            ewayBillNo={ewayBillNo}
            setEwayBillNo={setEwayBillNo}
            docImageUri={docImageUri}
            onPickImage={pickDocumentImage}
            onCaptureImage={captureDocumentImage}
            onRemoveImage={() => setDocImageUri(null)}
          />
        )}

        {activeTab === 'vehicle' && (
          <VehicleDetailsTab
            vehicleNumber={vehicleNumber}
            setVehicleNumber={setVehicleNumber}
            driverName={driverName}
            setDriverName={setDriverName}
            driverPhone={driverPhone}
            setDriverPhone={setDriverPhone}
            selectedVehicleId={vehicleId}
            onPickVehicle={() =>
              openPicker(
                'Select Vehicle',
                VEHICLE_REGISTRY.map((v) => ({
                  value: v.id,
                  label: v.registrationNumber,
                  sub: `${v.vehicleType} · ${v.capacity}`,
                })),
                onSelectVehicle,
              )
            }
          />
        )}

        {activeTab === 'approval' && (
          <ApprovalDetailsTab
            approvalRemarks={approvalRemarks}
            setApprovalRemarks={setApprovalRemarks}
          />
        )}
      </ScrollView>

      {/* ---------------- Submit bar ---------------- */}
      <View style={[styles.submitBar, { paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.85}>
          <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
          <Text style={styles.submitText}>Submit Receipt</Text>
        </TouchableOpacity>
      </View>

      {/* ---------------- Picker modal ---------------- */}
      <Modal visible={!!picker} transparent animationType="fade" onRequestClose={() => setPicker(null)}>
        <View style={styles.modalOverlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setPicker(null)} />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{picker?.title}</Text>
              <TouchableOpacity onPress={() => setPicker(null)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            {picker && picker.options.length === 0 ? (
              <Text style={styles.emptyText}>No options available</Text>
            ) : (
              <FlatList
                data={picker?.options ?? []}
                keyExtractor={(o) => o.value}
                style={{ maxHeight: 360 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.modalRow}
                    onPress={() => {
                      picker?.onSelect(item.value);
                      setPicker(null);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalRowLabel}>{item.label}</Text>
                      {!!item.sub && <Text style={styles.modalRowSub}>{item.sub}</Text>}
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#c7ccd1" />
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>

      <DatePickerModal
        visible={showDocDatePicker}
        onClose={() => setShowDocDatePicker(false)}
        onSelect={(date) => {
          setDocDate(date);
          setShowDocDatePicker(false);
        }}
        selectedDate={docDate || undefined}
        title="Select Document Date"
        maximumDate={new Date()}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

/* ============================================================
   TAB: Item Details
============================================================ */
function ItemDetailsTab({
  currencySymbol,
  workOrder,
  itemRows,
  onPickWorkOrder,
  onChangeQty,
  onChangeRemarks,
}: {
  currencySymbol: string;
  workOrder: AgencyWorkOrder | null;
  itemRows: ReceiptItemRow[];
  onPickWorkOrder: () => void;
  onChangeQty: (itemId: string, value: string) => void;
  onChangeRemarks: (itemId: string, value: string) => void;
}) {
  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity style={styles.woSelector} onPress={onPickWorkOrder} activeOpacity={0.75}>
        <View style={styles.woIconWrap}>
          <Ionicons name="clipboard-outline" size={22} color="#fff" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.woSelectorLabel}>Agency Work Order</Text>
          <Text style={styles.woSelectorValue}>
            {workOrder ? workOrder.woNumber : 'Tap to select a work order'}
          </Text>
          {!!workOrder && <Text style={styles.woSelectorSub}>{workOrder.project}</Text>}
        </View>
        <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
      </TouchableOpacity>

      {!workOrder && (
        <View style={styles.emptyCard}>
          <Ionicons name="cube-outline" size={34} color="#c7ccd1" />
          <Text style={styles.emptyCardText}>Select an agency work order to load its items.</Text>
        </View>
      )}

      {workOrder &&
        workOrder.items.map((li) => {
          const item = AGENCY_ITEMS.find((i) => i.id === li.itemId);
          const row = itemRows.find((r) => r.itemId === li.itemId);
          if (!item) return null;
          const balance = li.orderedQty - li.receivedQty;
          return (
            <View key={li.itemId} style={styles.itemCard}>
              <View style={styles.itemHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <Text style={styles.itemMeta}>
                    {item.code} · HSN {item.hsnCode} · GST {item.gstPercent}%
                  </Text>
                </View>
                <View style={styles.ratePill}>
                  <Text style={styles.ratePillText}>
                    {currencySymbol}
                    {li.rate}/{item.unit}
                  </Text>
                </View>
              </View>

              <View style={styles.qtyStatsRow}>
                <QtyStat label="Ordered" value={`${li.orderedQty} ${item.unit}`} />
                <QtyStat label="Received" value={`${li.receivedQty} ${item.unit}`} />
                <QtyStat label="Balance" value={`${balance} ${item.unit}`} highlight />
              </View>

              <View style={styles.inlineRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Receiving Qty ({item.unit})</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor="#9ca3af"
                    value={row?.receivedQty ?? ''}
                    onChangeText={(v) => onChangeQty(li.itemId, v)}
                  />
                </View>
                <View style={{ flex: 1.4 }}>
                  <Text style={styles.fieldLabel}>Remarks</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Optional"
                    placeholderTextColor="#9ca3af"
                    value={row?.remarks ?? ''}
                    onChangeText={(v) => onChangeRemarks(li.itemId, v)}
                  />
                </View>
              </View>
            </View>
          );
        })}
    </View>
  );
}

function QtyStat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <View style={styles.qtyStat}>
      <Text style={styles.qtyStatLabel}>{label}</Text>
      <Text style={[styles.qtyStatValue, highlight && { color: '#c2410c' }]}>{value}</Text>
    </View>
  );
}

/* ============================================================
   TAB: Document Details
============================================================ */
function DocumentDetailsTab({
  docNumber,
  setDocNumber,
  docDate,
  onPickDate,
  ewayBillNo,
  setEwayBillNo,
  docImageUri,
  onPickImage,
  onCaptureImage,
  onRemoveImage,
}: {
  docNumber: string;
  setDocNumber: (v: string) => void;
  docDate: string;
  onPickDate: () => void;
  ewayBillNo: string;
  setEwayBillNo: (v: string) => void;
  docImageUri: string | null;
  onPickImage: () => void;
  onCaptureImage: () => void;
  onRemoveImage: () => void;
}) {
  return (
    <View style={styles.tabCard}>
      <SectionTitle icon="document-text-outline" title="Delivery / Invoice Document" />

      <Text style={styles.fieldLabel}>Document / DC No.</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. DC-2026-0451"
        placeholderTextColor="#9ca3af"
        value={docNumber}
        onChangeText={setDocNumber}
      />

      <Text style={styles.fieldLabel}>Document Date</Text>
      <TouchableOpacity style={styles.dateField} onPress={onPickDate} activeOpacity={0.7}>
        <Ionicons name="calendar-outline" size={18} color="#003366" />
        <Text style={[styles.dateFieldText, !docDate && { color: '#9ca3af' }]}>
          {docDate || 'Select document date'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.fieldLabel}>E-way Bill No.</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 1234 5678 9012"
        placeholderTextColor="#9ca3af"
        keyboardType="numeric"
        value={ewayBillNo}
        onChangeText={setEwayBillNo}
      />

      <Text style={styles.fieldLabel}>Attach Document</Text>
      {docImageUri ? (
        <View style={styles.attachmentPreview}>
          <Image source={{ uri: docImageUri }} style={styles.attachmentImage} />
          <TouchableOpacity style={styles.removeAttachment} onPress={onRemoveImage}>
            <Ionicons name="trash-outline" size={16} color="#fff" />
            <Text style={styles.removeAttachmentText}>Remove</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.uploadRow}>
          <TouchableOpacity style={styles.uploadBtn} onPress={onCaptureImage} activeOpacity={0.8}>
            <Ionicons name="camera-outline" size={20} color="#003366" />
            <Text style={styles.uploadBtnText}>Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.uploadBtn} onPress={onPickImage} activeOpacity={0.8}>
            <Ionicons name="image-outline" size={20} color="#003366" />
            <Text style={styles.uploadBtnText}>Gallery</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

/* ============================================================
   TAB: Vehicle Detail
============================================================ */
function VehicleDetailsTab({
  vehicleNumber,
  setVehicleNumber,
  driverName,
  setDriverName,
  driverPhone,
  setDriverPhone,
  selectedVehicleId,
  onPickVehicle,
}: {
  vehicleNumber: string;
  setVehicleNumber: (v: string) => void;
  driverName: string;
  setDriverName: (v: string) => void;
  driverPhone: string;
  setDriverPhone: (v: string) => void;
  selectedVehicleId: string;
  onPickVehicle: () => void;
}) {
  const registryEntry = VEHICLE_REGISTRY.find((v) => v.id === selectedVehicleId);
  return (
    <View style={styles.tabCard}>
      <SectionTitle icon="car-outline" title="Vehicle & Driver" />

      <TouchableOpacity style={styles.registrySelector} onPress={onPickVehicle} activeOpacity={0.75}>
        <Ionicons name="list-outline" size={18} color="#003366" />
        <Text style={styles.registrySelectorText}>Pick from vehicle registry</Text>
        <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
      </TouchableOpacity>

      {!!registryEntry && (
        <View style={styles.registryInfo}>
          <Text style={styles.registryInfoText}>
            {registryEntry.vehicleType} · {registryEntry.capacity}
          </Text>
          <Text style={styles.registryInfoSub}>Owner: {registryEntry.ownerName}</Text>
        </View>
      )}

      <Text style={styles.fieldLabel}>Vehicle Number</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. MH12 AB 3456"
        placeholderTextColor="#9ca3af"
        autoCapitalize="characters"
        value={vehicleNumber}
        onChangeText={setVehicleNumber}
      />

      <Text style={styles.fieldLabel}>Driver Name</Text>
      <TextInput
        style={styles.input}
        placeholder="Driver full name"
        placeholderTextColor="#9ca3af"
        value={driverName}
        onChangeText={setDriverName}
      />

      <Text style={styles.fieldLabel}>Driver Phone</Text>
      <TextInput
        style={styles.input}
        placeholder="10-digit mobile number"
        placeholderTextColor="#9ca3af"
        keyboardType="phone-pad"
        maxLength={10}
        value={driverPhone}
        onChangeText={setDriverPhone}
      />
    </View>
  );
}

/* ============================================================
   TAB: Approval Details
============================================================ */
function ApprovalDetailsTab({
  approvalRemarks,
  setApprovalRemarks,
}: {
  approvalRemarks: string;
  setApprovalRemarks: (v: string) => void;
}) {
  const statusMeta = (status: string) => {
    switch (status) {
      case 'approved':
        return { color: '#16a34a', bg: '#f0fdf4', icon: 'checkmark-circle' as const, label: 'Approved' };
      case 'rejected':
        return { color: '#dc2626', bg: '#fef2f2', icon: 'close-circle' as const, label: 'Rejected' };
      default:
        return { color: '#d97706', bg: '#fffbeb', icon: 'time-outline' as const, label: 'Pending' };
    }
  };

  return (
    <View style={styles.tabCard}>
      <SectionTitle icon="checkmark-done-outline" title="Approval Workflow" />

      {APPROVAL_LEVELS.map((lvl) => {
        const meta = statusMeta(lvl.status);
        return (
          <View key={lvl.level} style={styles.approvalRow}>
            <View style={[styles.approvalLevelBadge, { backgroundColor: meta.bg }]}>
              <Text style={[styles.approvalLevelText, { color: meta.color }]}>L{lvl.level}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.approvalRole}>{lvl.role}</Text>
              <Text style={styles.approvalApprover}>{lvl.approverName}</Text>
            </View>
            <View style={[styles.approvalStatusChip, { backgroundColor: meta.bg }]}>
              <Ionicons name={meta.icon} size={14} color={meta.color} />
              <Text style={[styles.approvalStatusText, { color: meta.color }]}>{meta.label}</Text>
            </View>
          </View>
        );
      })}

      <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Remarks for Approver</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Add any notes for the approval chain"
        placeholderTextColor="#9ca3af"
        multiline
        numberOfLines={4}
        value={approvalRemarks}
        onChangeText={setApprovalRemarks}
      />
    </View>
  );
}

function SectionTitle({ icon, title }: { icon: keyof typeof Ionicons.glyphMap; title: string }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Ionicons name={icon} size={18} color="#003366" />
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

/* ============================================================
   STYLES
============================================================ */
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f3f4f6' },

  /* Header */
  header: {
    backgroundColor: '#003366',
    paddingHorizontal: 14,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: { padding: 4 },
  headerTitle: { color: '#fff', fontSize: 19, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },

  /* Header info card */
  headerCard: {
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  headerGridItem: { width: '50%', paddingHorizontal: 4, marginBottom: 8 },
  selectField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: '#f9fafb',
  },
  selectLabel: { fontSize: 10, color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' },
  selectValue: { fontSize: 13, color: '#111827', fontWeight: '700', marginTop: 2 },
  selectSub: { fontSize: 10, color: '#9ca3af', marginTop: 1 },

  /* Tabs */
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: '#003366' },
  tabLabel: { fontSize: 10, color: '#9ca3af', fontWeight: '600' },
  tabLabelActive: { color: '#003366', fontWeight: '700' },

  /* Work order selector */
  woSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 14,
    padding: 12,
  },
  woIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#003366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  woSelectorLabel: { fontSize: 10, color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' },
  woSelectorValue: { fontSize: 15, color: '#003366', fontWeight: '700', marginTop: 2 },
  woSelectorSub: { fontSize: 11, color: '#6b7280', marginTop: 1 },

  /* Empty state */
  emptyCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 34,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  emptyCardText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', paddingHorizontal: 20 },

  /* Item card */
  itemCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    gap: 10,
  },
  itemHeaderRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  itemName: { fontSize: 14, fontWeight: '700', color: '#111827' },
  itemMeta: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  ratePill: { backgroundColor: '#eff6ff', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  ratePillText: { fontSize: 11, fontWeight: '700', color: '#003366' },
  qtyStatsRow: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    paddingVertical: 8,
  },
  qtyStat: { flex: 1, alignItems: 'center' },
  qtyStatLabel: { fontSize: 10, color: '#6b7280', fontWeight: '600', textTransform: 'uppercase' },
  qtyStatValue: { fontSize: 13, fontWeight: '700', color: '#111827', marginTop: 2 },
  inlineRow: { flexDirection: 'row', gap: 10 },

  /* Generic tab card */
  tabCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
  },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#003366' },

  /* Fields */
  fieldLabel: { fontSize: 12, color: '#374151', fontWeight: '600', marginBottom: 6, marginTop: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#fff',
  },
  textArea: { minHeight: 90, textAlignVertical: 'top' },
  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#fff',
  },
  dateFieldText: { fontSize: 14, color: '#111827' },

  /* Upload */
  uploadRow: { flexDirection: 'row', gap: 10 },
  uploadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 14,
    backgroundColor: '#eff6ff',
  },
  uploadBtnText: { fontSize: 13, fontWeight: '600', color: '#003366' },
  attachmentPreview: { position: 'relative', borderRadius: 10, overflow: 'hidden' },
  attachmentImage: { width: '100%', height: 180, borderRadius: 10 },
  removeAttachment: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(220,38,38,0.92)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  removeAttachmentText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  /* Vehicle registry */
  registrySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    backgroundColor: '#eff6ff',
    marginBottom: 6,
  },
  registrySelectorText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#003366' },
  registryInfo: {
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    padding: 10,
    marginBottom: 4,
  },
  registryInfoText: { fontSize: 13, fontWeight: '700', color: '#111827' },
  registryInfoSub: { fontSize: 11, color: '#6b7280', marginTop: 2 },

  /* Approval */
  approvalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  approvalLevelBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approvalLevelText: { fontSize: 12, fontWeight: '800' },
  approvalRole: { fontSize: 13, fontWeight: '700', color: '#111827' },
  approvalApprover: { fontSize: 11, color: '#6b7280', marginTop: 1 },
  approvalStatusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  approvalStatusText: { fontSize: 11, fontWeight: '700' },

  /* Submit bar */
  submitBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#003366',
    borderRadius: 12,
    paddingVertical: 14,
  },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '700' },

  /* Picker modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalRowLabel: { fontSize: 14, fontWeight: '600', color: '#111827' },
  modalRowSub: { fontSize: 11, color: '#6b7280', marginTop: 2 },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', paddingVertical: 20 },
});
