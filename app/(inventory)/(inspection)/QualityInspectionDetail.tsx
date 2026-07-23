import {
  ArrowLeftIcon,
  CameraIcon,
  CheckCircle2Icon,
  EyeIcon,
  FileTextIcon,
  ImageIcon,
  PackageIcon,
  UserIcon,
  XCircleIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { viewdocumentAPI } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate, formatTime12h } from '@/utils/date';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';


interface QualityInspectionDetailProps {
}


interface InspectionParameter {
  id: string;
  parameter: string;
  status: 'PASSED' | 'FAILED' | 'PENDING';
  remarks: string;
}

interface InspectionData {
  id: string;
  grnNo: string;
  qcid: string;
  material: string;
  vendor: string;
  quantity: string;
  receivedDate: string;
  poNo: string;
  invoiceNo: string;
  inspectedBy: string;
  inspectionDate: string;
  inspectionNumber: string;
  role: string;
  qcBasicId: string;

  result: 'QC Passed' | 'QC Failed';
  remarks: string;
  defectDescription: string;
  photos: number;
  parameters: InspectionParameter[];
}

interface QCPhotoData {
  id: string;
  documentId: string;
  fileName: string;
  docDescription: string;
}

/** `qt.testresult` is not always the literal "QC Passed" / "QC Failed" — normalize for the banner. */
function normalizeQcBannerResult(raw: unknown, anyParamFailed: boolean): InspectionData['result'] {
  const s = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (!s) {
    return anyParamFailed ? 'QC Failed' : 'QC Passed';
  }
  const lower = s.toLowerCase();
  if (/\bfail\b|reject|failed|qc\s*failed/.test(lower)) {
    return 'QC Failed';
  }
  if (/\bpass\b|passed|qc\s*passed|approve|approved|accept|\bok\b/.test(lower)) {
    return 'QC Passed';
  }
  return anyParamFailed ? 'QC Failed' : 'QC Passed';
}


export default function QualityInspectionDetail({ }: QualityInspectionDetailProps) {
  const router = useRouter();
  const { InspectionId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  // const inspectionData = {
  //   id: inspectionId,
  //   grnNo: 'GRN-2025-0945',
  //   material: 'TMT Steel Bars - 12mm',
  //   vendor: 'ABC Steel Corporation',
  //   quantity: '950 Rods',
  //   receivedDate: '27/01/2026',
  //   poNo: 'PO-2025-1234',
  //   invoiceNo: 'INV-2026-001',
  //   inspectedBy: 'Quality Inspector - Ramesh Kumar',
  //   inspectionDate: '27/01/2026 03:45 PM',
  //   result: 'approved',
  //   remarks: 'Material quality meets all specifications. Visual inspection shows no defects. Dimensions verified and within tolerance. Weight verification completed. Surface quality is excellent. Packaging condition is good.',
  //   defectDescription: '',
  //   photos: 4,
  //   parameters: [
  //     { id: '1', parameter: 'Visual Inspection', status: 'pass', remarks: 'No visible defects found' },
  //     { id: '2', parameter: 'Dimension Check', status: 'pass', remarks: 'All dimensions within tolerance' },
  //     { id: '3', parameter: 'Weight Verification', status: 'pass', remarks: 'Weight matches specifications' },
  //     { id: '4', parameter: 'Surface Quality', status: 'pass', remarks: 'Excellent surface finish' },
  //     { id: '5', parameter: 'Packaging Condition', status: 'pass', remarks: 'Proper packaging, no damage' }
  //   ]
  // };

  const { user } = useUserContext();
  const [inspectionData, setQultInspItems] = useState<InspectionData | null>(null);
  const [photoDetails, setPhotoDetails] = useState<QCPhotoData[]>([]);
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

  useEffect(() => {
    if (!InspectionId) return;

    console.log('InspectionId:', InspectionId);


    const [inspectId, grnNumber] = InspectionId.toString().split('~');

    console.log('Fetching details for:', inspectId, grnNumber);

    const rawData = selectByKey('select_QualInsp_Detail', [
      user?.mailid, inspectId, grnNumber, user?.rolename, user?.rolename, user?.mailid
    ]);




    //gb.docdate recieveddate,
    if (rawData && rawData.length > 0) {
      const first = rawData[0];
      const rowStatus = (r: any) =>
        (r.status ?? r.STATUS ?? 'PENDING') as InspectionParameter['status'];

      console.log('Raw Data First Item Keys:', Object.keys(first));
      console.log('Raw Data First Item:', JSON.stringify(first));
      console.log(
        '[QualityInspectionDetail] QC rows (computed status vs raw QCTESTRESULT):',
        rawData.map((r: any) => ({
          testdesc: r.testdesc ?? r.TESTDESC,
          status: rowStatus(r),
          result: r.result ?? r.RESULT,
        })),
      );

      const hasFailure = rawData.some((r: any) => rowStatus(r) === 'FAILED');

      const normalizedBannerResult = normalizeQcBannerResult(first.result, hasFailure);
      console.log('[QualityInspectionDetail] QC banner result', {
        rawTestresult: first.result,
        rawType: typeof first.result,
        rawJson: JSON.stringify(first.result),
        strictEq_QC_Passed: first.result === 'QC Passed',
        anyParameterFailed: hasFailure,
        normalizedBannerResult,
      });

      const formattedData: InspectionData = {
        id: first.docid || inspectId,
        grnNo: first.grnNo,
        qcid: first.qcid,
        material: first.material,
        vendor: first.vendor,
        quantity: String(first.quantity),
        receivedDate: first.receivedDate,
        poNo: first.pono,
        invoiceNo: first.invoiceno,
        inspectedBy: first.inspectedBy,
        inspectionDate: first.inspectionDate,
        inspectionNumber: first.inspeno,
        role: first.rolename,
        qcBasicId: first.qcBasicId,
        result: normalizedBannerResult,
        remarks: first.remarks || '',
        defectDescription: '',
        photos: 4,
        parameters: rawData.map((r: any, index: number) => ({
          id: String(index + 1),
          parameter: r.testdesc || r.TESTDESC || 'N/A',
          // Use SQL `status` (PASSED/FAILED/PENDING), not raw `result` (QCTESTRESULT text like "PASS")
          status: rowStatus(r),
          remarks: ''
        }))
      };

      console.log('Formatted Inspection Data:', formattedData);
      setQultInspItems(formattedData);


      const imageData = selectByKey('select_QCInsp_Detail_image', [
        formattedData?.qcBasicId
      ]) as QCPhotoData[];

      console.log('Image Data:', imageData);
      if (imageData && imageData.length > 0) {
        formattedData.photos = imageData.length;
        setPhotoDetails(imageData);
      } else {
        formattedData.photos = 0;
        setPhotoDetails([]);
      }
      setQultInspItems(formattedData);
    } else {
      console.log('No data found for inspection');
      setQultInspItems(null);
      setPhotoDetails([]);
    }




  }, [InspectionId, user]);






  const getParameterIcon = (status: string) => status === 'PASSED' ? <CheckCircle2Icon color="#047857" width={20} height={20} /> :
    <XCircleIcon color="#DC2626" width={20} height={20} />;

  const handleViewDocument = async (photo: QCPhotoData) => {
    try {



      const docId = photo.documentId != null ? String(photo.documentId).trim() : '';

      console.log(' handleViewDocument - docId:', docId);
      console.log(' handleViewDocument - photo object:', photo);


      if (!docId || docId === '0') {
        Alert.alert('Error', 'Document not available (file ID missing or invalid)');
        return;
      }

      setViewingDocumentId(docId);

      const blob = await viewdocumentAPI(docId);

      if (!blob) {
        Alert.alert('Error', 'Unable to load document. It may no longer be available.');
        return;
      }

      // Get file extension and create filename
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
        const saved = await saveFileToAndroidDownloads(
          cleanFileName,
          mimeType,
          base64,
          (message, type = 'success') => Alert.alert(type === 'success' ? 'Success' : 'Error', message)
        );
        if (saved) return;
      }

      // Fallback for iOS/other platforms
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType: getMimeTypeByExtension(fileExtension),
        });
      }
    } catch (error) {
      console.error('Error viewing document:', error);
      Alert.alert('Error', 'An error occurred while viewing the document');
    } finally {
      setViewingDocumentId(null);
    }

  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}><ArrowLeftIcon color="#FFFFFF" width={24} height={24} /></TouchableOpacity>
          <View style={styles.headerTextContainer}><Text style={styles.headerTitle}>Inspection Details</Text><Text style={styles.headerSubtitle}>{inspectionData?.qcid || ''}</Text></View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        {inspectionData ? (
          <>
            <Card style={[styles.resultCard, inspectionData.result === 'QC Passed' ? styles.resultCardApproved : styles.resultCardRejected]}>
              <View style={styles.resultHeader}>
                {inspectionData.result === 'QC Passed' ? <CheckCircle2Icon color="#047857" width={48} height={48} /> : <XCircleIcon color="#DC2626" width={48} height={48} />}
                <View style={styles.resultTextContainer}>
                  <Text style={[styles.resultTitle, inspectionData.result === 'QC Passed' ? styles.resultTitleApproved : styles.resultTitleRejected]}>Quality Inspection {inspectionData.result === 'QC Passed' ? 'APPROVED' : 'REJECTED'}</Text>
                  <Text style={[styles.resultSubtitle, inspectionData.result === 'QC Passed' ? styles.resultSubtitleApproved : styles.resultSubtitleRejected]}>{inspectionData.result === 'QC Passed' ? 'Material meets quality standards' : 'Material does not meet quality standards'}</Text>
                </View>
              </View>
            </Card>

            <Card style={styles.section}>
              <View style={styles.sectionHeader}><PackageIcon color="#003366" width={20} height={20} /><Text style={styles.sectionTitle}>Material Details</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Material:</Text><Text style={styles.detailValue}>{inspectionData.material}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Vendor:</Text><Text style={styles.detailValue}>{inspectionData.vendor}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Quantity:</Text><Text style={styles.detailValue}>{inspectionData.quantity}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Received Date:</Text><Text style={styles.detailValue}>{formatDate(inspectionData.receivedDate?.split(' ')[0].split('-').reverse().join('-') || '')}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>PO Number:</Text><Text style={styles.detailValue}>{inspectionData.poNo}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Invoice Number:</Text><Text style={styles.detailValue}>{inspectionData.invoiceNo}</Text></View>
            </Card>

            <Card style={styles.section}>
              <View style={styles.sectionHeader}><UserIcon color="#003366" width={20} height={20} /><Text style={styles.sectionTitle}>Inspector Details</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Inspected By:</Text><Text style={styles.detailValue}>{inspectionData.inspectedBy}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Role:</Text><Text style={styles.detailValue}>{inspectionData.role}</Text></View>

              <View style={styles.detailRow}><Text style={styles.detailLabel}>Inspection Date:</Text><Text style={styles.detailValue}>{formatDate(inspectionData.inspectionDate?.split(' ')[0] || '')}</Text></View>
              <View style={styles.detailRow}><Text style={styles.detailLabel}>Inspection Time:</Text><Text style={styles.detailValue}>{formatTime12h(inspectionData.inspectionDate?.split(' ')[1] || '')}</Text></View>


              <View style={styles.detailRow}><Text style={styles.detailLabel}>Mobile:</Text><Text style={styles.detailValue}>{inspectionData.inspectionNumber}</Text></View>

            </Card>

            <Card style={styles.section}>
              <View style={styles.sectionHeader}><FileTextIcon color="#003366" width={20} height={20} /><Text style={styles.sectionTitle}>Quality Parameters</Text></View>
              {inspectionData.parameters.map((param) => (
                <Card key={param.id} style={[styles.parameterCard, param.status === 'PASSED' ? styles.parameterCardPass : styles.parameterCardFail]}>
                  <View style={styles.parameterHeader}>{getParameterIcon(param.status)}<Text style={styles.parameterName}>{param.parameter}</Text></View>
                  {param.remarks ? <Text style={styles.parameterRemarks}>{param.remarks}</Text> : null}
                </Card>
              ))}
            </Card>



            <Card style={[styles.parameterSummary, inspectionData.parameters.every(p => p.status === 'PASSED') ?
              styles.parameterSummaryPass : styles.parameterSummaryFail]}>
              <View style={styles.parameterSummaryContent}>
                {inspectionData.parameters.every(p => p.status === 'PASSED') ? (
                  <><CheckCircle2Icon color="#047857" width={24} height={24} /><Text style={styles.parameterSummaryTextPass}>
                    All {inspectionData.parameters.length} Parameters Passed</Text></>
                ) : (
                  <><XCircleIcon color="#DC2626" width={24} height={24} />
                    <Text style={styles.parameterSummaryTextFail}>
                      {inspectionData.parameters.filter(p => p.status === 'FAILED').length} Parameter(s) Failed</Text></>
                )}
              </View>
            </Card>


            {inspectionData.result === 'QC Failed' && inspectionData.defectDescription && (
              <Card style={styles.section}>
                <View style={styles.sectionHeader}><XCircleIcon color="#DC2626" width={20} height={20} /><Text style={styles.sectionTitle}>Defect Description</Text></View>
                <Text style={styles.defectText}>{inspectionData.defectDescription}</Text>
              </Card>
            )}



            <Card style={styles.section}>
              <View style={styles.sectionHeader}>
                <CameraIcon color="#003366" width={20} height={20} />
                <Text style={styles.sectionTitle}>Inspection Photos ({inspectionData.photos})</Text>
              </View>
              {photoDetails && photoDetails.length > 0 ? (
                <View style={styles.photoList}>
                  {photoDetails.map((photo, index) => (
                    <View key={index} style={styles.photoListItem}>
                      <View style={styles.photoListItemContent}>
                        <Text style={styles.photoItemNumber}>{index + 1}</Text>
                        <Text style={styles.photoDocdesc} numberOfLines={2}>
                          {photo.docDescription || 'Inspection Photo'}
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
                  <ImageIcon color="#9CA3AF" width={48} height={48} />
                  <Text style={styles.emptyPhotoText}>No photos found for this inspection</Text>
                </View>
              )}
            </Card>


            {inspectionData.remarks ? (
              <Card style={styles.section}>
                <View style={styles.sectionHeader}><FileTextIcon color="#003366" width={20} height={20} /><Text style={styles.sectionTitle}>Remarks</Text></View>
                <Text style={styles.remarksText}>{inspectionData.remarks}</Text>
              </Card>
            ) : null}
          </>
        ) : (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 }}>
            <ActivityIndicator size="large" color="#003366" />
            <Text style={{ marginTop: 16, color: '#6B7280' }}>Loading inspection details...</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 8 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  content: { flex: 1, padding: 8 },
  resultCard: { padding: 20, marginBottom: 8, borderWidth: 2, borderRadius: 12 },
  resultCardApproved: { backgroundColor: '#D1FAE5', borderColor: '#10B981' },
  resultCardRejected: { backgroundColor: '#FEE2E2', borderColor: '#EF4444' },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultTextContainer: { flex: 1 },
  resultTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
  resultTitleApproved: { color: '#047857' },
  resultTitleRejected: { color: '#DC2626' },
  resultSubtitle: { fontSize: 14 },
  resultSubtitleApproved: { color: '#059669' },
  resultSubtitleRejected: { color: '#EF4444' },
  section: { padding: 8, marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  sectionSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'flex-start' },
  detailLabel: { fontSize: 14, color: '#6B7280', flex: 0.4 },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#1F2937', flex: 0.6, textAlign: 'right' },
  parameterCard: { padding: 8, borderRadius: 8, borderWidth: 1 },
  parameterCardPass: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' },
  parameterCardFail: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  parameterHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  parameterName: { fontSize: 15, fontWeight: '600', color: '#1F2937', flex: 1 },
  parameterRemarks: { fontSize: 13, color: '#6B7280', marginLeft: 32 },
  parameterSummary: { padding: 8, borderRadius: 8, borderWidth: 2, marginTop: 8, marginBottom: 5 },
  parameterSummaryPass: { backgroundColor: '#D1FAE5', borderColor: '#10B981' },
  parameterSummaryFail: { backgroundColor: '#FEE2E2', borderColor: '#EF4444' },
  parameterSummaryContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  parameterSummaryTextPass: { fontSize: 15, fontWeight: '600', color: '#047857' },
  parameterSummaryTextFail: { fontSize: 15, fontWeight: '600', color: '#DC2626' },
  defectText: { fontSize: 14, color: '#374151', lineHeight: 20 },
  remarksText: { fontSize: 14, color: '#374151', lineHeight: 20 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoItem: { width: '48%' },
  photoPlaceholder: { aspectRatio: 1, backgroundColor: '#F3F4F6', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  photoLabel: { fontSize: 12, color: '#6B7280', textAlign: 'center' },
  photoList: { gap: 8 },
  photoListItem: { backgroundColor: '#F9FAFB', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  photoListItemContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photoItemNumber: { fontSize: 14, fontWeight: 'bold', color: '#003366', width: 24 },
  photoDocdesc: { flex: 1, fontSize: 14, color: '#374151' },
  photoViewButton: { padding: 8, borderRadius: 6, backgroundColor: '#F3F4F6' },
  emptyPhotoContainer: { padding: 24, alignItems: 'center', gap: 12 },
  emptyPhotoText: { fontSize: 14, color: '#6B7280' },
  timelineItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  timelineDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#D1D5DB', marginTop: 4 },
  timelineDotApproved: { backgroundColor: '#10B981' },
  timelineDotRejected: { backgroundColor: '#EF4444' },
  timelineContent: { flex: 1 },
  timelineTitle: { fontSize: 14, fontWeight: '600', color: '#1F2937', marginBottom: 2 },
  timelineDate: { fontSize: 13, color: '#6B7280' },
});