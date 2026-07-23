import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ClockIcon,
  DownloadIcon,
  EyeIcon,
  FileTextIcon,
  XCircleIcon
} from '@/components/svg';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { ENDPOINTS } from '@/services/api/endpoints';
import { getAccessToken, viewdocumentAPI } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';

import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';

import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, TextInput as RNTextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ensureLocationEnabled } from "../../../utils/location";

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';



interface InvoiceMatchingDetailProps {
  onApprove: () => void;
  onReject: () => void;
}

interface DocumentData {
  id: string;
  documentId: string;
  fileName: string;
  docDescription: string;
}


interface MatchRecord {
  id: string;
  PROJID: string,
  grnNumber: string;
  supplier: string;
  poNumber: string;
  invoiceno: string;
  invoicedate: string;
  pbillbasicid: string;

  status: string;
  items: {
    ITEMID: string;
    poqty: number;
    GRNQTY: number;
    porate: number;
    billqty: number,
    billrate: number,
    poamount: number,
    billamount: number,
  }[];
  itemCount: number;
}



interface MatchRecordRow {
  id: string;
  PROJID: string;
  poNumber: string;
  grnNumber: string;
  supplier: string;
  invoiceno: string;
  invoicedate: string;
  pbillbasicid: string;

  ITEMID: string;
  UNITID: string;

  poqty: number;
  GRNQTY: number;
  porate: number;


  billqty: number;
  billrate: number;
  billamount: number;
  poamount: number;
  status: string;
}

interface DocumentRecord {
  TALLBASICID?: string;
  DOCUPLOAD1: string;
  DOCUPLOAD1FILENAME?: string;
  fileUri?: string;
}



export default function InvoiceMatchingDetail({ onApprove, onReject }: InvoiceMatchingDetailProps) {
  const router = useRouter();
  const { matchId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [approvalComments, setApprovalComments] = useState('');

  const { user } = useUserContext();
  const [matchRows, setMatchRows] = useState<MatchRecordRow[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [inspectionDocs, setInspectionDocs] = useState<DocumentData[]>([]);
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);
  const [downloadingDocumentId, setDownloadingDocumentId] = useState<string | null>(null);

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
    if (matchId) {
      const rows =
        (selectByKey(
          'select_inventory_invoice_matching_by_invoiceno',
          [user?.mailid, matchId, user?.rolename, user?.rolename, user?.mailid]
        ) as MatchRecordRow[]) ?? [];

      console.log('Initial matchRows:', rows.length);
      setMatchRows(rows);

      console.log(' rows[0].pbillbasicid :', rows[0].pbillbasicid);

      if (rows.length > 0 && rows[0].pbillbasicid) {
        const docs = selectByKey('select_inventory_invoice_match_related_documents', [
          user?.mailid, rows[0].pbillbasicid
        ]) as any[];

        // Transform the documentation result to DocumentData format
        const formattedDocs: DocumentData[] = [];
        docs.forEach((doc, idx) => {
          if (doc.podoc) formattedDocs.push({ id: `po-${idx}`, documentId: doc.podoc, fileName: doc.podocname || 'PO Document', docDescription: 'Purchase Order' });
          if (doc.grndoc) formattedDocs.push({ id: `grn-${idx}`, documentId: doc.grndoc, fileName: doc.grndocname || 'GRN Document', docDescription: doc.docdesc || 'GRN Document' });
          if (doc.billdoc) formattedDocs.push({ id: `bill-${idx}`, documentId: doc.billdoc, fileName: doc.docupload1filename || 'Invoice Document', docDescription: 'Supplier Invoice' });
        });
        setInspectionDocs(formattedDocs);
      }
    }
  }, [matchId, user]);


  const groupedRecords: MatchRecord[] = useMemo(() => {
    const map = new Map<string, MatchRecord>();

    matchRows.forEach(row => {
      const invoiceKey = row.invoiceno;

      if (!map.has(invoiceKey)) {
        map.set(invoiceKey, {
          id: row.id,
          PROJID: row.PROJID,
          invoiceno: row.invoiceno,
          invoicedate: row.invoicedate,
          pbillbasicid: row.pbillbasicid,
          grnNumber: row.grnNumber,
          supplier: row.supplier,
          poNumber: row.poNumber,
          // poamount: row.poamount,
          // billamount: row.billamount,
          status: row.status,
          items: [],
          itemCount: 0,
        });
      }

      map.get(invoiceKey)!.items.push({
        ITEMID: row.ITEMID,
        poqty: row.poqty,
        GRNQTY: row.GRNQTY,
        porate: row.porate,
        billqty: row.billqty,
        billrate: row.billrate,
        poamount: row.poamount,
        billamount: row.billamount,

      });
    });

    map.forEach(record => {
      record.itemCount = record.items.length;
    });

    return Array.from(map.values());
  }, [matchRows]);


  // const selectedInvoice = useMemo(() => {
  //   return groupedRecords.find(r => r.id === matchId);
  // }, [groupedRecords, matchId]);
  // if (!selectedInvoice) {
  //   return (
  //     <View style={styles.container}>
  //       <Text>Loading invoice details...</Text>
  //     </View>
  //   );
  // }
  // const invoiceData = selectedInvoice;





  const selectedInvoice = useMemo(() => {
    return groupedRecords.find(r => String(r.id) === String(matchId)) ?? groupedRecords[0] ?? null;
  }, [groupedRecords, matchId]);

  const invoiceData = selectedInvoice;

  /* ✅ ALWAYS CALL THIS HOOK */
  const { totalPOAmount, totalInvoiceAmount, totalGRNAmount } = useMemo(() => {
    if (!invoiceData) {
      return { totalPOAmount: 0, totalInvoiceAmount: 0, totalGRNAmount: 0 };
    }

    return invoiceData.items.reduce(
      (totals, item) => {
        totals.totalPOAmount += Number(item.poamount || 0);
        totals.totalInvoiceAmount += Number(item.billamount || 0);
        totals.totalGRNAmount += Number(item.GRNQTY || 0) * Number(item.porate || 0);
        return totals;
      },
      {
        totalPOAmount: 0,
        totalInvoiceAmount: 0,
        totalGRNAmount: 0,
      }
    );
  }, [invoiceData?.items]);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);

  /* ✅ NOW it is safe to return conditionally */
  if (!invoiceData) {
    return (
      <View style={styles.container}>
        <Text>Loading invoice details...</Text>
      </View>
    );
  }


  const handleApprove = async () => {
    // Check if location is enabled
    const isLocationEnabled = await ensureLocationEnabled();
    if (!isLocationEnabled) return;

    console.log('Approving with comments:', approvalComments);

    onApprove();
  };

  const handleReject = () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    console.log('Rejecting with reason:', rejectReason);
    onReject();
  };

  const handleViewDocument = async (photo: DocumentData) => {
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
      const fileExtension = photo.fileName.split('.').pop() || 'file';
      const cleanFileName = photo.fileName
        ?.replace(/[^a-z0-9._-]/gi, '_')
        .split('/')
        .pop()
        ?.split('\\')
        .pop() || `document_${Date.now()}.${fileExtension}`;

      // Save to file system
      const documentDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
      if (!documentDir) {
        throw new Error('Document directory not available');
      }

      const fileUri = `${documentDir}${cleanFileName}`;

      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Share/Open the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri);
      } else {
        Alert.alert('Success', 'File saved to: ' + fileUri);
      }
    } catch (error) {
      console.error('Error viewing document:', error);
      Alert.alert('Error', 'An error occurred while viewing the document');
    } finally {
      setViewingDocumentId(null);
    }
  };

  const handleDownloadDocument = async (photo: DocumentData) => {
    try {
      const docId = photo.documentId != null ? String(photo.documentId).trim() : '';

      if (!docId || docId === '0') {
        Alert.alert('Error', 'Document not available (file ID missing or invalid)');
        return;
      }

      setDownloadingDocumentId(docId);

      const fileUri = await downloadFileFromAPI(docId, photo.fileName);

      const fileName = photo.fileName || `document-${docId}`;
      const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension);

      if (isImage) {
        const permission = await MediaLibrary.requestPermissionsAsync();
        if (permission.status === 'granted') {
          const asset = await MediaLibrary.createAssetAsync(fileUri);
          await MediaLibrary.createAlbumAsync('Downloads', asset, false);
          Alert.alert('Success', 'Image saved to gallery!');
        } else {
          Alert.alert('Error', 'Storage permission required to save images');
        }
      } else {
        await downloadToPublicFolder(fileUri, fileName);
        Alert.alert('Success', 'Document downloaded successfully!');
      }
    } catch (error) {
      console.error('Download failed', error);
      Alert.alert('Error', 'Download failed. Please try again');
    } finally {
      setDownloadingDocumentId(null);
    }
  };


  /* ================= DOWNLOAD FROM API ================= */

  const downloadFileFromAPI = async (
    documentId: string,
    fileName?: string
  ): Promise<string> => {
    const token = await getAccessToken();
    if (!token) {
      throw new Error('Access token missing');
    }

    const cleanFileName =
      fileName
        ?.replace(/[^a-z0-9._-]/gi, '_')
        .split('/')
        .pop()
        ?.split('\\')
        .pop() ?? `document_${Date.now()}`;

    const documentDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    if (!documentDir) {
      throw new Error('Document directory not available');
    }

    const fileUri = `${documentDir}${cleanFileName}`;

    const url = `${process.env.EXPO_PUBLIC_API_POST_URL}${ENDPOINTS.DOCUMENT_VIEW(
      documentId
    )}`;

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    // Convert response to base64 using FileReader (React Native compatible)
    const blob = await response.blob();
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

    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return fileUri;
  };



  const handleDownload = async (doc: DocumentRecord): Promise<void> => {
    try {
      setDownloadingId(doc.DOCUPLOAD1);

      const fileName = doc.DOCUPLOAD1FILENAME || `document-${doc.DOCUPLOAD1}`;
      const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';
      const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(fileExtension);


      const fileUri =
        doc.fileUri ??
        (await downloadFileFromAPI(
          doc.DOCUPLOAD1,
          doc.DOCUPLOAD1FILENAME
        ));

      setDocuments(prev =>
        prev.map(d =>
          d.DOCUPLOAD1 === doc.DOCUPLOAD1
            ? { ...d, fileUri }
            : d
        )
      );

      if (isImage) {

        try {
          const permission = await MediaLibrary.requestPermissionsAsync();
          if (permission.status === 'granted') {
            const asset = await MediaLibrary.createAssetAsync(fileUri);
            await MediaLibrary.createAlbumAsync('Downloads', asset, false);
            // showToast('Image saved to gallery!', 'success');
            return;
          } else {
            // showToast('Storage permission required to save images', 'error');
            return;
          }
        } catch (mediaError) {
          console.error('Error saving image to gallery:', mediaError);
          // showToast('Failed to save image to gallery', 'error');
          return;
        }
      } else {
        handleDownloadFile(fileUri, fileName)
      }
    } catch (error) {
      console.error('Download failed', error);
      // showToast('Download failed. Please try again', 'error');
    } finally {
      setDownloadingId(null);
    }
  };



  const handleDownloadFile = async (url: string, name: string) => {
    try {
      setDownloading(true); // 🔄 show loader


      await downloadToPublicFolder(url, name);

      const cacheUri = FileSystem.cacheDirectory + name;

      if (url.startsWith('file://')) {
        await FileSystem.copyAsync({ from: url, to: cacheUri });
      } else {
        await FileSystem.downloadAsync(url, cacheUri);
      }

      await Sharing.shareAsync(cacheUri, {
        mimeType: getMimeType(name),
      });
    } catch (err) {
      console.error(err);
    } finally {
      setDownloading(false); // ✅ hide loader after completion or error
    }
  };
  const getMimeType = (fileName: string) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'pdf':
        return 'application/pdf';
      case 'xls':
        return 'application/vnd.ms-excel';
      case 'xlsx':
        return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      case 'csv':
        return 'text/csv';
      default:
        return 'application/octet-stream';
    }
  };

  const requestDownloadFolder = async () => {
    const permissions =
      await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

    if (!permissions.granted) {
      throw new Error('Permission denied');
    }
    return permissions.directoryUri;
  };


  const downloadToPublicFolder = async (url: string, fileName: string) => {
    const mimeType = getMimeType(fileName);
    const directoryUri = await requestDownloadFolder();

    const publicFileUri =
      await FileSystem.StorageAccessFramework.createFileAsync(
        directoryUri,
        fileName,
        mimeType
      );

    let sourceUri = url;

    if (url.startsWith('http://') || url.startsWith('https://')) {
      const tempUri = FileSystem.cacheDirectory + fileName;
      const { uri } = await FileSystem.downloadAsync(url, tempUri);
      sourceUri = uri;
    }

    if (!sourceUri.startsWith('file://')) {
      throw new Error('Unsupported file URI');
    }

    const fileData = await FileSystem.readAsStringAsync(sourceUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    await FileSystem.writeAsStringAsync(publicFileUri, fileData, {
      encoding: FileSystem.EncodingType.Base64,
    });

    return publicFileUri;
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
            <Text style={styles.headerTitle}>{invoiceData.invoiceno}</Text>
            <Text style={styles.headerSubtitle}>{invoiceData.PROJID}</Text>
          </View>
          <Badge style={
            invoiceData.status === 'matched' ? styles.matchedBadge :
              invoiceData.status === 'pending' ? styles.pendingBadge :
                styles.mismatchBadge
          }>
            <Text style={styles.badgeText}>{invoiceData.status}</Text>
          </Badge>
        </View>
      </View>

      {/* Content */}
      <ScrollView style={styles.scrollView}
        contentContainerStyle={{ ...styles.contentContainer, paddingBottom: insets.bottom }}>
        {/* Reference Details */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <FileTextIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Reference Details</Text>
          </View>

          <View style={styles.detailsGrid}>
            <View>
              <Text style={styles.detailLabel}>PO Number</Text>
              <Text style={styles.detailValue}>{invoiceData.poNumber}</Text>
            </View>
            <View>
              <Text style={styles.detailLabel}>Invoice Date</Text>
              <Text style={styles.detailValueNormal}>{formatDate(invoiceData.invoicedate)}</Text>
            </View>

            {/* <View>
              <Text style={styles.detailLabel}>Invoice Number</Text>
              <Text style={styles.detailValue}>{matchData.invoiceNumber}</Text>
            </View> */}
            <View>
              <Text style={styles.detailLabel}>Supplier</Text>
              <Text style={styles.detailValueNormal}>{invoiceData.supplier}</Text>
            </View>

          </View>
        </Card>

        {/* Variance Alert */}
        {Math.abs(totalInvoiceAmount - totalPOAmount) > 0.01 && (
          <Card style={styles.varianceCard}>
            <View style={styles.varianceContent}>
              <AlertTriangleIcon width={24} height={24} color="#DC2626" />
              <View style={styles.varianceTextContainer}>
                <Text style={styles.varianceTitle}>
                  Variance Detected: ₹{Math.abs(totalInvoiceAmount - totalPOAmount).toFixed(2)}
                </Text>
                <Text style={styles.varianceDetails}>
                  {totalInvoiceAmount > totalPOAmount
                    ? 'The invoice amount is higher than the Purchase Order amount.'
                    : 'The invoice amount is lower than the Purchase Order amount.'}
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Detailed Comparison */}
        <Card style={styles.card}>
          <Text style={styles.comparisonTitle}>Item-wise Comparison</Text>

          {invoiceData.items.map((item, idx) => (
            <View key={idx} style={styles.itemContainer}>
              <View style={styles.itemHeader}>
                <Text style={styles.itemName}>{item.ITEMID}</Text>
              </View>

              {/* Quantity Comparison */}
              <View style={styles.comparisonRow}>
                <Text style={styles.comparisonLabel}>Quantity</Text>
                <View style={styles.comparisonValues}>
                  <View style={styles.comparisonValueContainer}>
                    <Text style={styles.comparisonSubLabel}>PO</Text>
                    <Text style={styles.comparisonValue}>{Number(item.poqty).toFixed(3)}</Text>
                  </View>
                  <View style={styles.comparisonValueContainer}>
                    <Text style={styles.comparisonSubLabel}>GRN</Text>
                    <Text style={[styles.comparisonValue, Number(item.GRNQTY) !== Number(item.poqty) && styles.errorValue]}>
                      {Number(item.GRNQTY).toFixed(3)}
                    </Text>
                  </View>
                  <View style={styles.comparisonValueContainer}>
                    <Text style={styles.comparisonSubLabel}>Invoice</Text>
                    <Text style={[styles.comparisonValue, Math.abs(Number(item.billqty) - Number(item.poqty)) > 0.0001 && styles.errorValue]}>
                      {Number(item.billqty).toFixed(3)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Rate Comparison */}
              <View style={[styles.comparisonRow, styles.comparisonRowAlt]}>
                <Text style={styles.comparisonLabel}>Rate</Text>
                <View style={styles.comparisonValues}>
                  <Text style={styles.comparisonValueCell}>₹{Number(item.porate).toFixed(2)}</Text>
                  <Text style={styles.comparisonValueCell}>
                    ₹{Number(item.porate).toFixed(2)}
                  </Text>
                  <Text style={[styles.comparisonValueCell, Math.abs(Number(item.billrate) - Number(item.porate)) > 0.01 && styles.errorValue]}>
                    ₹{Number(item.billrate).toFixed(2)}
                  </Text>
                </View>
              </View>

              {/* Amount Comparison */}
              <View style={styles.comparisonRow}>
                <Text style={styles.comparisonLabel}>Amount</Text>
                <View style={styles.comparisonValues}>
                  <Text style={styles.comparisonValueCellBold}>₹{Number(item.poamount).toFixed(2)}</Text>
                  <Text style={[styles.comparisonValueCellBold, Math.abs((Number(item.GRNQTY) * Number(item.porate)) - Number(item.poamount)) > 0.01 && styles.errorValue]}>
                    ₹{(Number(item.GRNQTY) * Number(item.porate)).toFixed(2)}
                  </Text>
                  <Text style={[styles.comparisonValueCellBold, Math.abs(Number(item.billamount) - Number(item.poamount)) > 0.01
                    && styles.errorValue]}>
                    ₹{Number(item.billamount).toFixed(2)}
                  </Text>
                </View>
              </View>
            </View>
          ))}

          {/* Total Summary */}
          <View style={styles.totalSummary}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalValue}>₹{Number(totalPOAmount).toFixed(2)}</Text>
              <Text style={[styles.totalValue, Math.abs(totalGRNAmount - totalPOAmount) > 0.01 && styles.errorValue]}>
                ₹{Number(totalGRNAmount).toFixed(2)}
              </Text>

              <Text
                style={[
                  styles.totalValue,
                  Math.abs(totalInvoiceAmount - totalPOAmount) > 0.01 && styles.errorValue,
                ]}
              >
                ₹{Number(totalInvoiceAmount).toFixed(2)}
              </Text>
            </View>
          </View>
        </Card>



        {/* Related Documents Section */}
        <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <FileTextIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Related Documents</Text>
          </View>

          <View style={styles.documentsList}>
            {inspectionDocs.length > 0 ? (
              inspectionDocs.map((doc, index) => (
                <View key={doc.id} style={styles.docItem}>
                  <View style={styles.docInfo}>
                    <Text style={styles.docNumber}>{index + 1}</Text>
                    <View style={styles.docTextContainer}>
                      <Text style={styles.docTitle} numberOfLines={1}>
                        {doc.docDescription || 'Document'}
                      </Text>
                      <Text style={styles.docFileName} numberOfLines={1}>
                        {doc.fileName}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.docActions}>
                    <TouchableOpacity
                      style={styles.viewDocButton}
                      onPress={() => handleViewDocument(doc)}
                      disabled={viewingDocumentId === doc.documentId}
                    >
                      <EyeIcon
                        color={viewingDocumentId === doc.documentId ? "#9CA3AF" : "#003366"}
                        width={20}
                        height={20}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.downloadDocButton}
                      onPress={() => handleDownloadDocument(doc)}
                      disabled={downloadingDocumentId === doc.documentId}
                    >
                      {downloadingDocumentId === doc.documentId ? (
                        <ActivityIndicator size="small" color="#003366" />
                      ) : (
                        <DownloadIcon
                          color="#003366"
                          width={20}
                          height={20}
                        />
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyDocsText}>No related documents found</Text>
            )}
          </View>
        </Card>

        {/* Timeline */}
        {/* <Card style={styles.card}>
          <View style={styles.sectionHeader}>
            <ClockIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitle}>Timeline</Text>
          </View>

          <View style={styles.timelineContainer}>
            {matchData.timeline.map((event, idx) => (
              <View key={idx} style={styles.timelineItem}>
                <View style={styles.timelineIndicator}>
                  <View style={styles.timelineDot} />
                  {idx < matchData.timeline.length - 1 && (
                    <View style={styles.timelineLine} />
                  )}
                </View>
                <View style={styles.timelineContent}>
                  <Text style={styles.timelineEvent}>{event.event}</Text>
                  <Text style={styles.timelineUser}>{event.user}</Text>
                  <Text style={styles.timelineDate}>{event.date}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card> */}

        {/* Approval Section */}
        {/* {!showApproveDialog && !showRejectDialog && (
          <Card style={styles.card}>
            <Text style={styles.actionTitle}>Take Action</Text>
            <View style={styles.actionsRow}>
              <Button
                onPress={() => setShowApproveDialog(true)}
                style={styles.approveButton}
              >
                <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
                <Text style={styles.approveButtonText}>Approve</Text>
              </Button>
              <Button
                onPress={() => setShowRejectDialog(true)}
                style={styles.rejectButton}
              >
                <XCircleIcon width={20} height={20} color="#FFFFFF" />
                <Text style={styles.rejectButtonText}>Reject</Text>
              </Button>
            </View>
          </Card>
        )} */}

        {/* Approve Dialog */}
        {showApproveDialog && (
          <Card style={styles.approveDialog}>
            <View style={styles.dialogHeader}>
              <CheckCircle2Icon width={20} height={20} color="#059669" />
              <Text style={styles.dialogTitle}>Approve Invoice Match</Text>
            </View>

            <View style={styles.dialogContent}>
              <Text style={styles.dialogLabel}>Comments (Optional)</Text>
              <RNTextInput
                placeholder="Add any comments or notes about this approval..."
                value={approvalComments}
                onChangeText={setApprovalComments}
                style={styles.textarea}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.dialogActions}>
              <Button
                onPress={handleApprove}
                style={styles.confirmApproveButton}
              >
                <Text style={styles.confirmApproveButtonText}>Confirm Approval</Text>
              </Button>
              <Button
                onPress={() => setShowApproveDialog(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Button>
            </View>
          </Card>
        )}

        {/* Reject Dialog */}
        {showRejectDialog && (
          <Card style={styles.rejectDialog}>
            <View style={styles.dialogHeader}>
              <XCircleIcon width={20} height={20} color="#DC2626" />
              <Text style={styles.dialogTitle}>Reject Invoice Match</Text>
            </View>

            <View style={styles.dialogContent}>
              <Text style={styles.dialogLabel}>
                Reason for Rejection <Text style={styles.required}>*</Text>
              </Text>
              <RNTextInput
                placeholder="Please provide a detailed reason for rejection..."
                value={rejectReason}
                onChangeText={setRejectReason}
                style={styles.textarea}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.dialogActions}>
              <Button
                onPress={handleReject}
                style={styles.confirmRejectButton}
              >
                <Text style={styles.confirmRejectButtonText}>Confirm Rejection</Text>
              </Button>
              <Button
                onPress={() => setShowRejectDialog(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Button>
            </View>
          </Card>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#003366',
    padding: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  mismatchBadge: {
    backgroundColor: '#DC2626',
  },
  matchedBadge: {
    backgroundColor: '#059669',
  },
  pendingBadge: {
    backgroundColor: '#2563EB',
  },
  badgeText: {
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
    // paddingBottom: 80,
  },
  card: {
    padding: 8,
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
  detailsGrid: {
    flexDirection: 'row',

    flexWrap: 'wrap',
    gap: 10,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    fontWeight: '600',
    color: '#003366',
  },
  detailValueNormal: {
    fontWeight: '500',
    color: '#1F2937',
  },
  varianceCard: {
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FCA5A5',
  },
  varianceContent: {
    flexDirection: 'row',
    gap: 12,
  },
  varianceTextContainer: {
    flex: 1,
  },
  varianceTitle: {
    fontWeight: '600',
    color: '#7F1D1D',
    marginBottom: 4,
  },
  varianceDetails: {
    fontSize: 14,
    color: '#991B1B',
  },
  comparisonTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  itemContainer: {
    marginBottom: 8,
  },
  itemHeader: {
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  comparisonRow: {
    flexDirection: 'row',
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderTopWidth: 0,
  },
  comparisonRowAlt: {
    backgroundColor: '#F9FAFB',
  },
  comparisonLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  comparisonValues: {
    flex: 3,
    flexDirection: 'row',
  },
  comparisonValueContainer: {
    flex: 1,
    alignItems: 'center',
  },
  comparisonSubLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  comparisonValue: {
    fontWeight: '600',
  },
  comparisonValueCell: {
    flex: 1,
    textAlign: 'center',
  },
  comparisonValueCellBold: {
    flex: 1,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorValue: {
    color: '#DC2626',
  },
  totalSummary: {
    marginTop: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
  },
  totalRow: {
    flexDirection: 'row',
  },
  totalLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: '#1F2937',
  },
  totalValue: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  documentsContainer: {
    gap: 8,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  documentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  documentIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  documentName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  documentType: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  documentActions: {
    flexDirection: 'row',
    gap: 8,
  },
  documentActionButton: {
    padding: 8,
  },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  documentsList: {
    gap: 8,
    marginTop: 8,
  },
  docItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  docInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  docNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#003366',
    width: 20,
  },
  docTextContainer: {
    flex: 1,
  },
  docTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  docFileName: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  viewDocButton: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  downloadDocButton: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  docActions: {
    flexDirection: 'row',
    gap: 8,
  },
  emptyDocsText: {
    textAlign: 'center',
    color: '#9CA3AF',
    fontStyle: 'italic',
    padding: 12,
  },
  timelineContainer: {
    gap: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 8,
  },
  timelineIndicator: {
    alignItems: 'center',
  },
  timelineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#003366',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#D1D5DB',
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 8,
  },
  timelineEvent: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  timelineUser: {
    fontSize: 12,
    color: '#6B7280',
  },
  timelineDate: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  actionTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  approveButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  approveButtonText: {
    color: '#FFFFFF',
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
  },
  approveDialog: {
    padding: 8,
    borderWidth: 2,
    borderColor: '#10B981',
  },
  rejectDialog: {
    padding: 8,
    borderWidth: 2,
    borderColor: '#EF4444',
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dialogTitle: {
    fontWeight: '600',
    color: '#1F2937',
  },
  dialogContent: {
    marginBottom: 8,
  },
  dialogLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#EF4444',
  },
  textarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 8,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmApproveButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#059669',
  },
  confirmApproveButtonText: {
    color: '#FFFFFF',
  },
  confirmRejectButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#DC2626',
  },
  confirmRejectButtonText: {
    color: '#FFFFFF',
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
  bottomSpacer: {
    height: 24,
  },
});