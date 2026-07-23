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
import { ToastContainer, useToast, ToastType } from '@/components/ui/toast';
import { MACHINERY_MASTER, MachineMaster, MachineLogEntry } from '@/constants/machineryMaster';

/**
 * Machine In / Out — tracks machinery arriving at / leaving the site.
 * IN captures work order, e-way bill, delivery challan, vehicle photo and start meter reading.
 * OUT captures end meter reading, exit photo and computes usage (end - start).
 * Movement history is kept in local state only — there is no backend for this yet.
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

const SEED_LOGS: MachineLogEntry[] = [
  {
    id: 'seed1',
    machineId: 'M001',
    machineName: 'Excavator - JCB 3DX',
    machineCode: 'EXC-001',
    direction: 'IN',
    date: '2026-07-10',
    createdAt: '2026-07-10T09:00:00',
    workOrderNo: 'WO-2201',
    ewayBillNo: 'EWB741230981234',
    deliveryChallanNo: 'DC-5521',
    startReading: '1820',
  },
  {
    id: 'seed2',
    machineId: 'M005',
    machineName: 'Transit Mixer - 6 CuM',
    machineCode: 'TMX-001',
    direction: 'IN',
    date: '2026-07-12',
    createdAt: '2026-07-12T11:30:00',
    workOrderNo: 'WO-2204',
    ewayBillNo: 'EWB981234567812',
    deliveryChallanNo: 'DC-5540',
    startReading: '4520',
  },
  {
    id: 'seed3',
    machineId: 'M009',
    machineName: 'Mobile Crane - ACE 14XW',
    machineCode: 'MCR-001',
    direction: 'IN',
    date: '2026-07-15',
    createdAt: '2026-07-15T08:15:00',
    workOrderNo: 'WO-2210',
    deliveryChallanNo: 'DC-5560',
    startReading: '910',
  },
];

export default function MachineInOut() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const [logs, setLogs] = useState<MachineLogEntry[]>(SEED_LOGS);
  const [showInForm, setShowInForm] = useState(false);
  const [showOutForm, setShowOutForm] = useState(false);

  const latestByMachine = useMemo(() => {
    const map = new Map<string, MachineLogEntry>();
    logs.forEach((log) => {
      const existing = map.get(log.machineId);
      if (!existing || log.createdAt > existing.createdAt) map.set(log.machineId, log);
    });
    return map;
  }, [logs]);

  const onSiteMachines = useMemo(
    () => MACHINERY_MASTER.filter((m) => latestByMachine.get(m.id)?.direction === 'IN'),
    [latestByMachine]
  );
  const offSiteMachines = useMemo(
    () => MACHINERY_MASTER.filter((m) => latestByMachine.get(m.id)?.direction !== 'IN'),
    [latestByMachine]
  );

  const handleSubmitLog = (entry: MachineLogEntry) => {
    setLogs((prev) => [...prev, entry]);
    if (entry.direction === 'IN') {
      showToast(`${entry.machineName} marked IN`, 'success');
      setShowInForm(false);
    } else {
      showToast(`${entry.machineName} marked OUT — usage ${entry.usage}`, 'success');
      setShowOutForm(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Machine In / Out</Text>
          <Text style={styles.headerSub}>Track machinery movement at site</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity style={[styles.actionBtn, styles.inBtn]} onPress={() => setShowInForm(true)}>
          <Ionicons name="log-in-outline" size={20} color="#fff" />
          <Text style={styles.actionBtnText}>Machine In</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.outBtn]} onPress={() => setShowOutForm(true)}>
          <Ionicons name="log-out-outline" size={20} color="#fff" />
          <Text style={styles.actionBtnText}>Machine Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 10, paddingBottom: 30 }}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>On-Site Machines</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{onSiteMachines.length}</Text>
          </View>
        </View>

        {onSiteMachines.length === 0 && (
          <Text style={styles.emptyText}>No machines currently on site.</Text>
        )}

        {onSiteMachines.map((m) => {
          const log = latestByMachine.get(m.id)!;
          return (
            <View key={m.id} style={styles.machineCard}>
              <View style={styles.machineIconWrap}>
                <Ionicons name="construct-outline" size={22} color="#7c3aed" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.machineName}>{m.name}</Text>
                <Text style={styles.machineMeta}>{m.code} · {m.category}</Text>
                <View style={styles.machineDetailRow}>
                  <Text style={styles.machineDetailLabel}>Work Order</Text>
                  <Text style={styles.machineDetailValue}>{log.workOrderNo || '-'}</Text>
                </View>
                <View style={styles.machineDetailRow}>
                  <Text style={styles.machineDetailLabel}>In Since</Text>
                  <Text style={styles.machineDetailValue}>{toDisplayDate(log.date)}</Text>
                </View>
                <View style={styles.machineDetailRow}>
                  <Text style={styles.machineDetailLabel}>Start Reading</Text>
                  <Text style={styles.machineDetailValue}>{log.startReading || '-'}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <MachineFormModal
        visible={showInForm}
        direction="IN"
        machines={offSiteMachines}
        onClose={() => setShowInForm(false)}
        onSubmit={handleSubmitLog}
        showToast={showToast}
      />
      <MachineFormModal
        visible={showOutForm}
        direction="OUT"
        machines={onSiteMachines}
        machineStartReadings={latestByMachine}
        onClose={() => setShowOutForm(false)}
        onSubmit={handleSubmitLog}
        showToast={showToast}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

interface MachineFormModalProps {
  visible: boolean;
  direction: 'IN' | 'OUT';
  machines: MachineMaster[];
  machineStartReadings?: Map<string, MachineLogEntry>;
  onClose: () => void;
  onSubmit: (entry: MachineLogEntry) => void;
  showToast: (message: string, type?: ToastType) => void;
}

function MachineFormModal({
  visible,
  direction,
  machines,
  machineStartReadings,
  onClose,
  onSubmit,
  showToast,
}: MachineFormModalProps) {
  const insets = useSafeAreaInsets();
  const [selectedMachine, setSelectedMachine] = useState<MachineMaster | null>(null);
  const [showMachinePicker, setShowMachinePicker] = useState(false);
  const [date, setDate] = useState(todayStr());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Machine IN fields
  const [workOrderNo, setWorkOrderNo] = useState('');
  const [ewayBillNo, setEwayBillNo] = useState('');
  const [deliveryChallanNo, setDeliveryChallanNo] = useState('');
  const [vehiclePhotoUri, setVehiclePhotoUri] = useState<string | null>(null);
  const [startReading, setStartReading] = useState('');

  // Machine OUT fields
  const [endReading, setEndReading] = useState('');
  const [exitPhotoUri, setExitPhotoUri] = useState<string | null>(null);

  const resetAndClose = () => {
    setSelectedMachine(null);
    setDate(todayStr());
    setWorkOrderNo('');
    setEwayBillNo('');
    setDeliveryChallanNo('');
    setVehiclePhotoUri(null);
    setStartReading('');
    setEndReading('');
    setExitPhotoUri(null);
    onClose();
  };

  const capturePhoto = async (setter: (uri: string) => void) => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast('Camera permission is needed to capture the photo', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled && result.assets?.length) {
      setter(result.assets[0].uri);
    }
  };

  const startReadingForOut = selectedMachine
    ? machineStartReadings?.get(selectedMachine.id)?.startReading
    : undefined;

  const usage = useMemo(() => {
    if (direction !== 'OUT') return null;
    const start = parseFloat(startReadingForOut || '');
    const end = parseFloat(endReading);
    if (isNaN(start) || isNaN(end)) return null;
    return (end - start).toFixed(1);
  }, [direction, startReadingForOut, endReading]);

  const handleSave = () => {
    if (!selectedMachine) return showToast('Please select a machine', 'error');

    if (direction === 'IN') {
      if (!workOrderNo.trim()) return showToast('Please enter the work order number', 'error');
      if (!startReading.trim()) return showToast('Please enter the start meter reading', 'error');
      if (!vehiclePhotoUri) return showToast('Please capture the vehicle photo', 'error');

      onSubmit({
        id: `log_${Date.now()}`,
        machineId: selectedMachine.id,
        machineName: selectedMachine.name,
        machineCode: selectedMachine.code,
        direction: 'IN',
        date,
        createdAt: new Date().toISOString(),
        workOrderNo: workOrderNo.trim(),
        ewayBillNo: ewayBillNo.trim() || undefined,
        deliveryChallanNo: deliveryChallanNo.trim() || undefined,
        vehiclePhotoUri,
        startReading: startReading.trim(),
      });
    } else {
      if (!endReading.trim()) return showToast('Please enter the end meter reading', 'error');
      if (!exitPhotoUri) return showToast('Please capture the exit photo', 'error');
      if (usage === null) return showToast('Could not compute usage — check the start reading', 'error');
      if (parseFloat(usage) < 0) return showToast('End reading cannot be less than the start reading', 'error');

      onSubmit({
        id: `log_${Date.now()}`,
        machineId: selectedMachine.id,
        machineName: selectedMachine.name,
        machineCode: selectedMachine.code,
        direction: 'OUT',
        date,
        createdAt: new Date().toISOString(),
        endReading: endReading.trim(),
        exitPhotoUri,
        usage,
      });
    }
    resetAndClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={resetAndClose}>
      <View style={styles.screen}>
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity onPress={resetAndClose} style={styles.iconBtn}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>{direction === 'IN' ? 'Machine In' : 'Machine Out'}</Text>
            <Text style={styles.headerSub}>
              {direction === 'IN' ? 'Machinery arriving at site' : 'Machinery leaving site'}
            </Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <View style={styles.card}>
            <Text style={styles.label}>
              Machine <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity style={styles.selectInput} onPress={() => setShowMachinePicker(true)}>
              <Text style={selectedMachine ? styles.inputText : styles.placeholder}>
                {selectedMachine
                  ? `${selectedMachine.name} (${selectedMachine.code})`
                  : direction === 'OUT'
                    ? 'Select an on-site machine'
                    : 'Select a machine'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#6b7280" />
            </TouchableOpacity>

            <Text style={styles.label}>Date</Text>
            <TouchableOpacity style={styles.selectInput} onPress={() => setShowDatePicker(true)}>
              <Text style={styles.inputText}>{toDisplayDate(date)}</Text>
              <Ionicons name="calendar-outline" size={18} color="#6b7280" />
            </TouchableOpacity>

            {direction === 'IN' ? (
              <>
                <Text style={styles.label}>
                  Work Order No <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={workOrderNo}
                  onChangeText={setWorkOrderNo}
                  placeholder="e.g. WO-2231"
                />

                <Text style={styles.label}>E-way Bill No</Text>
                <TextInput
                  style={styles.input}
                  value={ewayBillNo}
                  onChangeText={setEwayBillNo}
                  placeholder="Optional"
                  keyboardType="number-pad"
                />

                <Text style={styles.label}>Delivery Challan No</Text>
                <TextInput
                  style={styles.input}
                  value={deliveryChallanNo}
                  onChangeText={setDeliveryChallanNo}
                  placeholder="Optional"
                />

                <Text style={styles.label}>
                  Start Meter Reading <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={startReading}
                  onChangeText={setStartReading}
                  placeholder="e.g. 1820"
                  keyboardType="numeric"
                />

                <Text style={styles.label}>
                  Vehicle Photo <Text style={styles.required}>*</Text>
                </Text>
                <TouchableOpacity style={styles.captureBox} onPress={() => capturePhoto(setVehiclePhotoUri)}>
                  {vehiclePhotoUri ? (
                    <Image source={{ uri: vehiclePhotoUri }} style={styles.preview} />
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={styles.captureText}>
                    {vehiclePhotoUri ? '✓ Vehicle Photo Captured' : 'Capture Vehicle Photo'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <View style={styles.readOnlyRow}>
                  <Text style={styles.machineDetailLabel}>Start Reading</Text>
                  <Text style={styles.machineDetailValue}>{startReadingForOut || '-'}</Text>
                </View>

                <Text style={styles.label}>
                  End Meter Reading <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={styles.input}
                  value={endReading}
                  onChangeText={setEndReading}
                  placeholder="e.g. 1865"
                  keyboardType="numeric"
                />

                {usage !== null && (
                  <View style={styles.usageBox}>
                    <Ionicons name="speedometer-outline" size={18} color="#15803d" />
                    <Text style={styles.usageText}>Usage: {usage}</Text>
                  </View>
                )}

                <Text style={styles.label}>
                  Exit Photo <Text style={styles.required}>*</Text>
                </Text>
                <TouchableOpacity style={styles.captureBox} onPress={() => capturePhoto(setExitPhotoUri)}>
                  {exitPhotoUri ? (
                    <Image source={{ uri: exitPhotoUri }} style={styles.preview} />
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={styles.captureText}>
                    {exitPhotoUri ? '✓ Exit Photo Captured' : 'Capture Exit Photo'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>

        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <Text style={styles.saveBtnText}>{direction === 'IN' ? 'Save Machine In' : 'Save Machine Out'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <MachinePickerModal
        visible={showMachinePicker}
        machines={machines}
        onClose={() => setShowMachinePicker(false)}
        onSelect={(m) => {
          setSelectedMachine(m);
          setShowMachinePicker(false);
        }}
      />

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
    </Modal>
  );
}

function MachinePickerModal({
  visible,
  machines,
  onClose,
  onSelect,
}: {
  visible: boolean;
  machines: MachineMaster[];
  onClose: () => void;
  onSelect: (m: MachineMaster) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.pickerOverlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.pickerContent}>
          <Text style={styles.pickerTitle}>Select Machine</Text>
          <ScrollView style={{ maxHeight: 380 }}>
            {machines.length === 0 && <Text style={styles.emptyText}>No machines available</Text>}
            {machines.map((m) => (
              <TouchableOpacity key={m.id} style={styles.pickerRow} onPress={() => onSelect(m)}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerRowTitle}>{m.name}</Text>
                  <Text style={styles.pickerRowSub}>{m.code} · {m.category}</Text>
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

  actionsRow: { flexDirection: 'row', gap: 10, padding: 16, paddingBottom: 6 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 13,
  },
  inBtn: { backgroundColor: '#15803d' },
  outBtn: { backgroundColor: '#b45309' },
  actionBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#111827' },
  countBadge: { backgroundColor: '#003366', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  countBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginTop: 20 },

  machineCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
  },
  machineIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#f5f3ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  machineName: { fontSize: 14, fontWeight: '700', color: '#111827' },
  machineMeta: { fontSize: 12, color: '#6b7280', marginTop: 1, marginBottom: 6 },
  machineDetailRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  machineDetailLabel: { fontSize: 12, color: '#6b7280' },
  machineDetailValue: { fontSize: 12, color: '#111827', fontWeight: '600' },

  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', gap: 10 },
  label: { fontSize: 13, color: '#374151', fontWeight: '500' },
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

  readOnlyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },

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

  usageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 10,
    padding: 10,
  },
  usageText: { fontSize: 14, fontWeight: '700', color: '#15803d' },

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
  pickerContent: { width: '88%', maxWidth: 420, backgroundColor: '#fff', borderRadius: 14, padding: 16 },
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
});
