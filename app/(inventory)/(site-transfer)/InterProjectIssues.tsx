import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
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
import { OptionPickerModal, SitePickerModal } from '@/components/site-transfer/IstPickers';
import { useUserContext } from '@/context/UserContext';
import { insertByKey, selectByKey, updateByKey } from '@/services/sqlitedb/db';
import {
  IST_APPROVAL_TYPES,
  IST_MATERIAL_TYPES,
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
 * Inter Project Issues — STEP 2 of Site-to-Site Transfer.
 * The issuing site picks a pending request addressed to it and issues material
 * against it: issue qty vs requested/stock, rate → amount, e-way bill Y/N,
 * transporter & vehicle details. Saving writes IBISSUEBASIC/IBISSUEDETAIL,
 * marks the request ISSUEFLAG=1 and records stock OUT (MINUS) in STOCKVALUE.
 */

interface PendingRequestRow {
  ibreqbasicid: string;
  docid: string;
  docdate: string;
  refno: string;
  dctype: string;
  narration: string;
  projid: string;
  toprojid: string;
  fromprojname: string;
  toprojname: string;
  itemcount: number;
}

interface RequestDetailRow {
  ibreqdetailid: string;
  ibreqbasicid: string;
  duedate: string;
  qty: string;
  itemmasterid: string;
  unit: string;
  itemdesc: string;
  itemid: string;
  stock: number;
}

interface IssueLineState {
  detail: RequestDetailRow;
  issueQty: string;
  rate: string;
}

export default function InterProjectIssues() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const { user } = useUserContext();

  const [mySites, setMySites] = useState<IstSite[]>([]);
  const [mySite, setMySite] = useState<IstSite | null>(null);
  const [showSitePicker, setShowSitePicker] = useState(false);
  const [pending, setPending] = useState<PendingRequestRow[]>([]);

  // Issue form
  const [activeRequest, setActiveRequest] = useState<PendingRequestRow | null>(null);
  const [lines, setLines] = useState<IssueLineState[]>([]);
  const [materialType, setMaterialType] = useState<string>('CONSUME MATERIAL');
  const [approvalType, setApprovalType] = useState<string>('OTHERS');
  const [refNo, setRefNo] = useState('');
  const [refDate, setRefDate] = useState(todayIso());
  const [showRefDatePicker, setShowRefDatePicker] = useState(false);
  const [ewayRequired, setEwayRequired] = useState<'YES' | 'NO'>('NO');
  const [ewayBillNo, setEwayBillNo] = useState('');
  const [transporterName, setTransporterName] = useState('');
  const [distance, setDistance] = useState('');
  // Vehicle details
  const [modeOfTransport, setModeOfTransport] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [vehicleIn, setVehicleIn] = useState('');
  const [vehicleOut, setVehicleOut] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverMobile, setDriverMobile] = useState('');
  const [optionPicker, setOptionPicker] = useState<'material' | 'approval' | 'mode' | 'vtype' | null>(null);

  useEffect(() => {
    try {
      const mine = selectByKey('select_ist_my_sites', [user?.mailid]) as IstSite[];
      setMySites(mine || []);
      if ((mine || []).length === 1) setMySite(mine[0]);
    } catch (e) {
      console.error('IST issues master load failed:', e);
    }
  }, [user?.mailid]);

  const loadPending = (site: IstSite | null) => {
    if (!site) return setPending([]);
    try {
      const rows = selectByKey('select_ist_pending_requests_for_issue', [site.projectmastid]) as PendingRequestRow[];
      setPending(rows || []);
    } catch (e) {
      console.error('IST pending requests load failed:', e);
    }
  };

  useEffect(() => {
    loadPending(mySite);
  }, [mySite?.projectmastid]);

  const openIssueForm = (req: PendingRequestRow) => {
    if (!mySite) return;
    try {
      const details = selectByKey('select_ist_request_details', [
        mySite.projectmastid,
        req.ibreqbasicid,
      ]) as RequestDetailRow[];
      setLines(
        (details || []).map((d) => ({
          detail: d,
          issueQty: d.qty,
          rate: '',
        }))
      );
      setActiveRequest(req);
    } catch (e) {
      console.error('IST request details load failed:', e);
      showToast('Could not load request items', 'error');
    }
  };

  const resetForm = () => {
    setActiveRequest(null);
    setLines([]);
    setMaterialType('CONSUME MATERIAL');
    setApprovalType('OTHERS');
    setRefNo('');
    setRefDate(todayIso());
    setEwayRequired('NO');
    setEwayBillNo('');
    setTransporterName('');
    setDistance('');
    setModeOfTransport('');
    setVehicleType('');
    setVehicleNo('');
    setVehicleIn('');
    setVehicleOut('');
    setDriverName('');
    setDriverMobile('');
  };

  const updateLine = (detailId: string, patch: Partial<Pick<IssueLineState, 'issueQty' | 'rate'>>) => {
    setLines((prev) => prev.map((l) => (l.detail.ibreqdetailid === detailId ? { ...l, ...patch } : l)));
  };

  const gross = useMemo(
    () => lines.reduce((sum, l) => sum + (parseFloat(l.issueQty) || 0) * (parseFloat(l.rate) || 0), 0),
    [lines]
  );

  const handleSave = () => {
    if (!mySite || !activeRequest) return;
    const issuedLines = lines.filter((l) => (parseFloat(l.issueQty) || 0) > 0);
    if (issuedLines.length === 0) return showToast('Enter issue quantity for at least one item', 'error');
    for (const l of issuedLines) {
      if (!((parseFloat(l.rate) || 0) >= 0) || l.rate.trim() === '') {
        return showToast(`Enter rate for ${l.detail.itemid}`, 'error');
      }
      if ((parseFloat(l.issueQty) || 0) > (parseFloat(l.detail.qty) || 0)) {
        return showToast(`Issue qty for ${l.detail.itemid} exceeds requested qty`, 'error');
      }
    }
    if (ewayRequired === 'YES' && !ewayBillNo.trim()) {
      return showToast('Enter the e-way bill number', 'error');
    }

    try {
      const id = `istissue_${Date.now()}`;
      const docNo = nextIstDocNo('issue');
      const roundedGross = Number(gross.toFixed(2));
      const narration = `Material Transfer To ${activeRequest.fromprojname} For Ref.No. ${activeRequest.docid} On ${isoToDisplay(todayIso())} - ${approvalType}`;

      insertByKey('insert_ist_issue', [
        id,
        activeRequest.docid,
        activeRequest.ibreqbasicid,
        narration,
        amountInWords(roundedGross),
        String(roundedGross),
        isoToDisplay(refDate),
        refNo,
        mySite.branchid || '',
        docNo,
        mySite.branchmastid || '',
        isoToDisplay(todayIso()),
        user?.mailid || '',
        user?.mailid || '',
        nowStamp(),
        activeRequest.projid,
        mySite.projectmastid,
        ewayRequired === 'YES' ? ewayBillNo.trim() : 'NO',
        ewayRequired,
        String(roundedGross),
        'PENDING',
        distance,
        transporterName,
        driverMobile,
        driverName,
        vehicleType,
        modeOfTransport,
        vehicleOut,
        vehicleIn,
        vehicleNo,
        materialType,
        approvalType,
      ]);

      issuedLines.forEach((l, idx) => {
        const qty = parseFloat(l.issueQty) || 0;
        const rate = parseFloat(l.rate) || 0;
        const amount = Number((qty * rate).toFixed(2));
        insertByKey('insert_ist_issue_detail', [
          `${id}_d${idx}`,
          id,
          l.detail.ibreqdetailid,
          String(idx + 1),
          l.detail.duedate,
          String(amount),
          String(rate),
          String(rate),
          String(qty),
          String(qty),
          l.detail.qty,
          String(l.detail.stock ?? 0),
          l.detail.itemmasterid,
          l.detail.unit,
          l.detail.itemdesc,
          String(idx + 1),
          l.detail.itemid,
          '',
          'Inputs',
          'NO',
          String(amount),
          String(amount),
          '0',
          '0',
          '0',
          '0',
          '0',
          '0',
          '0',
        ]);

        // Stock OUT at the issuing site.
        insertByKey('insert_ist_stockvalue', [
          `${id}_stk${idx}`,
          isoToDisplay(todayIso()),
          nowStamp(),
          String(qty),
          'IST-ISSUE',
          'MINUS',
          mySite.projectmastid,
          l.detail.itemmasterid,
          user?.mailid || '',
          nowStamp(),
        ]);
      });

      updateByKey('update_ist_request_issueflag', [
        user?.mailid || '',
        nowStamp(),
        activeRequest.ibreqbasicid,
      ]);

      showToast(`Issue ${docNo} saved — stock reduced at ${mySite.projid}`, 'success');
      resetForm();
      loadPending(mySite);
    } catch (e) {
      console.error('IST issue save failed:', e);
      showToast('Failed to save issue', 'error');
    }
  };

  const renderPending = ({ item }: { item: PendingRequestRow }) => (
    <TouchableOpacity style={styles.reqCard} activeOpacity={0.75} onPress={() => openIssueForm(item)}>
      <View style={styles.reqTopRow}>
        <Text style={styles.reqDocNo}>{item.docid}</Text>
        <View style={styles.badgePending}>
          <Text style={styles.textPending}>AWAITING ISSUE</Text>
        </View>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Requested By</Text>
        <Text style={styles.reqValue}>{item.fromprojname || '-'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Date / Type</Text>
        <Text style={styles.reqValue}>{item.docdate} · {item.dctype || 'GENERAL'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Items</Text>
        <Text style={styles.reqValue}>{item.itemcount}</Text>
      </View>
      <View style={styles.issueHintRow}>
        <Ionicons name="log-out-outline" size={14} color="#b45309" />
        <Text style={styles.issueHintText}>Tap to issue material against this request</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          onPress={() => (activeRequest ? resetForm() : router.back())}
          style={styles.iconBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Inter Project Issues</Text>
          <Text style={styles.headerSub}>
            {activeRequest
              ? `Issuing against ${activeRequest.docid}`
              : 'Requests from other sites awaiting your issue'}
          </Text>
        </View>
      </View>

      {!activeRequest ? (
        <>
          <TouchableOpacity style={styles.siteFilter} onPress={() => setShowSitePicker(true)}>
            <Ionicons name="business-outline" size={16} color="#003366" />
            <Text style={mySite ? styles.siteFilterText : styles.siteFilterPlaceholder}>
              {mySite ? mySite.projid : 'Select your project (issuing site)'}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#6b7280" />
          </TouchableOpacity>
          <FlatList
            data={pending}
            keyExtractor={(r) => r.ibreqbasicid}
            renderItem={renderPending}
            contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 30 }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="checkmark-done-outline" size={48} color="#d1d5db" />
                <Text style={styles.emptyText}>
                  {mySite
                    ? 'No pending requests for your site.'
                    : 'Select your project to view pending requests.'}
                </Text>
              </View>
            }
          />
        </>
      ) : (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Basic Details</Text>
              <View style={styles.infoGrid}>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>Request No.</Text>
                  <Text style={styles.infoValue}>{activeRequest.docid}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>From Project</Text>
                  <Text style={styles.infoValue}>{mySite?.projid}</Text>
                </View>
                
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>Issues Date</Text>
                  <Text style={styles.infoValue}>{isoToDisplay(todayIso())}</Text>
                </View>
                <View style={styles.infoCell}>
                  <Text style={styles.miniLabel}>To Project</Text>
                  <Text style={styles.infoValue}>{activeRequest.fromprojname}</Text>
                </View>
              </View>
              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Issue From <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('material')}>
                    <Text style={styles.inputText}>{materialType}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Issue To <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('approval')}>
                    <Text style={styles.inputText}>{approvalType}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Material Type <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('material')}>
                    <Text style={styles.inputText}>{materialType}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Approval Type <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('approval')}>
                    <Text style={styles.inputText}>{approvalType}</Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Reference No.</Text>
                  <TextInput style={styles.input} value={refNo} onChangeText={setRefNo} placeholder="Optional" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Ref. Date</Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setShowRefDatePicker(true)}>
                    <Text style={styles.inputText}>{isoToDisplay(refDate)}</Text>
                    <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Item Details</Text>
              {lines.map((l) => {
                const amount = (parseFloat(l.issueQty) || 0) * (parseFloat(l.rate) || 0);
                return (
                  <View key={l.detail.ibreqdetailid} style={styles.lineCard}>
                    <Text style={styles.lineItemName}>{l.detail.itemid}</Text>
                    <View style={styles.qtyStrip}>
                      <View style={styles.qtyCell}>
                        <Text style={styles.miniLabel}>Stock</Text>
                        <Text style={styles.qtyValue}>{Number(l.detail.stock ?? 0).toFixed(2)}</Text>
                      </View>
                      <View style={styles.qtyCell}>
                        <Text style={styles.miniLabel}>Requested</Text>
                        <Text style={styles.qtyValue}>{l.detail.qty} {l.detail.unit}</Text>
                      </View>
                      <View style={styles.qtyCell}>
                        <Text style={styles.miniLabel}>Due Date</Text>
                        <Text style={styles.qtyValue}>{l.detail.duedate || '-'}</Text>
                      </View>
                    </View>
                    <View style={styles.row2}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.label}>ITC Eligible Y/N <Text style={styles.required}>*</Text></Text>
                        <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('material')}>
                          <Text style={styles.inputText}>{materialType}</Text>
                          <Ionicons name="chevron-down" size={16} color="#6b7280" />
                        </TouchableOpacity>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.label}>ITC Eligible Types<Text style={styles.required}>*</Text></Text>
                        <TouchableOpacity style={styles.selectInput} onPress={() => setOptionPicker('approval')}>
                          <Text style={styles.inputText}>{approvalType}</Text>
                          <Ionicons name="chevron-down" size={16} color="#6b7280" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <View style={styles.row2}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.miniLabel}>Issue Qty <Text style={styles.required}>*</Text></Text>
                        <TextInput
                          style={styles.input}
                          value={l.issueQty}
                          onChangeText={(v) => updateLine(l.detail.ibreqdetailid, { issueQty: v })}
                          keyboardType="numeric"
                          placeholder="0"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.miniLabel}>Rate <Text style={styles.required}>*</Text></Text>
                        <TextInput
                          style={styles.input}
                          value={l.rate}
                          onChangeText={(v) => updateLine(l.detail.ibreqdetailid, { rate: v })}
                          keyboardType="numeric"
                          placeholder="0.00"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.miniLabel}>Amount</Text>
                        <Text style={styles.readOnlyValue}>₹{amount.toFixed(2)}</Text>
                      </View>
                    </View>
                    
                  </View>
                );
              })}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>E-way Bill & Transport</Text>
              <Text style={styles.label}>E-Way Bill Required? <Text style={styles.required}>*</Text></Text>
              <View style={styles.chipRow}>
                {(['NO', 'YES'] as const).map((v) => (
                  <TouchableOpacity
                    key={v}
                    style={[styles.chip, ewayRequired === v && styles.chipActive]}
                    onPress={() => setEwayRequired(v)}
                  >
                    <Text style={[styles.chipText, ewayRequired === v && styles.chipTextActive]}>{v}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              {ewayRequired === 'YES' && (
                <>
                  <Text style={styles.label}>E-Way Bill No. <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    style={styles.input}
                    value={ewayBillNo}
                    onChangeText={setEwayBillNo}
                    placeholder="12-digit e-way bill number"
                    keyboardType="number-pad"
                    maxLength={12}
                  />
                </>
              )}
              <View style={styles.row2}>
                <View style={{ flex: 1.4 }}>
                  <Text style={styles.label}>Transporter Name</Text>
                  <TextInput
                    style={styles.input}
                    value={transporterName}
                    onChangeText={setTransporterName}
                    placeholder="e.g. KPN PARCEL SERVICE"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Distance (km)</Text>
                  <TextInput
                    style={styles.input}
                    value={distance}
                    onChangeText={setDistance}
                    keyboardType="numeric"
                    placeholder="0"
                  />
                </View>
              </View>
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
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Ionicons name="log-out-outline" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Issue (Stock Out)</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <SitePickerModal
        visible={showSitePicker}
        title="Select Your Project (Issuing Site)"
        sites={mySites}
        onClose={() => setShowSitePicker(false)}
        onSelect={(s) => {
          setMySite(s);
          setShowSitePicker(false);
        }}
      />

      <OptionPickerModal
        visible={optionPicker !== null}
        title={
          optionPicker === 'material'
            ? 'Material Type'
            : optionPicker === 'approval'
              ? 'Approval Type'
              : optionPicker === 'mode'
                ? 'Mode of Transport'
                : 'Vehicle Type'
        }
        options={
          optionPicker === 'material'
            ? IST_MATERIAL_TYPES
            : optionPicker === 'approval'
              ? IST_APPROVAL_TYPES
              : optionPicker === 'mode'
                ? IST_TRANSPORT_MODES
                : IST_VEHICLE_TYPES
        }
        onClose={() => setOptionPicker(null)}
        onSelect={(v) => {
          if (optionPicker === 'material') setMaterialType(v);
          else if (optionPicker === 'approval') setApprovalType(v);
          else if (optionPicker === 'mode') setModeOfTransport(v);
          else if (optionPicker === 'vtype') setVehicleType(v);
          setOptionPicker(null);
        }}
      />

      <DatePickerModal
        visible={showRefDatePicker}
        onClose={() => setShowRefDatePicker(false)}
        selectedDate={refDate}
        onSelect={(d) => {
          setRefDate(d);
          setShowRefDatePicker(false);
        }}
        title="Reference Date"
      />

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

  siteFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  siteFilterText: { flex: 1, fontSize: 14, fontWeight: '600', color: '#111827' },
  siteFilterPlaceholder: { flex: 1, fontSize: 14, color: '#9ca3af' },

  reqCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
    gap: 6,
  },
  reqTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reqDocNo: { fontSize: 14, fontWeight: '700', color: '#003366' },
  badgePending: { backgroundColor: '#fef3c7', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  textPending: { color: '#b45309', fontSize: 10, fontWeight: '800' },
  reqRow: { flexDirection: 'row', justifyContent: 'space-between' },
  reqLabel: { fontSize: 12, color: '#6b7280' },
  reqValue: { fontSize: 12, fontWeight: '600', color: '#111827' },
  issueHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  issueHintText: { fontSize: 11, color: '#b45309', fontWeight: '600' },

  emptyWrap: { alignItems: 'center', marginTop: 60, gap: 10, paddingHorizontal: 30 },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center' },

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
  readOnlyValue: { fontSize: 14, fontWeight: '600', color: '#111827', paddingVertical: 10 },
  row2: { flexDirection: 'row', gap: 10 },

  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoCell: { width: '47%' },
  infoValue: { fontSize: 13, fontWeight: '700', color: '#111827' },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#003366', borderColor: '#003366' },
  chipText: { fontSize: 12, color: '#4b5563', fontWeight: '600' },
  chipTextActive: { color: '#fff' },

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
    backgroundColor: '#b45309',
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
