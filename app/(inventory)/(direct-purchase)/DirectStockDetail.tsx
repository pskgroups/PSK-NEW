/* eslint-disable react-hooks/exhaustive-deps */
import {
  ArrowLeftIcon,
  CalendarIcon,
  CameraIcon,
  CheckCircle2Icon,
  ClockIcon,
  EyeIcon,
  FileTextIcon,
  ImageIcon,
  IndianRupeeIcon,
  PackageIcon,
  UserIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { DirectPurchaseApproveAPI } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import { refundAmount } from '@/utils/currency';
import { formatDate, formatTime12h } from '@/utils/date';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { viewdocumentAPI } from '@/services/api/postAPI';
import * as FileSystem from 'expo-file-system/legacy';
import { insertByKey } from '@/services/sqlitedb/db';


interface DirectStockDetailProps {
  // stockId: string;
  onBack?: () => void;
  onSuccess?: () => void;
}

interface MaterialItem {
  name: string;
  quantity: string;
  unit: string;
  rate: string;
  amount: string;

}

interface DetailsList {
  CREATED_ON: string;
  DPBASICID: string;
  PARTYID: string;
  REFDT: string;
  REFNO: string;
  ROLENAME: string;
  fname: string;
  mobileno: string;
  partyno: string;
  DOCID: string;
  DOCDATE: string;
  APPROVALSTATUS: string;
  totalamount: string;
  NARR: string;
  materialPhotos: number;
  SGSTAMT: string;
  CGSTAMT: string;
  IGSTAMT: string;

}

interface DetailsItemList {
  DPBASICID: string;
  ITEMID: string;
  QTY: string;
  RATE: string;
  amount: string;
  UNIT: string;
  TOTALAMOUNT: string;
  DISCTYPE: string;
  DISCPER: string;
  DISCAMOUNT: string;



  SGSTAMT?: string;
  CGSTAMT?: string;
  IGSTAMT?: string;
}
interface grnphotodetailData {
  id: string;
  documentId: string;
  fileName: string;
  docDescription: string;
  DOCUMENTDETAILID: string;
}

export default function DirectStockDetail({ onBack, onSuccess }: DirectStockDetailProps) {
  const router = useRouter();
  const { stockId } = useLocalSearchParams();
  // console.log(stockId, ">>>>>>>>>..")
  const { user } = useUserContext();
  const [activePhotoTab, setActivePhotoTab] = useState<'bill-upload' | 'bill-photo' | 'materials'>('bill-upload');
  const insets = useSafeAreaInsets();
  const [isDetailItemList, setIsDetailItemList] = useState<DetailsItemList[]>([]);
  const [isDetailList, setIsDetailList] = useState<DetailsList | null>(null);
  const [istotalamount, settotalamount] = useState<number>();
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');
  const [isApproving, setIsApproving] = useState(false);

  const [isgrnPhotos, setIsGrnPhotos] = useState<grnphotodetailData[]>([]);
  const [viewingDocumentId, setViewingDocumentId] = useState<string>('');
  const [isDetailHeaderList, setIsDetailHeaderList] = useState<DetailsList[]>([]);

  // console.log(isgrnPhotos, "isgrnPhotos")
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

  const initialparams = [
    user?.mailid,
    stockId,
  ];
  const totalparams = [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
    stockId,
  ];
  const grnPhotosParams = [
    stockId,
  ];
  useEffect(() => {
    // DetailsItemFunc(initialparams);
    // DetailsListFunc(totalparams);
    GrnPhotosFnc(grnPhotosParams);
  }, []);


  // const DetailsItemFunc = (data: any) => {
  //   // console.log("data params", data);
  //   const resultItems: DetailsItemList[] = selectByKey("select_Direct_Purchase_Item", data) as DetailsItemList[];
  //   console.log("resultItems", resultItems);
  //   setIsDetailItemList(resultItems);
  //   let amount = 0;

  //   for (let i = 0; i < resultItems.length; i++) {
  //     const itemAmount = Number(resultItems[i].TOTALAMOUNT) || 0;
  //     if (itemAmount >= 0) {
  //       amount += itemAmount;
  //     }
  //   }
  //   settotalamount(amount);


  // }

  // const DetailsListFunc = (data: any) => {
  //   const resultDetails: DetailsList[] =
  //     selectByKey("select_Direct_Purchase_Details", data) as DetailsList[];
  //   console.log("resultDetails", resultDetails);
  //   setIsDetailHeaderList(resultDetails);
  //   setIsDetailList(resultDetails[0]);
  // };

  const GrnPhotosFnc = (data: any) => {
    const GrnPhotosList: grnphotodetailData[] = selectByKey("Select_DP_Photos_list", [stockId]) as grnphotodetailData[];
    setIsGrnPhotos(GrnPhotosList ?? []);
  }


  const getStatusBadge = (status: string) => {
    const styles: Record<string, { bg: string; text: string }> = {
      'PENDING': { bg: '#FEF3C7', text: '#B45309' },
      'APPROVED': { bg: '#D1FAE5', text: '#047857' },
    };
    const style = styles[status] ?? { bg: '#E5E7EB', text: '#6B7280' };
    return (
      <View style={[statusStyles.badge, { backgroundColor: style.bg }]}>
        <Text style={[statusStyles.badgeText, { color: style.text }]}>
          {status === 'PENDING' ? 'PENDING' : (status || '').toUpperCase()}
        </Text>
      </View>
    );
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    Alert.alert(type === 'success' ? 'Success' : 'Error', message);
  };


  const handleViewDocument = async (photo: grnphotodetailData) => {
    // console.log("photo", photo);
    const docId = photo.documentId != null ? String(photo.documentId).trim() : '';
    if (!docId || docId === '0') {
      showToast('Document not available (file ID missing or invalid)', 'error');
      return;
    }
    try {
      setViewingDocumentId(photo.documentId);

      const blob = await viewdocumentAPI(photo.documentId);
      // console.log("blob", blob);
      if (!blob) {
        showToast('Unable to load document. It may no longer be available.', 'error');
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

      // Get file extension and create filename
      const fileExtension = getFileExtension(photo.fileName) || 'file';
      // console.log("fileExtension", fileExtension);

      const cleanFileName = photo.fileName
        ?.replace(/[^a-z0-9._-]/gi, '_')
        .split('/')
        .pop()
        ?.split('\\')
        .pop() || `document_${Date.now()}.${fileExtension}`;

      // Save to file system
      const documentDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      // console.log("documentDir", documentDir);
      if (!documentDir) {
        throw new Error('Document directory not available');
      }

      const fileUri = `${documentDir}${cleanFileName}`;
      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      if (isImageFile(photo.fileName)) {
        router.push({
          pathname: '/(inventory)/(direct-purchase)/image-preview',
          params: {
            imageUri: encodeURIComponent(fileUri),
            title: encodeURIComponent(cleanFileName),
          },
        });
        return;
      }

      // Android: save to user-visible storage (Downloads or selected folder).
      if (Platform.OS === 'android') {
        const mimeType = getMimeTypeByExtension(fileExtension);

        const saved = await saveFileToAndroidDownloads(cleanFileName, mimeType, base64, showToast);
        if (saved) return;
      }

      // iOS fallback remains in app storage.
      showToast(`File saved in app storage: ${cleanFileName}`, 'success');
    } catch (error) {
      console.error('Error viewing document:', error);
    } finally {
      setViewingDocumentId('');
    }
  };

  // const approveDirectPurchase = async () => {
  //   if (isApproving) return;
  //   setIsApproving(true);
  //   try {
  //     const payload = {
  //       userid: user?.mailid,
  //       rolename: user?.rolename,
  //       dpbasicid: stockId,
  //     };
  //     const response = await DirectPurchaseApproveAPI(payload);

  //     console.log(payload,"DirectPurchaseApproveAPI Payload")
  //     if (response) {
  //       // Show success modal with confetti
  //       setResultModalType('success');
  //       setResultModalTitle('Direct Purchase Approved Successfully!');
  //       setResultModalMessage('Your Direct Purchase has been approved successfully.');
  //       setShowResultModal(true);
  //     } else {
  //       // Show error modal if response is falsy
  //       setResultModalType('error');
  //       setResultModalTitle('Direct Purchase Approval Failed');
  //       setResultModalMessage('Unable to approve Direct Purchase. Please contact the administrator for assistance.');
  //       setShowResultModal(true);
  //     }
  //   } catch (error: any) {
  //     // console.error('Direct purchase approval error', error);
  //     // showToast('Failed to approve direct purchase entry', 'error');

  //     setResultModalType('error');
  //     setResultModalTitle('Direct Purchase Approval Failed');

  //     let errorMessage = 'An unexpected error occurred while approving Direct Purchase.';

  //     if (error?.message) {
  //       const errorMsg = error.message;
  //       // Check for specific error types
  //       if (errorMsg.includes('Session expired') || errorMsg.includes('login again')) {
  //         errorMessage = 'Your session has expired. Please login again and try approving the Direct Purchase.';
  //       } else if (errorMsg.includes('HTTP 401')) {
  //         errorMessage = 'Authentication failed. Please login again and try approving the Direct Purchase.';
  //       } else if (errorMsg.includes('HTTP 400')) {
  //         errorMessage = 'Invalid data provided. Please check all fields and try again.';
  //       } else if (errorMsg.includes('HTTP 500') || errorMsg.includes('HTTP 503')) {
  //         errorMessage = 'Server error occurred. Please contact the administrator for assistance.';
  //       } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
  //         errorMessage = 'Network error. Please check your internet connection and try again.';
  //       } else {
  //         // Use the error message if it's meaningful, otherwise use default
  //         errorMessage = errorMsg.length > 100
  //           ? 'An error occurred while approving Direct Purchase. Please contact the administrator for assistance.'
  //           : errorMsg;
  //       }
  //     }
  //     setResultModalMessage(errorMessage);
  //     setShowResultModal(true);
  //   } finally {
  //     setIsApproving(false);
  //   }
  // };
  // console.log(user, "UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUu")
  const approveDirectPurchase = async () => {
    if (isApproving) return;

    setIsApproving(true);

    let savedLocally = false;

    const now = new Date();

    const formattedDateTime =
      `${now.getFullYear()}-` +
      `${String(now.getMonth() + 1).padStart(2, '0')}-` +
      `${String(now.getDate()).padStart(2, '0')} ` +
      `${String(now.getHours()).padStart(2, '0')}:` +
      `${String(now.getMinutes()).padStart(2, '0')}:` +
      `${String(now.getSeconds()).padStart(2, '0')}`;
    const dpbasicid = Array.isArray(stockId)
      ? stockId[0]
      : stockId;

    const persistQCEntryLocally = () => {
      if (savedLocally) return;
      savedLocally = true;
      insertByKey("insert_DirectPurchase_Approve_Post", [
        user?.mailid,
        user?.erprole,
        Number(dpbasicid),
        "YES",
        formattedDateTime,
        user?.firstname,
        user?.mailid
      ]);
      setResultModalType('success');
      setResultModalTitle('Direct Purchase Approved Successfully Locally!');
      setResultModalMessage(
        'Your Direct Purchase has been approved saved locally for later sync.'
      );
      setShowResultModal(true);
    };

    let submittedOnline = false;

    try {
      // console.log(user, "::::::::::::::::::;")
      
      // const payload = {
      //   userid: user?.mailid,
      //   rolename: user?.erprole,
      //   dpbasicid: String(dpbasicid),

      //   vstatus: "YES",

      //   approvedon: formattedDateTime,

      //   // SWAPPED
      //   approvedby: user?.firstname,
      //   appuserid: user?.mailid,
      // };
      console.log(user, "USER DETAILS FOR PAYLOAD::::::::::::::::::;")
      const payload = {
        userid: user?.mailid,
        rolename: user?.erprole,
        dpbasicid: Number(dpbasicid),

        vstatus: "YES",
        approvedon: formattedDateTime,

        approvedby: user?.firstname,
        appuserid: user?.mailid,
      };
      console.log(payload, "DirectPurchaseApproveAPI Payload");
      console.log("TYPE OF stockId", typeof stockId);
      console.log("stockId VALUE", stockId);

      const response = await DirectPurchaseApproveAPI(payload);

      if (response) {
        submittedOnline = true;
        setResultModalType('success');
        setResultModalTitle('Direct Purchase Approved Successfully!');
        setResultModalMessage(
          'Your Direct Purchase has been approved successfully.'
        );
        setShowResultModal(true);
      } else {
        setResultModalType('error');
        setResultModalTitle('Direct Purchase Approval Failed');
        setResultModalMessage(
          'Unable to approve Direct Purchase. Please contact the administrator for assistance.'
        );
        setShowResultModal(true);
      }
    } catch (error: any) {
      setResultModalType('error');
      setResultModalTitle('Direct Purchase Approval Failed');

      let errorMessage =
        'An unexpected error occurred while approving Direct Purchase.';

      if (error?.message) {
        const errorMsg = error.message;

        if (
          errorMsg.includes('Session expired') ||
          errorMsg.includes('login again')
        ) {
          errorMessage =
            'Your session has expired. Please login again and try approving the Direct Purchase.';
        } else if (errorMsg.includes('HTTP 401')) {
          errorMessage =
            'Authentication failed. Please login again and try approving the Direct Purchase.';
        } else if (errorMsg.includes('HTTP 400')) {
          errorMessage =
            'Invalid data provided. Please check all fields and try again.';
        } else if (
          errorMsg.includes('HTTP 500') ||
          errorMsg.includes('HTTP 503')
        ) {
          errorMessage =
            'Server error occurred. Please contact the administrator for assistance.';
        } else if (
          errorMsg.includes('network') ||
          errorMsg.includes('fetch')
        ) {
          errorMessage =
            'Network error. Please check your internet connection and try again.';
        } else {
          errorMessage =
            errorMsg.length > 100
              ? 'An error occurred while approving Direct Purchase. Please contact the administrator for assistance.'
              : errorMsg;
        }
      }

      setResultModalMessage(errorMessage);
      setShowResultModal(true);
    } finally {
      setIsApproving(false);
    }

    if (!submittedOnline) {
      try {
        persistQCEntryLocally();
      } catch (persistError) {
        console.error('Direct Purchase local save error:', persistError);
        showToast(
          'Could not save the Direct Purchase locally. Please try again.',
          'error'
        );
      }
    } 

  };


  const getLast10Digits = (mobile?: string | null) => {
    if (!mobile) return "-";
    return mobile.slice(-10);
  };


  const formatDateDDMMYYYY = (dateStr?: string | null) => {
    if (!dateStr) return "-";

    const onlyDate = dateStr.split(" ")[0];
    const [year, month, day] = onlyDate.split("-");
    return `${day}/${month}/${year}`;
  };

  // const calculatedTotalAmount = isDetailItemList.reduce((sum, item) => {
  //   return sum + (Number(item.TOTALAMOUNT) || 0);
  // }, 0);

  const enteredByName = isDetailList?.fname?.toUpperCase?.() || '';
  console.log("enteredByName", enteredByName);

  const hideApprovalButton =
    enteredByName.includes('SITE ACCOUNTAN1');

  // const calculatedTotalAmount = isDetailItemList.reduce(
  //   (sum, material) =>
  //     sum + Number(totalInclGST || 0),
  //   0
  // );

  // const header = isDetailList;

  //  const calculateItemBreakup = (material: any) => {
  //   console.log("Calculating breakup for material", material);

  //   const qty = Number(material.QTY || 0);
  //   const rate = Number(material.RATE || 0);

  //   const baseAmount = qty * rate;

  //   let discount = 0;

  //   if (material.DISCTYPE === 'Percentage') {
  //     discount = baseAmount * (Number(material.DISCPER || 0) / 100);
  //   } else if (material.DISCTYPE === 'Amount') {
  //     discount = Number(material.DISCAMOUNT || 0);
  //   }

  //   const taxableAmount = baseAmount - discount;

  //   // TOTAL TAXABLE OF ALL ITEMS
  //   const totalTaxable = isDetailItemList.reduce((sum, item) => {
  //     const itemQty = Number(item.QTY || 0);
  //     const itemRate = Number(item.RATE || 0);

  //     const itemBase = itemQty * itemRate;

  //     let itemDiscount = 0;

  //     if (item.DISCTYPE === 'Percentage') {
  //       itemDiscount =
  //         itemBase * (Number(item.DISCPER || 0) / 100);
  //     } else if (item.DISCTYPE === 'Amount') {
  //       itemDiscount = Number(item.DISCAMOUNT || 0);
  //     }

  //     return sum + (itemBase - itemDiscount);
  //   }, 0);

  //   // proportion ratio
  //   const ratio =
  //     totalTaxable > 0 ? taxableAmount / totalTaxable : 0;

  //   // DISTRIBUTE HEADER GST
  //   const sgst =
  //     Number(isDetailList?.SGSTAMT || 0) * ratio;

  //   const cgst =
  //     Number(isDetailList?.CGSTAMT || 0) * ratio;

  //   const igst =
  //     Number(isDetailList?.IGSTAMT || 0) * ratio;

  //   const totalGST = sgst + cgst + igst;

  //   const totalInclGST = taxableAmount + totalGST;

  //   return {
  //     taxableAmount,
  //     sgst,
  //     cgst,
  //     igst,
  //     totalGST,
  //     totalInclGST,
  //   };
  // };
  //   const calculatedTotalAmount = isDetailItemList.reduce(
  //     (sum, item) => sum + (Number(item.TOTALAMOUNT) || 0),
  //     0
  //   );

  const params = [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
    stockId,
  ];

  useEffect(() => {
    const result =
      selectByKey(
        "select_Direct_purchase_full_list",
        params
      ) as any[];

    console.log("Full details result", result);

    if (result && result.length > 0) {

      // HEADER DETAILS
      setIsDetailList({
        CREATED_ON: result[0].CREATED_ON,
        DPBASICID: result[0].DPBASICID,
        PARTYID: result[0].PARTYID,
        REFDT: result[0].REFDT,
        REFNO: result[0].REFNO,
        ROLENAME: result[0].ROLENAME,
        fname: result[0].fname,
        mobileno: result[0].mobileno,
        partyno: result[0].partyno,
        DOCID: result[0].DOCID,
        DOCDATE: result[0].DOCDATE,
        APPROVALSTATUS: result[0].APPROVALSTATUS,
        totalamount: result[0].TOTALAMOUNT,
        NARR: result[0].NARR,
        materialPhotos: 0,
        SGSTAMT: result[0].SGSTAMT,
        CGSTAMT: result[0].CGSTAMT,
        IGSTAMT: result[0].IGSTAMT,
      });

      // ITEM LIST
      setIsDetailItemList(
        result.map((item) => ({
          DPBASICID: item.DPBASICID,
          ITEMID: item.ITEMID,
          QTY: item.QTY,
          RATE: item.RATE,
          amount: item.AMOUNT,
          UNIT: item.UNIT,
          TOTALAMOUNT: item.TOTALAMOUNT,
          DISCTYPE: item.DISCTYPE,
          DISCPER: item.DISCPER,
          DISCAMOUNT: item.DISCAMOUNT,
          SGSTAMT: item.SGSTAMT,
          CGSTAMT: item.CGSTAMT,
          IGSTAMT: item.IGSTAMT,
        }))
      );
    }
  }, []);

  const finalAmount = isDetailItemList.reduce(
    (sum, item) => sum + (Number(item.TOTALAMOUNT) || 0),
    0
  );

  const getItemFinalAmount = (item: any) => {
    const qty = Number(item.QTY || 0);
    const rate = Number(item.RATE || 0);

    const base = qty * rate;

    let discount = 0;

    if (item.DISCTYPE === 'Percentage') {
      discount = base * (Number(item.DISCPER || 0) / 100);
    } else if (item.DISCTYPE === 'Amount') {
      discount = Number(item.DISCAMOUNT || 0);
    }

    const taxable = base - discount;

    const sgst = Number(item.SGSTAMT || 0);
    const cgst = Number(item.CGSTAMT || 0);
    const igst = Number(item.IGSTAMT || 0);

    return taxable + sgst + cgst + igst;
  };
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>{isDetailList?.DOCID}</Text>
            <View style={styles.headerSubtitleRow}>
              <CalendarIcon width={12} height={12} color="rgba(255, 255, 255, 0.8)" />
              <Text style={styles.headerSubtitle}>{formatDateDDMMYYYY(isDetailList?.DOCDATE)}</Text>
            </View>
          </View>
          {(isDetailList?.APPROVALSTATUS === "APPROVED" || isDetailList?.APPROVALSTATUS === "PENDING") && (getStatusBadge(isDetailList?.APPROVALSTATUS ?? ""))}
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView} contentContainerStyle={{ paddingBottom: insets.bottom + insets.bottom + insets.bottom }}>
        {/* Vendor Details */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <UserIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Vendor Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Vendor Name</Text>
              <Text style={styles.valueText}>{isDetailList?.PARTYID}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Mobile Number</Text>
              <Text style={styles.valueText}>{typeof isDetailList?.partyno === 'string' &&
                isDetailList.partyno.length >= 10
                ? `+91 ${getLast10Digits(isDetailList.partyno)}`
                : 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* Bill Details */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <FileTextIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Bill Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Bill Number</Text>
              <Text style={styles.valueText}>{isDetailList?.REFNO}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Bill Date</Text>
              <Text style={styles.valueText}>{formatDate(isDetailList?.REFDT)}</Text>
            </View>
          </View>
        </Card>

        {/* Materials List */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <PackageIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Material Items ({isDetailItemList.length})</Text>
          </View>
          <View style={styles.materialsContainer}>
            {isDetailItemList.map((material, index) => {
              console.log("ITEM DEBUG:", isDetailItemList);
              const sgst = Number(material.SGSTAMT || 0);
              const cgst = Number(material.CGSTAMT || 0);
              const igst = Number(material.IGSTAMT || 0);


              // const totalInclGST =  sgst + cgst + igst;

              return (
                <View key={index} style={styles.materialItem}>
                  <Text style={styles.materialName}>{material.ITEMID}</Text>

                  <View style={styles.materialGrid}>
                    <View style={styles.materialTopRow}>
                      <View style={styles.materialTopLeft}>
                        <Text style={styles.labelText}>Quantity:</Text>
                        <Text style={styles.materialValue}>
                          {material.QTY} {material.UNIT}
                        </Text>
                      </View>

                      <View style={styles.materialTopRight}>
                        <Text style={styles.labelText}>Discount Type:</Text>
                        <Text style={styles.materialValue}>
                          {material.DISCTYPE}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.materialTopRow}>
                      <View style={styles.materialTopLeft}>
                        <Text style={styles.labelText}>Rate:</Text>
                        <Text style={styles.materialValue}>
                          {refundAmount(material.RATE ?? 0)}
                        </Text>
                      </View>

                      {material.DISCTYPE === 'Percentage' && (
                        <View style={styles.materialTopRight}>
                          <Text style={styles.labelText}>
                            Discount Percentage:
                          </Text>
                          <Text style={styles.materialValue}>
                            {material.DISCPER ?? 0}%
                          </Text>
                        </View>
                      )}

                      {material.DISCTYPE === 'Amount' && (
                        <View style={styles.materialTopRight}>
                          <Text style={styles.labelText}>
                            Discount Amount:
                          </Text>
                          <Text style={styles.materialValue}>
                            {refundAmount(material.DISCAMOUNT ?? 0)}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* GST SECTION */}
                  <View style={styles.gstContainer}>

                    <View style={styles.gstRow}>
                      <Text style={styles.gstLabel}>SGST Amount</Text>
                      <Text style={styles.gstValue}>{refundAmount(sgst)}</Text>
                    </View>

                    <View style={styles.gstRow}>
                      <Text style={styles.gstLabel}>CGST Amount</Text>
                      <Text style={styles.gstValue}>{refundAmount(cgst)}</Text>
                    </View>

                    {igst > 0 && (
                      <View style={styles.gstRow}>
                        <Text style={styles.gstLabel}>IGST Amount</Text>
                        <Text style={styles.gstValue}>{refundAmount(igst)}</Text>
                      </View>
                    )}
                    {/* <View style={styles.gstRow}>
                      <Text style={styles.finalLabel}>Total Amount</Text>
                      <Text style={styles.finalValue}>
                        ₹ {finalAmount.toFixed(2)}
                      </Text>
                    </View> */}

                    {/* <View style={styles.gstRow}>
                      <Text style={styles.finalLabel}>Total Incl GST</Text>
                      <Text style={styles.finalValue}>
                        {refundAmount(totalInclGST)}
                      </Text>
                    </View> */}

                  </View>

                </View>
              );
            })}
          </View>

          {/* Total Amount */}
          <View style={styles.totalContainer}>
            <Text style={styles.totalLabel}>Final Amount</Text>
            <Text style={styles.totalAmount}>
              ₹ {finalAmount.toFixed(2)}
            </Text>
          </View>
        </Card>

        {/* Photos */}
        {/* <Card style={styles.card}>
          <Text style={styles.photoSectionTitle}>Documentation Photos</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScrollView}>
            <View style={styles.tabsContainer}>
              <TouchableOpacity
                onPress={() => setActivePhotoTab('bill-upload')}
                style={[styles.tab, activePhotoTab === 'bill-upload' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activePhotoTab === 'bill-upload' && styles.activeTabText]}>
                  Bill Upload
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActivePhotoTab('bill-photo')}
                style={[styles.tab, activePhotoTab === 'bill-photo' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activePhotoTab === 'bill-photo' && styles.activeTabText]}>
                  Bill Photo (0)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActivePhotoTab('materials')}
                style={[styles.tab, activePhotoTab === 'materials' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activePhotoTab === 'materials' && styles.activeTabText]}>
                  Material Photos ({isDetailList?.materialPhotos ? isDetailList?.materialPhotos : '0'})
                </Text>
              </TouchableOpacity>
            </View>
          </ScrollView>

          {activePhotoTab === 'bill-upload' ? (
            <Card style={styles.photoCardFull}>
              <View style={styles.photoIconContainer}>
                <CameraIcon width={48} height={48} color="#9CA3AF" />
              </View>
            </Card>
          ) : activePhotoTab === 'bill-photo' ? (
            <Card style={styles.photoCardFull}>
              <View style={styles.photoIconContainer}>
                <CameraIcon width={48} height={48} color="#9CA3AF" />
              </View>
            </Card>
          ) : (
            <View style={styles.photoGrid}>
              {[...Array(isDetailList?.materialPhotos )].map((_, i) => (
                <Card key={i} style={styles.photoGridItem}>
                  <View style={styles.photoIconContainer}>
                    <CameraIcon width={32} height={32} color="#9CA3AF" />
                  </View>
                </Card>
              ))}
            </View>
          )}
        </Card> */}

        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <ImageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Documentation Photos</Text>
          </View>
          {isgrnPhotos && isgrnPhotos.length > 0 ? (
            <View style={styles.photoList}>
              {isgrnPhotos.map((photo, index) => (
                <View key={index} style={styles.photoListItem}>
                  <View style={styles.photoListItemContent}>
                    <Text style={styles.photoItemNumber}>{index + 1}</Text>
                    <Text style={styles.photoDocdesc} numberOfLines={2}>
                      {photo.docDescription}
                      {/* {photo.fileName && ` (${getFileExtension(photo.fileName)})`} */}
                    </Text>
                    <TouchableOpacity
                      style={styles.photoViewButton}
                      onPress={() => handleViewDocument(photo)}
                      disabled={viewingDocumentId !== '' && viewingDocumentId === photo.documentId}
                    >
                      <EyeIcon
                        color={viewingDocumentId !== '' && viewingDocumentId === photo.documentId ? "#9CA3AF" : "#003366"}
                        width={20}
                        height={20}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyPhotoContainer}>
              <ImageIcon color="#9CA3AF" width={64} height={64} />
              <Text style={styles.emptyPhotoText}>No documents found for this GRN</Text>
            </View>
          )}
        </Card>

        {/* Remarks */}
        {isDetailList?.NARR ? (
          <Card style={styles.card}>
            <Text style={styles.remarksTitle}>Remarks</Text>
            <Text style={styles.remarksText}>{isDetailList?.NARR}</Text>
          </Card>
        ) : null}

        {/* Entry Details */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <UserIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Entry Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Entered By</Text>
              <Text style={styles.valueText}>{isDetailList?.fname}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Role</Text>
              <Text style={styles.valueText}>{isDetailList?.ROLENAME}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Mobile</Text>
              <Text style={styles.valueText}>{typeof isDetailList?.mobileno === 'string' &&
                isDetailList.mobileno.length >= 10
                ? `+91 ${getLast10Digits(isDetailList.mobileno)}`
                : 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.labelText}>Entry Time</Text>
              <Text style={styles.valueText}>{isDetailList?.CREATED_ON ? formatTime12h(isDetailList.CREATED_ON) : 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* Approval Status */}
        {isDetailList?.APPROVALSTATUS === 'PENDING' ? (
          <Card style={styles.pendingCard}>
            <View style={styles.pendingContent}>
              <View style={styles.pendingIcon}>
                <ClockIcon width={24} height={24} color="#D97706" />
              </View>
              <View style={styles.pendingTextWrap}>
                <Text style={styles.pendingTitle}>Pending Approval</Text>
                <Text style={styles.pendingDescription}>This entry is awaiting supervisor approval</Text>
              </View>
            </View>
          </Card>
        ) : null}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Fixed Bottom Actions */}
      {/* Fixed Bottom Actions */}
      {/* <View style={styles.bottomActions}>
        {isDetailList?.APPROVALSTATUS === 'PENDING' &&
          !hideApprovalButton ? (
          <View style={styles.actionsContainer}>
            <View style={styles.actionsRow}>
              <Button
                onPress={approveDirectPurchase}
                style={styles.approveButton}
                disabled={isApproving}
              >
                {isApproving ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.approveButtonText}>
                      Approving...
                    </Text>
                  </>
                ) : (
                  <>
                    <CheckCircle2Icon
                      width={20}
                      height={20}
                      color="#FFFFFF"
                    />
                    <Text style={styles.approveButtonText}>
                      Approve Direct Purchase Entry
                    </Text>
                  </>
                )}
              </Button>
            </View>
          </View>
        ) : null}
      </View> */}
      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            if (typeof onSuccess === 'function') {
              onSuccess();
            } else {
              router.back();
            }
          }
          // On error, just close the modal and stay on the page
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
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
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statusBadge: {
    backgroundColor: '#FFC107',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeText: {
    color: '#003366',
    fontSize: 12,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    padding: 8,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
    paddingBottom: 160,
  },
  card: {
    padding: 8,
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontWeight: '600',
    color: '#1F2937',
  },
  detailsContainer: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelText: {
    color: '#6B7280',
    fontSize: 14,
  },
  valueText: {
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'right',
  },
  materialsContainer: {
    gap: 8,
  },
  materialItem: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 8,
  },
  materialName: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  materialGrid: {
    gap: 8,
  },
  materialTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  materialTopLeft: {
    alignItems: 'flex-start',
  },
  materialTopRight: {
    alignItems: 'flex-end',
  },
  materialValue: {
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 4,
  },
  materialAmountRow: {
    flexDirection: 'row',
    gap: 4,
  },
  materialAmount: {
    fontWeight: '600',
    color: '#15803D',
    fontSize: 16,
    marginLeft: 4,
  },
  totalContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  // totalLabel: {
  //   fontWeight: '600',
  //   color: '#1F2937',
  //   fontSize: 18,
  // },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#059669',
  },
  photoSectionTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  tabsScrollView: {
    marginBottom: 8,
  },
  tabsContainer: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    borderColor: '#003366',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  activeTabText: {
    color: '#111827',
    fontWeight: '600',
  },
  photoCardFull: {
    aspectRatio: 16 / 9,
    backgroundColor: '#E5E7EB',
    padding: 0,
    overflow: 'hidden',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoGridItem: {
    width: '48%',
    aspectRatio: 1,
    backgroundColor: '#E5E7EB',
    padding: 0,
    overflow: 'hidden',
  },
  photoIconContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remarksTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  remarksText: {
    fontSize: 14,
    color: '#374151',
  },
  pendingCard: {
    padding: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 2,
    borderColor: '#FCD34D',
    marginHorizontal: 4,
    maxWidth: '100%',
  },
  pendingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  pendingIcon: {
    flexShrink: 0,
  },
  pendingTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  pendingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 4,
  },
  pendingDescription: {
    fontSize: 14,
    color: '#B45309',
    flexWrap: 'wrap',
  },
  bottomSpacer: {
    height: 50,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 8,
  },
  actionsContainer: {
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rejectButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectButtonText: {
    color: '#DC2626',
  },
  approveButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  approveButtonText: {
    color: '#FFFFFF',
  },
  secondaryButton: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    color: '#374151',
  },
  outlineButton: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#003366',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outlineButtonText: {
    color: '#003366',
  },
  primaryButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#003366',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
  },

  sectionTitleInline: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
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
    backgroundColor: '#004080',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
  },
  photoDocdesc: {
    fontSize: 14,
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
    fontSize: 14,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  section: {
    padding: 8,
    marginBottom: 8,
  },
  gstContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },

  gstRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  gstLabel: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },

  gstValue: {
    fontSize: 14,
    color: '#111827',
    fontWeight: '600',
  },

  gstDivider: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginVertical: 8,
  },

  totalLabel: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '700',
  },

  totalValue: {
    fontSize: 15,
    color: '#003366',
    fontWeight: '700',
  },

  finalLabel: {
    fontSize: 16,
    color: '#111827',
    fontWeight: '700',
  },

  finalValue: {
    fontSize: 16,
    color: '#059669',
    fontWeight: '700',
  },

});

const statusStyles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});