import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, BackHandler, Linking, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, AlertTriangleIcon, CheckCircle2Icon, XCircleIcon, FileTextIcon, CalendarIcon, ClockIcon, UserIcon, MessageSquareIcon, PauseIcon, SendIcon, EyeIcon, ImageIcon, ExternalLinkIcon } from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { refundAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { tenderNoticeApprovalAPI, viewdocumentAPI } from '@/services/api/postAPI';
import { useUserContext } from '@/context/UserContext';
import NetInfo from '@react-native-community/netinfo';
import { deleteTenderByKey, insertTenderByKey, selectTenderByKey } from '@/services/sqlitedb/db';
import * as FileSystem from 'expo-file-system/legacy';
import {
    downloadBlobOnWeb,
    getMimeTypeByExtension,
    isImageFile,
    saveFileToAndroidDownloads,
} from '@/utils/fileDownload';

interface ApprovalRequest {
    id: string;
    tenderTitle: string;
    referenceNo: string;
    department: string;
    estimatedValue: string | number;
    submissionDeadline: string;
    submittedBy: string;
    submittedByRole?: string;
    submittedDate: string;
    urgency: 'HIGH Priority' | 'MEDIUM Priority' | 'LOW Priority';
    source: string;
    daysLeft: number;
    notes?: string;
    category: string;
    approvalStatus?: string;
    docupload?: string;
    docuploadfilename?: string;
    docupload2?: string;
    docupload2filename?: string;
    docupload3?: string;
    docupload3filename?: string;
    portalUrl?: string;
    earnestMoney?: string;
}

interface TenderDocItem {
    documentId: string;
    fileName: string;
    docDescription: string;
}

const urgencyColors: Record<string, { bg: string; text: string }> = {
    'HIGH Priority': { bg: Colors.red100, text: Colors.red700 },
    'MEDIUM Priority': { bg: Colors.orange100, text: Colors.orange700 },
    'LOW Priority': { bg: Colors.green100, text: Colors.green700 },
};

const sourceColors: Record<string, { bg: string; text: string }> = {
    Newspaper: { bg: Colors.orange50, text: Colors.orange700 },
    Department: { bg: Colors.blue100, text: Colors.blue700 },
    Internet: { bg: Colors.purple100, text: Colors.purple700 },
    Portal: { bg: Colors.green100, text: Colors.green700 },
};

const defaultBadgeStyle = { bg: Colors.gray100, text: Colors.gray700 };

export default function TenderApprovalDetailScreen() {
    const router = useRouter();
    const { request: requestParam } = useLocalSearchParams<{ request?: string }>();
    const { toasts, showToast, removeToast } = useToast();
    const { user } = useUserContext();
    const [remarks, setRemarks] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [selectedAction, setSelectedAction] = useState<'go' | 'no-go' | 'hold' | null>(null);
    const [resultModalVisible, setResultModalVisible] = useState(false);
    const [resultModalType, setResultModalType] = useState<'loading' | 'success' | 'error'>('loading');
    const [resultModalTitle, setResultModalTitle] = useState('');
    const [resultModalMessage, setResultModalMessage] = useState('');
    const [resultModalErrorDetails, setResultModalErrorDetails] = useState<string | undefined>();

    // console.log('requestParam', requestParam);

    const data = useMemo((): ApprovalRequest | null => {
        if (!requestParam || typeof requestParam !== 'string') return null;
        try {
            const parsed = JSON.parse(requestParam) as ApprovalRequest;
            return parsed?.id ? parsed : null;
        } catch {
            return null;
        }
    }, [requestParam]);

    // console.log('data', data);

    const tenderDocData = useMemo((): TenderDocItem[] => {
        if (!data) return [];
        const list: TenderDocItem[] = [];
        if (data.docupload && String(data.docupload).trim() && data.docupload !== '0') {
            list.push({
                documentId: String(data.docupload).trim(),
                fileName: data.docuploadfilename ?? '',
                docDescription: 'Document 1',
            });
        }
        if (data.docupload2 && String(data.docupload2).trim() && data.docupload2 !== '0') {
            list.push({
                documentId: String(data.docupload2).trim(),
                fileName: data.docupload2filename ?? '',
                docDescription: 'Document 2',
            });
        }
        if (data.docupload3 && String(data.docupload3).trim() && data.docupload3 !== '0') {
            list.push({
                documentId: String(data.docupload3).trim(),
                fileName: data.docupload3filename ?? '',
                docDescription: 'Document 3',
            });
        }
        return list;
    }, [data]);

    const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);

    const getFileExtension = (fileName: string | undefined | null): string => {
        if (!fileName) return '';
        const parts = fileName.split('.');
        return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
    };

    const uc: { bg: string; text: string } = (data?.urgency && urgencyColors[data.urgency]) || defaultBadgeStyle;
    const sc: { bg: string; text: string } = (data?.source && sourceColors[data.source]) || sourceColors['Portal'] || defaultBadgeStyle;

    const saveTenderApprovalLocally = useCallback((approvalData: {
        tenderenquiryid: string;
        appsts: string;
        appon: string;
        username: string;
        remarks: string;
    }) => {
        const localId = `TA_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
        insertTenderByKey('insert_tender_approval', [
            localId,
            approvalData.tenderenquiryid,
            approvalData.appsts,
            approvalData.appon,
            approvalData.username,
            approvalData.remarks,
        ]);
        return localId;
    }, []);

    const isSyncingPendingRef = useRef(false);
    const syncPendingApprovalsToServer = useCallback(async () => {
        if (isSyncingPendingRef.current) return;
        isSyncingPendingRef.current = true;
        try {
            const pendingRecords = selectTenderByKey('force_sync_tender_approval', []) as {
                TENDER_APPROVALID: string;
                TENDERENQUIRYID: string;
                APPSTS: string;
                APPON: string;
                USERNAME: string;
                REMARKS: string;
            }[];

            if (!pendingRecords?.length) return;

            for (const record of pendingRecords) {
                try {
                    const body = {
                        appsts: record.APPSTS,
                        appon: record.APPON,
                        username: record.USERNAME,
                        remarks: record.REMARKS ?? '',
                        tenderenquiryid: record.TENDERENQUIRYID,
                    };
                    const result = await tenderNoticeApprovalAPI(body);
                    if (result != null && result.success !== false) {
                        deleteTenderByKey('delete_tender_approval', [record.TENDER_APPROVALID]);
                    }
                } catch (apiErr) {
                    console.log('Pending tender approval sync error:', apiErr);
                }
            }
        } catch (e) {
            console.log('syncPendingTenderApprovalsToServer error:', e);
        } finally {
            isSyncingPendingRef.current = false;
        }
    }, []);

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
                    void syncPendingApprovalsToServer();
                }
            } else {
                wasOffline = true;
            }
        });

        return () => unsubscribe();
    }, [syncPendingApprovalsToServer]);

    const submitApprovalDecision = useCallback(async () => {
        const now = new Date();
        // const created_on = now.toISOString().replace('T', ' ').replace('Z', '');
        const created_on_iso = now
            .toISOString()
            .slice(0, 19)
            .replace('T', ' ');

        const ist = now.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            hour12: true,
        });

        // console.log(ist);

        const [datePart] = created_on_iso.split(' ');
        // const timePartRaw = ist.split(', ')[1] || '';
        const timePartRaw = (ist.split(', ')[1] || '')
            .replace(/\u202F/g, ' ')  // replace narrow no-break space
            .replace(/\u00A0/g, ' '); // replace non-breaking space (extra safety)

        // Split time
        let [hour, minute, secondWithAMPM] = timePartRaw.split(':');

        const [year, month, day] = datePart.split('-');

        // Pad only hour
        hour = hour.padStart(2, '0');
        minute = minute.padStart(2, '0');
        secondWithAMPM = secondWithAMPM.padStart(2, '0');

        const timePart = `${hour}:${minute}:${secondWithAMPM}`;

        const created_on = `${day}/${month}/${year} ${timePart}`.toUpperCase();

        // const options = {
        //     timeZone: "Asia/Kolkata",
        //     hour: '2-digit',
        //     minute: '2-digit',
        //     second: '2-digit',
        //     hour12: true,
        // };
        
        // const timePart_new = new Intl.DateTimeFormat('en-IN', options)
        //     .format(now)
        //     .replace(/\u202F/g, ' ');

        // const datePart_new = now.toLocaleDateString('en-GB', {
        //     timeZone: "Asia/Kolkata",
        // }).split('/').join('/'); // dd/mm/yyyy

        // const created_on_new = `${datePart_new} ${timePart_new}`;

        if (!data) return;
        const approvalStatus = selectedAction === 'go' ? 'YES' : selectedAction === 'no-go' ? 'REJECTED' : 'HOLD';
        const body = {
            appsts: approvalStatus,
            appon: created_on,
            username: user?.firstname,
            remarks: remarks.trim(),
            tenderenquiryid: data.id,
        };
        setResultModalType('loading');
        setResultModalTitle('Submitting...');
        setResultModalMessage('Please wait.');
        setResultModalErrorDetails(undefined);
        setResultModalVisible(true);
        setIsProcessing(true);

        const showSuccessModal = (savedOffline: boolean) => {
            setIsProcessing(false);
            setResultModalType('success');
            setResultModalTitle(selectedAction === 'go' ? 'Approved!' : selectedAction === 'no-go' ? 'Rejected' : 'Decision Held');
            if (savedOffline) {
                setResultModalMessage('Decision saved locally. Will sync when you are back online.');
            } else {
                setResultModalMessage(
                    selectedAction === 'go'
                        ? 'Tender notice approved successfully.'
                        : selectedAction === 'no-go'
                        ? 'Tender notice has been rejected.'
                        : 'Tender notice has been marked as pending.'
                );
            }
            setResultModalErrorDetails(undefined);
        };

        try {
            const networkState = await NetInfo.fetch();

            if (!networkState.isConnected) {
                saveTenderApprovalLocally({
                    tenderenquiryid: data.id,
                    appsts: approvalStatus,
                    appon: created_on,
                    username: user?.firstname ?? '',
                    remarks: remarks.trim(),
                });
                showSuccessModal(true);
                return;
            }

            const result = await tenderNoticeApprovalAPI(body);
            if (result != null && result.success !== false) {
                showSuccessModal(false);
            } else {
                setIsProcessing(false);
                setResultModalType('error');
                setResultModalTitle('Submission Failed');
                setResultModalMessage('Tender Notice Approval Process Failed.');
                setResultModalErrorDetails((result as { message?: string })?.message || 'Failed to approve the tender notice. Please try again.');
            }
        } catch (err) {
            try {
                saveTenderApprovalLocally({
                    tenderenquiryid: data.id,
                    appsts: approvalStatus,
                    appon: created_on,
                    username: user?.firstname ?? '',
                    remarks: remarks.trim(),
                });
                showSuccessModal(true);
            } catch (saveError) {
                setIsProcessing(false);
                const msg = err instanceof Error ? err.message : 'An error occurred. Please try again.';
                setResultModalType('error');
                setResultModalTitle('Submission Failed');
                setResultModalMessage(msg);
                setResultModalErrorDetails(msg);
                console.log('Tender approval local save error:', saveError);
            }
        }
    }, [data, selectedAction, remarks, user?.firstname, saveTenderApprovalLocally]);

    const handleSubmitDecision = useCallback(() => {
        if (!selectedAction) {
            showToast('Please select Go, No-Go, or Hold before submitting.', 'error');
            return;
        }
        if (!remarks.trim()) {
            showToast('Please provide your decision rationale and any instructions for the team.', 'error');
            return;
        }
        submitApprovalDecision();
    }, [selectedAction, remarks, showToast, submitApprovalDecision]);

    const handleResultModalOk = useCallback(() => {
        setResultModalVisible(false);
        if (resultModalType === 'success') {
            router.back();
        }
    }, [resultModalType, router]);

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

  const handleViewDocument = useCallback(async (doc: TenderDocItem) => {
    const docId = doc.documentId != null ? String(doc.documentId).trim() : '';
    if (!docId || docId === '0') {
      showToast('Document not available (file ID missing or invalid)', 'error');
      return;
    }
    try {
      setViewingDocumentId(doc.documentId);

      const blob = await viewdocumentAPI(doc.documentId);

      if (!blob) {
        showToast('Unable to load document. It may no longer be available.', 'error');
        return;
      }

      // Get file extension and create filename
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

      // Convert blob to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onloadend = () => {
          const result = reader.result as string;
          // Extract base64 from data URL
          const base64Data = result.includes(',') ? result.split(',')[1] : result;
          resolve(base64Data);
        };
        reader.readAsDataURL(blob);
      });

      // Save to file system
      const documentDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      if (!documentDir) {
        throw new Error('Document directory not available');
      }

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

      // Match GRN-style UX: do not show success toast on document open/download.
    } catch (error) {
      console.error('Error viewing document:', error);
      showToast('Failed to open document.', 'error');
    } finally {
      setViewingDocumentId(null);
    }
  }, [showToast]);

    if (!data) {
        return (
            <View style={styles.safe}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.titleText}>Tender Approval</Text>
                        <Text style={styles.subtitleText}>Loading...</Text>
                    </View>
                </View>
                <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                    <Text style={{ fontSize: 14, color: Colors.gray600 }}>No tender data found.</Text>
                </View>
            </View>
        );
    }

    // const estValue = Number(data.estimatedValue) || 0;

    return (
        <View style={styles.safe}>
            <ToastContainer toasts={toasts} onRemove={removeToast} />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerTitle}>
                    <Text style={styles.titleText}>Tender Approval Request</Text>
                    <Text style={styles.subtitleText}>MD Review & Decision</Text>
                </View>
            </View>

            <KeyboardAwareScrollView bottomOffset={65} style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* Urgency Banner */}
                {data.urgency === 'HIGH Priority' && (
                    <View style={styles.urgencyBanner}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <AlertTriangleIcon width={20} height={20} color={Colors.red600} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.urgencyBannerTitle}>High Priority Approval</Text>
                                <Text style={styles.urgencyBannerSubtitle}>
                                    Only {data.daysLeft} days left for submission deadline
                                </Text>
                            </View>
                        </View>
                    </View>
                )}

                {/* Submission Info */}
                <View style={[styles.card, { padding: 12, backgroundColor: Colors.white }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.submissionLabel}>Submitted by</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                                <UserIcon width={16} height={16} color={Colors.primary} />
                                <View>
                                    <Text style={styles.submissionName}>{data.submittedBy}</Text>
                                    {data.submittedByRole != null && data.submittedByRole !== '' && (
                                        <Text style={styles.submissionRole}>{data.submittedByRole}</Text>
                                    )}
                                </View>
                            </View>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.submissionLabel}>Submitted on</Text>
                            <Text style={[styles.submissionDate, { marginTop: 4 }]}>
                                {formatDate(data.submittedDate)}
                            </Text>
                        </View>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <View style={[styles.badge, { backgroundColor: sc.bg }]}>
                            <Text style={[styles.badgeText, { color: sc.text }]}>
                                Source: {data.source ? data.source.charAt(0).toUpperCase() + data.source.slice(1) : '—'}
                            </Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: uc.bg}]}>
                            <Text style={[styles.badgeText, { color: uc.text }]}>
                                {(data.urgency || '').toUpperCase()}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Tender Info Card */}
                <View style={styles.card}>
                    <View style={styles.tenderInfoHeaderRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                            <FileTextIcon width={18} height={18} color={Colors.primary} />
                            <Text style={styles.tenderInfoHeaderTitle}>Tender Information</Text>
                        </View>
                        {data.approvalStatus === 'HOLD' && (
                            <View style={[styles.holdBadge, { flexShrink: 0 }]}>
                                <PauseIcon width={12} height={12} color={Colors.white} />
                                <Text style={styles.urgentText}>HOLD</Text>
                            </View>
                        )}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4, flexWrap: 'wrap', alignItems: 'center' }}>
                                <Text style={styles.cardTitle} numberOfLines={1}>{data.tenderTitle ? data.tenderTitle : data.notes ?? ''}</Text>
                                {data.urgency === 'HIGH Priority' && <View style={styles.urgentBadge}><Text style={styles.urgentText}>URGENT</Text></View>}
                            </View>
                            <Text style={styles.refNo}>{data.referenceNo}</Text>
                        </View>
                    </View>

                    {/* <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                        <View style={[styles.badge, { backgroundColor: uc.bg }]}>
                            <Text style={[styles.badgeText, { color: uc.text }]}>{data.urgency}</Text>
                        </View>
                        <View style={[styles.badge, { backgroundColor: sc.bg }]}>
                            <Text style={[styles.badgeText, { color: sc.text }]}>{data.source ? data.source.charAt(0).toUpperCase() + data.source.slice(1) : ''}</Text>
                        </View>
                    </View> */}

                    <View style={{ marginBottom: 8 }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Department</Text>
                        <Text style={{ fontSize: 13, color: Colors.gray700 }}>{data.department ?? ''}</Text>
                    </View>
                    <View style={{ marginBottom: 8 }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Category</Text>
                        <Text style={{ fontSize: 13, color: Colors.gray700 }}>{data.category ?? ''}</Text>
                    </View>

                    {(data.source === 'Internet' || data.source === 'Portal') && (
                    <View style={{ marginBottom: 8, maxWidth: '100%' }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Portal URL</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 2, maxWidth: '100%' }}>
                            <View style={{ paddingTop: 2 }}>
                                <ExternalLinkIcon width={16} height={16} color={Colors.gray500} />
                            </View>
                            {data.portalUrl && data.portalUrl.trim() !== '' ? (
                                <TouchableOpacity
                                    style={{ flex: 1, minWidth: 0 }}
                                    onPress={() => {
                                        const url = data.portalUrl!.trim();
                                        const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
                                        Linking.openURL(normalized);
                                    }}
                                    activeOpacity={0.7}
                                >
                                    <Text
                                        style={{ fontSize: 13, color: '#003366', textDecorationLine: 'underline', flexShrink: 1 }}
                                        numberOfLines={6}
                                        ellipsizeMode="tail"
                                    >
                                        {data.portalUrl}
                                    </Text>
                                </TouchableOpacity>
                            ) : (
                                <Text style={{ flex: 1, minWidth: 0, fontSize: 13, color: Colors.gray700 }}>N/A</Text>
                            )}
                        </View>
                    </View>
                    )}

                    {/* <View style={[styles.submittedRow]}>
                        <UserIcon width={14} height={14} color={Colors.blue600} />
                        <Text style={styles.submittedText}>{data.submittedBy}</Text>
                        <Text style={styles.submittedDate}>{formatDate(data.submittedDate)}</Text>
                    </View> */}

                    <View style={{ flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: Colors.gray100, paddingTop: 5 }}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ fontSize: 10, color: Colors.gray500 }}>Estimated Value</Text>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: "#003366" }}>₹ {refundAmount(data.estimatedValue)}</Text>
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ fontSize: 10, color: Colors.gray500 }}>Earnest Money</Text>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: "#003366" }}>₹ {refundAmount(data.earnestMoney ?? '0')}</Text>
                        </View>
                        {/* <View style={{ marginLeft: 'auto' }}>
                            <Text style={{ fontSize: 10, color: Colors.gray500 }}>Days to Deadline</Text>
                            <Text style={[{ fontSize: 14, fontWeight: '700' }, data.daysLeft <= 10 ? { color: Colors.error } : { color: Colors.gray700 }]}>
                                <ClockIcon width={12} height={12} color={data.daysLeft <= 10 ? Colors.error : Colors.gray500} /> {data.daysLeft} days
                            </Text>
                        </View> */}
                    </View>

                    <View style={[styles.deadlineRow, data.daysLeft <= 10 ? { backgroundColor: Colors.red50, borderColor: Colors.red200 } : { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                        <CalendarIcon width={14} height={14} color={data.daysLeft <= 10 ? Colors.red600 : Colors.blue600} />
                        <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 10, color: Colors.gray500 }}>Submission Deadline</Text>
                        <Text style={[{ flex: 1, fontSize: 12, fontWeight: '600' }, data.daysLeft <= 10 ? { color: Colors.red700 } : { color: Colors.blue700 }]}>{formatDate(data.submissionDeadline)}</Text>
                        </View>
                        {/* {data.daysLeft <= 10 && ( */}
                            <View style={[styles.daysBadge, { backgroundColor: data.daysLeft <= 10 ? Colors.red100 : Colors.blue100 }]}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: data.daysLeft <= 10 ? Colors.red700 : Colors.blue700 }}>{data.daysLeft} days</Text>
                            </View>
                        {/* )} */}
                    </View>
                </View>

                

                {/* Manager Notes */}
                {data.notes != null && data.notes !== '' && (
                    <View style={[styles.card, { borderWidth: 1, padding: 12 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            {/* <MessageSquareIcon width={16} height={16} color={Colors.orange600} /> */}
                            <Text style={{ fontWeight: '700', color: Colors.gray800 }}>Project Description</Text>
                        </View>
                        <Text style={{ fontSize: 13, color: Colors.gray700, lineHeight: 20 }}>{data.notes}</Text>
                    </View>
                )}

                {/* Documents Section */}
                <View style={[styles.card, styles.documentsSection]}>
                    <View style={styles.documentsSectionHeader}>
                        <ImageIcon color={Colors.primary} width={20} height={20} />
                        <Text style={styles.documentsSectionTitle}>Documents</Text>
                    </View>
                    {tenderDocData.length > 0 ? (
                        <View style={styles.documentsList}>
                            {tenderDocData.map((doc, index) => (
                                <View key={index} style={styles.documentListItem}>
                                    <View style={styles.documentListItemContent}>
                                        <Text style={styles.documentItemNumber}>{index + 1}</Text>
                                        <Text style={styles.documentDocDesc} numberOfLines={2}>
                                            {doc.fileName || doc.docDescription}
                                        </Text>
                                        <TouchableOpacity
                                            style={styles.documentViewButton}
                                            onPress={() => handleViewDocument(doc)}
                                            disabled={viewingDocumentId === doc.documentId}
                                        >
                                            <EyeIcon
                                                color={viewingDocumentId === doc.documentId ? Colors.gray400 : Colors.primary}
                                                width={20}
                                                height={20}
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.emptyDocumentsContainer}>
                            <ImageIcon color={Colors.gray400} width={60} height={60} />
                            <Text style={styles.emptyDocumentsText}>No documents found for this tender</Text>
                        </View>
                    )}
                </View>

                {/* MD Decision */}
                <View style={[styles.card, { padding: 12 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                        <MessageSquareIcon width={18} height={18} color={Colors.primary} />
                        <Text style={styles.cardTitle}>MD Decision</Text>
                    </View>

                    {/* Action Buttons - Go / No-Go / Hold */}
                    <View style={styles.actionGrid}>
                        <TouchableOpacity
                            style={[styles.actionCard, selectedAction === 'go' && styles.actionCardGo]}
                            onPress={() => setSelectedAction('go')}
                            activeOpacity={0.85}
                        >
                            <CheckCircle2Icon width={24} height={24} color={selectedAction === 'go' ? Colors.white : Colors.success} />
                            <Text style={[styles.actionCardTitle, selectedAction === 'go' && styles.actionCardTitleSelected]}>Go</Text>
                            <Text style={[styles.actionCardSubtitle, selectedAction === 'go' && { color: Colors.successLight }]}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionCard, selectedAction === 'no-go' && styles.actionCardNoGo]}
                            onPress={() => setSelectedAction('no-go')}
                            activeOpacity={0.85}
                        >
                            <XCircleIcon width={24} height={24} color={selectedAction === 'no-go' ? Colors.white : Colors.error} />
                            <Text style={[styles.actionCardTitle, selectedAction === 'no-go' && styles.actionCardTitleSelected]}>No-Go</Text>
                            <Text style={[styles.actionCardSubtitle, selectedAction === 'no-go' && { color: Colors.errorLight }]}>Reject</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.actionCard,
                                selectedAction === 'hold' && styles.actionCardHold,
                                data.approvalStatus === 'HOLD' && styles.actionCardDisabled,
                            ]}
                            onPress={() => data.approvalStatus !== 'HOLD' && setSelectedAction('hold')}
                            activeOpacity={0.85}
                            disabled={data.approvalStatus === 'HOLD'}
                        >
                            <PauseIcon width={24} height={24} color={data.approvalStatus === 'HOLD' ? Colors.gray400 : (selectedAction === 'hold' ? Colors.white : Colors.orange600)} />
                            <Text style={[styles.actionCardTitle, selectedAction === 'hold' && styles.actionCardTitleSelected, data.approvalStatus === 'HOLD' && { color: Colors.gray500 }]}>Hold</Text>
                            <Text style={[styles.actionCardSubtitle, selectedAction === 'hold' && { color: Colors.orange100 }, data.approvalStatus === 'HOLD' && { color: Colors.gray400 }]}>Pending</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Remarks */}
                    <View style={{ marginTop: 8 }}>
                        <Text style={styles.fieldLabel}>Remarks / Instructions <Text style={{ color: Colors.error }}>*</Text></Text>
                        <TextInput
                            style={styles.remarksInput}
                            value={remarks}
                            onChangeText={(v) => setRemarks(v.slice(0, 200))}
                            placeholder="Provide your decision rationale and any instructions for the team..."
                            placeholderTextColor={Colors.gray400}
                            multiline
                            numberOfLines={4}
                            maxLength={200}
                        />
                        <Text style={styles.charCount}>{remarks.length}/200</Text>
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity
                        style={[styles.submitDecisionBtn, (!selectedAction || !remarks.trim() || isProcessing) && styles.submitDecisionBtnDisabled]}
                        onPress={handleSubmitDecision}
                        disabled={!selectedAction || !remarks.trim() || isProcessing}
                        activeOpacity={0.85}
                    >
                        {isProcessing ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <ClockIcon width={18} height={18} color={Colors.white} />
                                <Text style={styles.submitDecisionBtnText}>Processing Decision...</Text>
                            </View>
                        ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <SendIcon width={18} height={18} color={Colors.white} />
                                <Text style={styles.submitDecisionBtnText}>Submit Decision</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAwareScrollView>

            <GRNResultModal
                visible={resultModalVisible}
                type={resultModalType}
                title={resultModalTitle}
                message={resultModalMessage}
                errorDetails={resultModalErrorDetails}
                onOk={resultModalType === 'loading' ? undefined : handleResultModalOk}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 18, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 11, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    urgencyBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
    urgencyText: { fontSize: 11, fontWeight: '700', color: Colors.white },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    urgencyBanner: { padding: 12, backgroundColor: Colors.red50, borderWidth: 2, borderColor: Colors.red200, borderRadius: 12 },
    urgencyBannerTitle: { fontSize: 14, fontWeight: '600', color: Colors.red900 },
    urgencyBannerSubtitle: { fontSize: 12, color: Colors.red700, marginTop: 2 },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 8, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    tenderInfoHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'nowrap' },
    tenderInfoHeaderTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, lineHeight: 20 },
    cardTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, lineHeight: 20, flex: 1 },
    refNo: { fontSize: 11, color: Colors.gray500 },
    urgentBadge: { backgroundColor: Colors.error, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    urgentText: { fontSize: 10, fontWeight: '700', color: Colors.white },
    holdBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.orange500, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    submittedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.blue50, borderRadius: 8, padding: 8 },
    submittedText: { fontSize: 13, fontWeight: '600', color: Colors.gray800, flex: 1 },
    submittedDate: { fontSize: 11, color: Colors.gray500 },
    submissionLabel: { fontSize: 12, color: Colors.gray500, marginBottom: 2 },
    submissionName: { fontSize: 14, fontWeight: '600', color: Colors.gray800 },
    submissionRole: { fontSize: 12, color: Colors.gray500, marginTop: 2 },
    submissionDate: { fontSize: 14, fontWeight: '500', color: Colors.gray800 },
    deadlineRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 8, borderWidth: 1, marginTop: 8 },
    deadlineRowFinancial: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 10, borderWidth: 1, padding: 10, marginTop: 12 },
    daysBadge: { marginLeft: 'auto' as any, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    avatarCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.blue600, alignItems: 'center', justifyContent: 'center' },
    fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.gray700, marginBottom: 8 },
    remarksInput: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, paddingTop: 12, minHeight: 100, textAlignVertical: 'top', fontSize: 14, color: Colors.gray800 },
    charCount: { fontSize: 11, color: Colors.gray500, marginTop: 4, textAlign: 'right' },
    actionGrid: { flexDirection: 'row', gap: 12, marginBottom: 4 },
    actionCard: { flex: 1, padding: 16, borderRadius: 12, borderWidth: 2, borderColor: Colors.gray200, backgroundColor: Colors.white, alignItems: 'center', justifyContent: 'center' },
    actionCardGo: { backgroundColor: Colors.success, borderColor: '#16a34a', borderWidth: 2 },
    actionCardNoGo: { backgroundColor: Colors.error, borderColor: '#dc2626', borderWidth: 2 },
    actionCardHold: { backgroundColor: Colors.orange500, borderColor: Colors.orange600, borderWidth: 2 },
    actionCardDisabled: { opacity: 0.6 },
    actionCardTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, marginTop: 8 },
    actionCardTitleSelected: { color: Colors.white },
    actionCardSubtitle: { fontSize: 12, color: Colors.gray500, marginTop: 2 },
    submitDecisionBtn: { marginTop: 8, paddingVertical: 14, borderRadius: 12, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    submitDecisionBtnDisabled: { backgroundColor: Colors.gray400, opacity: 0.8 },
    submitDecisionBtnText: { fontSize: 16, fontWeight: '600', color: Colors.white },
    documentsSection: { padding: 12 },
    documentsSectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    documentsSectionTitle: { fontSize: 16, fontWeight: '600', color: Colors.gray800, flex: 1 },
    documentsList: { gap: 8 },
    documentListItem: { borderRadius: 8, backgroundColor: Colors.white },
    documentListItemContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    documentItemNumber: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.primary, color: Colors.white, fontSize: 12, fontWeight: '600', textAlign: 'center', lineHeight: 24 },
    documentDocDesc: { fontSize: 14, fontWeight: '500', color: Colors.gray800, flex: 1 },
    documentViewButton: { padding: 8, borderRadius: 6, backgroundColor: Colors.gray100 },
    emptyDocumentsContainer: { alignItems: 'center', justifyContent: 'center', paddingVertical: 18, paddingHorizontal: 18 },
    emptyDocumentsText: { fontSize: 14, color: Colors.gray600, marginTop: 16, textAlign: 'center' },
});
