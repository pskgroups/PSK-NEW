import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { RENTAL_CATEGORIES, RENTAL_ITEMS, RENTAL_PARTY_NAMES, RentalItem } from '@/constants/rentalData';

/**
 * Rental Work Order — the rental contract: header (party, project, site address,
 * contact, rent duration) plus line items (item, category, approx qty, rate/day,
 * missing/replacement cost) with CGST 9% and SGST 9% totals.
 */

const GST_RATE = 0.09;

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const toDisplayDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

const getCategoryName = (categoryId: string) => RENTAL_CATEGORIES.find((c) => c.id === categoryId)?.name || categoryId;

interface WOLineItem {
  id: string;
  itemId: string;
  category: string;
  approxQty: string;
  ratePerDay: string;
  missingReplacementCost: string;
}

export default function RentalWorkOrder() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();

  const [woNumber, setWoNumber] = useState(`RWO-${Date.now().toString().slice(-6)}`);
  const [date, setDate] = useState(todayStr());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [party, setParty] = useState('');
  const [showPartyPicker, setShowPartyPicker] = useState(false);
  const [project, setProject] = useState('');
  const [siteAddress, setSiteAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [rentDurationDays, setRentDurationDays] = useState('');

  const [lineItems, setLineItems] = useState<WOLineItem[]>([]);
  const [showItemPicker, setShowItemPicker] = useState(false);

  const addItemRow = (item: RentalItem) => {
    setLineItems((prev) => [
      ...prev,
      {
        id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        itemId: item.id,
        category: item.category,
        approxQty: '',
        ratePerDay: String(item.ratePerDay),
        missingReplacementCost: String(item.missingReplacementCost),
      },
    ]);
    setShowItemPicker(false);
  };

  const updateLine = (id: string, patch: Partial<WOLineItem>) => {
    setLineItems((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const removeLine = (id: string) => {
    setLineItems((prev) => prev.filter((l) => l.id !== id));
  };

  const getItem = (itemId: string) => RENTAL_ITEMS.find((i) => i.id === itemId);

  const subtotal = useMemo(
    () =>
      lineItems.reduce((sum, l) => sum + (parseFloat(l.approxQty) || 0) * (parseFloat(l.ratePerDay) || 0), 0),
    [lineItems]
  );
  const cgst = subtotal * GST_RATE;
  const sgst = subtotal * GST_RATE;
  const grandTotal = subtotal + cgst + sgst;

  const handleCreate = () => {
    if (!party.trim()) return showToast('Please select the party', 'error');
    if (!project.trim()) return showToast('Please enter the project/site', 'error');
    if (!siteAddress.trim()) return showToast('Please enter the site address', 'error');
    if (!contactPerson.trim()) return showToast('Please enter the contact person', 'error');
    if (!contactNumber.trim()) return showToast('Please enter the contact number', 'error');
    if (!rentDurationDays.trim() || (parseFloat(rentDurationDays) || 0) <= 0) {
      return showToast('Please enter the rent duration in days', 'error');
    }
    if (lineItems.length === 0) return showToast('Add at least one item', 'error');
    const hasValidQty = lineItems.some((l) => (parseFloat(l.approxQty) || 0) > 0);
    if (!hasValidQty) return showToast('Enter approx quantity for at least one item', 'error');

    showToast(`Work Order ${woNumber} created — total ₹${grandTotal.toFixed(2)}`, 'success');
    router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={styles.screen}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Rental Work Order</Text>
            <Text style={styles.headerSub}>Create a rental contract</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>Header</Text>

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>WO Number</Text>
                <TextInput style={styles.input} value={woNumber} onChangeText={setWoNumber} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Date</Text>
                <TouchableOpacity style={styles.selectInput} onPress={() => setShowDatePicker(true)}>
                  <Text style={styles.inputText}>{toDisplayDate(date)}</Text>
                  <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.label}>
              Party <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity style={styles.selectInput} onPress={() => setShowPartyPicker(true)}>
              <Text style={party ? styles.inputText : styles.placeholder}>{party || 'Select rental party'}</Text>
              <Ionicons name="chevron-down" size={18} color="#6b7280" />
            </TouchableOpacity>

            <Text style={styles.label}>
              Project <Text style={styles.required}>*</Text>
            </Text>
            <TextInput style={styles.input} value={project} onChangeText={setProject} placeholder="e.g. Skyline Residency - Tower B" />

            <Text style={styles.label}>
              Site Address <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={siteAddress}
              onChangeText={setSiteAddress}
              placeholder="Full site address"
              multiline
              numberOfLines={2}
            />

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>
                  Contact Person <Text style={styles.required}>*</Text>
                </Text>
                <TextInput style={styles.input} value={contactPerson} onChangeText={setContactPerson} placeholder="Name" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>
                  Contact Number <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={contactNumber}
                  onChangeText={setContactNumber}
                  placeholder="10-digit mobile"
                  keyboardType="number-pad"
                  maxLength={10}
                />
              </View>
            </View>

            <Text style={styles.label}>
              Rent Duration (Days) <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              style={styles.input}
              value={rentDurationDays}
              onChangeText={setRentDurationDays}
              placeholder="e.g. 90"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.formCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Line Items</Text>
              <TouchableOpacity style={styles.addItemBtn} onPress={() => setShowItemPicker(true)}>
                <Ionicons name="add" size={16} color="#003366" />
                <Text style={styles.addItemBtnText}>Add Item</Text>
              </TouchableOpacity>
            </View>

            {lineItems.length === 0 && <Text style={styles.emptyText}>No items added yet.</Text>}

            {lineItems.map((line) => {
              const item = getItem(line.itemId);
              const lineAmount = (parseFloat(line.approxQty) || 0) * (parseFloat(line.ratePerDay) || 0);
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
                      <Text style={styles.miniLabel}>Approx Qty ({item?.unit || 'Nos'})</Text>
                      <TextInput
                        style={styles.input}
                        value={line.approxQty}
                        onChangeText={(v) => updateLine(line.id, { approxQty: v })}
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
                      <Text style={styles.miniLabel}>Missing/Replace Cost</Text>
                      <TextInput
                        style={styles.input}
                        value={line.missingReplacementCost}
                        onChangeText={(v) => updateLine(line.id, { missingReplacementCost: v })}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <View style={styles.lineAmountRow}>
                    <Text style={styles.lineAmountLabel}>Line Amount (Qty × Rate/day)</Text>
                    <Text style={styles.lineAmountValue}>₹{lineAmount.toFixed(2)}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          {lineItems.length > 0 && (
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>Totals</Text>
              <View style={styles.totalsLine}>
                <Text style={styles.totalsLabel}>Subtotal</Text>
                <Text style={styles.totalsValue}>₹{subtotal.toFixed(2)}</Text>
              </View>
              <View style={styles.totalsLine}>
                <Text style={styles.totalsLabel}>CGST @ 9%</Text>
                <Text style={styles.totalsValue}>₹{cgst.toFixed(2)}</Text>
              </View>
              <View style={styles.totalsLine}>
                <Text style={styles.totalsLabel}>SGST @ 9%</Text>
                <Text style={styles.totalsValue}>₹{sgst.toFixed(2)}</Text>
              </View>
              <View style={[styles.totalsLine, styles.grandTotalLine]}>
                <Text style={styles.grandTotalLabel}>Grand Total</Text>
                <Text style={styles.grandTotalValue}>₹{grandTotal.toFixed(2)}</Text>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleCreate}>
            <Text style={styles.saveBtnText}>Create Work Order</Text>
          </TouchableOpacity>
        </View>

        <PartyPickerModal
          visible={showPartyPicker}
          onClose={() => setShowPartyPicker(false)}
          onSelect={(p) => {
            setParty(p);
            setShowPartyPicker(false);
          }}
        />
        <RentalItemPickerModal visible={showItemPicker} onClose={() => setShowItemPicker(false)} onSelect={addItemRow} />
        <DatePickerModal
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          selectedDate={date}
          onSelect={(d) => {
            setDate(d);
            setShowDatePicker(false);
          }}
          title="Select Date"
        />

        <ToastContainer toasts={toasts} onRemove={removeToast} />
      </View>
    </KeyboardAvoidingView>
  );
}

function PartyPickerModal({
  visible,
  onClose,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  onSelect: (party: string) => void;
}) {
  const [manualEntry, setManualEntry] = useState(false);
  const [manualValue, setManualValue] = useState('');

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.pickerOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.pickerContent}>
          <Text style={styles.pickerTitle}>Select Party</Text>
          <ScrollView style={{ maxHeight: 300 }}>
            {RENTAL_PARTY_NAMES.map((p) => (
              <TouchableOpacity key={p} style={styles.pickerRow} onPress={() => onSelect(p)}>
                <Text style={styles.pickerRowTitle}>{p}</Text>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>
            ))}
          </ScrollView>

          {manualEntry ? (
            <View style={{ marginTop: 10, gap: 8 }}>
              <TextInput
                style={styles.input}
                value={manualValue}
                onChangeText={setManualValue}
                placeholder="Enter party name"
              />
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={() => {
                  if (manualValue.trim()) onSelect(manualValue.trim());
                }}
              >
                <Text style={styles.saveBtnText}>Use This Party</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity style={styles.manualEntryBtn} onPress={() => setManualEntry(true)}>
              <Ionicons name="create-outline" size={16} color="#003366" />
              <Text style={styles.manualEntryText}>Enter party manually</Text>
            </TouchableOpacity>
          )}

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
  textArea: { minHeight: 60, textAlignVertical: 'top' },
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

  row2: { flexDirection: 'row', gap: 10 },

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

  lineCard: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, gap: 8 },
  lineHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  lineItemName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  lineItemCategory: { fontSize: 11, color: '#6b7280', marginTop: 1 },
  lineAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  lineAmountLabel: { fontSize: 12, color: '#6b7280' },
  lineAmountValue: { fontSize: 13, fontWeight: '700', color: '#003366' },

  totalsLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  totalsLabel: { fontSize: 13, color: '#6b7280' },
  totalsValue: { fontSize: 13, color: '#111827', fontWeight: '600' },
  grandTotalLine: { marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  grandTotalLabel: { fontSize: 15, fontWeight: '700', color: '#111827' },
  grandTotalValue: { fontSize: 17, fontWeight: '800', color: '#003366' },

  bottomBar: { borderTopWidth: 1, borderTopColor: '#e5e7eb', backgroundColor: '#fff', padding: 12 },
  saveBtn: { backgroundColor: '#003366', borderRadius: 12, height: 48, alignItems: 'center', justifyContent: 'center' },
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

  manualEntryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 10, paddingVertical: 8 },
  manualEntryText: { fontSize: 13, fontWeight: '600', color: '#003366' },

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
