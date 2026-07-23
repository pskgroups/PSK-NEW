import { ArrowLeftIcon, CameraIcon, CheckCircle2Icon } from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { getAccessToken } from '@/services/api/postAPI';
import { CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const GROUP_PHOTO_API = 'https://mobdev.techsigaram.com/api/dev/attendance/group-photo';

interface UnidentifiedFace {
  face_url: string;
  s3_key?: string;
}

interface IdentifiedFace {
  face_url?: string;
  employee_id?: string;
  employee_name?: string;
  name?: string;
  employee_url?: string;
  employee?: string;
  similarity?: number;
  [key: string]: unknown;
}

interface GroupPhotoApiResult {
  group_image_url?: string;
  identified: IdentifiedFace[];
  identified_count: number;
  unidentified: UnidentifiedFace[];
  unidentified_count: number;
  message?: string;
  status?: boolean;
  total_faces?: number;
  present_employee_ids?: string[];
}

function getFaceImageUrl(item: Record<string, unknown>): string | null {
  const candidates = [item.face_url, item.image_url, item.url, item.photo_url, item.employee_url
  ];
  const found = candidates.find((v) => typeof v === 'string' && v.length > 0);
  return (found as string) || null;
}

function getIdentifiedLabel(item: IdentifiedFace, index: number): string {
  return String(item.employee_name || item.name || item.employee_id || item.employee || `Person ${index + 1}`);
}

export default function GroupPhoto() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const cameraRef = useRef<any>(null);

  const [photoCaptured, setPhotoCaptured] = useState(false);
  const [photoImageUri, setPhotoImageUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<GroupPhotoApiResult | null>(null);

  useEffect(() => {
    const backAction = () => {
      if (showCamera) {
        handleCameraCancel();
        return true;
      }
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [showCamera]);

  const openGroupPhotoCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('Camera permission is required to capture group photo', 'error');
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
        setPhotoImageUri(result.assets[0].uri);
        setPhotoCaptured(true);
        setUploadResult(null);
        showToast('Group photo captured successfully', 'success');
      }
      return;
    }
    setIsCameraReady(false);
    setShowCamera(true);
  };

  const handleCameraCancel = () => {
    setShowCamera(false);
    setIsCameraReady(false);
  };

  const captureFromCamera = async () => {
    try {
      if (!cameraRef.current) return;
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) return;
      setPhotoImageUri(photo.uri);
      setPhotoCaptured(true);
      setUploadResult(null);
      setShowCamera(false);
      setIsCameraReady(false);
      showToast('Group photo captured successfully', 'success');
    } catch {
      showToast('Failed to capture photo. Please try again.', 'error');
    }
  };

  const handleCapturePhoto = () => {
    openGroupPhotoCamera();
  };

  const handleRetakePhoto = () => {
    setPhotoCaptured(false);
    setPhotoImageUri(null);
    setUploadResult(null);
    openGroupPhotoCamera();
  };

  const handleConfirmUpload = async () => {
    if (!photoCaptured || !photoImageUri) {
      showToast('Please capture a group photo first.', 'error');
      return;
    }

    setIsUploading(true);
    try {
      const accessToken = await getAccessToken();
      const formData = new FormData();
      formData.append('photo', {
        uri: photoImageUri,
        name: `group_photo_${Date.now()}.jpg`,
        type: 'image/jpeg',
      } as any);

      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (accessToken) {
        headers.Authorization = `Bearer ${accessToken}`;
      }

      const response = await fetch(GROUP_PHOTO_API, {
        method: 'POST',
        body: formData,
        headers,
      });
      console.log('response', response);

      const result = (await response.json()) as GroupPhotoApiResult;
      console.log('result', result);
      if (!response.ok || result.status === false) {
        throw new Error(result.message || 'Failed to upload group photo');
      }

      setUploadResult({
        ...result,
        identified: Array.isArray(result.identified) ? result.identified : [],
        unidentified: Array.isArray(result.unidentified) ? result.unidentified : [],
        identified_count: result.identified_count ?? 0,
        unidentified_count: result.unidentified_count ?? 0,
      });

      showToast(result.message || 'Group photo uploaded successfully', 'success');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to upload group photo. Please try again.';
      showToast(message, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#004080" />

      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Group Photo Check</Text>
            <Text style={styles.headerSubtitle}>Capture group attendance photo</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content}>
        <Card style={styles.photoCard}>
          <View style={styles.photoHeader}>
            <CameraIcon color="#9CA3AF" width={64} height={64} />
            <Text style={styles.photoTitle}>Capture Image</Text>
            <Text style={styles.photoSubtitle}>
              Position all team members clearly in frame before capturing
            </Text>
          </View>

          <View style={styles.cameraPreview}>
            {!photoCaptured ? (
              <View style={styles.cameraPlaceholder}>
                <CameraIcon color="#9CA3AF" width={64} height={64} />
                <Text style={styles.cameraText}>Tap Capture Photo to open camera</Text>
              </View>
            ) : photoImageUri ? (
              <View style={styles.photoCaptured}>
                <Image source={{ uri: photoImageUri }} style={styles.capturedImageUnmirrored} resizeMode="cover" />
                <Text style={styles.photoCapturedText}>Photo Captured</Text>
              </View>
            ) : (
              <View style={styles.photoCaptured}>
                <CheckCircle2Icon color="#047857" width={64} height={64} />
                <Text style={styles.photoCapturedText}>Photo Captured</Text>
              </View>
            )}
          </View>

          {!photoCaptured ? (
            <Button
              onPress={handleCapturePhoto}
              variant="default"
              style={[styles.captureButton, { width: '100%' }]}
            >
              <View style={styles.buttonContent}>
                <CameraIcon color="#FFFFFF" width={20} height={20} />
                <Text style={styles.buttonText}>Capture Photo</Text>
              </View>
            </Button>
          ) : !uploadResult ? (
            <View style={styles.buttonGroup}>
              <Button
                onPress={handleConfirmUpload}
                variant="default"
                style={[styles.confirmButton, { width: '100%' }]}
                disabled={isUploading}
              >
                <View style={styles.buttonContent}>
                  {isUploading ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <CheckCircle2Icon color="#FFFFFF" width={20} height={20} />
                  )}
                  <Text style={styles.buttonText}>
                    {isUploading ? 'Uploading...' : 'Confirm'}
                  </Text>
                </View>
              </Button>
              <Button
                onPress={handleRetakePhoto}
                variant="outline"
                style={[styles.retakeButton, { width: '100%' }]}
                disabled={isUploading}
              >
                <Text style={styles.retakeButtonText}>Retake</Text>
              </Button>
            </View>
          ) : null}
        </Card>

        {uploadResult && (
          <Card style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <CheckCircle2Icon color="#10B981" width={22} height={22} />
              <Text style={styles.resultTitle}>
                {uploadResult.message || 'Attendance Processed Successfully'}
              </Text>
            </View>

            {uploadResult.group_image_url ? (
              <>
                <Text style={styles.sectionLabel}>Group Photo</Text>
                <Image
                  source={{ uri: uploadResult.group_image_url }}
                  style={styles.uploadedImage}
                  resizeMode="cover"
                />
              </>
            ) : null}

            <View style={styles.resultSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Identified</Text>
                <View style={[styles.countBadge, styles.identifiedBadge]}>
                  <Text style={styles.identifiedBadgeText}>{uploadResult.identified_count}</Text>
                </View>
              </View>
              {uploadResult.identified_count > 0 && uploadResult.identified.length > 0 ? (
                <View style={styles.faceGrid}>
                  {uploadResult.identified.map((item, index) => {
                    const imageUrl = getFaceImageUrl(item);
                    if (!imageUrl) return null;
                    return (
                      <View key={`identified-${index}`} style={styles.faceCard}>
                        <Image source={{ uri: imageUrl }} style={styles.faceImage} resizeMode="cover" />
                        <Text style={styles.faceLabel} numberOfLines={1}>
                          {getIdentifiedLabel(item, index)}
                        </Text>
                        <Text style={styles.faceLabel} numberOfLines={1}>
                          Similarity: {item.similarity} %
                        </Text>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text style={styles.emptySectionText}>No identified faces</Text>
              )}
            </View>

            <View style={styles.resultSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Unidentified</Text>
                <View style={[styles.countBadge, styles.unidentifiedBadge]}>
                  <Text style={styles.unidentifiedBadgeText}>{uploadResult.unidentified_count}</Text>
                </View>
              </View>
              {uploadResult.unidentified_count > 0 && uploadResult.unidentified.length > 0 ? (
                <View style={styles.faceGrid}>
                  {uploadResult.unidentified.map((item, index) => (
                    <View key={`unidentified-${item.s3_key || index}`} style={styles.faceCard}>
                      <Image
                        source={{ uri: item.face_url }}
                        style={styles.faceImage}
                        resizeMode="cover"
                      />
                      <Text style={styles.faceLabel} numberOfLines={1}>
                        Unknown {index + 1}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.emptySectionText}>No unidentified faces</Text>
              )}
            </View>

            {typeof uploadResult.total_faces === 'number' && (
              <Text style={styles.totalFacesText}>
                Total faces detected: {uploadResult.total_faces}
              </Text>
            )}

            <Button
              onPress={handleRetakePhoto}
              variant="outline"
              style={[styles.retakeButton, { width: '100%', marginTop: 16 }]}
            >
              <Text style={styles.retakeButtonText}>Capture New Photo</Text>
            </Button>
          </Card>
        )}
      </ScrollView>

      <Modal
        visible={showCamera}
        transparent={false}
        animationType="slide"
        onRequestClose={handleCameraCancel}
      >
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView
            ref={cameraRef}
            style={{ flex: 1 }}
            facing="front"
            onCameraReady={() => setIsCameraReady(true)}
          />
          <View style={styles.cameraControls}>
            <TouchableOpacity style={styles.cameraCancelBtn} onPress={handleCameraCancel}>
              <Text style={styles.cameraCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.cameraCaptureBtn, !isCameraReady && { opacity: 0.6 }]}
              disabled={!isCameraReady}
              onPress={captureFromCamera}
            >
              <Text style={styles.cameraCaptureText}>Capture</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', paddingHorizontal: 12, paddingBottom: 12 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  content: { flex: 1, padding: 16 },
  photoCard: { padding: 30, paddingBottom: 0 },
  photoHeader: { alignItems: 'center', marginBottom: 24 },
  photoTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', marginTop: 12, marginBottom: 8 },
  photoSubtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  cameraPreview: {
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    aspectRatio: 3 / 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    overflow: 'hidden',
  },
  cameraPlaceholder: { alignItems: 'center' },
  cameraText: { fontSize: 14, color: '#6B7280', marginTop: 8, textAlign: 'center', paddingHorizontal: 16 },
  photoCaptured: {
    flex: 1,
    width: '100%',
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  capturedImageUnmirrored: {
    width: '100%',
    height: '100%',
    position: 'absolute',
    transform: [{ scaleX: -1 }],
  },
  photoCapturedText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginTop: 8,
  },
  captureButton: { height: 48, backgroundColor: '#003366' },
  buttonGroup: { gap: 12 },
  confirmButton: { height: 48, backgroundColor: '#004080' },
  retakeButton: { height: 48, borderWidth: 1, borderColor: '#D1D5DB' },
  retakeButtonText: { fontSize: 16, fontWeight: '600', color: '#374151' },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  resultCard: { padding: 16, marginTop: 16 },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  resultTitle: { fontSize: 16, fontWeight: '600', color: '#047857' },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  uploadedImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 12,
    backgroundColor: '#E5E7EB',
    marginBottom: 16,
  },
  resultSection: {
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
  },
  countBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  identifiedBadge: { backgroundColor: '#D1FAE5' },
  identifiedBadgeText: { fontSize: 13, fontWeight: '700', color: '#047857' },
  unidentifiedBadge: { backgroundColor: '#FEE2E2' },
  unidentifiedBadgeText: { fontSize: 13, fontWeight: '700', color: '#DC2626' },
  faceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  faceCard: {
    width: '47%',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  faceImage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#E5E7EB',
  },
  faceLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    paddingHorizontal: 8,
    paddingVertical: 6,
    textAlign: 'center',
  },
  emptySectionText: {
    fontSize: 13,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  totalFacesText: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 64,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cameraCancelBtn: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  cameraCancelText: { color: '#FFFFFF', fontWeight: '600' },
  cameraCaptureBtn: {
    backgroundColor: '#047857',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  cameraCaptureText: { color: '#FFFFFF', fontWeight: '700' },
});
