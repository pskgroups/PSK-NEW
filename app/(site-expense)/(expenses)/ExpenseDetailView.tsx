import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, TextInput, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  XIcon,
  CameraIcon,
  FileTextIcon,
  EditIcon,
  CheckCircle2Icon,
  XCircleIcon,
  AlertCircleIcon,
  ClockIcon,
  SendIcon,
  EyeIcon,
  ImageIcon,
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { viewdocumentAPI } from '@/services/api/postAPI';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import * as FileSystem from 'expo-file-system/legacy';


interface ExpenseRecord {
  dpbasicid: string | number;
  docid: string;
  docdate: string;
  status: string;
  apptype: string;
  projid: string;
  amount: number;
  reason: string;
  subcategory: string;
  eitemid: string;
  approvedby: string;
  approvedon: string;
  arolename: string;
  objectid: string;
  docuploadfilename: string;
  submittedby: string;
  submittedon: string;
  requestedamount: number;
}



function getStatusConfig(status: string) {
  if (status === 'approved') {
    return { bg: '#dcfce7', text: '#166534', label: 'Approved' as const, key: 'approved' as const };
  }
  if (status === 'rejected') {
    return { bg: '#fee2e2', text: '#b91c1c', label: 'Rejected' as const, key: 'rejected' as const };
  }
  return { bg: '#ffedd5', text: '#9a3412', label: 'Pending' as const, key: 'pending' as const };
}

const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  Alert.alert(type === 'success' ? 'Success' : 'Error', message);
};

export default function ExpenseDetailViewScreen() {
  const router = useRouter();
  // Support both `dpbasicid` and `expenseId` param names for flexibility
  const { dpbasicid, expenseId } = useLocalSearchParams<{
    dpbasicid?: string;
    expenseId?: string;
  }>();
  const { user } = useUserContext();

  const [expenseData, setExpenseData] = useState<ExpenseRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);

  const formatDateTimeDisplay = (dateTimeStr: string) => {
    if (!dateTimeStr) return '-';

    const [datePart, timePartRaw] = dateTimeStr.split(' ');
    const [year, month, day] = (datePart || '').split('-');
    if (!year || !month || !day) return dateTimeStr;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayNum = Number(day);
    const monthIndex = Number(month) - 1;
    const yearNum = Number(year);

    if (Number.isNaN(dayNum) || monthIndex < 0 || monthIndex > 11 || Number.isNaN(yearNum)) {
      return dateTimeStr;
    }

    let result = `${dayNum} ${monthNames[monthIndex]} ${yearNum}`;

    const timePart = (timePartRaw || '').trim();
    if (timePart && timePart !== '00:00:00') {
      const [hourStr, minuteStr] = timePart.split(':');
      let hour = Number(hourStr);
      const minute = minuteStr ?? '00';

      if (!Number.isNaN(hour)) {
        const isPM = hour >= 12;
        hour = hour % 12;
        if (hour === 0) hour = 12;
        const timeDisplay = `${hour}:${minute} ${isPM ? 'PM' : 'AM'}`;
        result = `${result}, ${timeDisplay}`;
      }
    }

    return result;
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '-';
    // Reuse date-only part from the datetime formatter
    const [datePart] = dateStr.split(' ');
    const [year, month, day] = (datePart || '').split('-');
    if (!year || !month || !day) return dateStr;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayNum = Number(day);
    const monthIndex = Number(month) - 1;
    const yearNum = Number(year);

    if (Number.isNaN(dayNum) || monthIndex < 0 || monthIndex > 11 || Number.isNaN(yearNum)) {
      return dateStr;
    }

    return `${dayNum} ${monthNames[monthIndex]} ${yearNum}`;
  };

  // Prefer explicit `dpbasicid` param; fall back to `expenseId`
  const effectiveDpbasicId = useMemo(
    () => (typeof dpbasicid === 'string' && dpbasicid !== '' ? dpbasicid : (expenseId as string | undefined)),
    [dpbasicid, expenseId]
  );

  useEffect(() => {
    if (!effectiveDpbasicId || typeof effectiveDpbasicId !== 'string') return;
    if (!user?.rolename || !user?.mailid) return;


    try {
      setLoading(true);
      setError(null);

      const rows = selectSiteExpenseByKey(
        'SELECT_MY_EXPENSE_DETAIL_LIST' as any,
        [
          user.mailid, // prjuserdetail.usercreid
          effectiveDpbasicId, // db.dpbasicid
          user.rolename, // role check IN
          user.rolename, // role check NOT IN
          user.mailid, // prjuserdetail.usercreid again
        ]
      ) as ExpenseRecord[];

      console.log('rows', rows);

      if (!rows || rows.length === 0) {
        setExpenseData(null);
        setError('No expense details found.');
        return;
      }

      const first = rows[0];
      const combinedItems = rows.map((r) => r.eitemid).join(', ');
      const amountNumber = Number(first.amount ?? 0);
      const amountFormatted = `₹${amountNumber.toLocaleString('en-IN')}`;
      const normalizedStatus = (first.status ?? '').toString().toUpperCase();
      const status: 'approved' | 'pending' | 'rejected' =
        normalizedStatus === 'APPROVED'
          ? 'approved'
          : normalizedStatus === 'REJECTED'
            ? 'rejected'
            : 'pending';

      const mapped: ExpenseRecord = {
        dpbasicid: first.dpbasicid ?? 0,
        apptype: first.apptype || '-',
        arolename: first.arolename || '-',
        objectid: first.objectid || '-',
        docuploadfilename: first.docuploadfilename || '-',
        docid: first.docid?.toString() || String(first.dpbasicid),
        subcategory: first.subcategory || '-',
        requestedamount: first.requestedamount ?? 0,
        amount: first.amount ?? 0,
        projid: first.projid?.toString() || '-',
        docdate: formatDateDisplay(first.docdate),
        status,
        eitemid: first.eitemid || '-',
        submittedby: first.submittedby || '-',
        submittedon: first.submittedon ? formatDateTimeDisplay(first.submittedon) : '-',
        approvedon: first.approvedon ? formatDateTimeDisplay(first.approvedon) : '-',
        approvedby: first.approvedby || '-',
        reason: first.reason || '',
      };

      setExpenseData(mapped);
    } catch (e) {
      console.log('Error loading expense detail', e);
      setError('Failed to load expense details.');
    } finally {
      setLoading(false);
    }
  }, [effectiveDpbasicId, user?.rolename, user?.mailid]);

  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState(() => ({
    subcategory: expenseData?.subcategory ?? '',
    amount: expenseData?.amount ?? 0,
    project: expenseData?.projid ?? '',
    purpose: expenseData?.eitemid ?? '',
    date: expenseData?.docdate ?? '',
  }));

  useEffect(() => {
    if (!expenseData) return;
    setFormData({
      subcategory: expenseData.subcategory,
      amount: expenseData.amount ?? 0,
      project: expenseData.projid,
      purpose: expenseData.eitemid,
      date: expenseData.docdate,
    });
  }, [expenseData]);

  const statusConfig = getStatusConfig(expenseData ? expenseData.status : 'pending');
  const canEdit = !!expenseData && expenseData.status === 'rejected';

  const requestedAmountNumber = expenseData ? Number(expenseData.requestedamount ?? 0) : 0;
  const approvedAmountNumber = expenseData ? Number(expenseData.amount ?? 0) : 0;
  const reducedAmountNumber = Math.max(requestedAmountNumber - approvedAmountNumber, 0);

  const requestedAmountDisplay = `₹${requestedAmountNumber.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const approvedAmountDisplay = `₹${approvedAmountNumber.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  const reducedAmountDisplay = `₹${reducedAmountNumber.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

  const handleViewDocument = async (doc: { documentId: string; fileName?: string }) => {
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

      showToast(`File saved in app storage: ${cleanFileName}`, 'success');
    } catch (err) {
      console.error('Error viewing document:', err);
      showToast('Failed to open document.', 'error');
    } finally {
      setViewingDocumentId(null);
    }
  };

  const handleUpdate = () => {
    // mock update; in real app, submit to API
    if (expenseData) {
      console.log('Updating expense:', expenseData.dpbasicid, formData);
    }
    setIsEditing(false);
  };

  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTopRow}>
            <Text style={styles.headerTitle}>Expense Details</Text>
            <SafeTouchableOpacity
              onPress={() => router.back()}
              style={styles.closeBtn}
              activeOpacity={0.7}
            >
              <XIcon width={20} height={20} color="#ffffff" />
            </SafeTouchableOpacity>
          </View>
          <View style={styles.headerBottomRow}>
            <Text style={styles.headerId}>
              {expenseData ? expenseData.docid : dpbasicid ?? ''}
            </Text>
            {expenseData && (
              <View style={[styles.statusPill, { backgroundColor: statusConfig.bg }]}>
                {statusConfig.key === 'approved' && (
                  <CheckCircle2Icon width={14} height={14} color={statusConfig.text} />
                )}
                {statusConfig.key === 'rejected' && (
                  <XCircleIcon width={14} height={14} color={statusConfig.text} />
                )}
                {statusConfig.key === 'pending' && (
                  <ClockIcon width={14} height={14} color={statusConfig.text} />
                )}
                <Text style={[styles.statusPillText, { color: statusConfig.text }]}>
                  {statusConfig.label}
                </Text>
              </View>
            )}
          </View>
        </View>

        {loading && (
          <View style={{ padding: 24, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator size="small" color="#2563eb" />
            <Text style={{ marginTop: 8, color: '#6b7280', fontSize: 12 }}>Loading expense...</Text>
          </View>
        )}

        {error && !loading && (
          <View style={{ padding: 24 }}>
            <Text style={{ color: '#b91c1c', fontSize: 13 }}>{error}</Text>
          </View>
        )}

        {!loading && !expenseData && !error && (
          <View style={{ padding: 24 }}>
            <Text style={{ color: '#6b7280', fontSize: 13 }}>No expense selected.</Text>
          </View>
        )}

        {/* Content */}
        {expenseData && (
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Approval status */}
            <View style={styles.approvalCard}>
              <Text style={styles.approvalLabel}>Approval Status</Text>
              <View style={styles.approvalRow}>
                <View
                  style={[
                    styles.approvalIconCircle,
                    statusConfig.key === 'approved'
                      ? { backgroundColor: '#22c55e' }
                      : statusConfig.key === 'rejected'
                        ? { backgroundColor: '#ef4444' }
                        : { backgroundColor: '#f97316' },
                  ]}
                >
                  {statusConfig.key === 'approved' && (
                    <CheckCircle2Icon width={20} height={20} color="#ffffff" />
                  )}
                  {statusConfig.key === 'rejected' && (
                    <XCircleIcon width={20} height={20} color="#ffffff" />
                  )}
                  {statusConfig.key === 'pending' && (
                    <ClockIcon width={20} height={20} color="#ffffff" />
                  )}
                </View>
                <View style={styles.approvalTextCol}>
                  <Text style={styles.approvalTitle}>
                    Project Manager:{' '}
                    {statusConfig.key === 'approved'
                      ? '✓ Approved'
                      : statusConfig.key === 'rejected'
                        ? '✗ Rejected'
                        : 'Pending'}
                  </Text>
                  {expenseData.status !== 'pending' && (
                    <Text style={styles.approvalSub}>{expenseData.approvedon}</Text>
                  )}
                  {!!expenseData.reason && (
                    <View
                      style={[
                        styles.approvalCommentBox,
                        statusConfig.key === 'rejected'
                          ? { backgroundColor: '#fee2e2' }
                          : { backgroundColor: '#dcfce7' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.approvalCommentText,
                          statusConfig.key === 'rejected'
                            ? { color: '#b91c1c' }
                            : { color: '#166534' },
                        ]}
                      >
                        💬 {expenseData.reason}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Amount comparison */}
            {/* {expenseData.status === 'approved' &&
            expenseData.requestedamount !== expenseData.amount && (
              <View style={styles.amountCompareCard}>
                <View style={styles.amountCompareHeader}>
                  <AlertCircleIcon width={18} height={18} color="#92400e" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.amountCompareTitle}>⚠️ Amount Modified by Approver</Text>
                    <Text style={styles.amountCompareSub}>
                      Your requested amount was adjusted. Please use only the approved amount for
                      this expense.
                    </Text>
                  </View>
                </View>
                <View style={styles.amountCompareGrid}>
                  <View style={styles.requestCard}>
                    <Text style={styles.requestLabel}>Your Request</Text>
                    <Text style={styles.requestAmount}>{requestedAmountDisplay}</Text>
                  </View>
                  <View style={styles.approvedCard}>
                    <Text style={styles.approvedLabel}>✓ Approved Amount</Text>
                    <Text style={styles.approvedAmount}>{approvedAmountDisplay}</Text>
                  </View>
                </View>
                <View style={styles.reduceBox}>
                  <Text style={styles.reduceText}>Reduced by: {approvedAmountDisplay}</Text>
                </View>
                <View style={styles.noticeBox}>
                  <Text style={styles.noticeTitle}>📢 Important Notice:</Text>
                  <Text style={styles.noticeText}>
                    You can only spend up to the{' '}
                    <Text style={{ fontWeight: '600' }}>approved amount of {approvedAmountDisplay}</Text>
                    . Funds will be transferred to your Happay Card based on this approved amount.
                  </Text>
                </View>
              </View>
            )} */}

            {/* Rejected alert */}
            {/* {expenseData.status === 'rejected' && (
            <View style={styles.rejectedCard}>
              <View style={styles.rejectedRow}>
                <View style={styles.rejectedIconCircle}>
                  <XCircleIcon width={24} height={24} color="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rejectedTitle}>⚠️ Action Required - Expense Rejected</Text>
                  <Text style={styles.rejectedText}>
                    Please review the comments above and make necessary corrections before
                    resubmitting.
                  </Text>
                </View>
              </View>
              {canEdit && !isEditing && (
                <SafeTouchableOpacity
                  onPress={() => setIsEditing(true)}
                  style={styles.editButton}
                  activeOpacity={0.8}
                >
                  <EditIcon width={16} height={16} color="#ffffff" />
                  <Text style={styles.editButtonText}>Edit &amp; Resubmit Expense</Text>
                </SafeTouchableOpacity>
              )}
            </View>
          )} */}

            {/* Expense info */}
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Expense Type</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={formData.subcategory}
                  onChangeText={(v) => setFormData((p) => ({ ...p, subcategory: v }))}
                />
              ) : (
                <Text style={styles.infoValue}>{expenseData.subcategory}</Text>
              )}

              <Text style={styles.infoLabel}>Amount</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={
                    Number.isFinite(formData.amount as number)
                      ? (formData.amount as number).toFixed(2)
                      : ''
                  }
                  onChangeText={(v) =>
                    setFormData((p) => ({
                      ...p,
                      amount: v === '' ? 0 : isNaN(parseFloat(v)) ? p.amount : parseFloat(v),
                    }))
                  }
                  placeholder="Enter amount"
                />
              ) : (
                <Text style={styles.amountValue}>{approvedAmountDisplay}</Text>
              )}

              <Text style={styles.infoLabel}>Project</Text>
              {isEditing ? (
                <TextInput
                  style={styles.input}
                  value={formData.project}
                  onChangeText={(v) => setFormData((p) => ({ ...p, project: v }))}
                />
              ) : (
                <Text style={styles.infoValue}>{expenseData.projid}</Text>
              )}

              <Text style={styles.infoLabel}>Purpose</Text>
              {isEditing ? (
                <TextInput
                  style={[styles.input, styles.multilineInput]}
                  multiline
                  value={formData.purpose}
                  onChangeText={(v) => setFormData((p) => ({ ...p, purpose: v }))}
                />
              ) : (
                <Text style={styles.infoValueMuted}>{expenseData.eitemid}</Text>
              )}

              <Text style={styles.infoLabel}>Date</Text>
              <Text style={styles.infoValue}>{expenseData.docdate}</Text>
            </View>

            {/* Documentation Photos - same design as MaterialInwardDetail */}
            <View style={styles.photosSection}>
              <Text style={styles.sectionTitle}>Documentation Photo</Text>

              <Card style={styles.section}>
                {expenseData.objectid ? (
                  <View style={styles.photoList}>
                    <View style={styles.photoListItem}>
                      <View style={styles.photoListItemContent}>
                        <Text style={styles.photoItemNumber}>1</Text>
                        <Text style={styles.photoDocdesc} numberOfLines={2}>
                          {expenseData.docuploadfilename || 'Bill Document'}
                        </Text>
                        <SafeTouchableOpacity
                          style={styles.photoViewButton}
                          onPress={() =>
                            handleViewDocument({
                              documentId: expenseData.objectid,
                              fileName: expenseData.docuploadfilename,
                            })
                          }
                          disabled={viewingDocumentId === expenseData.objectid}
                          activeOpacity={0.7}
                        >
                          <EyeIcon
                            color={viewingDocumentId === expenseData.objectid ? '#9CA3AF' : '#003366'}
                            width={20}
                            height={20}
                          />
                        </SafeTouchableOpacity>
                      </View>
                    </View>
                  </View>
                ) : (
                  <View style={styles.emptyPhotoContainer}>
                    <ImageIcon color="#9CA3AF" width={64} height={64} />
                    <Text style={styles.emptyPhotoText}>No documents found for this expense</Text>
                  </View>
                )}
              </Card>
            </View>

            {/* Timeline */}
            <View style={styles.infoCard}>
              <Text style={styles.infoLabel}>Timeline</Text>
              <View style={styles.timelineRow}>
                <View style={styles.timelineIconCircle}>
                  <FileTextIcon width={16} height={16} color="#2563eb" />
                </View>
                <View style={styles.timelineTextCol}>
                  <Text style={styles.timelineTitle}>Submitted</Text>
                  <Text style={styles.timelineSub}>{expenseData.submittedon}</Text>
                  <Text style={styles.timelineSub}>by {expenseData.submittedby}</Text>
                </View>
              </View>
              {!!expenseData.status && (
                <View style={styles.timelineRow}>
                  <View
                    style={[
                      styles.timelineIconCircle,
                      { backgroundColor: statusConfig.bg, borderWidth: 0 },
                    ]}
                  >
                    {statusConfig.key === 'approved' && (
                      <CheckCircle2Icon width={16} height={16} color={statusConfig.text} />
                    )}
                    {statusConfig.key === 'rejected' && (
                      <XCircleIcon width={16} height={16} color={statusConfig.text} />
                    )}
                    {statusConfig.key === 'pending' && (
                      <ClockIcon width={16} height={16} color={statusConfig.text} />
                    )}
                  </View>
                  <View style={styles.timelineTextCol}>
                    <Text style={styles.timelineTitle}>{statusConfig.label}</Text>
                    <Text style={styles.timelineSub}>{expenseData.approvedon}</Text>
                    <Text style={styles.timelineSub}>by {expenseData.approvedby}</Text>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>
        )}

        {/* Edit actions */}
        {expenseData && isEditing && (
          <View style={styles.actionsBar}>
            <SafeTouchableOpacity
              style={[styles.actionButton, styles.cancelButton]}
              onPress={() => setIsEditing(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </SafeTouchableOpacity>
            <SafeTouchableOpacity
              style={[styles.actionButton, styles.submitButton]}
              onPress={handleUpdate}
              activeOpacity={0.8}
            >
              <SendIcon width={16} height={16} color="#ffffff" />
              <Text style={styles.submitButtonText}>Resubmit</Text>
            </SafeTouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    // justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#ffffff',
    paddingBottom: 100,
    // borderTopLeftRadius: 24,
    // borderTopRightRadius: 24,
    // maxHeight: '90%',
    // overflow: 'hidden',
  },
  header: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  headerBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerId: {
    color: '#bfdbfe',
    fontSize: 12,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 4,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  cardBase: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  approvalCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#eff6ff',
  },
  approvalLabel: {
    fontSize: 11,
    color: '#2563eb',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  approvalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  approvalIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approvalTextCol: {
    flex: 1,
  },
  approvalTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  approvalSub: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  approvalCommentBox: {
    marginTop: 4,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  approvalCommentText: {
    fontSize: 11,
  },
  amountCompareCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#fdba74',
    padding: 14,
    backgroundColor: '#fffbeb',
    marginBottom: 12,
  },
  amountCompareHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  amountCompareTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 2,
  },
  amountCompareSub: {
    fontSize: 11,
    color: '#7c2d12',
  },
  amountCompareGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  requestCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: 'rgba(255,255,255,0.6)',
    padding: 10,
  },
  requestLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 4,
  },
  requestAmount: {
    fontSize: 16,
    color: '#6b7280',
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  approvedCard: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#22c55e',
    backgroundColor: '#dcfce7',
    padding: 10,
  },
  approvedLabel: {
    fontSize: 11,
    color: '#166534',
    marginBottom: 4,
    fontWeight: '600',
  },
  approvedAmount: {
    fontSize: 16,
    color: '#166534',
    fontWeight: '700',
  },
  reduceBox: {
    borderRadius: 10,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 8,
    marginBottom: 6,
  },
  reduceText: {
    fontSize: 12,
    color: '#b91c1c',
  },
  noticeBox: {
    borderTopWidth: 1,
    borderTopColor: '#fed7aa',
    paddingTop: 8,
  },
  noticeTitle: {
    fontSize: 11,
    color: '#7c2d12',
    fontWeight: '600',
    marginBottom: 2,
  },
  noticeText: {
    fontSize: 11,
    color: '#7c2d12',
  },
  rejectedCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#fecaca',
    backgroundColor: '#fef2f2',
    padding: 14,
    marginBottom: 12,
  },
  rejectedRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  rejectedIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectedTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: 4,
  },
  rejectedText: {
    fontSize: 11,
    color: '#b91c1c',
  },
  editButton: {
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  editButtonText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '600',
  },
  infoCard: {
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 13,
    color: '#111827',
    marginBottom: 8,
  },
  infoValueMuted: {
    fontSize: 13,
    color: '#4b5563',
    marginBottom: 8,
  },
  amountValue: {
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#111827',
    marginBottom: 8,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  photosSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  section: {
    padding: 8,
    marginBottom: 8,
  },
  sectionTitleDocuments: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  uploadPlaceholder: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: {
    fontSize: 13,
    color: '#4b5563',
    marginTop: 8,
    marginBottom: 2,
  },
  uploadSubtitle: {
    fontSize: 11,
    color: '#9ca3af',
  },
  billImage: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    backgroundColor: '#e5e7eb',
  },
  photoList: {
    gap: 8,
  },
  photoListItem: {
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  photoListItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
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
  photoDocdesc: {
    fontSize: 13,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
  },
  photoViewButton: {
    padding: 8,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  emptyPhotoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  emptyPhotoText: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 8,
  },
  timelineIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineTextCol: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  timelineSub: {
    fontSize: 11,
    color: '#6b7280',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  actionButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  cancelButton: {
    backgroundColor: '#e5e7eb',
    marginRight: 8,
  },
  submitButton: {
    backgroundColor: '#2563eb',
    marginLeft: 8,
  },
  cancelButtonText: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  submitButtonText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '600',
  },
});