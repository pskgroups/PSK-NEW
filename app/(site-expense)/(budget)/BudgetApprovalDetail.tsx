import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  TextInput,
  BackHandler,
  ActivityIndicator,
  Platform,
  Keyboard,
  KeyboardAvoidingView,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useNavigation } from '@react-navigation/native';
import {
  XIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  FileTextIcon,
  IndianRupeeIcon,
  MessageSquareIcon,
  InfoIcon,
  EyeIcon,
  ImageIcon,
} from '@/components/svg';
import NetInfo from '@react-native-community/netinfo';
import { useUserContext } from '@/context/UserContext';
import { deleteSiteExpenseByKey, insertSiteExpenseByKey, selectSiteExpenseByKey, updateSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatApprovalDateTime, formatExpenseDate, parseDate } from '@/utils/date';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import { updateUpseExpBasicAPI, updateUpseExpDetAPI, updateUpseRequestAPI, viewdocumentAPI, BudgetQuotationApprovalAPI } from '@/services/api/postAPI';
import * as FileSystem from 'expo-file-system/legacy';
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { GRNResultModal } from '@/components/ui/grn-result-modal';


interface BudgetApprovalListDetailsData {
  PROJID: string;
  QUOTNO: string;
  TOTREQAMT: number | string;
  UNPLANEXPBASICID: string;
  bcategory: string;
  exppurpose: string;
  justification: string;
  quotamt: number;
  reqamt: number;
  subcategory: string;
  submitted: string;
  vendorname: string;
  BRANCHID: string;
}

interface BudgetApprovalWorkflowData {
  UNEXPAPPDETAILID: string;
  UNPLANEXPBASICID: string;
  VSTATUS: string;
  AROLENAME: string;
  APPSEQUENCE: number;
  APPROVEDBY: string;
  APPROVEDON: string;
  APPREMARKS: string;
}

interface BudgetApprovalQuatationListData {
  vendorname: string;
  amount: number;
  objectid: string;
  docuploadfilename: string;
  quotappstatus: string;
  quotapprovedon: string;
  quotapprovedby: string;
  quotdocdetailid: string;
}

interface BudgetApprovedAmount {
  appsequence: number;
  firstname: string;
  rolename: string;
  appamt: number;
}

const getQuotationStatusValue = (q: BudgetApprovalQuatationListData): string =>
  String(q.quotappstatus ?? '').trim();

const getQuotationStatusIconKey = (status: string): string => {
  const normalized = status.toUpperCase();
  if (normalized === 'APPROVED' || normalized === 'YES') return 'APPROVED';
  if (normalized === 'REJECTED') return 'REJECTED';
  if (!status) return 'pending';
  return status;
};

const getQuotationStatusLabel = (status: string): string => {
  const normalized = status.toUpperCase();
  if (normalized === 'APPROVED' || normalized === 'YES') return 'Approved';
  if (normalized === 'REJECTED') return 'Rejected';
  if (!status || normalized === 'NO' || normalized === 'PENDING') return 'Pending';
  return status;
};

interface QuotationCardProps {
  q: BudgetApprovalQuatationListData;
  index: number;
  showQuotationCheckbox: boolean;
  isQuotationSelected: boolean;
  isNavigating: boolean;
  isViewingDocument: boolean;
  userrole: string;
  formatAmountINR: (val: unknown) => string;
  formatDate: (input: string | null | undefined) => string;
  onToggleQuotationSelected: (quotation: BudgetApprovalQuatationListData, index: number) => void;
  onViewQuotation: (vendor: string, quotationIndex: number) => void;
  onViewDocument: (doc: { documentId: string; fileName?: string }) => void;
  getStepStatusIcon: (status: string) => React.ReactNode;
}

const QuotationCard = memo(function QuotationCard({
  q,
  index,
  showQuotationCheckbox,
  isQuotationSelected,
  isNavigating,
  isViewingDocument,
  userrole,
  formatAmountINR,
  formatDate,
  onToggleQuotationSelected,
  onViewQuotation,
  onViewDocument,
  getStepStatusIcon,
}: QuotationCardProps) {
  const quotationStatus = getQuotationStatusValue(q);

  return (
    <View
      style={[
        styles.quotationBox,
        showQuotationCheckbox && isQuotationSelected && styles.quotationBoxSelected,
      ]}
    >
      <View style={styles.quotationHeaderRow}>
        {showQuotationCheckbox ? (
          <TouchableOpacity
            style={styles.quotationCheckboxHit}
            onPress={() => onToggleQuotationSelected(q, index)}
            activeOpacity={0.7}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isQuotationSelected }}
            accessibilityLabel={`Select quotation ${index + 1}`}
          >
            <View
              style={[
                styles.quotationCheckboxBox,
                isQuotationSelected && styles.quotationCheckboxBoxChecked,
              ]}
            >
              {isQuotationSelected ? (
                <Text style={styles.quotationCheckboxMark}>✓</Text>
              ) : null}
            </View>
          </TouchableOpacity>
        ) : null}
        <Text style={styles.quotationTitleInline}>Quotation {index + 1}</Text>
      </View>
      {(q.vendorname || q.amount) && (
        <View style={styles.quotationGrid}>
          {q.vendorname && (
            <View style={styles.quotationCell}>
              <Text style={styles.detailLabel}>Vendor</Text>
              <Text style={styles.gridValue}>{q.vendorname}</Text>
            </View>
          )}
          {q.amount && (
            <View style={styles.quotationCell}>
              <Text style={styles.detailLabel}>Amount</Text>
              <Text style={styles.amountCellValue}>
                ₹{formatAmountINR(q.amount)}
              </Text>
            </View>
          )}
          {userrole != 'SITE ACCOUNTANT ROLE' && (
            <TouchableOpacity
              style={styles.quotationInfoButton}
              onPress={() => onViewQuotation(q.vendorname, index)}
              disabled={isNavigating}
              activeOpacity={0.7}
            >
              {isNavigating ? (
                <ActivityIndicator size="small" color="#6b7280" />
              ) : (
                <InfoIcon width={20} height={20} color="#6b7280" />
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
      <View style={styles.photosSection}>
        <Text style={styles.sectionTitle}>Documentation Photo</Text>
        {q.objectid ? (
          <View style={styles.photoList}>
            <View style={styles.photoListItem}>
              <View style={styles.photoListItemContent}>
                <Text style={styles.photoItemNumber}>1</Text>
                <Text style={styles.photoDocdesc} numberOfLines={2}>
                  {q.docuploadfilename || 'Quotation Document'}
                </Text>
                <TouchableOpacity
                  style={styles.photoViewButton}
                  onPress={() =>
                    onViewDocument({
                      documentId: q.objectid,
                      fileName: q.docuploadfilename,
                    })
                  }
                  disabled={isViewingDocument}
                  activeOpacity={0.7}
                >
                  <EyeIcon
                    color={isViewingDocument ? '#9CA3AF' : '#003366'}
                    width={20}
                    height={20}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.emptyPhotoContainer}>
            <ImageIcon color="#9CA3AF" width={40} height={40} />
            <Text style={styles.emptyPhotoText}>No document found for this quotation</Text>
          </View>
        )}
      </View>
      <View style={[styles.quotationCell, styles.quotationStatusCell]}>
        <Text style={styles.detailLabel}>Quotation Status</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.stepIconWrap}>
            {getStepStatusIcon(getQuotationStatusIconKey(quotationStatus))}
          </View>
          <Text style={styles.stepStatusText}>
            {getQuotationStatusLabel(quotationStatus)}
          </Text>
        </View>
        {q.quotapprovedby ? (
          <Text style={styles.stepMeta}>Approved By: {q.quotapprovedby}</Text>
        ) : null}
        {q.quotapprovedon ? (
          <Text style={styles.stepDate}>Approved On: {formatDate(q.quotapprovedon)}</Text>
        ) : null}
      </View>
    </View>
  );
});

export default function BudgetApprovalDetailScreen() {
  const { height: windowHeight } = useWindowDimensions();
  /** Cap scrollable form height so header + actions stay inside the white card above the keyboard. */
  const dialogFormScrollMaxHeight = Math.min(windowHeight * 0.5, 380);

  const router = useRouter();
  const navigation = useNavigation();

  const { user } = useUserContext();
  const { UNPLANEXPBASICID, DOCID, Status, FIRSTNAME, userrole } = useLocalSearchParams();

  useEffect(() => {
    console.log("PARAM ID >>>", UNPLANEXPBASICID);

    if (UNPLANEXPBASICID) {
    }
  }, [UNPLANEXPBASICID]);

  // DB/API fields can be null; avoid crashing on `.toString()` / parsing.
  const formatAmountINR = (val: unknown): string => {
    if (val === null || val === undefined) return '0';
    const raw = typeof val === 'string' ? val : String(val);
    const n = parseInt(raw, 10);
    if (Number.isNaN(n)) return '0';
    return n.toLocaleString('en-IN');
  };

  const request = UNPLANEXPBASICID;
  const { toasts, showToast, removeToast } = useToast();

  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [modifiedAmount, setModifiedAmount] = useState('');
  const modifiedAmountInputRef = useRef<TextInput>(null);
  const approvalRemarksInputRef = useRef<TextInput>(null);
  const rejectRemarksInputRef = useRef<TextInput>(null);
  /** Android: after IME is dismissed while the field stays focused, the next tap must refocus to show the keyboard again. */
  const androidKeyboardJustHiddenRef = useRef(false);

  const refocusTextInputIfKeyboardWasHidden = (inputRef: { current: TextInput | null }) => {
    if (Platform.OS !== 'android') return;
    if (!androidKeyboardJustHiddenRef.current) return;
    androidKeyboardJustHiddenRef.current = false;
    const input = inputRef.current;
    if (!input) return;
    input.blur();
    requestAnimationFrame(() => input.focus());
  };

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      androidKeyboardJustHiddenRef.current = false;
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      androidKeyboardJustHiddenRef.current = true;
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!showApprovalDialog && !showRejectDialog) {
      androidKeyboardJustHiddenRef.current = false;
    }
  }, [showApprovalDialog, showRejectDialog]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [budgetApprovalListDetails, setBudgetApprovalListDetails] = useState<BudgetApprovalListDetailsData[]>([]);
  const [budgetApprovalWorkflow, setBudgetApprovalWorkflow] = useState<BudgetApprovalWorkflowData[]>([]);
  const [budgetApprovalQuatationList, setBudgetApprovalQuatationList] = useState<BudgetApprovalQuatationListData[]>([]);
  const [budgetApprovalTimeline, setBudgetApprovalTimeline] = useState<BudgetApprovalWorkflowData[]>([]);
  const [approvedAmount, setApprovedAmount] = useState<BudgetApprovedAmount>({
    appsequence: 0,
    firstname: '',
    rolename: '',
    appamt: 0,
  });
  const [approvalStatus, setApprovalStatus] = useState<string>('');
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);
  const [navigatingQuotationIndex, setNavigatingQuotationIndex] = useState<number | null>(null);
  /** Exactly one quotation may be chosen before approve (pending or rejected re-approval); `null` means none selected. */
  const [selectedQuotationIndex, setSelectedQuotationIndex] = useState<number | null>(null);

  useEffect(() => {
    const sub = navigation.addListener('blur', () => {
      setNavigatingQuotationIndex(null);
    });
    return sub;
  }, [navigation]);

  useEffect(() => {
    setSelectedQuotationIndex(null);
  }, [budgetApprovalQuatationList]);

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

  const initialListData = [
    user?.mailid,
    request,
    user?.rolename,
    user?.rolename,
    user?.mailid,
  ]
  useEffect(() => {
    if (!request) return;
    if (!user?.mailid) return;
    if (!user?.rolename) return;



    console.log("INITIAL QUERY DATA >>>", initialListData);

    BudgetApprovalListDetails(initialListData);
    BudgetApprovalTimeline(request);
    BudgetApprovalWorkflow(request);
    BudgetApprovalQuatationList(request);
    BudgetApprovedAmountDetail(request);
  }, [request, user]);

  const BudgetApprovalListDetails = (data: any) => {
    console.log('data', data);
    const resultCardCount: BudgetApprovalListDetailsData[] = selectSiteExpenseByKey("Select_BudgetApprovalList_Detail", data) as BudgetApprovalListDetailsData[];
    console.log('resultCardCountListDetails', resultCardCount);
    if (!resultCardCount?.length) {
      setBudgetApprovalListDetails([]);
      return;
    }

    const bcategoryStr = resultCardCount[0]?.bcategory ?? '';
    const uniqueValue = Array.from(
      new Set(
        String(bcategoryStr)
          .split(',')
          .map((item: string) => item.trim())
          .filter(Boolean),
      ),
    ).join(', ');

    const finalresult = [...resultCardCount];
    finalresult[0] = { ...finalresult[0], bcategory: uniqueValue };
    setBudgetApprovalListDetails(finalresult);
  }

  const BudgetApprovalTimeline = (data: any) => {
    const resultCardCount: BudgetApprovalWorkflowData[] = selectSiteExpenseByKey("Select_BudgetList_Approval_Timeline", data) as BudgetApprovalWorkflowData[];
    setBudgetApprovalTimeline(resultCardCount);
    console.log('resultCardCountTimeline', resultCardCount);
  }

  const BudgetApprovalWorkflow = (data: any) => {
    const resultCardCount: BudgetApprovalWorkflowData[] = selectSiteExpenseByKey("Select_BudgetList_Approval_workflow", data) as BudgetApprovalWorkflowData[];
    console.log('resultCardCountWorkFlow', resultCardCount);
    setBudgetApprovalWorkflow(resultCardCount);
  }

  const BudgetApprovalQuatationList = (data: any) => {
    const resultCardCount: BudgetApprovalQuatationListData[] = selectSiteExpenseByKey("Select_BudgetList_Quatation_List", data) as BudgetApprovalQuatationListData[];
    setBudgetApprovalQuatationList(resultCardCount);
  }

  const BudgetApprovedAmountDetail = (data: any) => {
    const resultCardCount: BudgetApprovedAmount[] = selectSiteExpenseByKey(
      "Select_Budget_Approved_Amount_Detail",
      data
    ) as BudgetApprovedAmount[];
    if (!resultCardCount?.length) {
      setApprovedAmount({
        appsequence: 0,
        firstname: '',
        rolename: '',
        appamt: 0,
      });
      return;
    }
    setApprovedAmount(resultCardCount[0]);
  }

  const formatQuotationApprovalDateTime = (date: Date): string =>
    formatApprovalDateTime(date).replace(/\//g, '-');

  const getSelectedQuotation = (): BudgetApprovalQuatationListData | null => {
    if (selectedQuotationIndex === null) return null;
    if (
      selectedQuotationIndex < 0 ||
      selectedQuotationIndex >= budgetApprovalQuatationList.length
    ) {
      return null;
    }
    return budgetApprovalQuatationList[selectedQuotationIndex];
  };

  const buildQuotationApprovalBody = (
    quotappstatus: 'APPROVED' | 'REJECTED',
  ) => {
    const selected = getSelectedQuotation();
    if (!selected?.quotdocdetailid) return null;

    return {
      quotappstatus,
      quotapprovedon: formatQuotationApprovalDateTime(new Date()),
      quotapprovedby: user?.firstname ?? '',
      quotdocdetailid:
        Number(selected.quotdocdetailid) || selected.quotdocdetailid,
    };
  };

  const updateQuotationApprovalLocally = (
    quotdocdetailid: string,
    quotappstatus: string,
    quotapprovedon: string,
    quotapprovedby: string,
  ) => {
    updateSiteExpenseByKey('update_quotdocdetail_approval', [
      quotappstatus,
      quotapprovedon,
      quotapprovedby,
      quotdocdetailid,
    ]);
    setBudgetApprovalQuatationList((prev) =>
      prev.map((q) =>
        String(q.quotdocdetailid) === String(quotdocdetailid)
          ? { ...q, quotappstatus, quotapprovedon, quotapprovedby }
          : q,
      ),
    );
  };

  const saveQuotationApprovalLocally = (data: {
    quotdocdetailid: string;
    unplanexpbasicid: string;
    quotappstatus: string;
    quotapprovedon: string;
    quotapprovedby: string;
  }) => {
    deleteSiteExpenseByKey('delete_quotdocdetail_approval_post', [
      data.quotdocdetailid,
    ]);
    const rowId = insertSiteExpenseByKey('insert_quotdocdetail_approval_post', [
      null as any,
      data.quotdocdetailid,
      data.unplanexpbasicid,
      data.quotappstatus,
      data.quotapprovedon,
      data.quotapprovedby
    ]);
    console.log('Quotation approval saved locally with id:', rowId);
    return rowId;
  };

  const submitQuotationApproval = async (
    quotappstatus: 'APPROVED' | 'REJECTED',
  ): Promise<boolean> => {
    if (budgetApprovalQuatationList.length === 0) return true;
    if (!isQuotationSelectionValidForApprove()) return false;

    const body = buildQuotationApprovalBody(quotappstatus);
    if (!body) return false;

    const quotdocdetailid = String(body.quotdocdetailid);
    updateQuotationApprovalLocally(
      quotdocdetailid,
      body.quotappstatus,
      body.quotapprovedon,
      body.quotapprovedby,
    );

    const localPayload = {
      quotdocdetailid,
      unplanexpbasicid: String(request ?? ''),
      quotappstatus: body.quotappstatus,
      quotapprovedon: body.quotapprovedon,
      quotapprovedby: body.quotapprovedby,
    };

    try {
      const networkState = await NetInfo.fetch();
      if (!networkState.isConnected) {
        saveQuotationApprovalLocally(localPayload);
        return true;
      }

      const response = await BudgetQuotationApprovalAPI(body);
      if (response) return true;

      saveQuotationApprovalLocally(localPayload);
      return true;
    } catch (error) {
      console.error('Quotation approval submission error:', error);
      try {
        saveQuotationApprovalLocally(localPayload);
        return true;
      } catch (saveError) {
        console.error('Quotation approval local save error:', saveError);
        return false;
      }
    }
  };

  const saveApprovalLocally = (data: {
    unplanexpbasicid: string;
    userid: string;
    rolename: string;
    approvedon: string;
    approvedby: string;
    firstname: string;
    vstatus: string;
    remarks: string;
    appamt?: string;
    appsequence?: string;
  }) => {
    // UNPLANEXPBASICAPPROVALID is INTEGER PRIMARY KEY AUTOINCREMENT.
    // Pass null so SQLite generates the id; passing a string was silently
    // dropped by INSERT OR IGNORE (datatype mismatch), so nothing was saved.
    const rowId = insertSiteExpenseByKey('insert_unplanexpbasic_approval_post', [
      null as any,
      data.unplanexpbasicid ?? '',
      data.userid ?? '',
      data.rolename ?? '',
      data.approvedon ?? '',
      data.approvedby ?? '',
      data.firstname ?? '',
      data.vstatus ?? '',
      data.remarks ?? '',
      data.appamt ?? '',
      data.appsequence ?? '',
    ]);
    console.log('Budget approval saved locally with id:', rowId);
    return rowId;
  };

  const isSyncingQuotationApprovalsRef = useRef(false);
  const syncPendingQuotationApprovalsToServer = async () => {
    if (isSyncingQuotationApprovalsRef.current) return;
    isSyncingQuotationApprovalsRef.current = true;
    try {
      const pendingRecords = selectSiteExpenseByKey(
        'force_sync_quotdocdetail_approval_post',
        [],
      ) as any[];

      if (!pendingRecords || pendingRecords.length === 0) return;

      console.log(
        `Syncing ${pendingRecords.length} pending quotation approval(s)...`,
      );

      for (const record of pendingRecords) {
        try {
          const reqBody = {
            quotappstatus: record.QUOTAPPSTATUS,
            quotapprovedon: record.QUOTAPPROVEDON,
            quotapprovedby: record.QUOTAPPROVEDBY,
            quotdocdetailid:
              Number(record.QUOTDOCDETAILID) || record.QUOTDOCDETAILID,
            rolename: record.ROLENAME,
          };

          const response = await BudgetQuotationApprovalAPI(reqBody);
          if (!response) {
            console.log(
              'Skip quotation sync (no response) for quotdocdetailid:',
              record.QUOTDOCDETAILID,
            );
            continue;
          }

          deleteSiteExpenseByKey('delete_quotdocdetail_approval_post', [
            record.QUOTDOCDETAILID,
          ]);
          console.log(
            'Synced & cleared local quotation approval for quotdocdetailid:',
            record.QUOTDOCDETAILID,
          );
        } catch (apiErr) {
          console.log('Pending quotation approval sync error:', apiErr);
        }
      }
    } catch (e) {
      console.log('syncPendingQuotationApprovalsToServer error:', e);
    } finally {
      isSyncingQuotationApprovalsRef.current = false;
    }
  };

  // Sync any pending offline budget approvals to the server.
  // Called on mount (if online) and whenever connectivity is restored.
  const isSyncingPendingRef = useRef(false);
  const syncPendingApprovalsToServer = async () => {
    if (isSyncingPendingRef.current) return;
    isSyncingPendingRef.current = true;
    try {
      const pendingRecords = selectSiteExpenseByKey(
        'force_sync_unplanexpbasic_approval_post',
        [],
      ) as any[];

      if (!pendingRecords || pendingRecords.length === 0) return;

      console.log(
        `Syncing ${pendingRecords.length} pending budget approval(s)...`,
      );

      for (const record of pendingRecords) {
        try {
          const reqBody = {
            userid: record.USERID,
            rolename: record.ROLENAME,
            unplanexpbasicid: record.UNPLANEXPBASICID,
            approvedon: record.APPROVEDON,
            approvedby: record.APPROVEDBY,
            firstname: record.FIRSTNAME,
            vstatus: record.VSTATUS,
            remarks: record.REMARKS || '',
          };

          const response = await updateUpseRequestAPI(reqBody);
          if (!response) {
            console.log(
              'Skip sync (no response) for id:',
              record.UNPLANEXPBASICAPPROVALID,
            );
            continue;
          }

          // For APPROVE flow, also push the modified amount updates if present.
          if (record.VSTATUS === 'YES' && record.APPAMT) {
            const amtBody = {
              appamt: String(record.APPAMT).replace(/,/g, '').trim(),
              unplanexpbasicid: record.UNPLANEXPBASICID,
            };
            await updateUpseExpBasicAPI(amtBody);
            await updateUpseExpDetAPI(amtBody);
          }

          deleteSiteExpenseByKey('delete_unplanexpbasic_approval_post', [
            record.UNPLANEXPBASICAPPROVALID,
          ]);
          console.log(
            'Synced & cleared local budget approval id:',
            record.UNPLANEXPBASICAPPROVALID,
          );
        } catch (apiErr) {
          console.log('Pending budget approval sync error:', apiErr);
        }
      }
    } catch (e) {
      console.log('syncPendingApprovalsToServer error:', e);
    } finally {
      isSyncingPendingRef.current = false;
    }
  };

  // Auto-sync on connectivity changes (offline -> online) and on initial mount.
  useEffect(() => {
    let wasOffline = false;

    NetInfo.fetch().then((state) => {
      if (state.isConnected) {
        void syncPendingQuotationApprovalsToServer();
        void syncPendingApprovalsToServer();
      } else {
        wasOffline = true;
      }
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        if (wasOffline) {
          wasOffline = false;
          console.log(
            'Connection restored — syncing pending budget and quotation approvals',
          );
          void syncPendingQuotationApprovalsToServer();
          void syncPendingApprovalsToServer();
        }
      } else {
        wasOffline = true;
      }
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const handleApprove = async () => {
    if (!isQuotationSelectionValidForApprove()) {
      showToast(
        'Please select exactly one vendor quotation before approving.',
        'error',
      );
      return;
    }
    const approvedon = formatApprovalDateTime(new Date());
    const normalizedModifiedAmount = String(modifiedAmount ?? '').replace(/,/g, '').trim();
    const body = {
      userid: user?.mailid,
      rolename: userrole,
      unplanexpbasicid: request,
      approvedon: approvedon,
      firstname: user?.firstname,
      approvedby: user?.firstname,
      vstatus: 'YES',
      remarks: approvalRemarks,
    }

    setIsSubmitting(true);
    try {
      const quotationSubmitted = await submitQuotationApproval('APPROVED');
      if (!quotationSubmitted) {
        showToast(
          'Unable to submit quotation approval. Please try again.',
          'error',
        );
        return;
      }

      const networkState = await NetInfo.fetch();

      if (!networkState.isConnected) {
        saveApprovalLocally({
          unplanexpbasicid: String(request ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(userrole ?? ''),
          approvedon: approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'YES',
          remarks: approvalRemarks,
          appamt: normalizedModifiedAmount,
        });
        setShowApprovalDialog(false);
        setResultModalType('success');
        setResultModalTitle('Approval Saved Locally');
        setResultModalMessage(
          'Approval saved locally. Will sync when online.',
        );
        setShowResultModal(true);
        return;
      }

      const response = await updateUpseRequestAPI(body);

      if (response) {
        const body2 = {
          appamt: normalizedModifiedAmount,
          unplanexpbasicid: request,
        }
        const response2 = await updateUpseExpBasicAPI(body2);
        if (response2) {
          console.log('response2', response2);
        } else {
          console.log('response2 failed');
        }
        const body3 = {
          appamt: normalizedModifiedAmount,
          unplanexpbasicid: request,
        }
        const response3 = await updateUpseExpDetAPI(body3);
        if (response3) {
          console.log('response3', response3);
        } else {
          console.log('response3 failed');
        }

        setShowApprovalDialog(false);
        setResultModalType('success');
        setResultModalTitle('Budget Request Approved Successfully!');
        setResultModalMessage('Your Budget Request has been approved successfully.');
        setShowResultModal(true);
      } else {
        saveApprovalLocally({
          unplanexpbasicid: String(request ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(userrole ?? ''),
          approvedon: approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'YES',
          remarks: approvalRemarks,
          appamt: normalizedModifiedAmount,
        });
        setShowApprovalDialog(false);
        setResultModalType('success');
        setResultModalTitle('Approval Saved Locally');
        setResultModalMessage(
          'Approval saved locally. Will sync when online.',
        );
        setShowResultModal(true);
      }
    } catch (error) {
      console.error('Approve submission error:', error);
      try {
        saveApprovalLocally({
          unplanexpbasicid: String(request ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(userrole ?? ''),
          approvedon: approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'YES',
          remarks: approvalRemarks,
          appamt: normalizedModifiedAmount,
        });
        setShowApprovalDialog(false);
        setResultModalType('success');
        setResultModalTitle('Approval Saved Locally');
        setResultModalMessage(
          'Approval saved locally. Will sync when online.',
        );
        setShowResultModal(true);
      } catch (saveError) {
        console.error('Approval Save Error:', saveError);
        setResultModalType('error');
        setResultModalTitle('Budget Request Approval Failed');
        setResultModalMessage(
          'Unable to approve Budget Request. Please try again or check your connection.',
        );
        setShowResultModal(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const handleReject = async () => {
    if (
      budgetApprovalQuatationList.length > 0 &&
      !isQuotationSelectionValidForApprove()
    ) {
      showToast(
        'Please select exactly one vendor quotation before rejecting.',
        'error',
      );
      return;
    }

    const approvedon = formatApprovalDateTime(new Date());
    const body = {
      userid: user?.mailid,
      rolename: userrole,
      unplanexpbasicid: request,
      approvedon: approvedon,
      approvedby: user?.firstname,
      firstname: user?.firstname,
      vstatus: 'REJECTED',
      remarks: rejectRemarks,
    }

    setIsSubmitting(true);
    try {
      const quotationSubmitted = await submitQuotationApproval('REJECTED');
      if (!quotationSubmitted) {
        showToast(
          'Unable to submit quotation rejection. Please try again.',
          'error',
        );
        return;
      }

      const networkState = await NetInfo.fetch();

      if (!networkState.isConnected) {
        saveApprovalLocally({
          unplanexpbasicid: String(request ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(userrole ?? ''),
          approvedon: approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'REJECTED',
          remarks: rejectRemarks,
        });
        setShowRejectDialog(false);
        setResultModalType('success');
        setResultModalTitle('Rejection Saved Locally');
        setResultModalMessage(
          'Rejection saved locally. Will sync when online.',
        );
        setShowResultModal(true);
        return;
      }

      const response = await updateUpseRequestAPI(body);

      if (response) {
        setShowRejectDialog(false);
        setResultModalType('success');
        setResultModalTitle('Budget Request Rejected Successfully!');
        setResultModalMessage('Your Budget Request has been rejected successfully.');
        setShowResultModal(true);
      } else {
        saveApprovalLocally({
          unplanexpbasicid: String(request ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(userrole ?? ''),
          approvedon: approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'REJECTED',
          remarks: rejectRemarks,
        });
        setShowRejectDialog(false);
        setResultModalType('success');
        setResultModalTitle('Rejection Saved Locally');
        setResultModalMessage(
          'Rejection saved locally. Will sync when online.',
        );
        setShowResultModal(true);
      }
    } catch (error) {
      console.error('Reject submission error:', error);
      try {
        saveApprovalLocally({
          unplanexpbasicid: String(request ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(userrole ?? ''),
          approvedon: approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'REJECTED',
          remarks: rejectRemarks,
        });
        setShowRejectDialog(false);
        setResultModalType('success');
        setResultModalTitle('Rejection Saved Locally');
        setResultModalMessage(
          'Rejection saved locally. Will sync when online.',
        );
        setShowResultModal(true);
      } catch (saveError) {
        console.error('Rejection Save Error:', saveError);
        setResultModalType('error');
        setResultModalTitle('Budget Request Rejection Failed');
        setResultModalMessage(
          'Unable to reject Budget Request. Please try again or check your connection.',
        );
        setShowResultModal(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  const getStepStatusIcon = (status: any) => {
    switch (status) {
      case 'YES':
      case 'APPROVED':
        return <CheckCircleIcon width={20} height={20} color="#16a34a" />;
      case 'NO':
      case 'REJECTED':
        return <XCircleIcon width={20} height={20} color="#dc2626" />;
      case 'pending':
        return <ClockIcon width={20} height={20} color="#2563eb" />;
      case 'not_reached':
        return <View style={styles.stepDot} />;
    }
  };

  const getStepStatusStyle = (status: any) => {
    switch (status) {
      case 'approved':
        return styles.stepApproved;
      case 'rejected':
        return styles.stepRejected;
      case 'pending':
        return styles.stepPending;
      case 'not_reached':
        return styles.stepNotReached;
    }
  };

  const formatDate = (input: string | null | undefined): string => {
    if (input == null || String(input).trim() === '') return '';
    const s = String(input).trim();
    const slashFmt =
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{1,2})(?::\d{1,2}(?:\.\d+)?)?)?$/;
    const m = s.match(slashFmt);
    let date: Date | null = null;
    if (m) {
      const day = Number(m[1]);
      const month = Number(m[2]);
      const year = Number(m[3]);
      const hours = m[4] !== undefined ? Number(m[4]) : 0;
      const minutes = m[5] !== undefined ? Number(m[5]) : 0;
      date = new Date(year, month - 1, day, hours, minutes);
      if (Number.isNaN(date.getTime())) date = null;
    } else {
      date = parseDate(s);
    }
    if (!date) return s;
    const options: Intl.DateTimeFormatOptions = {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    };
    return date.toLocaleString('en-GB', options).replace(',', '');
  };


  const toggleQuotationSelected = useCallback((_: BudgetApprovalQuatationListData, index: number) => {
    setSelectedQuotationIndex((prev) => (prev === index ? null : index));
  }, []);

  const isQuotationSelectionValidForApprove = (): boolean => {
    if (budgetApprovalQuatationList.length === 0) return true;
    if (selectedQuotationIndex === null) return false;
    return (
      selectedQuotationIndex >= 0 &&
      selectedQuotationIndex < budgetApprovalQuatationList.length
    );
  };

  const handleViewQuotation = useCallback((vendor: string, quotationIndex: number) => {
    setNavigatingQuotationIndex(quotationIndex);
    setTimeout(() => {
      router.navigate({
        pathname: '/(site-expense)/(budget)/BudgetVerification',
        params: {
          budgetApprovalListDetails: JSON.stringify(budgetApprovalListDetails),
          vendor: vendor,
          userrole: userrole,
          UNPLANEXPBASICID: UNPLANEXPBASICID,
          DOCID: DOCID,
          Status: Status,
          FIRSTNAME: FIRSTNAME,
        },
      });
    }, 0);
  }, [DOCID, FIRSTNAME, Status, UNPLANEXPBASICID, budgetApprovalListDetails, router, userrole]);

  const handleViewDocument = useCallback(async (doc: { documentId: string; fileName?: string }) => {
    const docId = doc.documentId != null ? String(doc.documentId).trim() : '';
    if (!docId || docId === '0') {
      showToast('Document not available (file ID missing or invalid)', 'error');
      return;
    }

    try {
      setViewingDocumentId(docId);
      const blob = await viewdocumentAPI(docId);
      if (!blob) {
        showToast('Unable to load document. It may no longer be available.', 'error');
        return;
      }

      const fileExtension = getFileExtension(doc.fileName) || 'file';
      const cleanFileName = doc.fileName
        ?.replace(/[^a-z0-9._-]/gi, '_')
        .split('/')
        .pop()
        ?.split('\\')
        .pop() || `document_${Date.now()}.${fileExtension}`;

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (isImageFile(doc.fileName)) {
          const imageObjectUrl = window.URL.createObjectURL(blob);
          router.push({
            pathname: '/(inventory)/(direct-purchase)/image-preview',
            params: {
              imageUri: encodeURIComponent(imageObjectUrl),
              title: encodeURIComponent(cleanFileName),
            },
          });
          return;
        }
        downloadBlobOnWeb(blob, cleanFileName);
        return;
      }

      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onloadend = () => {
          const result = reader.result as string;
          const base64Data = result.includes(',') ? result.split(',')[1] : result;
          resolve(base64Data);
        };
        reader.readAsDataURL(blob);
      });

      const documentDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      if (!documentDir) throw new Error('Document directory not available');

      const fileUri = `${documentDir}${cleanFileName}`;
      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (isImageFile(doc.fileName)) {
        router.push({
          pathname: '/(inventory)/(direct-purchase)/image-preview',
          params: {
            imageUri: encodeURIComponent(fileUri),
            title: encodeURIComponent(cleanFileName),
          },
        });
        return;
      }

      if (Platform.OS === 'android') {
        const mimeType = getMimeTypeByExtension(fileExtension);
        const saved = await saveFileToAndroidDownloads(cleanFileName, mimeType, base64, showToast);
        if (saved) return;
      }

      showToast(`File saved in app storage: ${cleanFileName}`, 'success');
    } catch (err) {
      console.error('Error viewing document:', err);
      showToast('Failed to open document.', 'error');
    } finally {
      setViewingDocumentId(null);
    }
  }, [showToast, router]);

  return (
    <><View style={styles.overlay}>
      <View style={styles.sheet}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Budget Request Details</Text>
              <Text style={styles.headerSub}>ID: {DOCID}</Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/(modules)/modules"); 
                }
              }}
              style={styles.closeBtn}
              accessibilityLabel="Close"
              accessibilityRole="button"
            >
              <XIcon width={20} height={20} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.statusRow}>
            {Status === 'APPROVED' && (
              <View style={styles.badgeApproved}>
                <CheckCircleIcon width={12} height={12} color="#fff" />
                <Text style={styles.badgeText}>Approved</Text>
              </View>
            )}
            {Status === 'REJECTED' && (
              <View style={styles.badgeRejected}>
                <XCircleIcon width={12} height={12} color="#fff" />
                <Text style={styles.badgeText}>Rejected</Text>
              </View>
            )}
            {Status === 'PENDING' && (
              <View style={styles.badgePending}>
                <ClockIcon width={12} height={12} color="#fff" />
                <Text style={styles.badgeText}>In Progress</Text>
              </View>
            )}
          </View>
        </View>

        {budgetApprovalListDetails.length > 0 ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Amount Card */}
            <View style={styles.card}>
              <View style={styles.amountCardInner}>
                <View style={styles.amountIconWrap}>
                  <IndianRupeeIcon width={24} height={24} color="#2563eb" />
                </View>
                <View style={styles.amountContent}>
                  <Text style={styles.amountLabel}>Requested Amount</Text>
                  <Text style={styles.amountValue}>
                    ₹{formatAmountINR(budgetApprovalListDetails[0]?.reqamt)}
                  </Text>
                  {/* {request.finalAmount !== request.estimatedAmount && (
              <Text style={styles.modifiedText}>Modified to: ₹{request.finalAmount.toLocaleString('en-IN')}</Text>
            )} */}
                </View>
              </View>
              <View style={[styles.gridRow, styles.gridRowSpacing]}>
                <View style={styles.gridCell}>
                  <Text style={styles.gridLabel}>Executive</Text>
                  <Text style={styles.gridValue}>{FIRSTNAME}</Text>
                </View>
                <View style={styles.gridCell}>
                  <Text style={styles.gridLabel}>Submitted</Text>
                  <Text style={styles.gridValue}>
                    {formatExpenseDate(budgetApprovalListDetails[0].submitted)}
                  </Text>
                </View>
              </View>
              {/* Approved Amount */}
              <View style={styles.gridRow}>
                <View style={styles.gridCell}>
                  <Text style={styles.gridLabel}>Approved Amount</Text>
                  <Text style={styles.gridValue}>₹{formatAmountINR(approvedAmount.appamt)}</Text>
                </View>
                <View style={styles.gridCell}>
                  <Text style={styles.gridLabel}>Approved By</Text>
                  <Text style={styles.gridValue}>
                    {approvedAmount.firstname
                      ? `${approvedAmount.firstname}${approvedAmount.rolename ? ` (${approvedAmount.rolename})` : ''}`
                      : '-'}
                  </Text>
                </View>
              </View>
            </View>


            {/* Category & Project */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Category & Project</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Category</Text>
                <Text style={styles.detailValue}>{budgetApprovalListDetails[0].bcategory}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Sub-Category</Text>
                <Text style={[styles.detailValue, styles.subCategoryText]}>{budgetApprovalListDetails[0].subcategory}</Text>
              </View>
              <View style={[styles.detailRow, styles.detailRowLast]}>
                <Text style={styles.detailLabel}>Project</Text>
                <Text style={styles.detailValue}>{budgetApprovalListDetails[0].PROJID}</Text>
              </View>
            </View>

            {/* Purpose & Justification */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Purpose & Justification</Text>
              <View style={styles.block}>
                <Text style={styles.detailLabel}>Purpose</Text>
                <Text style={styles.bodyText}>{budgetApprovalListDetails[0].exppurpose}</Text>
              </View>
              <View style={[styles.block, styles.blockBorder]}>
                <Text style={styles.detailLabel}>Justification</Text>
                <Text style={styles.bodyText}>{budgetApprovalListDetails[0].justification}</Text>
              </View>
            </View>

            {/* Timeline */}
            {/* {budgetApprovalListDetails[0].duration && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Timeline</Text>
                <View style={styles.timelineBox}>
                  <CalendarIcon width={24} height={24} color="#2563eb" />
                  <View style={styles.timelineContent}>
                    <Text style={styles.detailLabel}>Start Date</Text>
                    <Text style={styles.gridValue}>
                      {new Date(request.startDate).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </Text>
                    <Text style={styles.durationText}>Duration: {request.duration} days</Text>
                  </View>
                </View>
              </View>
            )} */}

            {/* Vendor Quotations */}
            {budgetApprovalQuatationList.length > 0 && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Vendor Quotations</Text>
                {(Status === 'PENDING' || Status === 'REJECTED') &&
                  budgetApprovalQuatationList.length > 0 &&
                  userrole != 'SITE ACCOUNTANT ROLE' && (
                    <Text style={styles.quotationSelectHint}>
                      Select one quotation to approve this budget request.
                    </Text>
                  )}
                {budgetApprovalQuatationList.map((q, index: number) => (
                  <QuotationCard
                    key={`${q.objectid || q.vendorname || 'quotation'}-${index}`}
                    q={q}
                    index={index}
                    showQuotationCheckbox={
                      (Status === 'PENDING' || Status === 'REJECTED') &&
                      userrole != 'SITE ACCOUNTANT ROLE'
                    }
                    isQuotationSelected={selectedQuotationIndex === index}
                    isNavigating={navigatingQuotationIndex === index}
                    isViewingDocument={viewingDocumentId === q.objectid}
                    userrole={String(userrole ?? '')}
                    formatAmountINR={formatAmountINR}
                    formatDate={formatDate}
                    onToggleQuotationSelected={toggleQuotationSelected}
                    onViewQuotation={handleViewQuotation}
                    onViewDocument={handleViewDocument}
                    getStepStatusIcon={getStepStatusIcon}
                  />
                ))}
              </View>
            )}

            {/* Approval Workflow */}
            <View style={styles.workflowCard}>
              <View style={styles.workflowHeader}>
                <Text style={styles.workflowTitle}>Approval Workflow Progress</Text>
                <Text style={styles.workflowSub}>{(budgetApprovalListDetails[0].bcategory)}</Text>
              </View>
              <View style={styles.stepList}>
                {budgetApprovalWorkflow.map((step, index: number) => (
                  <View key={index} style={[styles.stepRow, getStepStatusStyle(step.VSTATUS)]}>
                    <View style={styles.stepIconWrap}>{getStepStatusIcon(step.VSTATUS)}</View>
                    <View style={styles.stepBody}>
                      <View style={styles.stepHead}>
                        <Text style={styles.stepTitle}>{step.AROLENAME}</Text>
                        <Text style={styles.stepStatusText}>
                          {step.VSTATUS === 'YES' && 'Approved'}
                          {step.VSTATUS === 'NO' && 'Pending'}
                          {step.VSTATUS === 'REJECTED' && 'Rejected'}
                        </Text>
                      </View>
                      {step.APPROVEDBY && (
                        <Text style={styles.stepMeta}>By: {step.APPROVEDBY}</Text>
                      )}
                      {step.APPROVEDON && (
                        <Text style={styles.stepDate}>
                          {formatDate(step.APPROVEDON)}
                        </Text>
                      )}
                      {step.APPREMARKS && (
                        <View style={styles.remarksBox}>
                          <MessageSquareIcon width={12} height={12} color="#6b7280" />
                          <Text style={styles.remarksText}>{step.APPREMARKS}</Text>
                        </View>
                      )}
                      {/* {step.modifiedAmount != null && step.modifiedAmount !== request.estimatedAmount && (
                      <View style={styles.modifiedRow}>
                        <EditIcon width={12} height={12} color="#ea580c" />
                        <Text style={styles.modifiedLabel}>
                          Modified amount to ₹{step.modifiedAmount.toLocaleString('en-IN')}
                        </Text>
                      </View>
                    )} */}
                    </View>
                  </View>
                ))}
              </View>
            </View>

            {/* Action Buttons: pending = approve + reject; rejected = approve only; approved = reject only */}
            {((Status === 'PENDING' ||
              Status === 'REJECTED' ||
              Status === 'APPROVED') &&
              user?.rolename !== 'SITE ACCOUNTANT ROLE') && (
                <View style={styles.actionBar}>
                  {(Status === 'PENDING' || Status === 'REJECTED') && (
                    <TouchableOpacity
                      style={styles.approveBtn}
                      onPress={() => {
                        if (!isQuotationSelectionValidForApprove()) {
                          showToast(
                            'Please select exactly one vendor quotation before approving.',
                            'error',
                          );
                          return;
                        }
                        const tot = budgetApprovalListDetails[0]?.TOTREQAMT;
                        const prior = approvedAmount.appamt;
                        const hasPriorApproval =
                          approvedAmount.firstname !== '' ||
                          approvedAmount.appsequence > 0 ||
                          Number(prior) !== 0;
                        const reqamt = budgetApprovalListDetails[0]?.reqamt;
                        setModifiedAmount(
                          user?.rolename === 'PM ROLE'
                            ? reqamt !== null && reqamt !== undefined
                              ? Number(reqamt).toString()
                              : ''
                            : hasPriorApproval
                              ? Number(prior).toString()
                              : tot !== null && tot !== undefined
                                ? Number(tot).toString()
                                : '',
                        );
                        setApprovalRemarks('');
                        setShowApprovalDialog(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <CheckCircleIcon width={20} height={20} color="#fff" />
                      <Text style={styles.primaryBtnText}>Approve Budget Request</Text>
                    </TouchableOpacity>
                  )}
                  {(Status === 'PENDING' || Status === 'APPROVED') && (
                    <TouchableOpacity
                      style={styles.rejectBtn}
                      onPress={() => {
                        if (
                          budgetApprovalQuatationList.length > 0 &&
                          !isQuotationSelectionValidForApprove()
                        ) {
                          showToast(
                            'Please select exactly one vendor quotation before rejecting.',
                            'error',
                          );
                          return;
                        }
                        setRejectRemarks('');
                        setShowRejectDialog(true);
                      }}
                      activeOpacity={0.8}
                    >
                      <XCircleIcon width={20} height={20} color="#fff" />
                      <Text style={styles.rejectBtnText}>Reject Budget Request</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            <View style={{ height: 24 }} />
          </ScrollView>
        ) : (
          <View style={styles.empty}>
            <FileTextIcon width={48} height={48} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No budget request details found</Text>
            <Text style={styles.emptySub}>No budget request details available</Text>
          </View>
        )}
      </View>

      {/* Approval Dialog */}
      {showApprovalDialog && (
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            style={styles.dialogKeyboardRoot}
            behavior="padding"
            keyboardVerticalOffset={0}
          >
            <View style={styles.dialogCard}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                nestedScrollEnabled
                style={[styles.dialogFormScroll, { maxHeight: dialogFormScrollMaxHeight }]}
                contentContainerStyle={styles.dialogFormScrollContent}
              >
                <View style={styles.dialogCenter}>
                  <View style={styles.dialogIconWrap}>
                    <CheckCircleIcon width={40} height={40} color="#16a34a" />
                  </View>
                  <Text style={styles.dialogTitle}>Approve Budget Request</Text>
                  <Text style={styles.dialogSub}>ID: {DOCID}</Text>
                </View>
                <View style={styles.dialogFields}>
                  <Text style={styles.inputLabel}>Modify Amount (Optional)</Text>
                  <TextInput
                    ref={modifiedAmountInputRef}
                    style={styles.input}
                    value={modifiedAmount}
                    onChangeText={(text) => setModifiedAmount(text.replace(/[^\d,]/g, ''))}
                    keyboardType="numeric"
                    placeholder="Amount"
                    placeholderTextColor="#9ca3af"
                    showSoftInputOnFocus
                    onPressIn={() => refocusTextInputIfKeyboardWasHidden(modifiedAmountInputRef)}
                  />
                  <Text style={styles.inputHint}>
                    Original:  ₹{formatAmountINR(budgetApprovalListDetails[0]?.reqamt)}
                  </Text>
                  <Text style={styles.inputLabel}>Remarks (Optional)</Text>
                  <TextInput
                    ref={approvalRemarksInputRef}
                    style={[styles.input, styles.textArea]}
                    value={approvalRemarks}
                    onChangeText={setApprovalRemarks}
                    placeholder="Add any comments or notes..."
                    placeholderTextColor="#9ca3af"
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    showSoftInputOnFocus
                    onPressIn={() => refocusTextInputIfKeyboardWasHidden(approvalRemarksInputRef)}
                  />
                </View>
              </ScrollView>
              <View style={styles.dialogActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setShowApprovalDialog(false)}
                  disabled={isSubmitting}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmBtn}
                  onPress={handleApprove}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <View style={styles.confirmBtnLoadingContent}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.confirmBtnText}>Approving...</Text>
                    </View>
                  ) : (
                    <Text style={styles.confirmBtnText}>Confirm Approval</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}

      {/* Reject Dialog */}
      {showRejectDialog && (
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            style={styles.dialogKeyboardRoot}
            behavior="padding"
            keyboardVerticalOffset={0}
          >
            <View style={styles.dialogCard}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                nestedScrollEnabled
                style={[styles.dialogFormScroll, { maxHeight: dialogFormScrollMaxHeight }]}
                contentContainerStyle={styles.dialogFormScrollContent}
              >
                <View style={styles.dialogCenter}>
                  <View style={[styles.dialogIconWrap, styles.dialogIconRed]}>
                    <XCircleIcon width={40} height={40} color="#dc2626" />
                  </View>
                  <Text style={styles.dialogTitle}>Reject Budget Request</Text>
                  <Text style={styles.dialogSub}>ID: {DOCID}</Text>
                </View>
                <View style={styles.dialogFields}>
                  <Text style={styles.inputLabel}>
                    Rejection Reason <Text style={styles.required}>*</Text>
                  </Text>
                  <TextInput
                    ref={rejectRemarksInputRef}
                    style={[styles.input, styles.textArea]}
                    value={rejectRemarks}
                    onChangeText={setRejectRemarks}
                    placeholder="Please provide a reason for rejection..."
                    placeholderTextColor="#9ca3af"
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                    showSoftInputOnFocus
                    onPressIn={() => refocusTextInputIfKeyboardWasHidden(rejectRemarksInputRef)}
                  />
                </View>
              </ScrollView>
              <View style={styles.dialogActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setShowRejectDialog(false)}
                  disabled={isSubmitting}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmBtnReject}
                  onPress={handleReject}
                  disabled={isSubmitting || !rejectRemarks.trim()}
                >
                  {isSubmitting ? (
                    <View style={styles.confirmBtnLoadingContent}>
                      <ActivityIndicator size="small" color="#ffffff" />
                      <Text style={styles.confirmBtnText}>Rejecting...</Text>
                    </View>
                  ) : (
                    <Text style={styles.confirmBtnText}>Confirm Rejection</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            router.back();
          } else {
            router.back();
          }
          // On error, just close the modal and stay on the page
        }} /></>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#fff',
    flex: 1,
    width: '100%',
    maxWidth: 448,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  header: {
    backgroundColor: '#2563eb',
    padding: 16,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badgeApproved: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#16a34a', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  badgeRejected: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#dc2626', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  badgePending: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#eab308', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 12, color: '#fff', fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  amountCardInner: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  amountIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#dbeafe', alignItems: 'center', justifyContent: 'center' },
  amountContent: { flex: 1 },
  amountLabel: { fontSize: 12, color: '#6b7280', marginBottom: 2 },
  amountValue: { fontSize: 24, fontWeight: '700', color: '#111827' },
  modifiedText: { fontSize: 14, color: '#ea580c', marginTop: 4 },
  gridRow: { flexDirection: 'row', gap: 8 },
  gridRowSpacing: { marginBottom: 8 },
  gridCell: { flex: 1, backgroundColor: '#f9fafb', borderRadius: 8, padding: 8 },
  gridLabel: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
  gridValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  cardTitle: { fontSize: 14, color: '#6b7280', marginBottom: 12, fontWeight: '600' },
  quotationSelectHint: { fontSize: 12, color: '#6b7280', marginTop: -4, marginBottom: 10, lineHeight: 16 },
  detailRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  detailRowLast: { borderBottomWidth: 0 },
  detailLabel: { fontSize: 12, color: '#6b7280', marginBottom: 2 ,fontWeight: 'bold'},
  detailValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
  subCategoryText: { color: '#2563eb' },
  block: { marginBottom: 8 },
  blockBorder: { paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  bodyText: { fontSize: 14, color: '#111827' },
  timelineBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#eff6ff', borderRadius: 12 },
  timelineContent: { flex: 1 },
  durationText: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  quotationBox: { borderWidth: 2, borderColor: '#bfdbfe', backgroundColor: 'rgba(239,246,255,0.5)', borderRadius: 12, padding: 12, marginBottom: 12 },
  quotationBoxSelected: { borderColor: '#2563eb', backgroundColor: 'rgba(219,234,254,0.45)' },
  quotationHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  quotationCheckboxHit: { paddingVertical: 2, paddingRight: 2 },
  quotationCheckboxBox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#9ca3af',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quotationCheckboxBoxChecked: { borderColor: '#2563eb', backgroundColor: '#2563eb' },
  quotationCheckboxMark: { color: '#fff', fontSize: 13, fontWeight: '700', lineHeight: 15 },
  quotationTitle: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 8 },
  quotationTitleInline: { fontSize: 12, fontWeight: '600', color: '#374151', flex: 1 },
  quotationGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  quotationInfoButton: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start', marginTop: 4 },
  quotationCell: { flex: 1, backgroundColor: '#fff', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  quotationStatusCell: { flex: 0, alignSelf: 'stretch', marginTop: 8 },
  amountCellValue: { fontSize: 14, fontWeight: '600', color: '#2563eb' },
  quotationImageWrap: { height: 96, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#e5e7eb' },
  quotationImage: { width: '100%', height: '100%' },
  photosSection: { marginTop: 4 },
  sectionTitle: { fontSize: 12, color: '#6b7280', marginBottom: 8, fontWeight: '600' },
  photoList: { gap: 8 },
  photoListItem: { borderRadius: 8, backgroundColor: '#FFFFFF' },
  photoListItemContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  photoItemNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
  },
  photoDocdesc: { fontSize: 13, fontWeight: '500', color: '#1F2937', flex: 1 },
  photoViewButton: { padding: 8, borderRadius: 6, backgroundColor: '#F3F4F6' },
  emptyPhotoContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 12 },
  emptyPhotoText: { fontSize: 12, color: '#6B7280', marginTop: 10, textAlign: 'center' },
  workflowCard: { borderWidth: 2, borderColor: '#93c5fd', borderRadius: 12, marginBottom: 16, overflow: 'hidden' },
  workflowHeader: { backgroundColor: '#eff6ff', padding: 12 },
  workflowTitle: { fontSize: 14, fontWeight: '600', color: '#1e3a8a' },
  workflowSub: { fontSize: 12, color: '#1d4ed8', marginTop: 4 },
  stepList: {},
  stepRow: { flexDirection: 'row', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  stepApproved: { backgroundColor: '#dcfce7' },
  stepRejected: { backgroundColor: '#fee2e2' },
  stepPending: { backgroundColor: '#dbeafe' },
  stepNotReached: { backgroundColor: '#f9fafb' },
  stepIconWrap: { marginRight: 12, marginTop: 2 },
  stepDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#d1d5db', backgroundColor: '#fff' },
  stepBody: { flex: 1 },
  stepHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  stepTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  stepStatusText: { fontSize: 12, color: '#6b7280' },
  stepMeta: { fontSize: 12, color: '#6b7280', marginBottom: 2 },
  stepDate: { fontSize: 12, color: '#9ca3af' },
  remarksBox: {
    marginTop: 8,
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  remarksText: { fontSize: 12, color: '#374151', flex: 1 },
  modifiedRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
  modifiedLabel: { fontSize: 12, color: '#ea580c' },
  actionBar: { paddingTop: 16, paddingBottom: 8, borderTopWidth: 1, borderTopColor: '#e5e7eb', gap: 8 },
  approveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#16a34a', paddingVertical: 16, borderRadius: 12 },
  rejectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#dc2626', paddingVertical: 12, borderRadius: 12 },
  primaryBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  rejectBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    zIndex: 50,
  },
  dialogKeyboardRoot: {
    flex: 1,
    width: '100%',
    maxWidth: 448,
    justifyContent: 'center',
  },
  dialogFormScroll: {
    width: '100%',
  },
  dialogFormScrollContent: {
    paddingBottom: 8,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 448,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  dialogCenter: { alignItems: 'center', marginBottom: 16 },
  dialogIconWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#dcfce7', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  dialogIconRed: { backgroundColor: '#fee2e2' },
  dialogTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 },
  dialogSub: { fontSize: 14, color: '#6b7280' },
  dialogFields: { marginBottom: 0 },
  inputLabel: { fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827' },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  inputHint: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
  required: { color: '#dc2626' },
  dialogActions: { flexDirection: 'row', gap: 8, marginTop: 16 },
  cancelBtn: { flex: 1, paddingVertical: 12, backgroundColor: 'red', borderRadius: 12, alignItems: 'center' },
  cancelBtnText: { fontSize: 14, fontWeight: '500', color: '#ffffff' },
  confirmBtn: { flex: 1, paddingVertical: 12, backgroundColor: '#16a34a', borderRadius: 12, alignItems: 'center' },
  confirmBtnReject: { flex: 1, paddingVertical: 12, backgroundColor: '#dc2626', borderRadius: 12, alignItems: 'center' },
  confirmBtnLoadingContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  confirmBtnText: { fontSize: 14, fontWeight: '500', color: '#fff' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 },
  emptySub: { fontSize: 14, color: '#6b7280' },
  pmStatusRow: { width: '100%', backgroundColor: '#f9fafb', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12, marginBottom: 10 },
  pmStatusTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 },
  pmPartyText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#111827' },
  pmRateText: { fontSize: 13, fontWeight: '700', color: '#2563eb' },
  pmMetaText: { fontSize: 12, color: '#6b7280' },
  modalCard: {
    width: '100%',
    maxWidth: 448,
    maxHeight: '80%', // 👈 IMPORTANT
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20
  },
  pmScrollContainer: {
    width: '100%',
    flex: 1,
    marginBottom: 12,
  },
  pmScroll: {
    flex: 1,
  },
  pmLoaderWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 8 },
  pmLoaderText: { fontSize: 13, color: '#6b7280' },
});
