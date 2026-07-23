import { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import {
  RENTAL_ITEMS,
  RENTAL_CATEGORIES,
  RentalItem,
  RentalWorkOrder,
  SAMPLE_RENTAL_WORK_ORDERS,
} from '@/constants/rentalData';

/**
 * Rental Materials home — Work Order routes to its own screen; Material Receipt (MRP)
 * and Material Return (CMR) are header + line-item forms shown inline, both letting the
 * user pick a Rental Work Order and pull item/category/rate/duration from it.
 */

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const toDisplayDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const getItem = (itemId: string): RentalItem | undefined => RENTAL_ITEMS.find((i) => i.id === itemId);
const getCategoryName = (categoryId: string) => RENTAL_CATEGORIES.find((c) => c.id === categoryId)?.name || categoryId;

type Mode = 'home' | 'receipt' | 'return';

export default function RentalMaterials() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('home');

  if (mode === 'receipt') return <RentalDocForm variant="receipt" onClose={() => setMode('home')} />;
  if (mode === 'return') return <RentalDocForm variant="return" onClose={() => setMode('home')} />;

  const OPTIONS = [
    {
      id: 'workorder',
      title: 'Work Order',
      description: 'Create a rental contract with party, site details and rented line items.',
      icon: 'document-text-outline' as const,
      color: '#003366',
      bg: '#eff6ff',
      onPress: () => router.push('/(inventory)/(rental-material)/RentalWorkOrder' as any),
    },
    {
      id: 'receipt',
      title: 'Material Receipt (MRP)',
      description: 'Record rented material received against a work order.',
      icon: 'download-outline' as const,
      color: '#15803d',
      bg: '#f0fdf4',
      onPress: () => setMode('receipt'),
    },
    {
      id: 'return',
      title: 'Material Return (CMR)',
      description: 'Record rented material returned, with any missing/damaged items.',
      icon: 'return-up-back-outline' as const,
      color: '#b45309',
      bg: '#fffbeb',
      onPress: () => setMode('return'),
    },
  ];

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Rental Materials</Text>
          <Text style={styles.headerSub}>Work orders, receipts and returns</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 30 }}>
        {OPTIONS.map((o) => (
          <TouchableOpacity
            key={o.id}
            style={[styles.card, { backgroundColor: o.bg, borderColor: o.color }]}
            activeOpacity={0.75}
            onPress={o.onPress}
          >
            <View style={[styles.iconWrap, { backgroundColor: o.color }]}>
              <Ionicons name={o.icon} size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardTitle, { color: o.color }]}>{o.title}</Text>
              <Text style={styles.cardDesc}>{o.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

interface FormLineItem {
  id: string;
  itemId: string;
  category: string;
  qty: string;
  ratePerDay: string;
  durationDays: string;
  missingQty: string; // return only, kept '0' for receipt
}

function makeLineFromItem(item: RentalItem, durationDays: string, qty = ''): FormLineItem {
  return {
    id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    itemId: item.id,
    category: item.category,
    qty,
    ratePerDay: String(item.ratePerDay),
    durationDays,
    missingQty: '0',
  };
}

function RentalDocForm({ variant, onClose }: { variant: 'receipt' | 'return'; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();

  const isReturn = variant === 'return';
  const title = isReturn ? 'Material Return (CMR)' : 'Material Receipt (MRP)';
  const docPrefix = isReturn ? 'CMR' : 'MRP';

  const [selectedWO, setSelectedWO] = useState<RentalWorkOrder | null>(null);
  const [showWOPicker, setShowWOPicker] = useState(false);
  const [docNo, setDocNo] = useState(`${docPrefix}-${Date.now().toString().slice(-6)}`);
  const [docDate, setDocDate] = useState(todayStr());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [lineItems, setLineItems] = useState<FormLineItem[]>([]);
  const [showItemPicker, setShowItemPicker] = useState(false);

  const handleSelectWO = (wo: RentalWorkOrder) => {
    setSelectedWO(wo);
    setShowWOPicker(false);
    setLineItems(
      wo.items.map((li) => {
        const item = getItem(li.itemId);
        return {
          id: `line_${Date.now()}_${li.itemId}`,
          itemId: li.itemId,
          category: li.category,
          qty: '',
          ratePerDay: String(li.ratePerDay || item?.ratePerDay || 0),
          durationDays: String(wo.rentDurationDays),
          missingQty: '0',
        };
      })
    );
  };

  const addItemRow = (item: RentalItem) => {
    setLineItems((prev) => [...prev, makeLineFromItem(item, selectedWO ? String(selectedWO.rentDurationDays) : '')]);
    setShowItemPicker(false);
  };

  const updateLine = (id: string, patch: Partial<FormLineItem>) => {
    setLineItems((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const removeLine = (id: string) => {
    setLineItems((prev) => prev.filter((l) => l.id !== id));
  };

  const capturePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast('Camera permission is needed to capture the photo', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled && result.assets?.length) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const lineTotals = useMemo(() => {
    return lineItems.map((l) => {
      const qty = parseFloat(l.qty) || 0;
      const rate = parseFloat(l.ratePerDay) || 0;
      const duration = parseFloat(l.durationDays) || 0;
      const rentalAmount = qty * rate * duration;
      const missingQty = parseFloat(l.missingQty) || 0;
      const missingCost = getItem(l.itemId)?.missingReplacementCost || 0;
      const penalty = isReturn ? missingQty * missingCost : 0;
      return { id: l.id, rentalAmount, penalty, amount: rentalAmount + penalty };
    });
  }, [lineItems, isReturn]);

  const grandTotal = lineTotals.reduce((sum, t) => sum + t.amount, 0);

  const handleSave = () => {
    if (!selectedWO) return showToast('Please select a work order', 'error');
    if (lineItems.length === 0) return showToast('Add at least one item', 'error');
    const hasValidQty = lineItems.some((l) => (parseFloat(l.qty) || 0) > 0);
    if (!hasValidQty) return showToast('Enter quantity for at least one item', 'error');
    if (!photoUri) return showToast(`Please capture a photo for the ${isReturn ? 'return' : 'receipt'}`, 'error');

    showToast(
      `${title} ${docNo} saved — total ₹${grandTotal.toFixed(2)}`,
      'success'
    );
    onClose();
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSub}>
            {isReturn ? 'Return rented material against a work order' : 'Receive rented material against a work order'}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Header</Text>

          <Text style={styles.label}>
            Work Order <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity style={styles.selectInput} onPress={() => setShowWOPicker(true)}>
            <Text style={selectedWO ? styles.inputText : styles.placeholder}>
              {selectedWO ? `${selectedWO.woNumber} · ${selectedWO.project}` : 'Select a work order'}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#6b7280" />
          </TouchableOpacity>

          {selectedWO && (
            <View style={styles.woInfoBox}>
              <Text style={styles.woInfoText}>Party: {selectedWO.party}</Text>
              <Text style={styles.woInfoText}>Site: {selectedWO.siteAddress}</Text>
              <Text style={styles.woInfoText}>Contract Duration: {selectedWO.rentDurationDays} days</Text>
            </View>
          )}

          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{docPrefix} No</Text>
              <TextInput style={styles.input} value={docNo} onChangeText={setDocNo} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Date</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setShowDatePicker(true)}>
                <Text style={styles.inputText}>{toDisplayDate(docDate)}</Text>
                <Ionicons name="calendar-outline" size={16} color="#6b7280" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.label}>
            {isReturn ? 'Return' : 'Receipt'} Photo <Text style={styles.required}>*</Text>
          </Text>
          <TouchableOpacity style={styles.captureBox} onPress={capturePhoto}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.preview} />
            ) : (
              <Ionicons name="camera-outline" size={26} color="#9ca3af" />
            )}
            <Text style={styles.captureText}>{photoUri ? '✓ Photo Captured' : 'Capture Photo'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.formCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Items</Text>
            <TouchableOpacity style={styles.addItemBtn} onPress={() => setShowItemPicker(true)}>
              <Ionicons name="add" size={16} color="#003366" />
              <Text style={styles.addItemBtnText}>Add Item</Text>
            </TouchableOpacity>
          </View>

          {lineItems.length === 0 && (
            <Text style={styles.emptyText}>Select a work order or add an item to begin.</Text>
          )}

          {lineItems.map((line) => {
            const item = getItem(line.itemId);
            const totals = lineTotals.find((t) => t.id === line.id);
            return (
              <View key={line.id} style={styles.lineCard}>
                <View style={styles.lineHeaderRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lineItemName}>{item?.name || line.itemId}</Text>
                    <Text style={styles.lineItemCategory}>{getCategoryName(line.category)}</Text>
                  </View>
                  <TouchableOpacity onPress={() => removeLine(line.id)}>
                    <Ionicons name="trash-outline" size={18} color="#dc2626" />
                  </TouchableOpacity>
                </View>

                <View style={styles.row2}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Qty ({item?.unit || 'Nos'})</Text>
                    <TextInput
                      style={styles.input}
                      value={line.qty}
                      onChangeText={(v) => updateLine(line.id, { qty: v })}
                      keyboardType="numeric"
                      placeholder="0"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Rate / Day</Text>
                    <TextInput
                      style={styles.input}
                      value={line.ratePerDay}
                      onChangeText={(v) => updateLine(line.id, { ratePerDay: v })}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.miniLabel}>Duration (days)</Text>
                    <TextInput
                      style={styles.input}
                      value={line.durationDays}
                      onChangeText={(v) => updateLine(line.id, { durationDays: v })}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                {isReturn && (
                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Missing/Damaged Qty</Text>
                      <TextInput
                        style={styles.input}
                        value={line.missingQty}
                        onChangeText={(v) => updateLine(line.id, { missingQty: v })}
                        keyboardType="numeric"
                        placeholder="0"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Replacement Cost/Unit</Text>
                      <Text style={styles.readOnlyValue}>₹{item?.missingReplacementCost ?? 0}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Penalty</Text>
                      <Text style={styles.readOnlyValue}>₹{(totals?.penalty ?? 0).toFixed(2)}</Text>
                    </View>
                  </View>
                )}

                <View style={styles.lineAmountRow}>
                  <Text style={styles.lineAmountLabel}>Line Amount</Text>
                  <Text style={styles.lineAmountValue}>₹{(totals?.amount ?? 0).toFixed(2)}</Text>
                </View>
              </View>
            );
          })}

          {lineItems.length > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>₹{grandTotal.toFixed(2)}</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>{isReturn ? 'Save Material Return' : 'Save Material Receipt'}</Text>
        </TouchableOpacity>
      </View>

      <WorkOrderPickerModal visible={showWOPicker} onClose={() => setShowWOPicker(false)} onSelect={handleSelectWO} />
      <RentalItemPickerModal visible={showItemPicker} onClose={() => setShowItemPicker(false)} onSelect={addItemRow} />
      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        selectedDate={docDate}
        onSelect={(d) => {
          setDocDate(d);
          setShowDatePicker(false);
        }}
        title="Select Date"
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

function WorkOrderPickerModal({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (wo: RentalWorkOrder) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.pickerOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.pickerContent}>
          <Text style={styles.pickerTitle}>Select Work Order</Text>
          <ScrollView style={{ maxHeight: 380 }}>
            {SAMPLE_RENTAL_WORK_ORDERS.map((wo) => (
              <TouchableOpacity key={wo.id} style={styles.pickerRow} onPress={() => onSelect(wo)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerRowTitle}>{wo.woNumber}</Text>
                  <Text style={styles.pickerRowSub}>{wo.project} · {wo.party}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.pickerCancel} onPress={onClose}>
            <Text style={styles.pickerCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

function RentalItemPickerModal({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (item: RentalItem) => void;
}) {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const filtered = activeCategory === 'all' ? RENTAL_ITEMS : RENTAL_ITEMS.filter((i) => i.category === activeCategory);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.pickerOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.pickerContent}>
          <Text style={styles.pickerTitle}>Select Item</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
            <TouchableOpacity
              style={[styles.chip, activeCategory === 'all' && styles.chipActive]}
              onPress={() => setActiveCategory('all')}
            >
              <Text style={[styles.chipText, activeCategory === 'all' && styles.chipTextActive]}>All</Text>
            </TouchableOpacity>
            {RENTAL_CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, activeCategory === c.id && styles.chipActive]}
                onPress={() => setActiveCategory(c.id)}
              >
                <Text style={[styles.chipText, activeCategory === c.id && styles.chipTextActive]}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <ScrollView style={{ maxHeight: 320 }}>
            {filtered.map((item) => (
              <TouchableOpacity key={item.id} style={styles.pickerRow} onPress={() => onSelect(item)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerRowTitle}>{item.name}</Text>
                  <Text style={styles.pickerRowSub}>
                    {getCategoryName(item.category)} · ₹{item.ratePerDay}/day
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.pickerCancel} onPress={onClose}>
            <Text style={styles.pickerCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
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

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
  },
  iconWrap: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardDesc: { fontSize: 12, color: '#6b7280', marginTop: 3, lineHeight: 17 },

  formCard: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#003366' },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 13, color: '#374151', fontWeight: '500' },
  miniLabel: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
  required: { color: '#dc2626' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#fff',
  },
  selectInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 11,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  inputText: { fontSize: 14, color: '#111827' },
  placeholder: { fontSize: 14, color: '#9ca3af' },
  readOnlyValue: { fontSize: 14, fontWeight: '600', color: '#111827', paddingVertical: 9 },

  row2: { flexDirection: 'row', gap: 10 },

  woInfoBox: { backgroundColor: '#eff6ff', borderRadius: 8, padding: 10, gap: 2 },
  woInfoText: { fontSize: 12, color: '#1e40af' },

  captureBox: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 14,
    gap: 6,
    backgroundColor: '#f9fafb',
  },
  captureText: { fontSize: 13, color: '#6b7280' },
  preview: { width: 120, height: 80, borderRadius: 8 },

  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addItemBtnText: { fontSize: 12, fontWeight: '700', color: '#003366' },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginVertical: 12 },

  lineCard: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  lineHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  lineItemName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  lineItemCategory: { fontSize: 11, color: '#6b7280', marginTop: 1 },
  lineAmountRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 4, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  lineAmountLabel: { fontSize: 12, color: '#6b7280' },
  lineAmountValue: { fontSize: 13, fontWeight: '700', color: '#003366' },

  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  totalLabel: { fontSize: 14, fontWeight: '700', color: '#111827' },
  totalValue: { fontSize: 16, fontWeight: '800', color: '#003366' },

  bottomBar: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
    padding: 12,
  },
  saveBtn: {
    backgroundColor: '#003366',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  pickerContent: { width: '90%', maxWidth: 440, backgroundColor: '#fff', borderRadius: 14, padding: 16 },
  pickerTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10 },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  pickerRowTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  pickerRowSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  pickerCancel: { marginTop: 12, alignItems: 'center', paddingVertical: 10 },
  pickerCancelText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },

  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#003366', borderColor: '#003366' },
  chipText: { fontSize: 12, color: '#4b5563' },
  chipTextActive: { color: '#fff' },
});
