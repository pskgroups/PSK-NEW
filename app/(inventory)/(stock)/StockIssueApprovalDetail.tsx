import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  MapPinIcon,
  PackageIcon,
  UserIcon,
  XCircleIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, TextInput as RNTextInput, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Colors } from '@/constants/Colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StockIssueApprovalDetailAPI, StockIssuepartialApprovalDetailAPI } from '@/services/api/postAPI';
import { getStockIssueDisplayStatus, getStockIssuePendingQty } from '@/utils/stockIssueApprovalStatus';
import { pickSqliteRowValue } from '@/utils/sqliteRow';
interface StockIssueApprovalDetailProps {
  requestId?: string;
  onBack?: () => void;
  onApprove?: () => void;
  onReject?: () => void;
  onHold?: () => void;
}

interface InitialLoadList {
  APPSTATUS: string;
  CREATED_BY: string;
  CREATED_ON: string;
  DEPARTMENT: string;
  DESIGNATION: string;
  DOCDATE: string;
  DOCID: string;
  ECMOBILNO: string;
  ISSUINGTO: string;
  OMISSUEBASICID: string;
  PROJID: string;
  RECEIVINGFROM: string;
  REQUESTEDBY: string;
  PURPOSE: string;
  REQUIREDDATE: string;
  BOQNO: string;
  BOQALIAS: string;
  TENDERBOQDETAILID: string;
}

interface InitialLoadItemList {
  ITEM: string;           // display code / description
  ITEMID: string | number; // numeric item id from OMISSUEDETAIL.B.ITEMID
  OMISSUEBASICID: string;
  REQUESTQTY: string;
  STOCKVALUE: string;
  UNIT: string;
  /** Same row context as select_stock_issue_approval_stock (project, issuing-from loc, item master) */
  PROJECTMASTID: string | number;
  LOCDETAILSID: string | number;
  ITEMMASTERID: string | number;
  /** DB may expose as PENDINGQTY or pendingqty depending on driver / SQL alias */
  PENDINGQTY?: string | number | null;
  pendingqty?: string | number | null;
}

interface ApprovalItem {
  id: string;
  itemName: string;
  pendingQty: number | string; // string when typing decimal e.g. "0."
  partialApproveQty: number | string;
  availableQty: number;
}

interface boqnoLists {
  TENDERBOQDETAILID: string;
  BOQNO: string;
  BOQALIAS: string;
  BOQQTY: string;
  WORKQTY: string;
}

export default function StockIssueApprovalDetail({  onBack, onApprove, onReject, onHold }: StockIssueApprovalDetailProps) {
  const { user } = useUserContext();
  const { requestId } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [showRejectionForm, setShowRejectionForm] = useState(false);
  const [showHoldForm, setShowHoldForm] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [holdReason, setHoldReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localstate, setLocalstate] = useState<InitialLoadList | null>(null);
  const [resultItems, setResultItems] = useState<InitialLoadItemList[]>([]);
  const [approvalItems, setApprovalItems] = useState<ApprovalItem[]>([]);
  const [isPartialMode, setIsPartialMode] = useState(false);
  const [showBoqPicker, setShowBoqPicker] = useState(false);
  const [boqOptions, setBoqOptions] = useState<boqnoLists[]>([]);
  const [selectedBoqDetailId, setSelectedBoqDetailId] = useState('');

  const listparams = [
    user?.mailid,
    // user?.rolename,
    // user?.mailid,
    requestId,
  ];
  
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

  useEffect(() => {
    ApproveDetailFuc(listparams);
    ApproveItemListFuc(listparams);
  }, []);

  const getCurrentDateTime = (): { date: string; time: string; dateTime: string } => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const date = `${dd}/${mm}/${yyyy}`;
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    return { date, time, dateTime: `${date} ${time}` };
  };

  const ApproveDetailFuc = (data: any) => {
    const resultDetails: InitialLoadList[] = selectByKey("select_Stock_Issue_Approval_Detail", data) as InitialLoadList[];
    const detail = resultDetails?.length ? resultDetails[0] : null;
    setLocalstate(detail);
    if (detail?.TENDERBOQDETAILID) {
      setSelectedBoqDetailId(String(detail.TENDERBOQDETAILID));
    }
  };

  const ApproveItemListFuc = (data: any) => {
    const resultItems: InitialLoadItemList[] = selectByKey("select_Stock_Issue_Approval_Item_List", data) as InitialLoadItemList[];
    setResultItems(resultItems);

    setApprovalItems(
      resultItems.map((item, index) => {
        const stockRows = selectByKey("select_stock_issue_approval_stock", [
          item.PROJECTMASTID,
          item.LOCDETAILSID,
          item.ITEMMASTERID,
        ]) as Record<string, unknown>[];
        const stockRow = stockRows?.[0] as Record<string, unknown> | undefined;
        const raw = stockRow?.availablestock ?? stockRow?.AVAILABLESTOCK;
        const availableFromStock =
          raw !== undefined && raw !== null && raw !== ""
            ? Number(raw)
            : NaN;
        const availableQty = Number.isFinite(availableFromStock)
          ? availableFromStock
          : 0;

        return {
          id: `${item.OMISSUEBASICID}-${index}`,
          itemName: item.ITEM,
          pendingQty: getStockIssuePendingQty(item),
          partialApproveQty: 0,
          availableQty,
        };
      })
    );
  };

const handlePartialApproveQtyChange = (index: number, value: string) => {
  const trimmed = value.trim();
  if (trimmed === '' || trimmed === '.') {
    setApprovalItems(prev =>
      prev.map((item, idx) =>
        idx === index ? { ...item, partialApproveQty: trimmed === '' ? 0 : '0.' } : item
      )
    );
    return;
  }
  if (/^\d*\.?\d*$/.test(trimmed)) {
    const numValue = parseFloat(trimmed);
    const isDecimalInProgress = trimmed.endsWith('.');
    setApprovalItems(prev =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              partialApproveQty: isDecimalInProgress ? trimmed : (isNaN(numValue) ? 0 : numValue),
            }
          : item
      )
    );
  }
};

  const handleFullApproval = () => {
    setShowApprovalForm(true);
    setShowRejectionForm(false);
    setShowHoldForm(false);
    setIsPartialMode(false);
    setApprovalItems(prev =>
      prev.map((item, index) => ({
        ...item,
        pendingQty: getStockIssuePendingQty(resultItems[index]),
        partialApproveQty: 0,
      }))
    );
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    Alert.alert(
      type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Info',
      message
    );
  };

  const normalizeBoqRow = (row: Record<string, unknown>): boqnoLists => ({
    TENDERBOQDETAILID: pickSqliteRowValue(row, 'TENDERBOQDETAILID', 'tenderboqdetailid'),
    BOQNO: pickSqliteRowValue(row, 'BOQNO', 'boqno', 'BOQUN', 'boqun'),
    BOQALIAS: pickSqliteRowValue(row, 'BOQALIAS', 'boqalias'),
    BOQQTY: pickSqliteRowValue(row, 'BOQQTY', 'boqqty'),
    WORKQTY: pickSqliteRowValue(row, 'WORKQTY', 'workqty', 'WORKDQTY', 'workdqty'),
  });

  const loadBoqOptions = (): boqnoLists[] => {
    const projectId = resultItems[0]?.PROJECTMASTID;
    if (projectId === undefined || projectId === null || projectId === '') {
      return [];
    }
    const tenderBoqDetailId =
      selectedBoqDetailId || localstate?.TENDERBOQDETAILID || '';
    if (!String(tenderBoqDetailId).trim()) {
      return [];
    }
    const rows = selectByKey('select_Stock_Issue_Approval_Detail_BOQNO_Lists', [
      tenderBoqDetailId,
    ]) as Record<string, unknown>[];
    return (rows ?? []).map(normalizeBoqRow).filter(b => b.TENDERBOQDETAILID);
  };

  const openBoqPicker = () => {
    if (!localstate?.BOQNO?.trim()) {
      return;
    }
    const options = loadBoqOptions();
    if (!resultItems[0]?.PROJECTMASTID) {
      showToast('Project not available for BOQ selection', 'error');
      return;
    }
    if (options.length === 0) {
      showToast('No BOQ numbers available for this project', 'info');
      return;
    }
    setBoqOptions(options);
    setShowBoqPicker(true);
  };

  const handleBoqSelect = (item: { id: string } | string | null) => {
    if (!item) {
      return;
    }
    const boqId = typeof item === 'string' ? item : item.id;
    const selected = boqOptions.find(b => b.TENDERBOQDETAILID === boqId);
    if (!selected) {
      return;
    }
    setSelectedBoqDetailId(selected.TENDERBOQDETAILID);
    setLocalstate(prev =>
      prev
        ? {
            ...prev,
            BOQNO: selected.BOQNO,
            BOQALIAS: selected.BOQALIAS,
            TENDERBOQDETAILID: selected.TENDERBOQDETAILID,
          }
        : prev
    );
  };

  const handlePartialApproval = () => {
    setShowApprovalForm(true);
    setShowRejectionForm(false);
    setShowHoldForm(false);
    setIsPartialMode(true);
    setApprovalItems(prev =>
      prev.map(item => ({ ...item, partialApproveQty: 0 }))
    );
    showToast('Enter partial approve quantities for each item', 'info');
  };

  const handleRejectRequest = () => {
    setShowRejectionForm(true);
    setShowApprovalForm(false);
    setShowHoldForm(false);
  };

const handleHoldRequest = () => {
  setShowHoldForm(true);
  setShowApprovalForm(false);
  setShowRejectionForm(false);
};

const handleConfirmApproval = async () => {
  if (!approvalRemarks.trim()) {
    showToast('Approval remarks are required', 'error');
    return;
  }

  const hasExcessiveQty = isPartialMode
    ? approvalItems.some((item, index) => {
        const partialQty = Number(item.partialApproveQty);
        const originalPending = getStockIssuePendingQty(resultItems[index]);
        return partialQty > item.availableQty || partialQty > originalPending;
      })
    : approvalItems.some(
        (item, index) => getStockIssuePendingQty(resultItems[index]) > item.availableQty
      );
  if (hasExcessiveQty) {
    showToast(
      isPartialMode
        ? 'Partial approve quantity cannot exceed available stock or pending quantity'
        : 'Pending quantity cannot exceed available stock',
      'error'
    );
    return;
  }

  const resolvedRequestId = typeof requestId === 'string' ? requestId : Array.isArray(requestId) ? requestId?.[0] : undefined;
  const omissuebasicid = localstate?.OMISSUEBASICID ?? resultItems?.[0]?.OMISSUEBASICID ?? resolvedRequestId;
  if (!omissuebasicid) {
    showToast('Missing request ID. Please go back and open the request again.', 'error');
    return;
  }
  if (!user?.mailid) {
    showToast('Missing user details. Please log in again.', 'error');
    return;
  }

  setSubmitting(true);
  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const approvedon = `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const buildItemQtyPayloads = (): {
    qty: number;
    itemid: number;
    omissuebasicid: string;
  }[] =>
    approvalItems
      .map((item, index) => {
        const sourceItem = resultItems[index];
        if (!sourceItem) return null;

        const qty = isPartialMode
          ? Number(item.partialApproveQty)
          : getStockIssuePendingQty(sourceItem);
        if (!Number.isFinite(qty) || qty <= 0) return null;

        if (isPartialMode) {
          const originalPending = getStockIssuePendingQty(sourceItem);
          if (qty > originalPending) return null;
        }

        const rawItemId = sourceItem.ITEMID ?? sourceItem.ITEM;
        const numericItemId = Number(rawItemId);
        if (!Number.isFinite(numericItemId)) return null;

        return {
          qty,
          itemid: numericItemId,
          omissuebasicid,
        };
      })
      .filter((payload): payload is { qty: number; itemid: number; omissuebasicid: string } => payload !== null);

  const { dateTime } = getCurrentDateTime();
  const fullApprovalBody = {
    omissuebasicid,
    approvedon: dateTime,
    approvedby: user?.firstname,
    appstatus: 'APPROVED',
    appremarks: approvalRemarks.trim(),
    boqun: selectedBoqDetailId || localstate?.TENDERBOQDETAILID || '',
    boqalias: localstate?.BOQALIAS ?? '',
  };

  try {
    const itemQtyPayloads = buildItemQtyPayloads();

    if (isPartialMode && itemQtyPayloads.length === 0) {
      showToast('Enter at least one partial approve quantity greater than zero', 'error');
      return;
    }

    if (itemQtyPayloads.length > 0) {
      let allSuccessful = true;
      for (const payload of itemQtyPayloads) {
        const resp = await StockIssuepartialApprovalDetailAPI(payload);
        if (!resp) {
          allSuccessful = false;
          break;
        }
      }

      if (!allSuccessful) {
        showToast('Failed to update approval quantities. Please try again.', 'error');
        return;
      }
    }

    const response = await StockIssueApprovalDetailAPI(fullApprovalBody);
    if (response) {
      showToast(
        isPartialMode
          ? 'Stock issue request partially approved successfully'
          : 'Stock issue request approved successfully'
      );
      onApprove?.();
      if (!onApprove) router.back();
    } else {
      showToast(
        isPartialMode
          ? 'Failed to update approval status after partial approval. Please try again.'
          : 'Failed to update approval status. Please try again.',
        'error'
      );
    }
  } catch (error) {
    showToast('Failed to update approval status. Please try again.', 'error');
  } finally {
    setSubmitting(false);
  }
};

  const handleConfirmRejection = async () => {
    if (!rejectionReason.trim()) {
      showToast('Please provide a reason for rejection', 'error');
      return;
    }

    const resolvedRequestId = typeof requestId === 'string' ? requestId : Array.isArray(requestId) ? requestId?.[0] : undefined;
    const omissuebasicid = localstate?.OMISSUEBASICID ?? resultItems?.[0]?.OMISSUEBASICID ?? resolvedRequestId;
    if (!omissuebasicid || !user?.mailid) {
      showToast('Missing request or user details', 'error');
      return;
    }

    setSubmitting(true);
    const { dateTime } = getCurrentDateTime();
    const body = {
      omissuebasicid,
      approvedon: dateTime,
      approvedby: user?.firstname,
      appstatus: 'REJECTED',
      appremarks: rejectionReason.trim()
    };

    try {
      const response = await StockIssueApprovalDetailAPI(body);
      if (response) {
        showToast('Request rejected with reason');
        onReject?.();
        if (!onReject) router.back();
      } else {
        showToast('Failed to update rejection status. Please try again.', 'error');
      }
    } catch (error) {
      showToast('Failed to update rejection status. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmHold = () => {
    if (!holdReason.trim()) {
      showToast('Please provide a reason for holding the request', 'error');
      return;
    }

    showToast('Request held with reason');
    onHold?.();
  };

const isPartialApproval = isPartialMode && approvalItems.some((item, index) => {
  const originalPending = getStockIssuePendingQty(resultItems[index]);
  const partialQty = Number(item.partialApproveQty);
  return partialQty > 0 && partialQty < originalPending;
});

const displayStatus = getStockIssueDisplayStatus(localstate?.APPSTATUS, resultItems);

const hasQtyError = isPartialMode
  ? approvalItems.some((item, index) => {
      const partialQty = Number(item.partialApproveQty);
      const originalPending = getStockIssuePendingQty(resultItems[index]);
      return (
        partialQty > item.availableQty ||
        partialQty > originalPending
      );
    })
  : approvalItems.some(
      (item, index) => getStockIssuePendingQty(resultItems[index]) > item.availableQty
    );
const hasAnyQty = isPartialMode
  ? approvalItems.some(item => Number(item.partialApproveQty) > 0)
  : resultItems.some(item => getStockIssuePendingQty(item) > 0);
const isConfirmApprovalDisabled =
  submitting ||
  hasQtyError ||
  !hasAnyQty;
const hasBoqNo = Boolean(localstate?.BOQNO?.trim());

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <View style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>{localstate?.DOCID}</Text>
            <Text style={styles.headerSubtitle}>Stock Issue Request</Text>
          </View>
          {localstate?.APPSTATUS === 'urgent' && (
            <View style={styles.urgentBadge}>
              <Text style={styles.urgentBadgeText}>URGENT</Text>
            </View>
          )}
        </View>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={62}
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={true}
      >
        {/* Request Details */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Request Details</Text>

          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <UserIcon width={20} height={20} color="#9CA3AF" />
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailName}>
                  {localstate?.REQUESTEDBY && localstate.REQUESTEDBY.trim().length > 0
                    ? localstate.REQUESTEDBY
                    : 'NOT AVAILABLE'}
                </Text>
                <Text style={styles.detailRole}>
                  {localstate?.DESIGNATION && localstate.DESIGNATION.trim().length > 0
                    ? localstate.DESIGNATION
                    : 'NOT AVAILABLE'}
                </Text>
                {/* <Text style={styles.detailContact}>{localstate?.DESIGNATION}</Text> */}
              </View>
            </View>

            <View style={styles.detailRow}>
              <FileTextIcon width={20} height={20} color="#9CA3AF" />
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Project</Text>
                <Text style={styles.detailValue}>{localstate?.PROJID}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <MapPinIcon width={20} height={20} color="#9CA3AF" />
              <View style={styles.detailTextContainer}>
                <Text style={styles.detailLabel}>Work Location</Text>
                <Text style={styles.detailValue}>{localstate?.RECEIVINGFROM}</Text>
              </View>
            </View>

            <View style={styles.datesGrid}>
              <View style={styles.dateCard}>
                <View style={styles.dateCardHeader}>
                  <CalendarIcon width={16} height={16} color="#2563EB" />
                  <Text style={styles.dateCardLabel}>Request Date</Text>
                </View>
                <Text style={styles.dateCardValue}>{formatDate(localstate?.DOCDATE ?? '')}</Text>
              </View>
              <View style={styles.dateCardOrange}>
                <View style={styles.dateCardHeader}>
                  <CalendarIcon width={16} height={16} color="#EA580C" />
                  <Text style={styles.dateCardLabelOrange}>Required Date</Text>
                </View>
              <Text style={styles.dateCardValue}>
                {localstate?.REQUIREDDATE ? formatDate(localstate.REQUIREDDATE) : 'NOT AVAILABLE'}
              </Text>
              </View>
            </View>
          </View>
        </Card>

         {/* BOQ No & Alias */}
         <View style={styles.detailsContainer}>
         <Card style={styles.card}>
          {hasBoqNo ? (
            <TouchableOpacity
              style={styles.materialInfo}
              onPress={openBoqPicker}
              activeOpacity={0.7}
            >
              <View style={styles.materialInfoContent}>
                <View style={styles.materialNameRow}>
                  <PackageIcon color="#2563EB" width={20} height={20} />
                  <Text style={styles.materialName} numberOfLines={1}>
                    BOQ No : {localstate?.BOQNO}
                  </Text>
                  <ChevronDownIcon width={18} height={18} color="#2563EB" />
                </View>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.materialInfo}>
              <View style={styles.materialInfoContent}>
                <View style={styles.materialNameRow}>
                  <PackageIcon color="#2563EB" width={20} height={20} />
                  <Text style={styles.materialName} numberOfLines={1}>
                    BOQ No : NOT AVAILABLE
                  </Text>
                </View>
              </View>
            </View>
          )}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.cardTitle}>BOQ Alias</Text>
          <Text style={styles.detailValue}>
            {localstate?.BOQALIAS && localstate.BOQALIAS.trim().length > 0
              ? localstate.BOQALIAS
              : 'NOT AVAILABLE'}
          </Text>
        </Card>
        </View>


        {/* Purpose */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Purpose</Text>
          <Text style={styles.purposeText}>
            {localstate?.PURPOSE && localstate.PURPOSE.trim().length > 0
              ? localstate.PURPOSE
              : 'NOT AVAILABLE'}
          </Text>
            {/* {request.remarks && (
            <View style={styles.remarksBox}>
              <Text style={styles.remarksLabel}>Requester's Note:</Text>
              <Text style={styles.remarksText}>{request.remarks}</Text>
            </View>
          )} */}
        </Card>

        {/* Material Items */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Material Items</Text>

          <View style={styles.itemsList}>
            {resultItems.map((item: InitialLoadItemList, index: number) => {
              const approvalItem = approvalItems[index];
              const requestedValue = item.REQUESTQTY ?? '0';
              const pendingValue = String(getStockIssuePendingQty(item));
              const partialApproveValue =
                approvalItem != null
                  ? typeof approvalItem.partialApproveQty === 'string'
                    ? approvalItem.partialApproveQty
                    : approvalItem.partialApproveQty.toString()
                  : '0';
              const availableValue =
                approvalItem != null
                  ? approvalItem.availableQty.toString()
                  : "0";
              const originalPending = getStockIssuePendingQty(item);
              const partialQty = Number(approvalItem?.partialApproveQty ?? 0);
              const showPartialError =
                approvalItem &&
                showApprovalForm &&
                isPartialMode &&
                (partialQty > approvalItem.availableQty || partialQty > originalPending);

              return (
                <Card key={item.ITEM} style={styles.itemCard}>
                  <View style={styles.itemHeader}>
                    <View style={styles.itemHeaderLeft}>
                      <Text style={styles.itemName}>{item.ITEM}</Text>
                      <Text style={styles.itemUnit}>Unit: {item.UNIT}</Text>
                    </View>
                    <PackageIcon width={20} height={20} color="#9CA3AF" />
                  </View>

                  <View style={styles.itemQtyGrid}>
                    <View style={styles.qtyBox}>
                      <Text style={styles.qtyLabel}>Requested</Text>
                      <Text style={styles.qtyValueRequested}>{requestedValue}</Text>
                    </View>
                    <View style={styles.qtyBox}>
                      <Text style={styles.qtyLabel}>Pending</Text>
                      <Text style={styles.qtyValuePending}>{pendingValue}</Text>
                    </View>
                    </View>

                    <View style={styles.itemQtyGrid}>
                    {showApprovalForm && isPartialMode && (
                      <View style={styles.qtyBox}>
                        <Text style={styles.qtyLabel}>Partial Approve</Text>
                        <RNTextInput
                          value={partialApproveValue}
                          onChangeText={(value: string) => handlePartialApproveQtyChange(index, value)}
                          style={[styles.adjustInput, styles.pendingAdjustInput]}
                          keyboardType="decimal-pad"
                          placeholder="0"
                        />
                      </View>
                    )}
                    <View style={styles.qtyBox}>
                      <Text style={styles.qtyLabel}>Available</Text>
                      <Text style={styles.qtyValueAvailable}>{availableValue}</Text>
                    </View>
                  </View>
                  {showPartialError && (
                    <Text style={styles.errorText}>
                      {partialQty > originalPending
                        ? 'Partial approve quantity cannot exceed pending quantity'
                        : 'Partial approve quantity cannot exceed available quantity'}
                    </Text>
                  )}
                </Card>
              );
            })}
          </View>

          {/* Total Value */}
          {/* <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Estimated Total Value:</Text>
            <Text style={styles.totalValue}>₹{totalValue.toLocaleString('en-IN')}</Text>
          </View> */}
        </Card>

        {/* Approval Form */}
        {showApprovalForm && (
          <Card style={styles.approvalCard}>
            <View style={styles.approvalHeader}>
              <CheckCircle2Icon width={20} height={20} color="#15803D" />
              <Text style={styles.approvalTitle}>Approve Request</Text>
            </View>

            {isPartialApproval && (
              <View style={styles.partialWarning}>
                <AlertCircleIcon width={16} height={16} color="#D97706" />
                <Text style={styles.partialWarningText}>
                  This is a partial approval. Some quantities are less than requested.
                </Text>
              </View>
            )}

            <View style={styles.approvalFields}>
              <View>
                <Text style={styles.approvalLabel}>Approval Remarks <Text style={styles.required}>*</Text></Text>
                <RNTextInput
                  value={approvalRemarks}
                  onChangeText={setApprovalRemarks}
                  placeholder="Add any notes or instructions for the requester..."
                  style={styles.approvalTextarea}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.approvalButtons}>
                <Button
                  onPress={handleConfirmApproval}
                  style={styles.confirmButton}
                  disabled={isConfirmApprovalDisabled}
                >
                  <CheckCircle2Icon width={16} height={16} color="#FFFFFF" />
                  <Text style={styles.confirmButtonText}>{submitting ? 'Submitting...' : 'Confirm Approval'}</Text>
                </Button>
                <Button
                  onPress={() => {
                    setShowApprovalForm(false);
                    setIsPartialMode(false);
                    setApprovalItems(prev =>
                      prev.map(item => ({ ...item, partialApproveQty: 0 }))
                    );
                  }}
                  style={styles.cancelButton}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Button>
              </View>
            </View>
          </Card>
        )}

        {/* Rejection Form */}
        {showRejectionForm && (
          <Card style={styles.rejectionCard}>
            <View style={styles.rejectionHeader}>
              <XCircleIcon width={20} height={20} color="#B91C1C" />
              <Text style={styles.rejectionTitle}>Reject Request</Text>
            </View>

            <View style={styles.rejectionFields}>
              <View>
                <Text style={styles.rejectionLabel}>
                  Rejection Reason <Text style={styles.required}>*</Text>
                </Text>
                <RNTextInput
                  value={rejectionReason}
                  onChangeText={setRejectionReason}
                  placeholder="Provide a clear reason for rejecting this request..."
                  style={styles.rejectionTextarea}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.rejectionButtons}>
                <Button
                  onPress={handleConfirmRejection}
                  style={styles.rejectButton}
                  disabled={submitting}
                >
                  <XCircleIcon width={16} height={16} color="#FFFFFF" />
                  <Text style={styles.rejectButtonText}>{submitting ? 'Submitting...' : 'Confirm Rejection'}</Text>
                </Button>
                <Button
                  onPress={() => setShowRejectionForm(false)}
                  style={styles.cancelButton}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Button>
              </View>
            </View>
          </Card>
        )}

        {/* Hold Form */}
        {/* {showHoldForm && (
          <Card style={styles.holdCard}>
            <View style={styles.holdHeader}>
              <ClockIcon width={20} height={20} color="#1D4ED8" />
              <Text style={styles.holdTitle}>Hold Request</Text>
            </View>

            <View style={styles.holdFields}>
              <View>
                <Text style={styles.holdLabel}>
                  Hold Reason <Text style={styles.required}>*</Text>
                </Text>
                <RNTextInput
                  value={holdReason}
                  onChangeText={setHoldReason}
                  placeholder="Provide a clear reason for holding this request..."
                  style={styles.holdTextarea}
                  multiline
                  numberOfLines={3}
                />
              </View>

              <View style={styles.holdButtons}>
                <Button
                  onPress={handleConfirmHold}
                  style={styles.holdButton}
                >
                  <ClockIcon width={16} height={16} color="#FFFFFF" />
                  <Text style={styles.holdButtonText}>Confirm Hold</Text>
                </Button>
                <Button
                  onPress={() => setShowHoldForm(false)}
                  style={styles.cancelButton}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Button>
              </View>
            </View>
          </Card>
        )} */}

        {/* Action Buttons */}
        {!showApprovalForm && !showRejectionForm && !showHoldForm && displayStatus === 'PENDING' && (
          <View style={styles.actionsContainer}>
            <View style={styles.actionsRow}>
              <Button
                onPress={handleFullApproval}
                style={styles.approveAllButton}
              >
                <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
                <Text style={styles.approveAllButtonText}>Approve All</Text>
              </Button>
              <Button
                onPress={handlePartialApproval}
                style={styles.partialApproveButton}
              >
                <CheckCircle2Icon width={20} height={20} color="#15803D" />
                <Text style={styles.partialApproveButtonText}>Partial Approve</Text>
              </Button>
            </View>
            <Button
              onPress={handleRejectRequest}
              style={styles.rejectActionButton}
            >
              <XCircleIcon width={20} height={20} color="#B91C1C" />
              <Text style={styles.rejectActionButtonText}>Reject Request</Text>
            </Button>
            {/* <Button
              onPress={handleHoldRequest}
              style={styles.holdActionButton}
            >
              <ClockIcon width={20} height={20} color="#1D4ED8" />
              <Text style={styles.holdActionButtonText}>Hold Request</Text>
            </Button> */}
          </View>
        )}

        {/* Info Box */}
        {!showApprovalForm && !showRejectionForm && !showHoldForm && (
          <Card style={styles.infoCard}>
            <View style={styles.infoContent}>
              <AlertCircleIcon width={20} height={20} color="#2563EB" />
              <View>
                <Text style={styles.infoTitle}>Review Before Approval</Text>
                <Text style={styles.infoText}>
                  Please verify stock availability and requester details before approving.
                  You can approve with reduced quantities if full stock is not available.
                </Text>
              </View>
            </View>
          </Card>
        )}
      </KeyboardAwareScrollView>

      <DropdownModal
        visible={showBoqPicker}
        onClose={() => setShowBoqPicker(false)}
        items={boqOptions.map(boq => ({
          id: String(boq.TENDERBOQDETAILID),
          label: boq.BOQNO || boq.BOQALIAS || String(boq.TENDERBOQDETAILID),
          boqqty: boq.BOQQTY,
          workqty: boq.WORKQTY,
          boqalias: boq.BOQALIAS,
        }))}
        onSelect={handleBoqSelect}
        selectedValue={selectedBoqDetailId}
        title="Select BOQ No"
        allowUnselect={false}
        renderItem={(item, isSelected) => {
          const itemId =
            typeof item === 'object' && item !== null && 'id' in item
              ? String(item.id)
              : '';
          const boq = boqOptions.find(b => String(b.TENDERBOQDETAILID) === itemId);
          const boqNo =
            boq?.BOQNO ||
            (typeof item === 'object' && item !== null && 'label' in item
              ? String(item.label ?? '')
              : String(item));
          const boqqty = boq?.BOQQTY || '—';
          const workqty = boq?.WORKQTY || '—';
          return (
            <View style={[styles.boqPickerItem, isSelected && styles.boqPickerItemSelected]}>
              <Text style={[styles.boqPickerTitle, isSelected && styles.boqPickerTitleSelected]}>
                {boqNo || '—'}
              </Text>
              <View style={styles.boqPickerMetaRow}>
                <Text style={styles.boqPickerMeta}>BOQ Qty: {boqqty}</Text>
                <Text style={styles.boqPickerMeta}>Work Qty: {workqty}</Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.gray50,
  },
  content: {
    padding: 8,
    gap: 8,
  },
  header: {
    backgroundColor: '#004080',
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    padding: 4,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  urgentBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  urgentBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  card: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  cardTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  detailsContainer: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  detailTextContainer: {
    flex: 1,
  },
  detailName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  detailRole: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  detailContact: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  detailLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  datesGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  dateCard: {
    flex: 1,
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  dateCardOrange: {
    flex: 1,
    padding: 8,
    backgroundColor: '#FFF7ED',
    borderRadius: 8,
  },
  dateCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  dateCardLabel: {
    fontSize: 12,
    color: '#1E40AF',
  },
  dateCardLabelOrange: {
    fontSize: 12,
    color: '#C2410C',
  },
  dateCardValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  purposeText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  remarksBox: {
    marginTop: 12,
    padding: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
  },
  remarksLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#92400E',
    marginBottom: 4,
  },
  remarksText: {
    fontSize: 14,
    color: '#B45309',
  },
  itemsList: {
    gap: 8,
  },
  itemCard: {
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  itemHeaderLeft: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  itemUnit: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  itemQtyGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  qtyBox: {
    flex: 1,
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    alignItems: 'center',
  },
  qtyBoxApproved: {
    flex: 1,
    padding: 8,
    backgroundColor: '#DBEAFE',
    borderRadius: 6,
    alignItems: 'center',
  },
  qtyLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  qtyLabelApproved: {
    fontSize: 12,
    color: '#1E40AF',
  },
  qtyValueRequested: {
    fontSize: 14,
    fontWeight: '700',
    color: '#003366',
    marginTop: 4,
  },
  qtyValuePending: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
    marginTop: 4,
  },
  qtyValueAvailable: {
    fontSize: 14,
    fontWeight: '700',
    color: '#15803D',
    marginTop: 4,
  },
  qtyValueApproved: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A8A',
    marginTop: 4,
  },
  adjustQtySection: {
    marginTop: 12,
  },
  adjustLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  adjustInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  pendingAdjustInput: {
    color: '#DC2626',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 4,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#003366',
  },
  approvalCard: {
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#BBF7D0',
    borderRadius: 12,
  },
  approvalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  approvalTitle: {
    fontWeight: '600',
    color: '#15803D',
  },
  partialWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    marginBottom: 8,
  },
  partialWarningText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
  },
  approvalFields: {
    gap: 8,
  },
  approvalLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  approvalTextarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 8,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  approvalButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#15803D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  cancelButton: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
  },
  cancelButtonText: {
    color: '#374151',
  },
  rejectionCard: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FECACA',
    borderRadius: 12,
  },
  rejectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  rejectionTitle: {
    fontWeight: '600',
    color: '#B91C1C',
  },
  rejectionFields: {
    gap: 8,
  },
  rejectionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#DC2626',
  },
  rejectionTextarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 8,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  rejectionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  rejectButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rejectButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  holdCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 12,
  },
  holdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  holdTitle: {
    fontWeight: '600',
    color: '#1E3A8A',
  },
  holdFields: {
    gap: 8,
  },
  holdLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  holdTextarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 8,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  holdButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  holdButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  holdButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  actionsContainer: {
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  approveAllButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#15803D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  approveAllButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  partialApproveButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#15803D',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  partialApproveButtonText: {
    color: '#15803D',
    fontWeight: '600',
  },
  rejectActionButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#DC2626',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  rejectActionButtonText: {
    color: '#B91C1C',
    fontWeight: '600',
  },
  holdActionButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#2563EB',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  holdActionButtonText: {
    color: '#1D4ED8',
    fontWeight: '600',
  },
  infoCard: {
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
  },
  infoContent: {
    flexDirection: 'row',
    gap: 12,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#1E40AF',
  },
  materialInfo: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
  },
  materialInfoContent: {
    flexDirection: 'column',
    gap: 4,
  },
  materialNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  materialName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  boqPickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  boqPickerItemSelected: {
    backgroundColor: '#EFF6FF',
    borderRadius: 6,
    borderBottomColor: 'transparent',
  },
  boqPickerTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  boqPickerTitleSelected: {
    color: '#1D4ED8',
  },
  boqPickerMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  boqPickerMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
});