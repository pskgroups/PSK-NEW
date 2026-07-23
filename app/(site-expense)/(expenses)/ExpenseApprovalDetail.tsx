import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Image, TextInput, Modal, BackHandler, KeyboardAvoidingView, InteractionManager, ActivityIndicator, Platform } from 'react-native';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SelfieCapture } from '../SelfiCapture';
import {
  XIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  FileTextIcon,
  IndianRupeeIcon,
  Building2Icon
} from '@/components/svg';
import { ToastContainer, useToast } from '@/components/ui/toast';

import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { CameraView } from 'expo-camera';
import NetInfo from '@react-native-community/netinfo';
import { deleteSiteExpenseByKey, insertSiteExpenseByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { DirectPurchaseApproveAPI, viewdocumentAPI } from '@/services/api/postAPI';
import { ENDPOINTS } from '@/services';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import * as FileSystem from 'expo-file-system/legacy';
import { LinearGradient } from 'expo-linear-gradient';
import ShimmerPlaceholder from 'react-native-shimmer-placeholder';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
export type ApprovalRole =
  | "executive"
  | "pm"
  | "agm"
  | "accounts"
  | "ho"
  | "site_engg"
  | "manager";

export interface ApprovalStep {
  role: ApprovalRole;
  title: string;
  status: 'pending' | 'approved' | 'rejected' | 'not_reached';
  approvedBy?: string;
  approvedAt?: string;
  remarks?: string;
  modifiedAmount?: number;
  selfieData?: string;
}

export interface Expense {
  id: string;
  category: string;
  subCategory?: string;
  amount: number;
  project: string;
  purpose: string;
  description: string;
  date: string;
  submittedBy: string;
  submittedByRole: string;
  submittedAt: string;
  billPhoto?: string;
  sitePhoto?: string | null;
  approvalSteps: ApprovalStep[];
  docId: string;
  billId?: string;
}

// ✅ GLOBAL ROLE MAPPER (FIXED SCOPE ISSUE)
function mapBackendRole(role: string): ApprovalRole {
  const r = role?.toLowerCase()?.trim() || '';
  if (r.includes('executive')) return 'executive';
  if (r.includes('project') || r.includes('development') || r.includes('pm')) return 'pm';
  if (r.includes('agm')) return 'agm';
  if (r.includes('technical') || r === 'gmt role' || r.includes('manager') || r.includes('admin') || r.includes('auditor')) return 'manager';
  if (r.includes('account')) return 'accounts';
  if (r.includes('ho')) return 'ho';
  if (r.includes('engg') || r.includes('engineer')) return 'site_engg';
  return 'executive';
}

interface ApprovalWorkflowList {
  rolename: string;
  status: string;
}

export default function ExpenseApprovalDetail() {
  const params = useLocalSearchParams();
  const expenseId =
    params.expenseId ??
    params.recordId ??
    params.billId;

  const finalExpenseId = Array.isArray(expenseId)
    ? expenseId[0]
    : expenseId;
  console.log("FINAL EXPENSE ID >>>", finalExpenseId);
  // console.log("EXPENSE ID >>>", expenseId);
  // const expenseId = params.expenseId || (Array.isArray(params.expenseId) ? params.expenseId[0] : params.expenseId);
  const onApprove = params.onApprove || (Array.isArray(params.onApprove) ? params.onApprove[0] : params.onApprove);
  // const userRole = propUserRole || (Array.isArray(params.userRole) ? params.userRole[0] : params.userRole);
  // const userName = propUserName || (Array.isArray(params.userName) ? params.userName[0] : params.userName);

  // const handleClose = () => {
  //   if (onClose) {
  //     onClose();
  //   } else if (router.canGoBack()) {
  //     router.back();
  //   }
  // };

  const insets = useSafeAreaInsets();
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showSelfieCapture, setShowSelfieCapture] = useState(false);
  const [selfieActionType, setSelfieActionType] = useState<'approve' | 'reject'>('approve');
  const [showFrontCamera, setShowFrontCamera] = useState(false);
  const [pendingCameraAction, setPendingCameraAction] = useState<'approve' | 'reject'>('approve');
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [cameraCapturedUri, setCameraCapturedUri] = useState<string | null>(null);
  const cameraRef = useRef<any>(null);
  const [remarks, setRemarks] = useState('');
  const [capturedSelfie, setCapturedSelfie] = useState<string | null>(null);
  const { toasts, showToast, removeToast } = useToast();
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [approvalSteps, setApprovalSteps] = useState<ApprovalWorkflowList[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');



  const isMounted = React.useRef(true);
  const { user } = useUserContext();
  const userRole = user?.rolename;
  const userName = user?.firstname;

  // useEffect(() => {
  //   const backAction = () => {
  //       if (router.canGoBack()) {
  //           router.back();
  //           return true;
  //       }
  //       return false;
  //   };
  //   const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
  //   return () => backHandler.remove();
  // }, []);

  useEffect(() => {
    isMounted.current = true;
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(modules)/modules");
      }

      return true;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => {
      isMounted.current = false;
      backHandler.remove();
    };
  }, []);

  useEffect(() => {
    let isActive = true;
    const task = InteractionManager.runAfterInteractions(() => {
      if (isActive) {
        loadAllData();
        ApprovalWorkflow();
      }
    });
    return () => {
      isActive = false;
      task.cancel();
    };
  }, [finalExpenseId]);


  const loadAllData = async () => {
    try {
      setLoading(true);

      // Fetch both in parallel
      const [detailResult, workflowResult] = await Promise.all([
        selectSiteExpenseByKey("select_view_all_detail_expenses", [
          user?.mailid,
          finalExpenseId,
          userRole,
          userRole,
          user?.mailid
        ]),
        selectSiteExpenseByKey("select_workflow_indicator", [finalExpenseId])
      ]);

      // console.log("workflowResult", workflowResult);
      // ✅ STEP 1: MAP DATA
      let steps: ApprovalStep[] = workflowResult.map(row => {
        const backendStatus = row.status?.toUpperCase();

        let status: 'approved' | 'pending' | 'rejected';

        if (backendStatus === 'APPROVED') status = 'approved';
        else if (backendStatus === 'REJECTED') status = 'rejected';
        else status = 'pending';

        return {
          role: mapBackendRole(row.rolename),
          title: (row.rolename || '').replace(/ ROLE/gi, '').trim(),
          status
        };
      });

      if (detailResult && detailResult.length > 0) {
        const rows = detailResult;
        const first = rows[0];

        // ✅ PURPOSE (unique + split)
        const uniquePurpose = [
          ...new Set(
            rows
              .map(r => r.itemremarks)
              .filter(Boolean)
              .flatMap(p => p.split(',').map((x: any) => x.trim()))
          )
        ].join(', ');

        // ✅ DESCRIPTION (unique + split)
        const uniqueDescription = [
          ...new Set(
            rows
              .map(r => r.eitemids)
              .filter(Boolean)
              .flatMap(d => d.split(',').map((x: any) => x.trim()))
          )
        ].join(', ');
        const expenseObj: Expense = {
          id: first.DPBASICID,
          category: first.BCATEGORY,
          subCategory: first.SUBCATEGORY,
          amount: first.amount,
          project: first.PROJID,
          purpose: uniquePurpose || 'N/A',
          description: uniqueDescription || 'N/A',
          date: first.DOCDATE,
          submittedBy: first.accountant,
          submittedByRole: "Accountant",
          submittedAt: first.submittedon,
          billPhoto: first.DOCUPLOADFILENAME,
          sitePhoto: null,

          approvalSteps: steps, // ✅ UPDATED to show all steps from API

          billId: first.DOCUPLOAD,
          docId: first.DOCID,
        };

        setExpense(expenseObj);
      }

    } catch (e) {
      console.log("LOAD ERROR 👉", e);
    } finally {
      setLoading(false);
    }
  };
  // console.log("EXPENSE OBJECT >>>", expense)

  const ApprovalWorkflow = () => {
    const resultApprovalWorkflow: ApprovalWorkflowList[] = selectSiteExpenseByKey("select_workflow_indicator", [finalExpenseId]) as ApprovalWorkflowList[];
    setApprovalSteps(resultApprovalWorkflow);

    // console.log('resultApprovalWorkflow', resultApprovalWorkflow);
  }

  const handleViewBill = async () => {
    if (!expense?.billId) {
      showToast('Bill not available', 'error');
      return;
    }

    const docId = String(expense.billId).trim();
    if (!docId || docId === '0') {
      showToast('Document not available (file ID missing or invalid)', 'error');
      return;
    }

    try {
      const blob = await viewdocumentAPI(docId);
      if (!blob) {
        showToast('Unable to load document. It may no longer be available.', 'error');
        return;
      }

      const fileExtension = getFileExtension(expense.billPhoto) || 'pdf';
      const cleanFileName =
        expense.billPhoto
          ?.replace(/[^a-z0-9._-]/gi, '_')
          .split('/')
          .pop()
          ?.split('\\')
          .pop() || `document_${Date.now()}.${fileExtension}`;

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (isImageFile(expense.billPhoto)) {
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

      if (isImageFile(expense.billPhoto)) {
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
    } catch (e) {
      console.log('VIEW BILL ERROR 👉', e);
      showToast('Failed to open bill', 'error');
    }
  };


  const normalizedUserRole = mapBackendRole(userRole as string);
  const hasApproved = expense?.approvalSteps.some(
    step => step.role === normalizedUserRole && step.status === 'approved'
  );
  const hasRejected = expense?.approvalSteps.some(
    step => step.role === normalizedUserRole && step.status === 'rejected'
  );
  const isPending = expense?.approvalSteps.some(
    step => step.role === normalizedUserRole && step.status === 'pending'
  );

  const saveExpenseApprovalLocally = (data: {
    dpbasicid: string;
    userid: string;
    rolename: string;
    approvedon: string;
    firstname: string;
    approvedby: string;
    vstatus: string;
    remarks: string;
    appamt?: string;
    appsequence?: string;
  }) => {
    // EXPENSESUBMISSIONAPPROVALID is INTEGER PRIMARY KEY AUTOINCREMENT.
    // Pass null so SQLite generates the id; passing a string was silently
    // dropped by INSERT OR IGNORE (datatype mismatch), so nothing was saved.
    const rowId = insertSiteExpenseByKey('insert_expensesubmission_approval_post', [
      null as any,
      data.dpbasicid ?? '',
      data.vstatus ?? '',
      data.userid ?? '',
      data.rolename ?? '',
      data.approvedon ?? '',
      data.firstname ?? '',
      data.approvedby ?? '',
      data.remarks ?? '',
      data.appamt ?? '',
      data.appsequence ?? '',
    ]);
    console.log('💾 Expense approval saved locally with id:', rowId);
    return rowId;
  };

  // Sync any pending offline expense approvals to the server.
  // Called on mount (if online) and whenever connectivity is restored.
  const isSyncingPendingRef = useRef(false);
  const syncPendingApprovalsToServer = async () => {
    if (isSyncingPendingRef.current) return;
    isSyncingPendingRef.current = true;
    try {
      const pendingRecords = selectSiteExpenseByKey(
        'force_sync_expensesubmission_approval_post',
        []
      ) as any[];

      if (!pendingRecords || pendingRecords.length === 0) return;

      console.log(`🔄 Syncing ${pendingRecords.length} pending expense approval(s)...`);

      for (const record of pendingRecords) {
        try {
          const response = await DirectPurchaseApproveAPI({
            dpbasicid: record.DPBASICID ? Number(record.DPBASICID) : record.DPBASICID,
            vstatus: record.VSTATUS,
            userid:
              record.VSTATUS === 'REJECTED' ? record.FIRSTNAME : record.USERID,
            rolename: record.ROLENAME,
            approvedon: record.APPROVEDON,
            approvedby: record.APPROVEDBY,
            remarks: record.REMARKS || undefined,
            firstname: record.FIRSTNAME,
          });

          if (response) {
            deleteSiteExpenseByKey('delete_expensesubmission_approval_post', [
              record.EXPENSESUBMISSIONAPPROVALID,
            ]);
            console.log(
              '✅ Synced & cleared local approval id:',
              record.EXPENSESUBMISSIONAPPROVALID
            );
          }
        } catch (apiErr) {
          console.log('Pending approval sync error:', apiErr);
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

    NetInfo.fetch().then(state => {
      if (state.isConnected) {
        void syncPendingApprovalsToServer();
      } else {
        wasOffline = true;
      }
    });

    const unsubscribe = NetInfo.addEventListener(state => {
      if (state.isConnected) {
        if (wasOffline) {
          wasOffline = false;
          console.log('🌐 Connection restored — syncing pending approvals');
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

  const handleApprove = async (selfieData?: string) => {
    if (isSubmitting) return;
    if (!expense) return;

    const now = new Date();
    const formatDateTime = (date: Date) => {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ` +
        `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    };
    const approvedon = formatDateTime(new Date());
    const payload = {
      dpbasicid: Number(expense?.id),
      vstatus: 'YES',
      userid: user?.mailid,
      rolename: user?.rolename,
      approvedon,
      approvedby: user?.firstname ?? '',
      remarks: remarks?.trim() || undefined,
      firstname: user?.firstname ?? '',
    };

    setIsSubmitting(true);
    try {
      const networkState = await NetInfo.fetch();

      if (!networkState.isConnected) {
        saveExpenseApprovalLocally({
          dpbasicid: String(expense?.id ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(user?.rolename ?? ''),
          approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'YES',
          remarks: remarks?.trim() || '',
        });
        // showToast('Approval saved locally. Will sync when online.', 'success');
        setResultModalType('success');
        setResultModalTitle('Expense Approved Saved Locally!');
        setResultModalMessage('Your Expense has been approved saved locally. It will sync when you are back online.');
        setShowResultModal(true);
        if (isMounted.current) {
          setShowApproveDialog(false);
          setRemarks('');
          setCapturedSelfie(null);
          // setTimeout(() => router.back(), 1400);
        }
        return;
      }

      const result = await DirectPurchaseApproveAPI(payload);
      if (!result) throw new Error('API returned no data');
      // showToast('Expense approved successfully!', 'success');
      setResultModalType('success');
      setResultModalTitle('Expense Approved Successfully!');
      setResultModalMessage('Your Expense has been approved successfully.');
      setShowResultModal(true);
      if (isMounted.current) {
        setShowApproveDialog(false);
        setRemarks('');
        setCapturedSelfie(null);
        // setTimeout(() => router.back(), 1400);
      }

    } catch (err: any) {
      console.log('Approval Error:', err);
      try {
        saveExpenseApprovalLocally({
          dpbasicid: String(expense?.id ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(user?.rolename ?? ''),
          approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'YES',
          remarks: remarks?.trim() || '',
        });
        // showToast('Approval saved locally. Will sync when online.', 'success');
        setResultModalType('success');
        setResultModalTitle('Expense Approved Saved Locally!');
        setResultModalMessage('Your Expense has been approved saved locally. It will sync when you are back online.');
        setShowResultModal(true);
        if (isMounted.current) {
          setShowApproveDialog(false);
          setRemarks('');
          setCapturedSelfie(null);
          // setTimeout(() => router.back(), 1400);
        }
      } catch (saveError) {
        console.log('Approval Save Error:', saveError);
        showToast(err?.message || 'Failed to approve expense.', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTakeSelfieAndAction = async (action: 'approve' | 'reject') => {
    try {
      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        showToast('Please grant camera permissions to take photos.', 'error');
        return;
      }
      setPendingCameraAction(action);
      setIsCameraReady(false);
      setCameraCapturedUri(null);
      setShowApproveDialog(false);
      setShowRejectDialog(false);
      setShowFrontCamera(true);
    } catch (err) {
      console.log('Camera capture error:', err);
      if (isMounted.current) {
        showToast('Failed to capture photo. Please try again.', 'error');
      }
    }
  };

  const captureFromFrontCamera = async () => {
    try {
      if (!cameraRef.current) return;
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        // Ensure front camera output is saved in original orientation (non-mirrored)
        mirror: false,
      });
      if (!photo?.uri) return;

      setIsCameraReady(false);
      setCapturedSelfie(photo.uri);
      setCameraCapturedUri(photo.uri);
    } catch (err) {
      console.log('Front camera capture error:', err);
      showToast('Failed to capture photo. Please try again.', 'error');
    }
  };

  const handleFrontCameraCancel = () => {
    setShowFrontCamera(false);
    setIsCameraReady(false);
    setCameraCapturedUri(null);
    setCapturedSelfie(null);

    if (pendingCameraAction === 'approve') {
      setShowApproveDialog(true);
    } else {
      setShowRejectDialog(true);
    }
  };

  const handleFrontCameraRetake = () => {
    setCameraCapturedUri(null);
    setCapturedSelfie(null);
    setIsCameraReady(false);
  };

  const handleFrontCameraConfirm = async () => {
    const selfieUri = cameraCapturedUri || capturedSelfie || undefined;
    if (!selfieUri) {
      showToast('Please capture a selfie before confirming.', 'error');
      return;
    }

    setShowFrontCamera(false);
    setCameraCapturedUri(null);
    setIsCameraReady(false);

    if (pendingCameraAction === 'approve') {
      await handleApprove(selfieUri);
    } else {
      await handleReject(selfieUri);
    }
  };


  const handleReject = async (selfieData?: string) => {
    if (isSubmitting) return;
    if (!expense) return;

    const formatDateTime = (date: Date) => {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ` +
        `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
    };

    if (!remarks || !remarks.trim()) {
      showToast('Remarks are required for rejection', 'error');
      return;
    }

    const approvedon = formatDateTime(new Date());
    const payload = {
      dpbasicid: Number(expense?.id),
      vstatus: 'REJECTED',
      userid: user?.mailid,
      rolename: user?.rolename,
      approvedon,
      approvedby: user?.firstname ?? '',
      remarks: remarks?.trim() || undefined,
      firstname: user?.firstname ?? '',
    };

    setIsSubmitting(true);
    try {
      const networkState = await NetInfo.fetch();

      if (!networkState.isConnected) {
        saveExpenseApprovalLocally({
          dpbasicid: String(expense?.id ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(user?.rolename ?? ''),
          approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'REJECTED',
          remarks: remarks?.trim() || '',
        });
        showToast('Rejection saved locally. Will sync when online.', 'success');
        if (isMounted.current) {
          setShowRejectDialog(false);
          setRemarks('');
          setCapturedSelfie(null);
          setTimeout(() => router.back(), 800);
        }
        return;
      }

      const result = await DirectPurchaseApproveAPI(payload);
      if (!result) throw new Error('API returned no data');
      showToast('Expense rejected successfully!', 'success');
      if (isMounted.current) {
        setShowRejectDialog(false);
        setRemarks('');
        setCapturedSelfie(null);
        setTimeout(() => router.back(), 800);
      }
    } catch (err: any) {
      console.log('Reject Error:', err);
      try {
        saveExpenseApprovalLocally({
          dpbasicid: String(expense?.id ?? ''),
          userid: user?.mailid ?? '',
          rolename: String(user?.rolename ?? ''),
          approvedon,
          approvedby: user?.firstname ?? '',
          firstname: user?.firstname ?? '',
          vstatus: 'REJECTED',
          remarks: remarks?.trim() || '',
        });
        showToast('Rejection saved locally. Will sync when online.', 'success');
        if (isMounted.current) {
          setShowRejectDialog(false);
          setRemarks('');
          setCapturedSelfie(null);
          setTimeout(() => router.back(), 800);
        }
      } catch (saveError) {
        console.log('Rejection Save Error:', saveError);
        showToast(err?.message || 'Failed to reject expense.', 'error');
      }
    } finally {
      setIsSubmitting(false);
    }
  };
  const formatAmount = (amt: any) => {
    const num = parseFloat(amt || 0)
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    })
  }

  if (loading || !expense) {
    console.log(!expense, "loading...",)
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <SafeTouchableOpacity onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(modules)/modules");
              }
            }} style={styles.closeBtn}>
              <XIcon color="#fff" width={20} height={20} />
            </SafeTouchableOpacity>
            <View>
              <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 150, height: 20, borderRadius: 4, marginBottom: 8 }} />
              <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 100, height: 14, borderRadius: 4 }} />
            </View>
          </View>
        </View>
        <View style={styles.content}>
          <View style={[styles.card, styles.amountCard, { padding: 16 }]}>
            <View style={styles.amountRow}>
              <View style={styles.iconCircle}>
                <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 48, height: 48, borderRadius: 24 }} />
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 120, height: 14, borderRadius: 4 }} />
                <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: '80%', height: 28, borderRadius: 4 }} />
              </View>
            </View>
          </View>

          <View style={[styles.card, { marginTop: 20 }]}>
            <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 160, height: 16, borderRadius: 4, marginBottom: 16 }} />
            <View style={{ gap: 12 }}>
              {[1, 2, 3].map((item) => (
                <View key={item} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 36, height: 36, borderRadius: 18 }} />
                  <View style={{ gap: 6, flex: 1 }}>
                    <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: '60%', height: 14, borderRadius: 4 }} />
                  </View>
                  <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 80, height: 24, borderRadius: 8 }} />
                </View>
              ))}
            </View>
          </View>

          <View style={[styles.card, { marginTop: 20 }]}>
            <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 140, height: 16, borderRadius: 4, marginBottom: 16 }} />
            <View style={{ gap: 16 }}>
              {[1, 2, 3, 4].map((item) => (
                <View key={item} style={styles.detailFull}>
                  <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: 100, height: 12, borderRadius: 4, marginBottom: 8 }} />
                  <ShimmerPlaceholder LinearGradient={LinearGradient} style={{ width: '100%', height: 18, borderRadius: 4 }} />
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    );
  }

  const handleActionPress = async (action: 'approve' | 'reject') => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      if (action === 'approve') {
        setShowApproveDialog(true);
      } else {
        setShowRejectDialog(true);
      }
      setRemarks('');
    } catch (err) {
      console.log('Action press error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      {/* <SafeAreaView> */}
      <View style={[styles.header, {}]}>
        <View style={styles.headerRow}>
          <SafeTouchableOpacity onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(modules)/modules");
            }
          }} style={styles.closeBtn}>
            <XIcon color="#fff" width={20} height={20} />
          </SafeTouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Expense Details</Text>
            <Text style={[styles.headerSub, {}]}>{expense.docId}</Text>
          </View>
        </View>
      </View>
      {/* </SafeAreaView> */}
      {/* Content */}
      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 0 }} showsVerticalScrollIndicator={false}>
        {/* Amount Card */}
        <View style={[styles.card, styles.amountCard]}>
          <View style={styles.amountRow}>
            <View style={styles.iconCircle}>
              <IndianRupeeIcon color="#9333ea" width={24} height={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.amountLabel}>Expense Amount</Text>
              <Text style={styles.amountValue}>₹{formatAmount(expense.amount)}</Text>
            </View>
          </View>
        </View>

        {/* Approval Workflow */}
        <View style={[styles.card, { marginTop: 20 }]}>
          <Text style={styles.sectionTitle}>Approval Workflow</Text>
          <View style={[styles.workflowContainer,]}>
            {approvalSteps.map((step, index) => {
              const isCurrent = step.status === 'PENDING';
              const isApproved = step.status === 'APPROVED';
              const isRejected = step.status === 'REJECTED';

              return (
                <View key={index} style={{ marginBottom: 8 }}>

                  {/* STEP CARD */}
                  <View
                    style={[
                      styles.newStepCard,
                      isCurrent && styles.newStepCurrent,
                      isApproved && styles.newStepApproved,
                      isRejected && styles.newStepRejected,
                    ]}
                  >
                    {/* ICON */}
                    <View
                      style={[
                        styles.newIconCircle,
                        isCurrent && { backgroundColor: '#f97316' },
                        isApproved && { backgroundColor: '#22c55e' },
                        isRejected && { backgroundColor: '#ef4444' },
                      ]}
                    >
                      {isCurrent && <ClockIcon color="#fff" width={18} height={18} />}
                      {isApproved && <CheckCircleIcon color="#fff" width={18} height={18} />}
                      {isRejected && <XCircleIcon color="#fff" width={18} height={18} />}
                    </View>

                    {/* TEXT */}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.newStepTitle,
                        ]}
                      >
                        {step.rolename}
                      </Text>
                    </View>

                    {/* BADGE */}
                    <View
                      style={[
                        styles.newBadge,
                        isCurrent && { backgroundColor: '#fed7aa' },
                        isApproved && { backgroundColor: '#bbf7d0' },
                        isRejected && { backgroundColor: '#fecaca' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.newBadgeText,
                        ]}
                      >
                        {isApproved
                          ? 'Approved'
                          : isRejected
                            ? 'Rejected'
                            : 'Pending'}
                      </Text>
                    </View>
                  </View>

                  {/* CONNECTOR */}
                  {index < expense.approvalSteps.length - 1 && (
                    <View style={styles.newConnector} />
                  )}
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.card, { marginTop: 20 }]}>
          <Text style={styles.sectionTitle}>Expense Details</Text>
          <View style={styles.detailsGrid}>
            <View style={styles.detailHalf}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>{expense.category}</Text>
            </View>
            <View style={styles.detailHalf}>
              <Text style={styles.detailLabel}>Sub-Category</Text>
              <Text style={[styles.detailValue, { color: '#2563eb' }]}>{expense.subCategory || 'N/A'}</Text>
            </View>
          </View>

          <View style={styles.detailFull}>
            <Text style={styles.detailLabel}>Project</Text>
            <View style={styles.projectRow}>
              <Building2Icon color="#9ca3af" width={16} height={16} />
              <Text style={styles.detailValue}>{expense.project}</Text>
            </View>
          </View>

          <View style={styles.detailFull}>
            <Text style={styles.detailLabel}>Purpose</Text>
            {expense.purpose
              ? expense.purpose.split(',').map((p, i) => (
                <Text key={i} style={styles.detailValueNormal}>
                  • {p.trim()}
                </Text>
              ))
              : <Text style={styles.detailValueNormal}>N/A</Text>
            }
          </View>

          <View style={styles.detailFull}>
            <Text style={styles.detailLabel}>Description</Text>
            <Text style={styles.detailValueLight}>{expense.description}</Text>
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailHalf}>
              <Text style={styles.detailLabel}>Submitted By</Text>
              <Text style={styles.detailValue}>{expense.submittedBy}</Text>
              <Text style={styles.detailSubValue}>{expense.submittedByRole}</Text>
            </View>
            <View style={styles.detailHalf}>
              <Text style={styles.detailLabel}>Submitted On</Text>
              <Text style={styles.detailValue}>
                {expense.submittedAt
                  ? new Date(expense.submittedAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                  : 'N/A'}
              </Text>

              <Text style={styles.detailSubValue}>
                {expense.submittedAt
                  ? new Date(expense.submittedAt).toLocaleString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                  })
                  : 'N/A'}
              </Text>
            </View>
          </View>
        </View>

        {/* Bill Photo */}

        <View style={[styles.card, { marginTop: 20 }]}>
          <Text style={styles.sectionTitle}>Bill / Receipt</Text>

          <SafeTouchableOpacity
            style={{
              padding: 20,
              backgroundColor: '#f3f4f6',
              borderRadius: 8,
              alignItems: 'center'
            }}
            disabled={!expense?.billId}
            onPress={handleViewBill}
          >
            <FileTextIcon width={40} height={40} color="#2563eb" />
            <Text style={{ marginTop: 8, fontWeight: '600' }}>
              {!expense?.billId
                ? 'No Bill Document'
                : 'View Bill Document'}
            </Text>
          </SafeTouchableOpacity>

        </View>

        {/* Site Photo */}
        {
          expense.sitePhoto && (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Site Photo</Text>
              <View style={styles.imageContainer}>
                <Image source={{ uri: expense.sitePhoto }} style={styles.fullImage} resizeMode="contain" />
              </View>
            </View>
          )
        }
        <View style={{ height: 40 }} />
      </ScrollView >

      {/* Action Buttons */}
      {(isPending || hasApproved || hasRejected) && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 5 }]}>
          {(isPending || hasRejected) && (
            <SafeTouchableOpacity
              style={[styles.approveButton, isSubmitting && { opacity: 0.7 }]}
              onPress={() => { !isSubmitting && handleActionPress('approve') }}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              <CheckCircleIcon color="#fff" width={20} height={20} />
              <Text style={styles.buttonText}>Approve Expense</Text>
            </SafeTouchableOpacity>
          )}

          {(isPending || hasApproved) && (
            <SafeTouchableOpacity
              style={[styles.rejectButton, isSubmitting && { opacity: 0.7 }]}
              onPress={() => { !isSubmitting && handleActionPress('reject') }}
              activeOpacity={0.8}
              disabled={isSubmitting}
            >
              <XCircleIcon color="#fff" width={20} height={20} />
              <Text style={styles.buttonText}>Reject Expense</Text>
            </SafeTouchableOpacity>
          )}
        </View>
      )}

      {/* Submission Loader */}
      <Modal visible={isSubmitting} transparent>
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#7e22ce" />
            <Text style={styles.loadingText}>Processing...</Text>
          </View>
        </View>
      </Modal>

      {/* Approve Modal */}
      <Modal visible={showApproveDialog} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.modalWrapper}>
          <SafeTouchableOpacity
            style={styles.modalOverlayAbsolute}
            activeOpacity={1}
            onPress={() => { setShowApproveDialog(false); setRemarks(''); }}
          />
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior="padding"
            keyboardVerticalOffset={0}
          >
            <View style={styles.modalContent}>

              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                bounces={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              >
                <Text style={styles.modalTitleApprove}>Approve Expense</Text>
                <Text style={styles.modalDesc}>
                  Are you sure you want to approve this expense of ₹{formatAmount(expense.amount)}?
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Remarks (Optional)</Text>
                  <TextInput
                    style={styles.textArea}
                    value={remarks}
                    onChangeText={setRemarks}
                    placeholder="Add any comments or notes..."
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>
              </ScrollView>

              {/* ✅ FIXED BUTTON AREA */}
              <View style={styles.modalActions}>
                <SafeTouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => {
                    setShowApproveDialog(false);
                    setRemarks('');
                  }}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </SafeTouchableOpacity>

                <SafeTouchableOpacity
                  style={[styles.modalConfirmApproveBtn, isSubmitting && styles.modalConfirmBtnDisabled]}
                  disabled={isSubmitting}
                  onPress={() => {
                    handleTakeSelfieAndAction('approve');
                  }}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.modalConfirmText}>Take Selfie & Approve</Text>
                  )}
                </SafeTouchableOpacity>
              </View>

            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* Reject Modal */}
      <Modal visible={showRejectDialog} transparent animationType="fade" statusBarTranslucent>
        <View style={styles.modalWrapper}>
          <SafeTouchableOpacity
            style={styles.modalOverlayAbsolute}
            activeOpacity={1}
            onPress={() => { setShowRejectDialog(false); setRemarks(''); }}
          />
          <KeyboardAvoidingView
            style={styles.modalKeyboardWrap}
            behavior="padding"
            keyboardVerticalOffset={0}
          >
            <SafeTouchableOpacity style={styles.modalCenterWrap} activeOpacity={1} onPress={() => { }}>
              <View style={styles.modalContent}>
                <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
                  <Text style={styles.modalTitleReject}>Reject Expense</Text>
                  <Text style={styles.modalDesc}>Please provide a reason for rejecting this expense.</Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Rejection Reason <Text style={{ color: '#ef4444' }}>*</Text></Text>
                    <TextInput
                      style={styles.textArea}
                      value={remarks}
                      onChangeText={setRemarks}
                      placeholder="Explain why this expense is being rejected..."
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                    />
                  </View>

                  <View style={styles.modalActions}>
                    <SafeTouchableOpacity
                      style={styles.modalCancelBtn}
                      onPress={() => { setShowRejectDialog(false); setRemarks(''); }}
                    >
                      <Text style={styles.modalCancelText}>Cancel</Text>
                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                      style={[styles.modalConfirmRejectBtn, !remarks.trim() && { opacity: 0.5 }]}
                      disabled={!remarks.trim()}
                      onPress={() => {
                        handleTakeSelfieAndAction('reject');
                      }}
                    >
                      <Text style={styles.modalConfirmText}>Confirm Rejection</Text>
                    </SafeTouchableOpacity>
                  </View>
                </ScrollView>
              </View>
            </SafeTouchableOpacity>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <Modal
        visible={showFrontCamera}
        transparent={false}
        animationType="slide"
        onRequestClose={handleFrontCameraCancel}
      >
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {cameraCapturedUri ? (
            <Image source={{ uri: cameraCapturedUri }} style={styles.frontCameraCapturedPreview} resizeMode="cover" />
          ) : (
            <CameraView
              ref={cameraRef}
              style={{ flex: 1 }}
              facing="front"
              mirror={false}
              onCameraReady={() => setIsCameraReady(true)}
            />
          )}

          <View style={styles.frontCameraControls}>
            <SafeTouchableOpacity
              style={styles.frontCameraCancelBtn}
              onPress={handleFrontCameraCancel}
            >
              <Text style={styles.frontCameraCancelText}>Cancel</Text>
            </SafeTouchableOpacity>
            {cameraCapturedUri ? (
              <>
                <SafeTouchableOpacity
                  style={styles.frontCameraRetakeBtn}
                  onPress={handleFrontCameraRetake}
                >
                  <Text style={styles.frontCameraCaptureText}>Retake</Text>
                </SafeTouchableOpacity>
                <SafeTouchableOpacity
                  style={[styles.frontCameraCaptureBtn, isSubmitting && { opacity: 0.6 }]}
                  disabled={isSubmitting}
                  onPress={handleFrontCameraConfirm}
                >
                  <Text style={styles.frontCameraCaptureText}>
                    {pendingCameraAction === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                  </Text>
                </SafeTouchableOpacity>
              </>
            ) : (
              <SafeTouchableOpacity
                style={[styles.frontCameraCaptureBtn, !isCameraReady && { opacity: 0.6 }]}
                disabled={!isCameraReady}
                onPress={captureFromFrontCamera}
              >
                <Text style={styles.frontCameraCaptureText}>Capture</Text>
              </SafeTouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      {/* Selfie Capture Modal */}
      {
        showSelfieCapture && (
          <SelfieCapture
            onClose={() => {
              setShowSelfieCapture(false);
              setShowApproveDialog(false);
              setShowRejectDialog(false);
              setRemarks('');
            }}
            onCapture={(selfieData) => {
              setShowSelfieCapture(false);
              // Delay action after custom component capture to ensure its modal/overlay transition finishes
              setTimeout(() => {
                if (selfieActionType === 'approve') {
                  handleApprove(selfieData);
                } else {
                  handleReject(selfieData);
                }
              }, 600);
            }}
            approverName={userName || ''}
            actionType={selfieActionType}
          />
        )
      }
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {            
            router.back();
          }
          // On error, just close the modal and stay on the page
        }}
      />
    </View >
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { backgroundColor: '#7e22ce', padding: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  headerSub: { fontSize: 13, color: '#e9d5ff' },
  content: { flex: 1, padding: 8, backgroundColor: '#f9fafb' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
  amountCard: { borderWidth: 2, borderColor: '#e9d5ff' },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  // iconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#f3e8ff', alignItems: 'center', justifyContent: 'center' },
  amountLabel: { fontSize: 12, color: '#4b5563' },
  amountValue: { fontSize: 24, fontWeight: 'bold', color: '#111827' },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#374151', marginBottom: 16 },
  workflowContainer: { paddingLeft: 4, },
  stepBox: { flexDirection: 'row', gap: 12, padding: 12, borderRadius: 8, borderWidth: 1 },
  stepBoxNormal: { backgroundColor: '#f9fafb', borderColor: '#e5e7eb' },
  stepBoxCurrent: { backgroundColor: '#fff7ed', borderColor: '#fdba74', borderWidth: 2 },
  stepBoxApproved: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  stepBoxRejected: { backgroundColor: '#fef2f2', borderColor: '#fecaca' },
  // stepIconContainer: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepIconContainerStyle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  iconBgNormal: { backgroundColor: '#d1d5db' },
  iconBgCurrent: { backgroundColor: '#f97316' },
  iconBgApproved: { backgroundColor: '#22c55e' },
  iconBgRejected: { backgroundColor: '#ef4444' },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: '#fff' },
  stepContent: { flex: 1 },
  // stepHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  // stepTitle: { fontSize: 14, fontWeight: '600', color: '#111827', marginTop: 6 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  badgeBgNormal: { backgroundColor: '#e5e7eb' },
  badgeBgCurrent: { backgroundColor: '#fed7aa' },
  badgeBgApproved: { backgroundColor: '#bbf7d0' },
  badgeBgRejected: { backgroundColor: '#fecaca' },
  statusBadgeText: { fontSize: 10, fontWeight: '600' },
  badgeTextNormal: { color: '#4b5563' },
  badgeTextCurrent: { color: '#9a3412' },
  badgeTextApproved: { color: '#166534' },
  badgeTextRejected: { color: '#991b1b' },
  pastStepInfo: { fontSize: 12, color: '#4b5563' },
  pastStepTime: { color: '#6b7280' },
  selfieThumbnailContainer: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  selfieImageWrapper: { width: 48, height: 48, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#e5e7eb' },
  selfieThumbnail: { width: '100%', height: '100%' },
  verifiedText: { fontSize: 11, fontWeight: 'bold', color: '#374151' },
  selfieText: { fontSize: 11, color: '#6b7280' },
  remarksContainer: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, padding: 8, backgroundColor: '#f9fafb', borderRadius: 6, borderWidth: 1, borderColor: '#e5e7eb' },
  // remarksText: { fontSize: 12, color: '#4b5563', flex: 1 },
  actionRequiredRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  actionRequiredText: { fontSize: 11, fontWeight: 'bold', color: '#c2410c' },
  lineWrapper: { paddingLeft: 15, height: 16 },
  line: { width: 2, height: '100%' },
  lineApproved: { backgroundColor: '#86efac' },
  lineRejected: { backgroundColor: '#fca5a5' },
  lineDefault: { backgroundColor: '#d1d5db' },
  detailsGrid: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  detailHalf: { flex: 1 },
  detailFull: { marginBottom: 12 },
  detailLabel: { fontSize: 11, color: '#6b7280', marginBottom: 4 },
  detailValue: { fontSize: 14, fontWeight: 'bold', color: '#111827' },
  detailValueNormal: { fontSize: 14, color: '#111827' },
  detailValueLight: { fontSize: 14, color: '#4b5563' },
  detailSubValue: { fontSize: 11, color: '#6b7280' },
  projectRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  imageContainer: { borderRadius: 8, overflow: 'hidden', backgroundColor: '#f3f4f6' },
  fullImage: { width: '100%', height: 200 },
  footer: { padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb', gap: 8, },
  approveButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#16a34a', paddingVertical: 14, borderRadius: 10 },
  rejectButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#dc2626', paddingVertical: 14, borderRadius: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  modalWrapper: { flex: 1 },
  modalOverlayAbsolute: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalKeyboardWrap: { flex: 1, justifyContent: 'center', padding: 16 },
  modalCenterWrap: { alignSelf: 'center', width: '100%', maxWidth: 400 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  modalContent: { backgroundColor: '#fff', borderRadius: 16, padding: 20, width: '100%' },
  modalTitleApprove: { fontSize: 18, fontWeight: 'bold', color: '#15803d', marginBottom: 8 },
  modalTitleReject: { fontSize: 18, fontWeight: 'bold', color: '#b91c1c', marginBottom: 8 },
  modalDesc: { fontSize: 14, color: '#4b5563', marginBottom: 16 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: 'bold', color: '#374151', marginBottom: 8 },
  textArea: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, padding: 12, fontSize: 14, height: 80 },
  modalActions: { flexDirection: 'row', gap: 10 },
  modalCancelBtn: { flex: 1, paddingVertical: 12, alignItems: 'center', backgroundColor: '#f3f4f6', borderRadius: 8 },
  modalCancelText: { fontSize: 14, fontWeight: 'bold', color: '#374151' },
  modalConfirmApproveBtn: { flex: 2, paddingVertical: 12, alignItems: 'center', backgroundColor: '#16a34a', borderRadius: 8 },
  modalConfirmRejectBtn: { flex: 2, paddingVertical: 12, alignItems: 'center', backgroundColor: '#dc2626', borderRadius: 8 },
  modalConfirmBtnDisabled: { opacity: 0.7 },
  modalConfirmText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },





  stepCard: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'flex-start',
  },

  stepApproved: {
    backgroundColor: '#ecfdf5',
    borderColor: '#86efac',
  },

  stepRejected: {
    backgroundColor: '#fef2f2',
    borderColor: '#fca5a5',
  },

  stepPending: {
    backgroundColor: '#fff7ed',
    borderColor: '#fdba74',
  },

  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  stepTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },

  badgeApproved: {
    backgroundColor: '#bbf7d0',
  },

  badgeRejected: {
    backgroundColor: '#fecaca',
  },

  badgePending: {
    backgroundColor: '#fed7aa',
  },

  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#065f46',
  },

  subText: {
    fontSize: 13,
    color: '#4b5563',
    marginTop: 4,
  },

  remarksBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 10,
    backgroundColor: '#f3f4f6',
    padding: 10,
    borderRadius: 8,
  },

  remarksText: {
    fontSize: 13,
    color: '#374151',
  },

  connectorLine: {
    width: 2,
    height: 20,
    backgroundColor: '#86efac',
    marginLeft: 20,
  },

  newStepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#f9fafb',

  },

  newStepCurrent: {
    borderWidth: 2,
    borderColor: '#fb923c',
    backgroundColor: '#fff7ed',
  },

  newStepApproved: {
    backgroundColor: '#ecfdf5',
  },

  newStepRejected: {
    backgroundColor: '#fef2f2',
  },

  newStepDisabled: {
    backgroundColor: '#f3f4f6',
  },

  newIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  newStepTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },

  newBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },

  newBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400e',
  },

  newConnector: {
    width: 2,
    height: 20,
    backgroundColor: '#e5e7eb',
    marginLeft: 18,
  },
  frontCameraControls: {
    position: 'absolute',
    bottom: 64,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  frontCameraCapturedPreview: {
    flex: 1,
    transform: [{ scaleX: -1 }],
  },
  frontCameraCancelBtn: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: '#9ca3af',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  frontCameraCancelText: {
    color: '#fff',
    fontWeight: '600',
  },
  frontCameraCaptureBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  frontCameraRetakeBtn: {
    backgroundColor: '#f59e0b',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  frontCameraCaptureText: {
    color: '#fff',
    fontWeight: '700',
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    gap: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
});
