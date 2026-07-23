import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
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
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { parseEwayQr } from '../(grn)/EwayBillEntry';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { OptionPickerModal, SitePickerModal } from '@/components/site-transfer/IstPickers';
import { useUserContext } from '@/context/UserContext';
import { insertByKey, selectByKey, updateByKey } from '@/services/sqlitedb/db';
import {
  IST_TRANSPORT_MODES,
  IST_VEHICLE_TYPES,
  IstSite,
  amountInWords,
  isoToDisplay,
  nextIstDocNo,
  nowStamp,
  todayIso,
} from '@/utils/siteTransfer';

/**
 * Inter Project Receipt — STEP 3 of Site-to-Site Transfer: the GRN process.
 *
 * Starts like the PO-based GRN — Step 1 captures the e-way bill and the SITE
 * TRANSFER delivery challan (number, date, photo). Step 2 selects the pending
 * ISSUE for this site (the issue list replaces the PO list — item data comes
 * from IBISSUEDETAIL, not PODETAIL). Step 3 records received qty per item
 * (with shortage reason) and vehicle in/out details, then saves: writes
 * IBRECBASIC/IBRECDETAIL, marks the issue RECEIPTFLAG=1 and records stock
 * inward (PLUS) at the receiving site.
 */

interface PendingIssueRow {
  ibissuebasicid: string;
  docid: string;
  docdate: string;
  requestno: string;
  gross: string;
  net: string;
  amtwrds: string;
  materialtype: string;
  ewaybillno: string;
  ewaybillyn: string;
  transportername: string;
  drivername: string;
  drivermobile: string;
  vehicletype: string;
  modeoftransport: string;
  approvaltype: string;
  projid: string;
  toprojid: string;
  fromprojname: string;
  toprojname: string;
  itemcount: number;
}

interface IssueDetailRow {
  ibissuedetailid: string;
  ibissuebasicid: string;
  qty: string;
  requestedqty: string;
  pendingqty: string;
  rate: string;
  amount: string;
  itemmasterid: string;
  unit: string;
  itemdesc: string;
  itemid: string;
  hsncode: string;
  itceligibleyn: string;
  itceligibletype: string;
}

interface ReceiptLineState {
  detail: IssueDetailRow;
  recQty: string;
  reason: string;
}

export default function InterProjectReceipt() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const { user } = useUserContext();

  const [step, setStep] = useState(1);

  // Receiving site
  const [mySites, setMySites] = useState<IstSite[]>([]);
  const [mySite, setMySite] = useState<IstSite | null>(null);
  const [showSitePicker, setShowSitePicker] = useState(false);

  // Step 1 — e-way bill & site transfer delivery challan
  // QR scan fills GST number, e-way bill number and date — same as the PO-based GRN.
  const [permission, requestPermission] = useCameraPermissions();
  const [showScanner, setShowScanner] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [gstNumber, setGstNumber] = useState('');
  const [ewayBillNo, setEwayBillNo] = useState('');
  const [ewayBillDate, setEwayBillDate] = useState('');
  const [dcNo, setDcNo] = useState('');
  const [dcDate, setDcDate] = useState(todayIso());
  const [showDcDatePicker, setShowDcDatePicker] = useState(false);
  const [dcPhotoUri, setDcPhotoUri] = useState<string | null>(null);
  const [dcPhotoName, setDcPhotoName] = useState('');

  // Step 2 — pending issue selection (replaces PO selection)
  const [pendingIssues, setPendingIssues] = useState<PendingIssueRow[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<PendingIssueRow | null>(null);
  const [lines, setLines] = useState<ReceiptLineState[]>([]);

  // Step 3 — vehicle details
  const [modeOfTransport, setModeOfTransport] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [vehicleIn, setVehicleIn] = useState('');
  const [vehicleOut, setVehicleOut] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverMobile, setDriverMobile] = useState('');
  const [optionPicker, setOptionPicker] = useState<'mode' | 'vtype' | null>(null);

  useEffect(() => {
    try {
      const mine = selectByKey('select_ist_my_sites', [user?.mailid]) as IstSite[];
      setMySites(mine || []);
      if ((mine || []).length === 1) setMySite(mine[0]);
    } catch (e) {
      console.error('IST receipt master load failed:', e);
    }
  }, [user?.mailid]);

  const loadPendingIssues = (site: IstSite | null) => {
    if (!site) return setPendingIssues([]);
    try {
      const rows = selectByKey('select_ist_pending_issues_for_receipt', [site.projectmastid]) as PendingIssueRow[];
      setPendingIssues(rows || []);
    } catch (e) {
      console.error('IST pending issues load failed:', e);
    }
  };

  useEffect(() => {
    loadPendingIssues(mySite);
  }, [mySite?.projectmastid]);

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
    if (parsed.ewayBillNumber) setEwayBillNo(parsed.ewayBillNumber);
    if (parsed.ewayBillDate) setEwayBillDate(parsed.ewayBillDate);
    setShowScanner(false);
    showToast('E-way bill QR scanned', 'success');
  };

  const captureDcPhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      showToast('Camera permission is needed to capture the delivery challan', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!result.canceled && result.assets?.length) {
      const asset = result.assets[0];
      setDcPhotoUri(asset.uri);
      setDcPhotoName(asset.fileName || `SiteTransfer_DC_${Date.now()}.jpg`);
    }
  };

  const selectIssue = (issue: PendingIssueRow) => {
    try {
      const details = selectByKey('select_ist_issue_details', [issue.ibissuebasicid]) as IssueDetailRow[];
      setLines(
        (details || []).map((d) => ({
          detail: d,
          recQty: d.qty,
          reason: '',
        }))
      );
      setSelectedIssue(issue);
      // Vehicle details often travel with the issue — prefill what site 2 entered.
      if (!ewayBillNo && issue.ewaybillno && issue.ewaybillno !== 'NO') setEwayBillNo(issue.ewaybillno);
      // Cross-check the scanned e-way bill against the one the issuing site recorded.
      if (
        ewayBillNo &&
        issue.ewaybillno &&
        issue.ewaybillno !== 'NO' &&
        ewayBillNo.trim() !== issue.ewaybillno.trim()
      ) {
        showToast(
          `Scanned e-way bill ${ewayBillNo} does not match the issue's e-way bill ${issue.ewaybillno}`,
          'error'
        );
      }
      setModeOfTransport(issue.modeoftransport || '');
      setVehicleType(issue.vehicletype || '');
      setDriverName(issue.drivername || '');
      setDriverMobile(issue.drivermobile || '');
      setStep(3);
    } catch (e) {
      console.error('IST issue details load failed:', e);
      showToast('Could not load issue items', 'error');
    }
  };

  const updateLine = (detailId: string, patch: Partial<Pick<ReceiptLineState, 'recQty' | 'reason'>>) => {
    setLines((prev) => prev.map((l) => (l.detail.ibissuedetailid === detailId ? { ...l, ...patch } : l)));
  };

  const gross = useMemo(
    () => lines.reduce((sum, l) => sum + (parseFloat(l.recQty) || 0) * (parseFloat(l.detail.rate) || 0), 0),
    [lines]
  );

  const validateStep1 = (): boolean => {
    if (!mySite) {
      showToast('Select your project (receiving site)', 'error');
      return false;
    }
    if (!dcNo.trim()) {
      showToast('Enter the Site Transfer Delivery Challan number', 'error');
      return false;
    }
    if (!dcPhotoUri) {
      showToast('Capture the Delivery Challan photo', 'error');
      return false;
    }
    return true;
  };

  const handleSave = () => {
    if (!mySite || !selectedIssue) return;
    const receivedLines = lines.filter((l) => (parseFloat(l.recQty) || 0) > 0);
    if (receivedLines.length === 0) return showToast('Enter received quantity for at least one item', 'error');
    for (const l of lines) {
      const rec = parseFloat(l.recQty) || 0;
      const issued = parseFloat(l.detail.qty) || 0;
      if (rec > issued) {
        return showToast(`Received qty for ${l.detail.itemid} exceeds issued qty`, 'error');
      }
      if (rec < issued && !l.reason.trim()) {
        return showToast(`Enter reason for short receipt of ${l.detail.itemid}`, 'error');
      }
    }

    try {
      const id = `istrec_${Date.now()}`;
      const docNo = nextIstDocNo('receipt');
      const roundedGross = Number(gross.toFixed(2));
      const narration = `Material Received From ${selectedIssue.fromprojname} For Ref.No. On ${isoToDisplay(todayIso())} - ${selectedIssue.docid}`;

      insertByKey('insert_ist_receipt', [
        id,
        selectedIssue.ibissuebasicid,
        selectedIssue.docdate,
        selectedIssue.docid,
        narration,
        amountInWords(roundedGross),
        String(roundedGross),
        isoToDisplay(dcDate),
        dcNo,
        docNo,
        mySite.branchmastid || '',
        isoToDisplay(todayIso()),
        mySite.projid,
        user?.mailid || '',
        nowStamp(),
        mySite.projectmastid,
        selectedIssue.projid,
        String(roundedGross),
        'PENDING',
        driverMobile,
        driverName,
        vehicleType,
        modeOfTransport,
        vehicleOut,
        vehicleIn,
        vehicleNo,
        selectedIssue.materialtype || 'CONSUME MATERIAL',
        selectedIssue.approvaltype || 'OTHERS',
        ewayBillNo,
        gstNumber,
        ewayBillDate,
        dcNo,
        isoToDisplay(dcDate),
        dcPhotoUri || '',
        dcPhotoName,
      ]);

      receivedLines.forEach((l, idx) => {
        const rec = parseFloat(l.recQty) || 0;
        const rate = parseFloat(l.detail.rate) || 0;
        const amount = Number((rec * rate).toFixed(2));
        insertByKey('insert_ist_receipt_detail', [
          `${id}_d${idx}`,
          id,
          l.detail.ibissuedetailid,
          l.reason,
          String(rec),
          String(amount),
          String(rate),
          String(rec),
          l.detail.qty,
          l.detail.requestedqty,
          l.detail.itemmasterid,
          l.detail.unit,
          l.detail.itemdesc,
          String(idx + 1),
          l.detail.itemid,
          '0',
          l.detail.hsncode || '',
          l.detail.itceligibleyn || 'NO',
          l.detail.itceligibletype || 'Inputs',
          '0',
          String(amount),
          '0',
          '0',
          '0',
          '0',
          '0',
          '0',
          String(amount),
        ]);

        // Stock inward at the receiving site.
        insertByKey('insert_ist_stockvalue', [
          `${id}_stk${idx}`,
          isoToDisplay(todayIso()),
          nowStamp(),
          String(rec),
          'IST-RECEIPT',
          'PLUS',
          mySite.projectmastid,
          l.detail.itemmasterid,
          user?.mailid || '',
          nowStamp(),
        ]);
      });

      updateByKey('update_ist_issue_receiptflag', [
        user?.mailid || '',
        nowStamp(),
        selectedIssue.ibissuebasicid,
      ]);

      showToast(`Receipt ${docNo} saved — stock inward at ${mySite.projid}`, 'success');
      // Reset wizard
      setStep(1);
      setSelectedIssue(null);
      setLines([]);
      setGstNumber('');
      setEwayBillNo('');
      setEwayBillDate('');
      setDcNo('');
      setDcDate(todayIso());
      setDcPhotoUri(null);
      setDcPhotoName('');
      setModeOfTransport('');
      setVehicleType('');
      setVehicleNo('');
      setVehicleIn('');
      setVehicleOut('');
      setDriverName('');
      setDriverMobile('');
      loadPendingIssues(mySite);
    } catch (e) {
      console.error('IST receipt save failed:', e);
      showToast('Failed to save receipt', 'error');
    }
  };

  const stepBack = () => {
    if (step === 3) {
      setSelectedIssue(null);
      setLines([]);
      setStep(2);
    } else if (step === 2) {
      setStep(1);
    } else {
      router.back();
    }
  };

  const renderIssue = ({ item }: { item: PendingIssueRow }) => (
    <TouchableOpacity style={styles.issueCard} activeOpacity={0.75} onPress={() => selectIssue(item)}>
      <View style={styles.reqTopRow}>
        <Text style={styles.reqDocNo}>{item.docid}</Text>
        <View style={styles.badgeTransit}>
          <Text style={styles.textTransit}>IN TRANSIT</Text>
        </View>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>From Site</Text>
        <Text style={styles.reqValue}>{item.fromprojname || '-'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Issue Date / Request</Text>
        <Text style={styles.reqValue}>{item.docdate} · {item.requestno || '-'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>E-way Bill</Text>
        <Text style={styles.reqValue}>{item.ewaybillyn === 'YES' ? item.ewaybillno : 'Not required'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Items / Value</Text>
        <Text style={styles.reqValue}>{item.itemcount} · ₹{Number(item.gross || 0).toFixed(2)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={stepBack} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Inter Project Receipt (GRN)</Text>
          <Text style={styles.headerSub}>
            {step === 1
              ? 'E-way bill & site transfer delivery challan'
              : step === 2
                ? 'Select the issue for your site (replaces PO)'
                : `Receiving against ${selectedIssue?.docid}`}
          </Text>
        </View>
      </View>

      {/* Step indicator */}
      <View style={styles.stepsRow}>
        {[
          { n: 1, label: 'E-way Bill & DC' },
          { n: 2, label: 'Select Issue' },
          { n: 3, label: 'Items & Vehicle' },
        ].map((s, i) => (
          <View key={s.n} style={styles.stepItem}>
            <View style={[styles.stepCircle, step >= s.n && styles.stepCircleActive]}>
              <Text style={[styles.stepNum, step >= s.n && styles.stepNumActive]}>{s.n}</Text>
            </View>
            <Text style={styles.stepLabel}>{s.label}</Text>
            {i < 2 && <View style={[styles.stepLine, step > s.n && styles.stepLineActive]} />}
          </View>
        ))}
      </View>

      {step === 1 && (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Receiving Site</Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setShowSitePicker(true)}>
                <Text style={mySite ? styles.inputText : styles.placeholder}>
                  {mySite ? mySite.projid : 'Select your project (receiving site)'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>E-way Bill</Text>

              <TouchableOpacity style={styles.scanBtn} onPress={openScanner}>
                <Ionicons name="qr-code-outline" size={22} color="#fff" />
                <Text style={styles.scanBtnText}>
                  {ewayBillNo ? 'Re-scan E-way Bill QR' : 'Scan E-way Bill QR Code'}
                </Text>
              </TouchableOpacity>

              <Text style={styles.label}>GST Number (from QR — editable)</Text>
              <TextInput
                style={styles.input}
                value={gstNumber}
                onChangeText={(t) => setGstNumber(t.toUpperCase())}
                placeholder="Auto-filled from QR scan"
                autoCapitalize="characters"
                maxLength={15}
              />

              <Text style={styles.label}>E-way Bill Number (from QR — editable)</Text>
              <TextInput
                style={styles.input}
                value={ewayBillNo}
                onChangeText={setEwayBillNo}
                placeholder="Scan QR or enter manually"
                keyboardType="number-pad"
                maxLength={12}
              />

              <Text style={styles.label}>E-way Bill Date & Time (from QR — editable)</Text>
              <TextInput
                style={styles.input}
                value={ewayBillDate}
                onChangeText={setEwayBillDate}
                placeholder="Auto-filled from QR scan"
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Site Transfer Delivery Challan</Text>
              <Text style={styles.label}>DC Number <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                value={dcNo}
                onChangeText={setDcNo}
                placeholder="Delivery challan number"
              />
              <Text style={styles.label}>DC Date <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setShowDcDatePicker(true)}>
                <Text style={styles.inputText}>{isoToDisplay(dcDate)}</Text>
                <Ionicons name="calendar-outline" size={16} color="#6b7280" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.captureBox} onPress={captureDcPhoto}>
                {dcPhotoUri ? (
                  <Image source={{ uri: dcPhotoUri }} style={styles.preview} />
                ) : (
                  <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                )}
                <Text style={styles.captureText}>
                  {dcPhotoUri ? '✓ Delivery Challan Captured' : 'Capture Delivery Challan *'}
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={() => {
                if (validateStep1()) setStep(2);
              }}
            >
              <Text style={styles.saveBtnText}>Next: Select Issue</Text>
              <Ionicons name="chevron-forward" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {step === 2 && (
        <FlatList
          data={pendingIssues}
          keyExtractor={(r) => r.ibissuebasicid}
          renderItem={renderIssue}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 30 }}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="cube-outline" size={48} color="#d1d5db" />
              <Text style={styles.emptyText}>
                No pending issues for {mySite?.projid || 'your site'}. Material must be issued by the
                sending site first.
              </Text>
            </View>
          }
        />
      )}

      {step === 3 && selectedIssue && (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Receipt Details</Text>
              <View style={styles.infoGrid}>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>Issue No.</Text>
                  <Text style={styles.infoValue}>{selectedIssue.docid}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>From Project</Text>
                  <Text style={styles.infoValue}>{selectedIssue.fromprojname}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>Receipt Date</Text>
                  <Text style={styles.infoValue}>{isoToDisplay(todayIso())}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>Material Type</Text>
                  <Text style={styles.infoValue}>{selectedIssue.materialtype || 'CONSUME MATERIAL'}</Text>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Item Details (from Issue list)</Text>
              {lines.map((l) => {
                const rec = parseFloat(l.recQty) || 0;
                const issued = parseFloat(l.detail.qty) || 0;
                const short = rec < issued;
                const amount = rec * (parseFloat(l.detail.rate) || 0);
                return (
                  <View key={l.detail.ibissuedetailid} style={styles.lineCard}>
                    <Text style={styles.lineItemName}>{l.detail.itemid}</Text>
                    <View style={styles.qtyStrip}>
                      <View style={styles.qtyCell}>
                        <Text style={styles.miniLabel}>Issued Qty</Text>
                        <Text style={styles.qtyValue}>{l.detail.qty} {l.detail.unit}</Text>
                      </View>
                      <View style={styles.qtyCell}>
                        <Text style={styles.miniLabel}>Rate</Text>
                        <Text style={styles.qtyValue}>₹{Number(l.detail.rate || 0).toFixed(2)}</Text>
                      </View>
                      <View style={styles.qtyCell}>
                        <Text style={styles.miniLabel}>Amount</Text>
                        <Text style={styles.qtyValue}>₹{amount.toFixed(2)}</Text>
                      </View>
                    </View>
                    <View style={styles.row2}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.miniLabel}>Received Qty <Text style={styles.required}>*</Text></Text>
                        <TextInput
                          style={styles.input}
                          value={l.recQty}
                          onChangeText={(v) => updateLine(l.detail.ibissuedetailid, { recQty: v })}
                          keyboardType="numeric"
                          placeholder="0"
                        />
                      </View>
                      <View style={{ flex: 2 }}>
                        <Text style={styles.miniLabel}>
                          Reason {short && <Text style={styles.required}>* (short receipt)</Text>}
                        </Text>
                        <TextInput
                          style={styles.input}
                          value={l.reason}
                          onChangeText={(v) => updateLine(l.detail.ibissuedetailid, { reason: v })}
                          placeholder={short ? 'Why is received qty less?' : 'Optional'}
                        />
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Vehicle Details</Text>
              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Mode of Transport</Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('mode')}>
                    <Text style={modeOfTransport ? styles.inputText : styles.placeholder}>
                      {modeOfTransport || 'Select'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Vehicle Type</Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('vtype')}>
                    <Text style={vehicleType ? styles.inputText : styles.placeholder}>
                      {vehicleType || 'Select'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
              </View>
              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Vehicle No.</Text>
                  <TextInput
                    style={styles.input}
                    value={vehicleNo}
                    onChangeText={(v) => setVehicleNo(v.toUpperCase())}
                    autoCapitalize="characters"
                    placeholder="TN 00 AA 0000"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Vehicle In Time</Text>
                  <TextInput style={styles.input} value={vehicleIn} onChangeText={setVehicleIn} placeholder="4:45 PM" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Vehicle Out Time</Text>
                  <TextInput style={styles.input} value={vehicleOut} onChangeText={setVehicleOut} placeholder="7:55 PM" />
                </View>
              </View>
              <View style={styles.row2}>
                <View style={{ flex: 1.2 }}>
                  <Text style={styles.label}>Driver Name</Text>
                  <TextInput style={styles.input} value={driverName} onChangeText={setDriverName} placeholder="Name" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Driver Mobile No</Text>
                  <TextInput
                    style={styles.input}
                    value={driverMobile}
                    onChangeText={setDriverMobile}
                    keyboardType="number-pad"
                    maxLength={10}
                    placeholder="10-digit mobile"
                  />
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Footer</Text>
              <View style={styles.totalsLine}>
                <Text style={styles.totalsLabel}>Gross</Text>
                <Text style={styles.totalsValue}>₹{gross.toFixed(2)}</Text>
              </View>
              <View style={styles.totalsLine}>
                <Text style={styles.totalsLabel}>Net</Text>
                <Text style={styles.totalsValue}>₹{gross.toFixed(2)}</Text>
              </View>
              <Text style={styles.miniLabel}>Amount In Words</Text>
              <Text style={styles.amtWords}>{amountInWords(gross)}</Text>
            </View>
          </ScrollView>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
            <TouchableOpacity style={[styles.saveBtn, { backgroundColor: '#15803d' }]} onPress={handleSave}>
              <Ionicons name="download-outline" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Receipt (Stock Inward)</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <SitePickerModal
        visible={showSitePicker}
        title="Select Receiving Site"
        sites={mySites}
        onClose={() => setShowSitePicker(false)}
        onSelect={(s) => {
          setMySite(s);
          setShowSitePicker(false);
        }}
      />

      <OptionPickerModal
        visible={optionPicker !== null}
        title={optionPicker === 'mode' ? 'Mode of Transport' : 'Vehicle Type'}
        options={optionPicker === 'mode' ? IST_TRANSPORT_MODES : IST_VEHICLE_TYPES}
        onClose={() => setOptionPicker(null)}
        onSelect={(v) => {
          if (optionPicker === 'mode') setModeOfTransport(v);
          else setVehicleType(v);
          setOptionPicker(null);
        }}
      />

      <DatePickerModal
        visible={showDcDatePicker}
        onClose={() => setShowDcDatePicker(false)}
        selectedDate={dcDate}
        onSelect={(d) => {
          setDcDate(d);
          setShowDcDatePicker(false);
        }}
        title="Delivery Challan Date"
      />

      {/* E-WAY BILL QR SCANNER — same flow as the PO-based GRN */}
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
              <Text style={styles.permissionText}>
                Camera permission is needed to scan the e-way bill QR code.
              </Text>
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

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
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

  stepsRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  stepItem: { flex: 1, alignItems: 'center', flexDirection: 'column', position: 'relative' },
  stepCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: { backgroundColor: '#003366' },
  stepNum: { fontSize: 12, fontWeight: '700', color: '#6b7280' },
  stepNumActive: { color: '#fff' },
  stepLabel: { fontSize: 10, color: '#6b7280', marginTop: 4, textAlign: 'center' },
  stepLine: {
    position: 'absolute',
    top: 13,
    left: '70%',
    width: '60%',
    height: 2,
    backgroundColor: '#e5e7eb',
  },
  stepLineActive: { backgroundColor: '#003366' },

  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#003366' },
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
    gap: 6,
  },
  inputText: { fontSize: 14, color: '#111827', flexShrink: 1 },
  placeholder: { fontSize: 14, color: '#9ca3af', flexShrink: 1 },
  row2: { flexDirection: 'row', gap: 10 },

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

  issueCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    gap: 6,
  },
  reqTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reqDocNo: { fontSize: 14, fontWeight: '700', color: '#003366' },
  badgeTransit: { backgroundColor: '#dbeafe', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  textTransit: { color: '#1d4ed8', fontSize: 10, fontWeight: '800' },
  reqRow: { flexDirection: 'row', justifyContent: 'space-between' },
  reqLabel: { fontSize: 12, color: '#6b7280' },
  reqValue: { fontSize: 12, fontWeight: '600', color: '#111827', flexShrink: 1, textAlign: 'right' },

  emptyWrap: { alignItems: 'center', marginTop: 60, gap: 10, paddingHorizontal: 30 },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center' },

  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoCell: { width: '47%' },
  infoValue: { fontSize: 13, fontWeight: '700', color: '#111827' },

  lineCard: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, gap: 8 },
  lineItemName: { fontSize: 13, fontWeight: '700', color: '#111827' },
  qtyStrip: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 8,
  },
  qtyCell: { flex: 1 },
  qtyValue: { fontSize: 12, fontWeight: '700', color: '#111827' },

  totalsLine: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  totalsLabel: { fontSize: 13, color: '#6b7280' },
  totalsValue: { fontSize: 14, color: '#111827', fontWeight: '700' },
  amtWords: { fontSize: 13, color: '#111827', fontStyle: 'italic' },

  bottomBar: { borderTopWidth: 1, borderTopColor: '#e5e7eb', backgroundColor: '#fff', padding: 12 },
  saveBtn: {
    backgroundColor: '#003366',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },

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
