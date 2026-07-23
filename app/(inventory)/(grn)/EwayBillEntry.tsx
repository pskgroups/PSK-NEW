import { useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { DateTimePickerModal } from '@/components/ui/date-time-picker-modal';
import { useToast, ToastContainer } from '@/components/ui/toast';
import { selectByKey } from '@/services/sqlitedb/db';

/**
 * E-way Bill entry — FIRST screen of GRN creation.
 *
 * Opens a QR scanner for the e-way bill QR code. The QR gives:
 *   1. GST number (of the generator / supplier)
 *   2. E-way bill number
 *   3. E-way bill created date & time (kept together in ONE field)
 * All three fields are auto-filled from the scan and stay EDITABLE.
 * The GST number finds the vendor locally (PARTYMAST.GSTNO), so the next
 * screen (PO selection) does not need to ask for the party name.
 */

interface VendorMatch {
  partymastid: string;
  partyid: string;
  gstno?: string;
}

/** GSTIN: 2-digit state + 5 letters + 4 digits + 1 letter + 1 alnum + 'Z' + 1 alnum */
const GSTIN_REGEX = /\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b/;
/** E-way bill numbers are 12 digits */
const EWB_NO_REGEX = /\b\d{12}\b/;
/** dd-mm-yyyy or dd/mm/yyyy with optional time (24h or AM/PM) — e.g. "28-07-2025 11:54" */
const EWB_DATE_REGEX =
  /\b(\d{2}[-/]\d{2}[-/]\d{4})(?:[ ,T]+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?))?\b/i;
/** dd-MMM-yy(yy) with optional time — e.g. "19-Jul-25 9:37 AM" (seen on printed e-way bills) */
const EWB_DATE_MMM_REGEX =
  /\b(\d{1,2}-[A-Za-z]{3}-\d{2,4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?))?\b/i;
/** Java-style date — e.g. "Sun Jul 27 17:20:00 IST 2025" (seen on EWB-01 prints) */
const EWB_DATE_JAVA_REGEX =
  /\b(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s+([A-Za-z]{3})\s+(\d{1,2})\s+(\d{1,2}:\d{2})(?::\d{2})?\s+\w{2,4}\s+(\d{4})\b/;

export interface EwayQrData {
  gstNumber: string;
  ewayBillNumber: string;
  ewayBillDate: string;
}

/** Parse the raw QR payload from an e-way bill (JSON or plain-text formats). */
export function parseEwayQr(raw: string): EwayQrData {
  const result: EwayQrData = { gstNumber: '', ewayBillNumber: '', ewayBillDate: '' };
  if (!raw) return result;

  // 1) JSON payloads: { "ewbNo": ..., "ewbDate": ..., "genGstin"/"userGstin": ... }
  try {
    const obj = JSON.parse(raw);
    if (obj && typeof obj === 'object') {
      for (const [key, value] of Object.entries(obj)) {
        const k = key.toLowerCase();
        const v = String(value ?? '');
        if (!result.ewayBillNumber && k.includes('ewb') && k.includes('no')) result.ewayBillNumber = v;
        if (!result.gstNumber && k.includes('gstin')) result.gstNumber = v;
        if (!result.ewayBillDate && k.includes('date')) result.ewayBillDate = v;
      }
    }
  } catch {
    // not JSON — fall through to text parsing
  }

  // 2) Plain-text payloads (key:value lines or a single delimited string)
  const text = raw.toUpperCase();
  if (!result.gstNumber) {
    const m = text.match(GSTIN_REGEX);
    if (m) result.gstNumber = m[0];
  }
  if (!result.ewayBillNumber) {
    // Prefer a 12-digit number that is not part of the GSTIN
    const withoutGst = result.gstNumber ? text.split(result.gstNumber).join(' ') : text;
    const m = withoutGst.match(EWB_NO_REGEX);
    if (m) result.ewayBillNumber = m[0];
  }
  if (!result.ewayBillDate) {
    const m = raw.match(EWB_DATE_REGEX);
    if (m) result.ewayBillDate = m[2] ? `${m[1]} ${m[2]}` : m[1];
  }
  if (!result.ewayBillDate) {
    const m = raw.match(EWB_DATE_MMM_REGEX);
    if (m) result.ewayBillDate = m[2] ? `${m[1]} ${m[2]}` : m[1];
  }
  if (!result.ewayBillDate) {
    const m = raw.match(EWB_DATE_JAVA_REGEX);
    if (m) result.ewayBillDate = `${m[2]}-${m[1]}-${m[4]} ${m[3]}`;
  }
  return result;
}

export default function EwayBillEntry() {
  const params = useLocalSearchParams<{
    receiptMode?: string;
    // Vehicle-reached-at-site GRN flow: vehicle details passed through to PO-Selection/CreateGRN
    id?: string;
    registrationNumber?: string;
    vehicleType?: string;
    vehicleStatus?: string;
    ownerName?: string;
    ownerPhone?: string;
    registrationDate?: string;
    vehicleCategory?: string;
    permanentAddress?: string;
    fromNewVehicle?: string;
  }>();
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const [permission, requestPermission] = useCameraPermissions();

  // Scanner starts OPEN — this screen's first job is to scan the e-way bill QR.
  const [showScanner, setShowScanner] = useState(true);
  const [scanned, setScanned] = useState(false);

  // E-way bill fields (auto-filled from QR, editable)
  const [gstNumber, setGstNumber] = useState('');
  const [ewayBillNumber, setEwayBillNumber] = useState('');
  const [ewayBillDate, setEwayBillDate] = useState(''); // date & time together
  const [showEwayDateTimePicker, setShowEwayDateTimePicker] = useState(false);
  const [ewayBillValidity, setEwayBillValidity] = useState('');
  const [showEwayValidityPicker, setShowEwayValidityPicker] = useState(false);
  const [ewaybillPhotoUri, setEwaybillPhotoUri] = useState<string | null>(null);
  const [ewaybillPhotoName, setEwaybillPhotoName] = useState('');

  // Delivery challan fields
  const [deliveryBillNumber, setDeliveryBillNumber] = useState('');
  const [deliveryBillDate, setDeliveryBillDate] = useState('');
  const [showChallanDatePicker, setShowChallanDatePicker] = useState(false);
  const [deliveryBillPhotoUri, setDeliveryBillPhotoUri] = useState<string | null>(null);
  const [deliveryBillPhotoName, setDeliveryBillPhotoName] = useState('');

  // Vendor found from GST
  const [vendor, setVendor] = useState<VendorMatch | null>(null);
  const [vendorLookupDone, setVendorLookupDone] = useState(false);

  // Vendor picked manually when the GST lookup finds nothing (#6).
  const [manualVendor, setManualVendor] = useState<VendorMatch | null>(null);
  const [showVendorPicker, setShowVendorPicker] = useState(false);
  const [vendorList, setVendorList] = useState<VendorMatch[]>([]);

  // The vendor actually used for the GRN — GST match takes priority, else manual pick.
  const effectiveVendor = vendor ?? manualVendor;

  const lookupVendorByGst = (gst: string) => {
    setVendorLookupDone(false);
    setVendor(null);
    // A fresh GST lookup supersedes any earlier manual choice.
    setManualVendor(null);
    const g = gst.trim();
    if (!g) return;
    try {
      const rows = selectByKey('select_party_by_gstno', [g]) as VendorMatch[];
      setVendor(rows?.[0] ?? null);
      setVendorLookupDone(true);
    } catch (e) {
      console.error('Vendor lookup by GST failed:', e);
      setVendorLookupDone(true);
    }
  };

  const openVendorPicker = () => {
    try {
      const rows = selectByKey('select_grn_vendor_list', []) as VendorMatch[];
      setVendorList(rows ?? []);
    } catch (e) {
      console.error('Vendor list load failed:', e);
      setVendorList([]);
    }
    setShowVendorPicker(true);
  };

  const onQrScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    const parsed = parseEwayQr(data);
    if (!parsed.gstNumber && !parsed.ewayBillNumber) {
      showToast('Could not read e-way bill details from this QR. Try again or enter manually.', 'error');
      setTimeout(() => setScanned(false), 1500);
      return;
    }
    if (parsed.gstNumber) setGstNumber(parsed.gstNumber);
    if (parsed.ewayBillNumber) setEwayBillNumber(parsed.ewayBillNumber);
    if (parsed.ewayBillDate) setEwayBillDate(parsed.ewayBillDate);
    setShowScanner(false);
    showToast('E-way bill QR scanned', 'success');
    if (parsed.gstNumber) lookupVendorByGst(parsed.gstNumber);
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        showToast('Camera permission is needed to scan the QR code', 'error');
        return;
      }
    }
    setScanned(false);
    setShowScanner(true);
  };

  const capturePhoto = async (type: 'eway' | 'challan') => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast('Camera permission is needed to capture the document', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled && result.assets?.length) {
      const asset = result.assets[0];
      const name = asset.fileName || `${type === 'eway' ? 'EwayBill' : 'DeliveryChallan'}_${Date.now()}.jpg`;
      if (type === 'eway') {
        setEwaybillPhotoUri(asset.uri);
        setEwaybillPhotoName(name);
      } else {
        setDeliveryBillPhotoUri(asset.uri);
        setDeliveryBillPhotoName(name);
      }
    }
  };

  const handleNext = () => {
    if (!ewayBillNumber.trim() && !deliveryBillNumber.trim()) {
      return showToast('Scan the e-way bill QR or enter Delivery Challan details', 'error');
    }
    if (!deliveryBillNumber.trim()) return showToast('Please enter Delivery Bill/Challan number', 'error');
    if (!deliveryBillDate.trim()) return showToast('Please select Bill/Challan date', 'error');
    if (!deliveryBillPhotoUri) return showToast('Please capture the Delivery Bill/Challan', 'error');
    // #6 — must have a vendor (matched from GST or picked manually) before PO selection.
    if (!effectiveVendor) {
      return showToast('No vendor found for this GST. Please select the vendor manually to continue.', 'error');
    }

    router.push({
      pathname: '/(inventory)/(vehicles_reached-site)/PO-Selection',
      params: {
        receiptMode: params.receiptMode ?? '',
        // vehicle-reached-at-site context (empty for courier/walk-in)
        id: params.id ?? '',
        registrationNumber: params.registrationNumber ?? '',
        vehicleType: params.vehicleType ?? '',
        vehicleStatus: params.vehicleStatus ?? '',
        ownerName: params.ownerName ?? '',
        ownerPhone: params.ownerPhone ?? '',
        registrationDate: params.registrationDate ?? '',
        vehicleCategory: params.vehicleCategory ?? '',
        permanentAddress: params.permanentAddress ?? '',
        fromNewVehicle: params.fromNewVehicle ?? '',
        // vendor derived from the e-way bill GST (or picked manually) — PO selection won't ask for party name
        partymastid: effectiveVendor.partymastid ?? '',
        partyid: effectiveVendor.partyid ?? '',
        // e-way bill data (from QR, possibly edited)
        gstNumber: gstNumber,
        ewayBillNumber: ewayBillNumber,
        ewayBillDate: ewayBillDate,
        ewayBillValidity: ewayBillValidity,
        ewaybillPhotoUri: ewaybillPhotoUri ?? '',
        ewaybillPhotoName: ewaybillPhotoName,
        // delivery challan data
        deliveryBillNumber: deliveryBillNumber,
        deliveryBillDate: deliveryBillDate,
        deliveryBillPhotoUri: deliveryBillPhotoUri ?? '',
        deliveryBillPhotoName: deliveryBillPhotoName,
      },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>E-way Bill & Delivery Challan</Text>
          <Text style={styles.headerSub}>Scan the e-way bill QR to begin GRN</Text>
        </View>
      </View>

      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 110, gap: 12 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={20}
        showsVerticalScrollIndicator>
        {/* E-WAY BILL */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="document-text-outline" size={18} color="#003366" />
            <Text style={styles.cardTitle}>E-way Bill</Text>
          </View>

          <TouchableOpacity style={styles.scanBtn} onPress={openScanner}>
            <Ionicons name="qr-code-outline" size={22} color="#fff" />
            <Text style={styles.scanBtnText}>
              {ewayBillNumber ? 'Re-scan E-way Bill QR' : 'Scan E-way Bill QR Code'}
            </Text>
          </TouchableOpacity>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>GST Number (from QR — editable)</Text>
            <TextInput
              value={gstNumber}
              onChangeText={(t) => setGstNumber(t.toUpperCase())}
              onEndEditing={() => lookupVendorByGst(gstNumber)}
              placeholder="Auto-filled from QR scan"
              autoCapitalize="characters"
              maxLength={15}
              style={styles.input}
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>E-way Bill Number (from QR — editable)</Text>
            <TextInput
              value={ewayBillNumber}
              onChangeText={setEwayBillNumber}
              placeholder="Auto-filled from QR scan"
              keyboardType="number-pad"
              maxLength={20}
              style={styles.input}
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>E-way Bill Date & Time (from QR — editable)</Text>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <TextInput
                value={ewayBillDate}
                onChangeText={setEwayBillDate}
                placeholder="Scan QR or pick date & time →"
                style={[styles.input, { flex: 1 }]}
              />
              {/* Some e-way bills print only a date (no time) and some QRs are the
                  e-invoice QR — this picker fills the field manually in that case. */}
              <TouchableOpacity
                style={styles.pickerBtn}
                onPress={() => setShowEwayDateTimePicker(true)}
              >
                <Ionicons name="calendar-outline" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>Valid Until (optional)</Text>
            <TouchableOpacity style={styles.dateInput} onPress={() => setShowEwayValidityPicker(true)}>
              <Text style={ewayBillValidity ? styles.inputText : styles.placeholder}>
                {ewayBillValidity || 'Select validity date'}
              </Text>
              <Ionicons name="calendar-outline" size={18} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <Pressable onPress={() => capturePhoto('eway')} style={styles.captureBox}>
            {ewaybillPhotoUri ? (
              <Image source={{ uri: ewaybillPhotoUri }} style={styles.preview} />
            ) : (
              <Ionicons name="camera-outline" size={28} color="#9ca3af" />
            )}
            <Text style={styles.captureText}>
              {ewaybillPhotoUri ? '✓ E-way Bill Captured' : 'Capture E-way Bill (optional)'}
            </Text>
          </Pressable>

          {/* Vendor result — GST match, else manual pick (#6) */}
          {effectiveVendor ? (
            <View style={styles.vendorCard}>
              <Ionicons name="business-outline" size={18} color="#15803d" />
              <View style={{ flex: 1 }}>
                <Text style={styles.vendorLabel}>
                  {vendor ? 'Vendor identified from GST' : 'Vendor selected manually'}
                </Text>
                <Text style={styles.vendorName}>{effectiveVendor.partyid}</Text>
              </View>
              {!vendor && (
                <TouchableOpacity onPress={openVendorPicker} hitSlop={8}>
                  <Ionicons name="create-outline" size={20} color="#15803d" />
                </TouchableOpacity>
              )}
              {vendor && <Ionicons name="checkmark-circle" size={22} color="#15803d" />}
            </View>
          ) : (
            vendorLookupDone && !!gstNumber && (
              <View style={{ gap: 8 }}>
                <View style={[styles.vendorCard, styles.vendorCardWarn]}>
                  <Ionicons name="alert-circle-outline" size={18} color="#b45309" />
                  <Text style={styles.vendorWarnText}>
                    No vendor found for this GST number. Select the vendor manually to continue.
                  </Text>
                </View>
                <TouchableOpacity style={styles.selectVendorBtn} onPress={openVendorPicker}>
                  <Ionicons name="people-outline" size={18} color="#003366" />
                  <Text style={styles.selectVendorBtnText}>Select Vendor Manually</Text>
                </TouchableOpacity>
              </View>
            )
          )}
        </View>

        {/* DELIVERY CHALLAN */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="document-attach-outline" size={18} color="#003366" />
            <Text style={styles.cardTitle}>Delivery Bill / Challan</Text>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>
              Bill/Challan Number <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              value={deliveryBillNumber}
              onChangeText={setDeliveryBillNumber}
              placeholder="Enter Bill/Challan number"
              style={styles.input}
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>
              Bill/Challan Date <Text style={styles.required}>*</Text>
            </Text>
            <TouchableOpacity style={styles.dateInput} onPress={() => setShowChallanDatePicker(true)}>
              <Text style={deliveryBillDate ? styles.inputText : styles.placeholder}>
                {deliveryBillDate || 'Select Bill/Challan date'}
              </Text>
              <Ionicons name="calendar-outline" size={18} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <Pressable onPress={() => capturePhoto('challan')} style={styles.captureBox}>
            {deliveryBillPhotoUri ? (
              <Image source={{ uri: deliveryBillPhotoUri }} style={styles.preview} />
            ) : (
              <Ionicons name="camera-outline" size={28} color="#9ca3af" />
            )}
            <Text style={styles.captureText}>
              {deliveryBillPhotoUri ? '✓ Delivery Bill Captured' : 'Capture Delivery Bill *'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>

      {/* NEXT */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          {/* #1 — show only the next step (vendor name removed so the label never truncates) */}
          <Text style={styles.nextBtnText} numberOfLines={1}>Next: Select Purchase Order</Text>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* QR SCANNER */}
      <Modal visible={showScanner} animationType="slide" onRequestClose={() => setShowScanner(false)}>
        <View style={styles.scannerContainer}>
          {permission?.granted ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onQrScanned}
            />
          ) : (
            <View style={styles.permissionBox}>
              <Ionicons name="camera-outline" size={48} color="#9ca3af" />
              <Text style={styles.permissionText}>Camera permission is needed to scan the e-way bill QR code.</Text>
              <TouchableOpacity style={styles.scanBtn} onPress={requestPermission}>
                <Text style={styles.scanBtnText}>Allow Camera</Text>
              </TouchableOpacity>
            </View>
          )}

          {permission?.granted && (
            <View style={styles.scanOverlay} pointerEvents="none">
              <Text style={styles.scanHint}>Point the camera at the QR code on the E-way Bill</Text>
              <View style={styles.scanFrame} />
            </View>
          )}

          <TouchableOpacity
            style={[styles.closeScanner, { top: insets.top + 12 }]}
            onPress={() => setShowScanner(false)}
          >
            <Ionicons name="close" size={26} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.manualBtn, { bottom: insets.bottom + 24 }]}
            onPress={() => setShowScanner(false)}
          >
            <Text style={styles.manualBtnText}>Enter details manually</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <DatePickerModal
        visible={showChallanDatePicker}
        onClose={() => setShowChallanDatePicker(false)}
        onSelect={(date: string) => {
          const [y, m, d] = date.split('-');
          setDeliveryBillDate(`${d}/${m}/${y}`);
          setShowChallanDatePicker(false);
        }}
        title="Bill/Challan Date"
        // #12 — delivery challan date cannot be in the future
        maximumDate={new Date()}
      />
      <DateTimePickerModal
        visible={showEwayDateTimePicker}
        onClose={() => setShowEwayDateTimePicker(false)}
        value=""
        onChange={(v: string) => {
          // v = "YYYY-MM-DDTHH:mm" → display as "DD-MM-YYYY HH:mm"
          if (v) {
            const [d, t] = v.split('T');
            const [y, m, day] = (d ?? '').split('-');
            setEwayBillDate(`${day}-${m}-${y} ${t ?? ''}`.trim());
          }
          setShowEwayDateTimePicker(false);
        }}
      />

      <DatePickerModal
        visible={showEwayValidityPicker}
        onClose={() => setShowEwayValidityPicker(false)}
        onSelect={(date: string) => {
          const [y, m, d] = date.split('-');
          setEwayBillValidity(`${d}/${m}/${y}`);
          setShowEwayValidityPicker(false);
        }}
        title="E-way Bill Valid Until"
      />

      {/* MANUAL VENDOR PICKER (#6) */}
      <Modal
        visible={showVendorPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowVendorPicker(false)}
      >
        <View style={styles.vendorModalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setShowVendorPicker(false)} />
          <View style={styles.vendorModalContent}>
            <View style={styles.vendorModalHeader}>
              <Text style={styles.vendorModalTitle}>Select Vendor</Text>
              <TouchableOpacity onPress={() => setShowVendorPicker(false)}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            {vendorList.length === 0 ? (
              <Text style={styles.vendorEmptyText}>No vendors available</Text>
            ) : (
              <FlatList
                data={vendorList}
                keyExtractor={(item, i) => `${item.partymastid}_${i}`}
                style={{ maxHeight: 360 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.vendorRow}
                    onPress={() => {
                      setManualVendor(item);
                      setShowVendorPicker(false);
                    }}
                  >
                    <Ionicons name="business-outline" size={18} color="#003366" />
                    <Text style={styles.vendorRowText}>{item.partyid}</Text>
                    {effectiveVendor?.partymastid === item.partymastid && (
                      <Ionicons name="checkmark-circle" size={18} color="#15803d" />
                    )}
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    backgroundColor: '#003366',
    paddingHorizontal: 12,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: { padding: 4 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', gap: 10 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 15, fontWeight: '700', color: '#003366' },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#003366',
    borderRadius: 10,
    paddingVertical: 12,
  },
  scanBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  inputWrap: { gap: 4 },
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
  dateInput: {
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
  vendorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    borderRadius: 10,
    padding: 10,
  },
  vendorCardWarn: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  vendorLabel: { fontSize: 11, color: '#15803d' },
  vendorName: { fontSize: 14, fontWeight: '700', color: '#14532d' },
  vendorWarnText: { flex: 1, fontSize: 12, color: '#92400e' },
  selectVendorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#003366',
    borderRadius: 10,
    paddingVertical: 11,
    backgroundColor: '#eff6ff',
  },
  selectVendorBtnText: { color: '#003366', fontSize: 14, fontWeight: '600' },
  vendorModalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  vendorModalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  vendorModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  vendorModalTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  vendorEmptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', paddingVertical: 20 },
  vendorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  vendorRowText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#111827' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    padding: 12,
  },
  nextBtn: {
    backgroundColor: '#003366',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  nextBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  pickerBtn: {
    backgroundColor: '#003366',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerContainer: { flex: 1, backgroundColor: '#000' },
  scanOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 18 },
  scanHint: { color: '#fff', fontSize: 14, textAlign: 'center', paddingHorizontal: 30 },
  scanFrame: { width: 240, height: 240, borderWidth: 3, borderColor: '#22c55e', borderRadius: 16 },
  closeScanner: {
    position: 'absolute',
    right: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 20,
    padding: 8,
  },
  manualBtn: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  manualBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  permissionBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 30 },
  permissionText: { color: '#e5e7eb', fontSize: 14, textAlign: 'center' },
});
