import { useEffect, useState } from 'react';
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
import { ItemPickerModal, SitePickerModal } from '@/components/site-transfer/IstPickers';
import { useUserContext } from '@/context/UserContext';
import { insertByKey, selectByKey } from '@/services/sqlitedb/db';
import {
  IST_REQUEST_TYPES,
  IstItem,
  IstSite,
  isoToDisplay,
  nextIstDocNo,
  nowStamp,
  todayIso,
} from '@/utils/siteTransfer';

/**
 * Inter Project Request — STEP 1 of Site-to-Site Transfer.
 * The requesting site asks another site for material: header (project,
 * request-to project, request type, ref no/date) + item lines (item, unit,
 * qty, due date). Saved to IBREQBASIC/IBREQDETAIL with ISSUEFLAG=0 so the
 * other site sees it in its pending-issue queue.
 */

interface RequestRow {
  ibreqbasicid: string;
  docid: string;
  docdate: string;
  refno: string;
  dctype: string;
  issueflag: string;
  fromprojname: string;
  toprojname: string;
  itemcount: number;
}

interface RequestLine {
  id: string;
  item: IstItem | null;
  qty: string;
  dueDate: string;
  remarks: string;
}

const newLine = (): RequestLine => ({
  id: `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  item: null,
  qty: '',
  dueDate: todayIso(),
  remarks: '',
});

export default function InterProjectRequest() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const { user } = useUserContext();

  const [showForm, setShowForm] = useState(false);
  const [requests, setRequests] = useState<RequestRow[]>([]);

  // Header state
  const [mySites, setMySites] = useState<IstSite[]>([]);
  const [allSites, setAllSites] = useState<IstSite[]>([]);
  const [fromSite, setFromSite] = useState<IstSite | null>(null);
  const [toSite, setToSite] = useState<IstSite | null>(null);
  const [requestType, setRequestType] = useState<string>('GENERAL');
  const [refNo, setRefNo] = useState('');
  const [refDate, setRefDate] = useState(todayIso());
  const [lines, setLines] = useState<RequestLine[]>([newLine()]);

  // Pickers
  const [sitePicker, setSitePicker] = useState<'from' | 'to' | null>(null);
  const [itemPickerLineId, setItemPickerLineId] = useState<string | null>(null);
  const [datePicker, setDatePicker] = useState<{ kind: 'ref' } | { kind: 'due'; lineId: string } | null>(null);
  const [items, setItems] = useState<IstItem[]>([]);

  useEffect(() => {
    try {
      const mine = selectByKey('select_ist_my_sites', [user?.mailid]) as IstSite[];
      const all = selectByKey('select_ist_all_sites', [user?.mailid, fromSite?.projectmastid]) as IstSite[];
      const itemList = selectByKey('select_ist_item_list', []) as IstItem[];
      setMySites(mine || []);
      setAllSites(all || []);
      setItems(itemList || []);
      if ((mine || []).length === 1) setFromSite(mine[0]);
    } catch (e) {
      console.error('IST request master load failed:', e);
    }
  }, [user?.mailid]);

  const loadRequests = (site: IstSite | null) => {
    if (!site) return setRequests([]);
    try {
      const rows = selectByKey('select_ist_requests_by_project', [site.projectmastid]) as RequestRow[];
      setRequests(rows || []);
    } catch (e) {
      console.error('IST request list failed:', e);
    }
  };

  useEffect(() => {
    loadRequests(fromSite);
  }, [fromSite?.projectmastid]);

  const updateLine = (id: string, patch: Partial<RequestLine>) => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleSave = () => {
    if (!fromSite) return showToast('Select your project (requesting site)', 'error');
    if (!toSite) return showToast('Select the Request To project', 'error');
    if (toSite.projectmastid === fromSite.projectmastid) {
      return showToast('Request To project must be a different site', 'error');
    }
    const validLines = lines.filter((l) => l.item && (parseFloat(l.qty) || 0) > 0);
    if (validLines.length === 0) return showToast('Add at least one item with quantity', 'error');
    for (const l of lines) {
      if (l.item && !((parseFloat(l.qty) || 0) > 0)) {
        return showToast(`Enter quantity for ${l.item.ITEMID}`, 'error');
      }
    }

    try {
      const id = `istreq_${Date.now()}`;
      const docNo = nextIstDocNo('request');
      const narration = `Requested To ${toSite.projid} For Ref.No. ${refNo || '-'} On ${isoToDisplay(todayIso())} - ${requestType}`;

      insertByKey('insert_ist_request', [
        id,
        fromSite.branchmastid || '',
        narration,
        refDate ? isoToDisplay(refDate) : '',
        refNo,
        toSite.branchmastid || '',
        toSite.branchid || '',
        docNo,
        requestType,
        isoToDisplay(todayIso()),
        fromSite.projid,
        user?.mailid || '',
        user?.mailid || '',
        nowStamp(),
        toSite.projectmastid,
        fromSite.projectmastid,
        'PENDING',
      ]);

      validLines.forEach((l, idx) => {
        insertByKey('insert_ist_request_detail', [
          `${id}_d${idx}`,
          id,
          isoToDisplay(l.dueDate),
          l.qty,
          l.item!.ITEMMASTERID,
          l.item!.UNITID,
          l.item!.ITEMDESC,
          l.item!.ITEMID,
        ]);
      });

      showToast(`Request ${docNo} saved — sent to ${toSite.projid}`, 'success');
      setShowForm(false);
      setToSite(null);
      setRefNo('');
      setRefDate(todayIso());
      setRequestType('GENERAL');
      setLines([newLine()]);
      loadRequests(fromSite);
    } catch (e) {
      console.error('IST request save failed:', e);
      showToast('Failed to save request', 'error');
    }
  };

  const renderRequest = ({ item }: { item: RequestRow }) => (
    <View style={styles.reqCard}>
      <View style={styles.reqTopRow}>
        <Text style={styles.reqDocNo}>{item.docid}</Text>
        <View style={[styles.statusBadge, item.issueflag === '1' ? styles.badgeIssued : styles.badgePending]}>
          <Text style={[styles.statusText, item.issueflag === '1' ? styles.textIssued : styles.textPending]}>
            {item.issueflag === '1' ? 'ISSUED' : 'PENDING ISSUE'}
          </Text>
        </View>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>To Project</Text>
        <Text style={styles.reqValue}>{item.toprojname || '-'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Date / Type</Text>
        <Text style={styles.reqValue}>{item.docdate} · {item.dctype || 'GENERAL'}</Text>
      </View>
      <View style={styles.reqRow}>
        <Text style={styles.reqLabel}>Items</Text>
        <Text style={styles.reqValue}>{item.itemcount}</Text>
      </View>
    </View>
  );

  console.log('fromSite', fromSite);
  

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          onPress={() => (showForm ? setShowForm(false) : router.back())}
          style={styles.iconBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Inter Project Request</Text>
          <Text style={styles.headerSub}>
            {showForm ? 'New material request to another site' : 'Requests raised by your site'}
          </Text>
        </View>
        {!showForm && (
          <TouchableOpacity style={styles.newBtn} onPress={() => setShowForm(true)}>
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.newBtnText}>New</Text>
          </TouchableOpacity>
        )}
      </View>

      {!showForm ? (
        <>
          <TouchableOpacity style={styles.siteFilter} onPress={() => setSitePicker('from')}>
            <Ionicons name="business-outline" size={16} color="#003366" />
            <Text style={fromSite ? styles.siteFilterText : styles.siteFilterPlaceholder}>
              {fromSite ? fromSite.projid : 'Select your project'}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#6b7280" />
          </TouchableOpacity>
          <FlatList
            data={requests}
            keyExtractor={(r) => r.ibreqbasicid}
            renderItem={renderRequest}
            contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 30 }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Ionicons name="paper-plane-outline" size={48} color="#d1d5db" />
                <Text style={styles.emptyText}>
                  {fromSite ? 'No requests yet. Tap New to raise one.' : 'Select your project to view requests.'}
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

              <Text style={styles.label}>Project Id. (your site) <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setSitePicker('from')}>
                <Text style={fromSite ? styles.inputText : styles.placeholder}>
                  {fromSite ? `${fromSite.projid}` : 'Select your project'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#6b7280" />
              </TouchableOpacity>
              {fromSite && <Text style={styles.branchHint}>Branch: {fromSite.branchid || '-'}</Text>}

              <Text style={styles.label}>Request To project <Text style={styles.required}>*</Text></Text>
              <TouchableOpacity style={styles.selectInput} onPress={() => setSitePicker('to')}>
                <Text style={toSite ? styles.inputText : styles.placeholder}>
                  {toSite ? `${toSite.projid}` : 'Select the site you are requesting from'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#6b7280" />
              </TouchableOpacity>
              {toSite && <Text style={styles.branchHint}>Request To Branch: {toSite.branchid || '-'}</Text>}

              <Text style={styles.label}>Request Type <Text style={styles.required}>*</Text></Text>
              <View style={styles.chipRow}>
                {IST_REQUEST_TYPES.map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chip, requestType === t && styles.chipActive]}
                    onPress={() => setRequestType(t)}
                  >
                    <Text style={[styles.chipText, requestType === t && styles.chipTextActive]}>{t}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Ref. No.</Text>
                  <TextInput style={styles.input} value={refNo} onChangeText={setRefNo} placeholder="Optional" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Ref. Date</Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setDatePicker({ kind: 'ref' })}>
                    <Text style={styles.inputText}>{isoToDisplay(refDate)}</Text>
                    <Ionicons name="calendar-outline" size={16} color="#6b7280" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Item Details</Text>
                <TouchableOpacity style={styles.addBtn} onPress={() => setLines((p) => [...p, newLine()])}>
                  <Ionicons name="add" size={16} color="#003366" />
                  <Text style={styles.addBtnText}>Add Item</Text>
                </TouchableOpacity>
              </View>

              {lines.map((line, idx) => (
                <View key={line.id} style={styles.lineCard}>
                  <View style={styles.lineHeaderRow}>
                    <Text style={styles.lineNo}>#{idx + 1}</Text>
                    {lines.length > 1 && (
                      <TouchableOpacity onPress={() => setLines((p) => p.filter((l) => l.id !== line.id))}>
                        <Ionicons name="trash-outline" size={18} color="#dc2626" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <Text style={styles.miniLabel}>Item Id. <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity style={styles.selectInput} onPress={() => setItemPickerLineId(line.id)}>
                    <Text style={line.item ? styles.inputText : styles.placeholder} numberOfLines={1}>
                      {line.item ? line.item.ITEMID : 'Select item'}
                    </Text>
                    <Ionicons name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>

                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Unit</Text>
                      <Text style={styles.readOnlyValue}>{line.item?.UNITID || '-'}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Qty <Text style={styles.required}>*</Text></Text>
                      <TextInput
                        style={styles.input}
                        value={line.qty}
                        onChangeText={(v) => updateLine(line.id, { qty: v })}
                        keyboardType="numeric"
                        placeholder="0"
                      />
                    </View>
                    <View style={{ flex: 1.4 }}>
                      <Text style={styles.miniLabel}>Due Date</Text>
                      <TouchableOpacity
                        style={styles.selectInput}
                        onPress={() => setDatePicker({ kind: 'due', lineId: line.id })}
                      >
                        <Text style={styles.inputText}>{isoToDisplay(line.dueDate)}</Text>
                        <Ionicons name="calendar-outline" size={14} color="#6b7280" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.miniLabel}>Remarks</Text>
                      <TextInput style={styles.input} value={line.remarks} onChangeText={(v) => updateLine(line.id, { remarks: v })} placeholder="Optional" />
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 10 }]}>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Ionicons name="paper-plane-outline" size={18} color="#fff" />
              <Text style={styles.saveBtnText}>Save Request</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <SitePickerModal
        visible={sitePicker !== null}
        title={sitePicker === 'from' ? 'Select Your Project' : 'Select Request To Project'}
        sites={sitePicker === 'from' ? mySites : allSites.filter((s) => s.projectmastid !== fromSite?.projectmastid)}
        onClose={() => setSitePicker(null)}
        onSelect={(s) => {
          if (sitePicker === 'from') setFromSite(s);
          else setToSite(s);
          setSitePicker(null);
        }}
      />

      <ItemPickerModal
        visible={itemPickerLineId !== null}
        items={items}
        onClose={() => setItemPickerLineId(null)}
        onSelect={(item) => {
          if (itemPickerLineId) updateLine(itemPickerLineId, { item });
          setItemPickerLineId(null);
        }}
      />

      <DatePickerModal
        visible={datePicker !== null}
        onClose={() => setDatePicker(null)}
        selectedDate={
          datePicker?.kind === 'ref'
            ? refDate
            : datePicker?.kind === 'due'
              ? lines.find((l) => l.id === datePicker.lineId)?.dueDate
              : undefined
        }
        onSelect={(d) => {
          if (datePicker?.kind === 'ref') setRefDate(d);
          else if (datePicker?.kind === 'due') updateLine(datePicker.lineId, { dueDate: d });
          setDatePicker(null);
        }}
        title="Select Date"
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
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  newBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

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
  statusBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgePending: { backgroundColor: '#fef3c7' },
  badgeIssued: { backgroundColor: '#dcfce7' },
  statusText: { fontSize: 10, fontWeight: '800' },
  textPending: { color: '#b45309' },
  textIssued: { color: '#15803d' },
  reqRow: { flexDirection: 'row', justifyContent: 'space-between' },
  reqLabel: { fontSize: 12, color: '#6b7280' },
  reqValue: { fontSize: 12, fontWeight: '600', color: '#111827' },

  emptyWrap: { alignItems: 'center', marginTop: 60, gap: 10, paddingHorizontal: 30 },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginVertical: 10 },

  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e5e7eb', gap: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: '#003366' },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 13, color: '#374151', fontWeight: '500' },
  miniLabel: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
  required: { color: '#dc2626' },
  branchHint: { fontSize: 11, color: '#6b7280', marginTop: -6 },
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

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  chipActive: { backgroundColor: '#003366', borderColor: '#003366' },
  chipText: { fontSize: 12, color: '#4b5563', fontWeight: '600' },
  chipTextActive: { color: '#fff' },

  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  addBtnText: { fontSize: 12, fontWeight: '700', color: '#003366' },

  lineCard: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, padding: 10, gap: 8 },
  lineHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lineNo: { fontSize: 12, fontWeight: '700', color: '#6b7280' },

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

  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  pickerContent: { width: '90%', maxWidth: 440, backgroundColor: '#fff', borderRadius: 14, padding: 16 },
  pickerTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14, color: '#111827' },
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
