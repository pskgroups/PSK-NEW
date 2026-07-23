/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/exhaustive-deps */
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CameraIcon,
  CheckCircle2Icon,
  EyeIcon,
  FileTextIcon,
  ImageIcon,
  PackageIcon,
  TruckIcon,
  UserIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { VahanVehicleInfo, verifyVehicle } from '@/services/vahanApi';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import VehicleInfoPopup from '../(grn)/VehicleInfoPopup';
import { router, useLocalSearchParams } from 'expo-router';
import { viewdocumentAPI } from '@/services/api/postAPI';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import * as FileSystem from 'expo-file-system/legacy';


interface GrnVeiwDetails {
  grnbasicid: string;
  projid: string;
  grnno: string;
  grndate: string;
  vendornmae: string;
  vendadd: string;
  GSTNO: string;
  item: string;
  qty: string;
  rate: string;
  amount: string;
  GROSS: string;
  pono: string;
  PODATE: string;
  modeoftransports: string;
  REFNO: string;
  refdate: string;
  vehicleno: string;
  DRIVERNAME: string;
  DRIVERMOBILE: string;
  owner_name: string;
  registration_date: string;
  loadedweight: string;
  emptyweight: string;
  netweight: string;
  UPLOADEDBY: string;
  ROLENAME: string;
  entrytime: string;
  filename: string;
  objectid: string;
  docdesc: string;
  receivedqty: string;
  ORDQTY: string;
  varienceqty: string;
  UNITID: string;
  VSTATUS: string;
  EWAYVALIDUPTO: string;
  EWAYBILLNO: string;
  MOBILENUMBER: string;
}

interface grnphotodetailData {
  id: string;
  documentId: string;
  fileName: string;
  docDescription: string;
  ebDocumentId: string;
  ebFileName: string;
}

const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  Alert.alert(type === 'success' ? 'Success' : 'Error', message);
};

export default function MaterialInwardDetail() {
  const { grnId, item, GRNBASICID, refdetailid } = useLocalSearchParams();
  const { user } = useUserContext();
  const [showVehiclePopup, setShowVehiclePopup] = useState(false);
  const [vehicleInfo, setVehicleInfo] = useState<VahanVehicleInfo | null>(null);
  const [isLoadingVehicle, setIsLoadingVehicle] = useState(false);
  const insets = useSafeAreaInsets();

  const [isgrnViewDetail, setIsGrnViewDetail] = useState<GrnVeiwDetails | null>(null);
  const [isgrnPhotos, setIsGrnPhotos] = useState<grnphotodetailData[]>([]);
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);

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



  // Mock GRN detail data
  const grnData = {
    id: grnId,
    grnNumber: 'GRN-2025-0945',
    grnDate: '21/01/2026',
    grnTime: '10:30 AM',
    status: 'pending-inspection',

    // Vendor & PO Details
    vendor: 'ABC Steel Corporation',
    vendorAddress: '123 Steel Complex, Industrial Area, Chennai - 600032',
    vendorGSTIN: '33AABCT1234F1Z5',
    poNumber: 'PO-2025-1234',
    poDate: '15/01/2026',
    challanNumber: 'CH-2025-5678',
    challanDate: '20/01/2026',

    // Material Details
    material: 'TMT Steel Bars - 12mm',
    materialCode: 'MAT-STL-12MM',
    orderedQuantity: '500',
    receivedQuantity: '450',
    unit: 'MT',
    variance: '-50 MT',
    hasVariance: true,

    // Vehicle Details
    vehicleNumber: 'TN 01 AB 1234',
    driverName: 'Murugan S',
    driverLicense: 'TN0120240012345',
    driverMobile: '+91 98765 43210',

    // Weighbridge Details
    loadedWeight: '15000 KG',
    emptyWeight: '8000 KG',
    netWeight: '7000 KG',
    weighbridgeOperator: 'Suresh Kumar',
    weighbridgeSlipNo: 'WB-2025-1245',

    // Documents
    ewayBill: 'EWAY123456789012',
    ewayBillValidUpto: '25/01/2026',
    taxInvoice: 'TAX-INV-2025-8765',
    deliveryBill: 'DB/2025/456',

    // Quality Details
    qualityStatus: 'Pending',
    qualityInspector: null,
    qualityRemarks: null,
    testReportNumber: null,

    // Storage Details
    storageLocation: null,
    storedBy: null,
    storedDate: null,

    // Received By
    receivedBy: 'Rajesh Kumar',
    receivedByRole: 'Storekeeper',
    receivedByMobile: '+91 98765 12345',

    // Timestamps
    entryTime: '10:15 AM',
    inspectionTime: null,
    storageTime: null,

    // Photos
    materialPhotos: 3,
    vehiclePhotos: 2,
    unloadingPhotos: 4,
    qualityPhotos: 0
  };

  const handleViewVehicle = async () => {
    setIsLoadingVehicle(true);

    try {
      const info = await verifyVehicle(grnData.vehicleNumber);
      setVehicleInfo(info);
      setShowVehiclePopup(true);
    } catch (error) {
      showToast('Failed to fetch vehicle details', 'error');
    } finally {
      setIsLoadingVehicle(false);
    }
  };
  const initialparams = [
    refdetailid,
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
    GRNBASICID,
    item,
  ];
  const grnPhotosParams = [
    GRNBASICID,
    GRNBASICID,
  ];

  useEffect(() => {
    GrnVeiwDetailsFnc(initialparams);
    GrnPhotosFnc(grnPhotosParams);
  }, []);


  const GrnVeiwDetailsFnc = (data: any) => {
    console.log('data details :', data);

    const GrnViewDetailsList: GrnVeiwDetails[] = selectByKey("Select_GRN_View_Details", data) as GrnVeiwDetails[];
    setIsGrnViewDetail(GrnViewDetailsList?.[0] ?? null);
    console.log('GrnViewDetailsList details :', GrnViewDetailsList);
  }

  const GrnPhotosFnc = (data: any) => {
    const rawData: grnphotodetailData[] = selectByKey("select_approval_queue_photo_details", data) as grnphotodetailData[];
    console.log('[select_approval_queue_photo_details] params:', data);
    console.log('[select_approval_queue_photo_details] output:', JSON.stringify(rawData, null, 2));
    console.log('GrnPhotosList details :', rawData, GRNBASICID);

    let finalPhotos: grnphotodetailData[] = [];

    if (rawData && rawData.length > 0) {
      const firstRow = rawData[0];
      if (firstRow.ebDocumentId && firstRow.ebDocumentId !== '0') {
        finalPhotos.push({
          id: 'eway_bill',
          documentId: firstRow.ebDocumentId,
          fileName: firstRow.ebFileName,
          docDescription: 'E-Way Bill Document',
          ebDocumentId: firstRow.ebDocumentId,
          ebFileName: firstRow.ebFileName
        });
      }

      rawData.forEach(photo => {
        if (photo.documentId && photo.documentId !== '0') {
          finalPhotos.push(photo);
        }
      });
    }

    setIsGrnPhotos(finalPhotos);
  }

  const handleViewDocument = async (photo: grnphotodetailData) => {
    const docId = photo.documentId != null ? String(photo.documentId).trim() : '';
    if (!docId || docId === '0') {
      showToast('Document not available (file ID missing or invalid)', 'error');
      return;
    }
    try {
      setViewingDocumentId(photo.documentId);

      const blob = await viewdocumentAPI(photo.documentId);

      if (!blob) {
        showToast('Unable to load document. It may no longer be available.', 'error');
        return;
      }

      const fileExtension = getFileExtension(photo.fileName) || 'file';
      const cleanFileName = photo.fileName
        ?.replace(/[^a-z0-9._-]/gi, '_')
        .split('/')
        .pop()
        ?.split('\\')
        .pop() || `document_${Date.now()}.${fileExtension}`;

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (isImageFile(photo.fileName)) {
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

      if (Platform.OS === 'android') {
        const mimeType = getMimeTypeByExtension(fileExtension);
        const saved = await saveFileToAndroidDownloads(cleanFileName, mimeType, base64, showToast);
        if (saved) return;
      }

      showToast(`File saved in app storage: ${cleanFileName}`, 'success');
    } catch (error) {
      console.error('Error viewing document:', error);
      showToast('Failed to open document.', 'error');
    } finally {
      setViewingDocumentId(null);
    }
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'NO':
        return (
          <View style={styles.statusBadge}>
            {/* <ClockIcon color="#B45309" width={12} height={12} /> */}
            <Text style={styles.statusBadgeText}>PENDING APPROVAL</Text>
          </View>
        );
      case 'YES':
        return (
          <View style={styles.statusBadgePassed}>
            <CheckCircle2Icon color="#047857" width={12} height={12} />
            <Text style={styles.statusBadgeTextPassed}>APPROVED</Text>
          </View>
        );
      default:
        return null;
    }
  };


  const formatTo12Hour = (time24?: string | null) => {
    if (!time24) return "-";

    const [hhStr, mmStr] = time24.split(":");
    const hh = Number(hhStr);
    const mm = Number(mmStr);

    if (Number.isNaN(hh) || Number.isNaN(mm)) return time24;

    const ampm = hh >= 12 ? "PM" : "AM";
    const hour12 = hh % 12 || 12;

    return `${String(hour12).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${ampm}`;
  };

  const formatDateDDMMYYYY = (dateStr?: string | null) => {
    if (!dateStr) return "-";

    const onlyDate = dateStr.split(" ")[0];
    const [year, month, day] = onlyDate.split("-");
    return `${day}/${month}/${year}`;
  };

  const formatQty = (val?: string | null) => {
    if (!val) return "-";
    return parseFloat(val);
  };

  const getLast10Digits = (mobile?: string | null) => {
    if (!mobile) return "-";
    return mobile.slice(-10);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>{isgrnViewDetail?.grnno}</Text>
            <View style={styles.headerDateRow}>
              <CalendarIcon color="#FFFFFF" width={12} height={12} />
              <Text style={styles.headerDate}>{formatDateDDMMYYYY(isgrnViewDetail?.grndate)} | {formatTo12Hour(isgrnViewDetail?.entrytime)}</Text>
            </View>
          </View>
          <View>{getStatusBadge(isgrnViewDetail?.VSTATUS ?? "")}</View>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        {/* Variance Alert */}
        {isgrnViewDetail?.varienceqty && parseFloat(isgrnViewDetail.varienceqty) !== 0 ? (
          <Card style={styles.varianceAlert}>
            <View style={styles.varianceContent}>
              <AlertCircleIcon color="#DC2626" width={24} height={24} />
              <View style={styles.varianceText}>
                <Text style={styles.varianceTitle}>Quantity Variance Detected</Text>
                <Text style={styles.varianceDetail}>
                  Ordered: {isgrnViewDetail.ORDQTY} | Received: {parseFloat(isgrnViewDetail.receivedqty)} {isgrnViewDetail?.UNITID}
                </Text>
                <Text style={styles.varianceAmount}>Variance: {parseFloat(isgrnViewDetail.varienceqty)}  {isgrnViewDetail?.UNITID}</Text>
              </View>
            </View>
          </Card>
        ) : null}

        {/* Material Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitle}>Material Details</Text>
          </View>
          <View style={styles.materialCard}>
            <Text style={styles.materialName}>{isgrnViewDetail?.item}</Text>
            {/* <Text style={styles.materialCode}>Code: {grnData.materialCode}</Text> */}
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Ordered Quantity</Text>
              <Text style={styles.detailValue}>{formatQty(isgrnViewDetail?.ORDQTY)}  {isgrnViewDetail?.UNITID}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Received Quantity</Text>
              <Text style={styles.detailValueHighlight}>{formatQty(isgrnViewDetail?.receivedqty)}  {isgrnViewDetail?.UNITID}</Text>
            </View>
            {isgrnViewDetail?.varienceqty && parseFloat(isgrnViewDetail.varienceqty) !== 0 ? (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Variance</Text>
                <Text style={styles.detailValueVariance}>{formatQty(isgrnViewDetail.varienceqty)}  {isgrnViewDetail?.UNITID}</Text>
              </View>
            ) : null}
          </View>
        </Card>

        {/* Vendor Details */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Vendor Details</Text>
          <View style={styles.detailsContainer}>
            <View style={styles.vendorDetail}>
              <Text style={styles.vendorLabel}>Vendor Name</Text>
              <Text style={styles.vendorValue}>{isgrnViewDetail?.vendornmae ? isgrnViewDetail?.vendornmae : 'Not Available'}</Text>
            </View>
            <View style={styles.vendorDetail}>
              <Text style={styles.vendorLabel}>Address</Text>
              <Text style={styles.vendorAddress}>{isgrnViewDetail?.vendadd ? isgrnViewDetail?.vendadd : 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>GSTIN</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.GSTNO ? isgrnViewDetail?.GSTNO : 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* PO & Document Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <FileTextIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitle}>PO & Documents</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PO Number</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.pono}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PO Date</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.PODATE ? formatDateDDMMYYYY(isgrnViewDetail?.PODATE) : 'Not Available'}</Text>
            </View>
            {/* <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Challan Number</Text>
              <Text style={styles.detailValue}>{grnData.challanNumber}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Challan Date</Text>
              <Text style={styles.detailValue}>{grnData.challanDate}</Text>
            </View> */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>E-way Bill</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.EWAYBILLNO || 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>E-way Valid Upto</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.EWAYVALIDUPTO ? formatDateDDMMYYYY(isgrnViewDetail?.EWAYVALIDUPTO) : 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Tax Invoice</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.REFNO || 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* Vehicle Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <TruckIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitle}>Vehicle & Driver Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vehicle Number</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.vehicleno || 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Driver Name</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.DRIVERNAME || 'Not Available'}</Text>
            </View>
            {/* <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>License Number</Text>
              <Text style={styles.detailValue}>{grnData.driverLicense}</Text>
            </View> */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Mobile</Text>
              <Text style={styles.detailValue}>
                {typeof isgrnViewDetail?.DRIVERMOBILE === 'string' &&
                  isgrnViewDetail.DRIVERMOBILE.length >= 10
                  ? `+91 ${getLast10Digits(isgrnViewDetail.DRIVERMOBILE)}`
                  : 'Not Available'}
              </Text>
            </View>
          </View>
          {/* <Button
            onPress={handleViewVehicle}
            disabled={isLoadingVehicle}
            variant="outline"
            style={[styles.vehicleButton, { width: '100%' }]}
          >
            <View style={styles.vehicleButtonContent}>
              <TruckIcon color="#003366" width={16} height={16} />
              <Text style={styles.vehicleButtonText}>
                {isLoadingVehicle ? 'Loading...' : 'View Vahan Portal Details'}
              </Text>
            </View>
          </Button> */}
        </Card>

        {/* Weighbridge Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitle}>Weighbridge Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            {/* <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Weighbridge Slip</Text>
              <Text style={styles.detailValue}>{grnData.weighbridgeSlipNo}</Text>
            </View> */}
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Loaded Weight</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.loadedweight || 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Empty Weight</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.emptyweight || 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Net Weight</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.netweight || 'Not Available'}</Text>
            </View>
            {/* <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Operator</Text>
              <Text style={styles.detailValue}>{grnData.weighbridgeOperator}</Text>
            </View> */}
          </View>
        </Card>

        {/* Quality Inspection */}
        {isgrnViewDetail?.VSTATUS === 'NO' && (
          <Card style={styles.section}>
            <View style={styles.sectionHeader}>
              <CheckCircle2Icon color="#003366" width={20} height={20} />
              <Text style={styles.sectionTitle}>Quality Inspection</Text>
            </View>
            <View style={styles.qualityPending}>
              <AlertCircleIcon color="#D97706" width={48} height={48} />
              <Text style={styles.qualityPendingTitle}>Inspection Pending</Text>
              <Text style={styles.qualityPendingText}>Quality check not yet performed</Text>
            </View>
          </Card>
        )}


        {/* Received By */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <UserIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitle}>Received By</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Name</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.UPLOADEDBY || 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Role</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.ROLENAME || 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Mobile</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.MOBILENUMBER ? `+91 ${getLast10Digits(isgrnViewDetail?.MOBILENUMBER)}` : 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Entry Time</Text>
              <Text style={styles.detailValue}>{isgrnViewDetail?.entrytime ? formatTo12Hour(isgrnViewDetail?.entrytime) : 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* Photos Section */}
        <View style={styles.photosSection}>
          <Text style={styles.sectionTitle}>Documentation Photos</Text>

          <Card style={styles.section}>
            {/* <View style={styles.sectionHeader}>
              <ImageIcon color="#003366" width={20} height={20} />
              <Text style={styles.sectionTitleInline}>Review Photos</Text>
            </View> */}
            {isgrnPhotos && isgrnPhotos.length > 0 ? (
              <View style={styles.photoList}>
                {isgrnPhotos.map((photo, index) => (
                  <View key={index} style={styles.photoListItem}>
                    <View style={styles.photoListItemContent}>
                      <Text style={styles.photoItemNumber}>{index + 1}</Text>
                      <Text style={styles.photoDocdesc} numberOfLines={2}>
                        {photo.docDescription ? photo.docDescription : photo.fileName}
                      </Text>
                      <TouchableOpacity
                        style={styles.photoViewButton}
                        onPress={() => handleViewDocument(photo)}
                        disabled={viewingDocumentId === photo.documentId}
                      >
                        <EyeIcon
                          color={viewingDocumentId === photo.documentId ? "#9CA3AF" : "#003366"}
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
        </View>

        {/* Bottom spacing for fixed buttons */}
        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Fixed Bottom Actions */}
      {/* <View style={styles.bottomActions}>
        <Button
          onPress={handleDownloadGRN}
          variant="outline"
          style={styles.actionButton}
        >
          <View style={styles.actionButtonContent}>
            <DownloadIcon color="#003366" width={16} height={16} />
            <Text style={styles.actionButtonText}>Download</Text>
          </View>
        </Button>
        <Button
          onPress={handleShareGRN}
          variant="default"
          style={styles.actionButton}
        >
          <View style={styles.actionButtonContent}>
            <Share2Icon color="#FFFFFF" width={16} height={16} />
            <Text style={styles.actionButtonTextPrimary}>Share</Text>
          </View>
        </Button>
      </View> */}

      {/* Vehicle Info Popup */}
      {showVehiclePopup && vehicleInfo && (
        <VehicleInfoPopup
          vehicleInfo={vehicleInfo}
          onClose={() => {
            setShowVehiclePopup(false);
            setVehicleInfo(null);
          }}
        />
      )}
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
  headerDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  headerDate: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  statusBadge: {
    flexDirection: "row",
    gap: 6,
    backgroundColor: '#FFC107',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#003366',
  },
  content: {
    flex: 1,
    padding: 8,
  },
  varianceAlert: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FECACA',
    marginBottom: 8,
  },
  varianceContent: {
    flexDirection: 'row',
    gap: 8,
  },
  varianceText: {
    flex: 1,
  },
  varianceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#991B1B',
    marginBottom: 4,
  },
  varianceDetail: {
    fontSize: 14,
    color: '#B91C1C',
    marginBottom: 2,
  },
  varianceAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#B91C1C',
  },
  section: {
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
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  materialCard: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  materialName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  materialCode: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailsContainer: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  detailValueHighlight: {
    fontSize: 16,
    fontWeight: '600',
    color: '#047857',
  },
  detailValueVariance: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
  },
  vendorDetail: {
    marginBottom: 8,
  },
  vendorLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  vendorValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  vendorAddress: {
    fontSize: 14,
    color: '#374151',
  },
  vehicleButton: {
    height: 40,
    borderWidth: 1,
    borderColor: '#003366',
    marginTop: 12,
  },
  vehicleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vehicleButtonText: {
    fontSize: 14,
    color: '#003366',
    fontWeight: '500',
  },
  qualityPending: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
  },
  qualityPendingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 8,
  },
  qualityPendingText: {
    fontSize: 14,
    color: '#B45309',
    marginTop: 4,
  },
  photosSection: {
    marginBottom: 16,
  },
  photoTabs: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    padding: 4,
    flexDirection: 'row',
    gap: 4,
    marginTop: 12,
    marginBottom: 12,
  },
  photoTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 6,
    alignItems: 'center',
  },
  photoTabActive: {
    backgroundColor: '#FFFFFF',
  },
  photoTabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  photoTabTextActive: {
    color: '#1F2937',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoCard: {
    width: '48%',
    aspectRatio: 1,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 0,
    overflow: 'hidden',
  },
  photoIconContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoEmptyCard: {
    width: '100%',
    padding: 32,
    alignItems: 'center',
  },
  photoEmptyText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  bottomSpacing: {
    height: 80,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    height: 48,
  },
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#003366',
  },
  actionButtonTextPrimary: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  statusBadgePassed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeTextPassed: {
    fontSize: 10,
    fontWeight: '600',
    color: '#047857',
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
});