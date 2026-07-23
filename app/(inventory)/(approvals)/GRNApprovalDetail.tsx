import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  EyeIcon,
  FileTextIcon,
  ImageIcon,
  PackageIcon,
  UserIcon,
  XCircleIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { docuploadAPI, viewdocumentAPI, GRNApproveAPI } from '@/services/api/postAPI';
import { insertByKey, selectByKey } from '@/services/sqlitedb/db';
import { CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { formatDate } from '@/utils/date';
import {
  downloadBlobOnWeb,
  getFileExtension,
  getMimeTypeByExtension,
  isImageFile,
  saveFileToAndroidDownloads,
} from '@/utils/fileDownload';
import * as FileSystem from 'expo-file-system/legacy';
import { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Image, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

interface GRNApprovalDetailProps {
  onBack: () => void;
  onApprove?: () => void;
  onHold?: () => void;
}

const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  Alert.alert(type === 'success' ? 'Success' : 'Error', message);
};

interface grnpoData {
  poNumber: string;
}

interface grndetailData {
  id: string;
  grnNumber: string;
  vendor: string;
  approvalStatus?: string;
  poNumber: grnpoData[];
  submittedBy: string;
  submittedByRole: string;
  date: string;
  vehicleNumber: string;
  driverName: string;
  loadedWeight: number;
  emptyWeight: number;
  netWeight: number;
  variance: number;
  hasVariance: boolean;
  ewayBill: string;
  deliveryBill: string;
  inspectionPhotos: number;
  vehiclePhotos: number;
  unloadingPhotos: number;
}

interface grnitemdetailData {
  id: string;
  material: string;
  orderedQty: number;
  receivedQty: number;
  qualityStatus: string;
  pendingQty: number;
  variance: number;
}

interface grnphotodetailData {
  id: string;
  documentId: string;
  fileName: string;
  docDescription: string;
  ebDocumentId: string;
  ebFileName: string;
}

/** Height of fixed bottom action bar (padding + buttons + gaps) so scroll padding matches and no gap shows */
const BOTTOM_BAR_HEIGHT = 150;

export default function GRNApprovalDetail({ onBack, onApprove, onHold }: GRNApprovalDetailProps) {
  const { grnId } = useLocalSearchParams();
  // console.log('grnId', grnId);
  
  const [activePhotoTab, setActivePhotoTab] = useState<'inspection' | 'vehicle' | 'unloading'>('inspection');
  const [showSelfieCapture, setShowSelfieCapture] = useState(false);
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [selfieImageUri, setSelfieImageUri] = useState<string | null>(null);
  const [selfieSaving, setSelfieSaving] = useState(false);
  const [showFrontCamera, setShowFrontCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const cameraRef = useRef<any>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const [viewingDocumentId, setViewingDocumentId] = useState<string | null>(null);
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();

  const grnBasicId = Array.isArray(grnId) ? grnId[0] : grnId;

  const formatApprovalDateTime = (date: Date): string => {
    const pad = (n: number) => n.toString().padStart(2, '0');
    const day = pad(date.getDate());
    const month = pad(date.getMonth() + 1);
    const year = date.getFullYear();
    const hours = pad(date.getHours());
    const minutes = pad(date.getMinutes());
    const seconds = pad(date.getSeconds());
    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
  };

  const handleBackPress = () => {
    if (typeof onBack === 'function') {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    }
  };

  const grnData: grndetailData[] = selectByKey('select_approval_queue_details', [user?.mailid, user?.rolename, user?.rolename, user?.mailid, grnId]) as grndetailData[];
  const approvalStatus = (grnData?.[0]?.approvalStatus ?? 'PENDING').toUpperCase();
  const isPending = approvalStatus === 'PENDING';

  const grnItemData: grnitemdetailData[] = selectByKey('select_approval_queue_item_details', [grnId]) as grnitemdetailData[] || [];

  const grnPoData: grnpoData[] = selectByKey('select_approval_queue_po_details', [grnId]) as grnpoData[] || [];

  const grnPhotoData: grnphotodetailData[] = selectByKey('select_approval_queue_photo_details', [grnId,grnId]) as grnphotodetailData[] || [];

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

  const handleViewDocument = async (photo: grnphotodetailData) => {
    const docId = photo.documentId != null ? String(photo.documentId).trim() : '';
    if (!docId || docId === '0' || docId === '') {
      showToast('Document not available (file ID missing or invalid)', 'error');
      return;
    } else {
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
    }
    
  };

  const toggleItem = (itemId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const handleApproveClick = () => {
    setShowSelfieCapture(true);
  };

  const handleApprovePress = () => {
    Alert.alert(
      'Confirm Approval',
      'Do you want to Approval?',
      [
        {
          text: 'No',
          style: 'cancel',
        },
        {
          text: 'Yes',
          onPress: handleApproveClick,
        },
      ],
    );
  };

  /** Returns current date and time: date (dd-mm-yyyy), time (HH:mm:ss), and dateTime combined */
  const getCurrentDateTime = (): { date: string; time: string; dateTime: string } => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const date = `${dd}/${mm}/${yyyy}`;
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    return { date, time, dateTime: `${date} ${time}` };
  };

  const openSelfieCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('Camera permission is required to capture selfie', 'error');
      return;
    }
    if (Platform.OS === 'web') {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.front,
      });
      if (!result.canceled && result.assets[0]) {
        setSelfieImageUri(result.assets[0].uri);
        setSelfieCaptured(true);
        showToast('Selfie captured successfully');
      }
      return;
    }
    setIsCameraReady(false);
    setShowFrontCamera(true);
  };

  const handleFrontCameraCancel = () => {
    setShowFrontCamera(false);
    setIsCameraReady(false);
  };

  const captureFromFrontCamera = async () => {
    try {
      if (!cameraRef.current) return;
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) return;
      setSelfieImageUri(photo.uri);
      setSelfieCaptured(true);
      setShowFrontCamera(false);
      setIsCameraReady(false);
      showToast('Selfie captured successfully');
    } catch {
      showToast('Failed to capture photo. Please try again.', 'error');
    }
  };

  const handleCaptureSelfie = () => {
    openSelfieCamera();
  };

  const handleRetakeSelfie = () => {
    openSelfieCamera();
  };

  const handleFinalApprove = async () => {
    if (!selfieCaptured || !selfieImageUri) {
      showToast('Please capture approval selfie', 'error');
      return;
    }
    if (!user?.mailid) {
      showToast('User not found', 'error');
      return;
    }
    if (!grnBasicId) {
      showToast('GRN ID not found', 'error');
      return;
    }
    const { dateTime } = getCurrentDateTime();
    const fileName = `GRN_Approval_Selfie_${grnBasicId}_${Date.now()}.jpg`;
    const selfieScreenDesc = `GRN_APPROVAL_${grnBasicId || 'SELFIE'}`;
    const selfieDocDesc = 'GRN Approval Selfie';
    setSelfieSaving(true);
    let savedLocally = false;
    let uploadedSelfie: { objectid: string; filename: string } | null = null;
    const localTransId = `petty_bill_entry_${Date.now()}`;

    

    const persistApprovalLocally = () => {
      if (savedLocally) return;
      savedLocally = true;
      insertByKey('insert_GRNApprovalDetail', [
        user.mailid,
        grnBasicId,
        dateTime,
        user.erprole,
        user.firstname,
      ]);
      const objectId = uploadedSelfie?.objectid || selfieImageUri;
      const filename = uploadedSelfie?.filename || fileName;
      if (objectId) {
        insertByKey('insert_GRNApprovalDetail_documents', [
          grnBasicId,
          objectId,
          filename,
          selfieDocDesc,
          selfieScreenDesc,
        ]);
      }
      showToast('GRN approval saved locally for later sync', 'success');
    };

    let submittedOnline = false;

    try {
      try {
        const uploadResult = await docuploadAPI(
          selfieImageUri,
          fileName,
          user.mailid,
          selfieScreenDesc,
        );
        if (uploadResult?.fileId) {
          uploadedSelfie = {
            objectid: uploadResult.fileId,
            filename: uploadResult.fileName || fileName,
          };
        }
      } catch (uploadErr) {
        console.warn('GRN approval selfie upload failed:', uploadErr);
      }

      if (uploadedSelfie) {
        try {
          const body = {
            userid: user.mailid,
            grnbasicid: grnBasicId,
            approvedon: dateTime,
            rolename: user.erprole,
            firstname: user.firstname,
          };
          const apiResult = await GRNApproveAPI(body);
          if (apiResult) {
            submittedOnline = true;
            Alert.alert(
              'Success',
              'GRN Approved and Selfie Saved Successfully!',
              [
                {
                  text: 'OK',
                  onPress: () => {
                    if (typeof onApprove === 'function') {
                      onApprove();
                    } else {
                      handleBackPress();
                    }
                  },
                },
              ],
            );
          }
        } catch (error) {
          console.warn('GRN approval API failed:', error);
        }
      }
    } catch (e) {
      console.warn('GRN approval submit error:', e);
    } finally {
      setSelfieSaving(false);
    }

    if (!submittedOnline) {
      try {
        persistApprovalLocally();
      } catch (persistError) {
        console.error('GRN approval local save error:', persistError);
        showToast(
          'Could not save GRN approval locally. Please try again.',
          'error',
        );
      }
    }
  };

  const handleReject = () => {
    if (!rejectionReason.trim()) {
      showToast('Please enter rejection reason', 'error');
      return;
    }
    showToast('GRN rejected');
    setTimeout(() => {
      handleBackPress();
    }, 1000);
  };

  const handleHold = () => {
    if (!rejectionReason.trim()) {
      showToast('Please enter hold reason', 'error');
      return;
    }
    showToast('GRN held');
    setTimeout(() => {
      onHold?.();
    }, 1000);
  };

  if (showSelfieCapture) {
    return (
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity
              onPress={() => {
                setShowSelfieCapture(false);
                setSelfieCaptured(false);
                setSelfieImageUri(null);
              }}
              style={styles.backButton}>
              <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Approval Proof</Text>
              <Text style={styles.headerSubtitle}>Capture Selfie</Text>
            </View>
          </View>
        </View>

        {/* Selfie Capture */}
        <ScrollView style={styles.content}>
          <Card style={styles.selfieCard}>
            <View style={styles.selfieHeader}>
              <UserIcon color="#9CA3AF" width={64} height={64} />
              <Text style={styles.selfieTitle}>Capture Approval Selfie</Text>
              <Text style={styles.selfieSubtitle}>Take a selfie as proof of approval</Text>
            </View>

            {/* Camera Preview Area */}
            <View style={styles.cameraPreview}>
              {!selfieCaptured ? (
                <View style={styles.cameraPlaceholder}>
                  <CameraIcon color="#9CA3AF" width={64} height={64} />
                  <Text style={styles.cameraText}>Tap Capture Selfie to open camera</Text>
                </View>
              ) : selfieImageUri ? (
                <View style={styles.selfieCaptured}>
                  <Image source={{ uri: selfieImageUri }} style={styles.selfieImageUnmirrored} resizeMode="cover" />
                  <Text style={styles.selfieCapturedText}>Selfie Captured</Text>
                </View>
              ) : (
                <View style={styles.selfieCaptured}>
                  <CheckCircle2Icon color="#047857" width={64} height={64} />
                  <Text style={styles.selfieCapturedText}>Selfie Captured</Text>
                </View>
              )}
            </View>

            {/* Capture Button */}
            {!selfieCaptured ? (
              <Button
                onPress={handleCaptureSelfie}
                variant="default"
                style={[styles.captureButton, { width: '100%' }]}
              >
                <View style={styles.buttonContent}>
                  <CameraIcon color="#FFFFFF" width={20} height={20} />
                  <Text style={styles.buttonText}>Capture Selfie</Text>
                </View>
              </Button>
            ) : (
              <View style={styles.buttonGroup}>
                <Button
                  onPress={handleFinalApprove}
                  variant="default"
                  style={[styles.approveButton, { width: '100%' }]}
                  disabled={selfieSaving}
                >
                  <View style={styles.buttonContent}>
                    <CheckCircle2Icon color="#FFFFFF" width={20} height={20} />
                    <Text style={styles.buttonText}>{selfieSaving ? 'Saving...' : 'Confirm Approval'}</Text>
                  </View>
                </Button>
                <Button
                  onPress={handleRetakeSelfie}
                  variant="outline"
                  style={[styles.retakeButton, { width: '100%' }]}
                  disabled={selfieSaving}
                >
                  <Text style={styles.retakeButtonText}>Retake Selfie</Text>
                </Button>
              </View>
            )}
          </Card>
        </ScrollView>

        <Modal
          visible={showFrontCamera}
          transparent={false}
          animationType="slide"
          onRequestClose={handleFrontCameraCancel}
        >
          <View style={{ flex: 1, backgroundColor: '#000' }}>
            <CameraView
              ref={cameraRef}
              style={{ flex: 1 }}
              facing="front"
              onCameraReady={() => setIsCameraReady(true)}
            />
            <View style={styles.frontCameraControls}>
              <TouchableOpacity style={styles.frontCameraCancelBtn} onPress={handleFrontCameraCancel}>
                <Text style={styles.frontCameraCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.frontCameraCaptureBtn, !isCameraReady && { opacity: 0.6 }]}
                disabled={!isCameraReady}
                onPress={captureFromFrontCamera}
              >
                <Text style={styles.frontCameraCaptureText}>Capture</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  if (!grnData?.length || !grnData[0]) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
              <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>GRN Details</Text>
              <Text style={styles.headerSubtitle}>Loading...</Text>
            </View>
          </View>
        </View>
        <View style={[styles.content, { justifyContent: 'center', alignItems: 'center' }]}>
          <Text style={styles.emptyPhotoText}>GRN not found or loading.</Text>
        </View>
      </View>
    );
  }

  const grn = grnData[0];
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>{grn.grnNumber}</Text>
            <Text style={styles.headerSubtitle}>Review & Approve</Text>
          </View>
        </View>
      </View>

      {/* Content - KeyboardAwareScrollView so rejection reason stays above keyboard; bottom bar stays fixed */}
      <KeyboardAwareScrollView
        bottomOffset={62}
        style={styles.contentScroll}
        contentContainerStyle={[
          styles.scrollContentContainer,
          styles.scrollContentPadding,
          {
            paddingBottom: isPending ? BOTTOM_BAR_HEIGHT + insets.bottom : insets.bottom + 24,
          },
        ]}
        showsVerticalScrollIndicator={true}
      >
        {/* Variance Alert */}
        {grn?.hasVariance && (
          <Card style={styles.varianceAlert}>
            <View style={styles.varianceContent}>
              <AlertCircleIcon color="#DC2626" width={24} height={24} />
              <View style={styles.varianceText}>
                <Text style={styles.varianceTitle}>Quantity Variance Detected</Text>
                <Text style={styles.varianceDetail}>
                  Check item details below for variance information
                </Text>
              </View>
            </View>
          </Card>
        )}

        {/* Basic Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <FileTextIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>GRN Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vendor</Text>
              <Text style={styles.detailValue}>{grn.vendor}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>PO Number</Text>
              <View style={styles.poNumbersContainer}>
                {grnPoData && grnPoData.length > 0 ? (
                  grnPoData.map((po, index) => (
                    <View key={index} style={styles.poNumberBadge}>
                      <Text style={styles.poNumberText}>{po.poNumber}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.detailValue}>-</Text>
                )}
              </View>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Submitted By</Text>
              <Text style={styles.detailValue}>
                {grn.submittedBy}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date</Text>
              <Text style={styles.detailValue}>{formatDate(grn.date)}</Text>
            </View>
          </View>
        </Card>

        {/* Vehicle Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Vehicle Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vehicle Number</Text>
              <Text style={styles.detailValue}>{grn.vehicleNumber ? grn.vehicleNumber : 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Driver Name</Text>
              <Text style={styles.detailValue}>{grn.driverName ? grn.driverName : 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* Weighbridge Details */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Weighbridge Details</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Loaded Weight</Text>
              <Text style={styles.detailValue}>{grn.loadedWeight != null ? grn.loadedWeight : '0.00'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Empty Weight</Text>
              <Text style={styles.detailValue}>{grn.emptyWeight != null ? grn.emptyWeight : '0.00'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Net Weight</Text>
              <Text style={styles.detailValueHighlight}>{grn.netWeight != null ? grn.netWeight : '0.00'}</Text>
            </View>
          </View>
        </Card>

        {/* Documents */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <FileTextIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Documents</Text>
          </View>
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>E-way Bill</Text>
              <Text style={styles.detailValue}>{grn.ewayBill ? grn.ewayBill : 'Not Available'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Delivery Bill</Text>
              <Text style={styles.detailValue}>{grn.deliveryBill ? grn.deliveryBill : 'Not Available'}</Text>
            </View>
          </View>
        </Card>

        {/* Material & Quality */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Material & Quality</Text>
            <Text style={styles.itemCountText}>({grnItemData?.length || 0} items)</Text>
          </View>
          
          {/* Items Accordion */}
          <View style={styles.itemsAccordion}>
            {grnItemData && grnItemData.length > 0 ? grnItemData.map((item, index) => {
              const isExpanded = expandedItems.has(item.id);
              
              return (
                <View key={item.id || index} style={styles.accordionItem}>
                  <TouchableOpacity
                    onPress={() => toggleItem(item.id)}
                    style={styles.accordionHeader}
                    activeOpacity={0.7}
                  >
                    <View style={styles.accordionHeaderContent}>
                      <View style={styles.accordionHeaderLeft}>
                        <Text style={styles.accordionItemNumber}>{index + 1}</Text>
                        <Text style={styles.accordionItemTitle} numberOfLines={1}>
                          {item.material || `Item ${index + 1}`}
                        </Text>
                      </View>
                      <View style={styles.accordionHeaderRight}>
                        {item.variance > 0 && (
                          <View style={styles.varianceBadge}>
                            <Text style={styles.varianceBadgeText}>Variance</Text>
                          </View>
                        )}
                        <View style={{ transform: [{ rotate: isExpanded ? '180deg' : '0deg' }] }}>
                          <ChevronDownIcon
                            width={20}
                            height={20}
                            color="#6B7280"
                          />
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                  
                  {isExpanded && (
                    <View style={styles.accordionContent}>
                      <View style={styles.itemDetails}>
                        <View style={styles.itemDetailRow}>
                          <Text style={styles.itemDetailLabel}>Material</Text>
                          <Text style={styles.itemDetailValue}>{item.material}</Text>
                        </View>
                        <View style={styles.itemDetailRow}>
                          <Text style={styles.itemDetailLabel}>Ordered Qty</Text>
                          <Text style={styles.itemDetailValue}>{item.orderedQty}</Text>
                        </View>
                        <View style={styles.itemDetailRow}>
                          <Text style={styles.itemDetailLabel}>Pending Qty</Text>
                          <Text style={styles.itemDetailValue}>{item.pendingQty}</Text>
                        </View>
                        <View style={styles.itemDetailRow}>
                          <Text style={styles.itemDetailLabel}>Received Qty</Text>
                          <Text style={[
                            styles.itemDetailValue,
                            styles.itemDetailValueVariance
                          ]}>
                            {item.receivedQty}
                          </Text>
                        </View>
                        {item.variance > 0 && (
                          <View style={styles.itemDetailRow}>
                            <Text style={styles.itemDetailLabel}>Variance</Text>
                            <Text style={styles.itemDetailValueVariance}>
                              {item.variance > 0 ? '+' : ''}{item.variance}
                            </Text>
                          </View>
                        )}
                        {/* <View style={styles.itemDetailRow}>
                          <Text style={styles.itemDetailLabel}>Quality Status</Text>
                          <View style={[
                            styles.qualityBadgeInline,
                            item.qualityStatus === 'Pending' && styles.qualityBadgePending
                          ]}>
                            {item.qualityStatus === 'Approved' ? (
                              <CheckCircle2Icon color="#047857" width={12} height={12} />
                            ) : (
                              <AlertCircleIcon color="#DC2626" width={12} height={12} />
                            )}
                            <Text style={[
                              styles.qualityBadgeTextInline,
                              item.qualityStatus === 'Pending' && styles.qualityBadgeTextPending
                            ]}>
                              {item.qualityStatus || 'Pending'}
                            </Text>
                          </View>
                        </View> */}
                      </View>
                    </View>
                  )}
                </View>
              );
            }) : (
              <Text style={styles.emptyItemsText}>No items found</Text>
            )}
          </View>
        </Card>

        {/* Photos Section */}
        {/* <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <ImageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Review Photos</Text>
          </View>

          // Photo Tabs
          <View style={styles.photoTabs}>
            <TouchableOpacity
              onPress={() => setActivePhotoTab('inspection')}
              style={[styles.photoTab, activePhotoTab === 'inspection' && styles.photoTabActive]}
            >
              <Text style={[styles.photoTabText, activePhotoTab === 'inspection' && styles.photoTabTextActive]}>
                Inspection ({grn.inspectionPhotos})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActivePhotoTab('vehicle')}
              style={[styles.photoTab, activePhotoTab === 'vehicle' && styles.photoTabActive]}
            >
              <Text style={[styles.photoTabText, activePhotoTab === 'vehicle' && styles.photoTabTextActive]}>
                Vehicle ({grn.vehiclePhotos})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActivePhotoTab('unloading')}
              style={[styles.photoTab, activePhotoTab === 'unloading' && styles.photoTabActive]}
            >
              <Text style={[styles.photoTabText, activePhotoTab === 'unloading' && styles.photoTabTextActive]}>
                Unloading ({grn.unloadingPhotos})
              </Text>
            </TouchableOpacity>
          </View>

          // Photo Grid
          <View style={styles.photoGrid}>
            {activePhotoTab === 'inspection' && (
              <>
                {[1, 2, 3].map((i) => (
                  <Card key={i} style={styles.photoCard}>
                    <View style={styles.photoIconContainer}>
                      <ImageIcon color="#9CA3AF" width={48} height={48} />
                    </View>
                  </Card>
                ))}
              </>
            )}
            {activePhotoTab === 'vehicle' && (
              <>
                {[1, 2].map((i) => (
                  <Card key={i} style={styles.photoCard}>
                    <View style={styles.photoIconContainer}>
                      <ImageIcon color="#9CA3AF" width={48} height={48} />
                    </View>
                  </Card>
                ))}
              </>
            )}
            {activePhotoTab === 'unloading' && (
              <>
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} style={styles.photoCard}>
                    <View style={styles.photoIconContainer}>
                      <ImageIcon color="#9CA3AF" width={48} height={48} />
                    </View>
                  </Card>
                ))}
              </>
            )}
          </View>
        </Card> */}


        {/* Photos Section */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <ImageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitleInline}>Review Photos</Text>
          </View>
          {grnPhotoData && grnPhotoData.length > 0 ? (
            <View style={styles.photoList}>
              {grnPhotoData.map((photo, index) => (
                <View key={index} style={styles.photoListItem}>
                  <View style={styles.photoListItemContent}>
                    <Text style={styles.photoItemNumber}>{index + 1}</Text>
                    <Text style={styles.photoDocdesc} numberOfLines={2}>
                      {photo.docDescription ? photo.docDescription : photo.fileName}
                      {/* {photo.fileName && ` (${getFileExtension(photo.fileName)})`} */}
                    </Text>
                    <TouchableOpacity 
                      style={styles.photoViewButton}
                      onPress={() => handleViewDocument(photo)}
                      // disabled={viewingDocumentId === photo.documentId}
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

       {/* Rejection Section - only when GRN is pending */}
         {/*{isPending && (
          <Card style={styles.section}>
            <Text style={styles.label}>Rejection Reason (Optional)</Text>
            <TextInput
              placeholder="Enter reason if rejecting this GRN..."
              value={rejectionReason}
              onChangeText={setRejectionReason}
              style={styles.textArea}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </Card>
        )} */}

      </KeyboardAwareScrollView>

      {/* Fixed Bottom Actions - only when GRN is pending */}
      {isPending && (
        <View style={[styles.bottomActions, { paddingBottom: 16 + insets.bottom }]}>
          <Button
          onPress={handleApprovePress}
            variant="default"
            style={[styles.approveActionButton, { width: '100%' }]}
          >
            <View style={styles.buttonContent}>
              <CheckCircle2Icon color="#FFFFFF" width={20} height={20} />
              <Text style={styles.buttonText}>Approve GRN</Text>
            </View>
          </Button>
           {/* <Button
            onPress={handleReject}
            variant="outline"
            style={[styles.rejectButton, { width: '100%' }]}
          >
            <View style={styles.buttonContent}>
              <XCircleIcon color="#DC2626" width={20} height={20} />
              <Text style={styles.rejectButtonText}>Reject GRN</Text>
            </View>
          </Button> */}
          {onHold && (
            <Button
              onPress={handleHold}
              variant="outline"
              style={[styles.holdButton, { width: '100%' }]}
            >
              <View style={styles.buttonContent}>
                <PackageIcon color="#D97706" width={20} height={20} />
                <Text style={styles.holdButtonText}>Hold GRN</Text>
              </View>
            </Button>
          )}
        </View>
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  content: {
    flex: 1,
    padding: 8,
  },
  contentScroll: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
  },
  scrollContentPadding: {
    padding: 8,
    gap: 8,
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
    marginBottom: 8,
  },
  sectionTitleInline: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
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
    textAlign: 'right',
    flex: 1,
    marginLeft: 8,
  },
  detailValueHighlight: {
    fontSize: 16,
    fontWeight: '600',
    color: '#047857',
  },
  qualityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  qualityBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#047857',
  },
  qualityBadgeInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  qualityBadgePending: {
    backgroundColor: '#FEF2F2',
  },
  qualityBadgeTextInline: {
    fontSize: 12,
    fontWeight: '600',
    color: '#047857',
  },
  qualityBadgeTextPending: {
    color: '#DC2626',
  },
  photoTabs: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    padding: 4,
    flexDirection: 'row',
    gap: 4,
    marginTop: 8,
    marginBottom: 8,
  },
  photoTab: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  photoTabActive: {
    backgroundColor: '#FFFFFF',
  },
  photoTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  photoTabTextActive: {
    color: '#1F2937',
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
  label: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
  },
  textArea: {
    height: 96,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
    textAlignVertical: 'top',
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
    gap: 12,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  approveActionButton: {
    height: 48,
    backgroundColor: '#047857',
  },
  rejectButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  rejectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  holdButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D97706',
  },
  holdButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#D97706',
  },
  selfieCard: {
    padding: 24,
  },
  selfieHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  selfieTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 12,
    marginBottom: 8,
  },
  selfieSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  cameraPreview: {
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    aspectRatio: 3 / 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    overflow: 'hidden',
  },
  cameraPlaceholder: {
    alignItems: 'center',
  },
  cameraText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  selfieCaptured: {
    flex: 1,
    width: '100%',
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selfieImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  selfieImageUnmirrored: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    transform: [{ scaleX: -1 }],
  },
  selfieCapturedText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 8,
  },
  captureButton: {
    height: 48,
    backgroundColor: '#003366',
  },
  buttonGroup: {
    gap: 12,
  },
  approveButton: {
    height: 48,
    backgroundColor: '#047857',
  },
  retakeButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  retakeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  itemCountText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  poNumbersContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
    justifyContent: 'flex-end',
  },
  poNumberBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  poNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  itemsAccordion: {
    marginTop: 12,
    gap: 8,
  },
  accordionItem: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  accordionHeader: {
    padding: 12,
  },
  accordionHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accordionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  accordionItemNumber: {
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
  accordionItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  accordionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  varianceBadge: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  varianceBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#DC2626',
  },
  accordionContent: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 12,
  },
  itemDetails: {
    gap: 8,
  },
  itemDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemDetailLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  itemDetailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  itemDetailValueVariance: {
    color: '#DC2626',
  },
  emptyItemsText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 16,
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
  frontCameraCancelBtn: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  frontCameraCancelText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  frontCameraCaptureBtn: {
    backgroundColor: '#047857',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  frontCameraCaptureText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});