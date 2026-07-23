import { ArrowLeftIcon, CameraIcon, CheckCircle2Icon, XCircleIcon } from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { getAccessToken } from '@/services/api/postAPI';
import { CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ATTENDANCE_LATITUDE = 13.03095424108318;
const ATTENDANCE_LONGITUDE = 80.27898511683938;
const ATTENDANCE_RADIUS_METERS = 100;
const EMPLOYEE_VERIFICATION_API = 'https://mobdev.techsigaram.com/api/dev/attendance/group-photo';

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

interface EmployeeVerificationApiResult {
  identified: IdentifiedFace[];
  identified_count: number;
  message?: string;
  status?: boolean;
}

function getIdentifiedLabel(item: IdentifiedFace, index: number): string {
  return String(item.employee_name || item.name || item.employee_id || item.employee || `Person ${index + 1}`);
}

type AttendanceResult = 'success' | 'out_of_radius' | null;

function getDistanceInMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const earthRadiusMeters = 6371000;
  const toRadians = (value: number) => (value * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusMeters * c;
}

export default function AttendancePhoto() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const cameraRef = useRef<any>(null);

  const [photoCaptured, setPhotoCaptured] = useState(false);
  const [photoImageUri, setPhotoImageUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [attendanceResult, setAttendanceResult] = useState<AttendanceResult>(null);
  const [identifiedEmployeeName, setIdentifiedEmployeeName] = useState<string | null>(null);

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

  const applySelectedPhoto = (uri: string) => {
    setPhotoImageUri(uri);
    setPhotoCaptured(true);
    setAttendanceResult(null);
    setIdentifiedEmployeeName(null);
    showToast('Photo captured successfully', 'success');
  };

  const openGroupPhotoCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('Camera permission is required to capture attendance photo', 'error');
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
        applySelectedPhoto(result.assets[0].uri);
      }
      return;
    }
    setIsCameraReady(false);
    setShowCamera(true);
  };

  const handlePickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Gallery permission is required to select a photo', 'error');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      applySelectedPhoto(result.assets[0].uri);
    }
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
      applySelectedPhoto(photo.uri);
      setShowCamera(false);
      setIsCameraReady(false);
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
    setAttendanceResult(null);
    setIdentifiedEmployeeName(null);
    openGroupPhotoCamera();
  };

  const verifyEmployeeWithPhoto = async (imageUri: string): Promise<EmployeeVerificationApiResult> => {
    const accessToken = await getAccessToken();
    const formData = new FormData();
    formData.append('photo', {
      uri: imageUri,
      name: `attendance_photo_${Date.now()}.jpg`,
      type: 'image/jpeg',
    } as any);

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(EMPLOYEE_VERIFICATION_API, {
      method: 'POST',
      body: formData,
      headers,
    });

    const result = (await response.json()) as EmployeeVerificationApiResult;
    if (!response.ok || result.status === false) {
      throw new Error(result.message || 'Failed to verify employee');
    }

    return {
      ...result,
      identified: Array.isArray(result.identified) ? result.identified : [],
      identified_count: result.identified_count ?? 0,
    };
  };

  const getCurrentLocation = async (): Promise<{ latitude: number; longitude: number } | null> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      showToast('Location permission is required for attendance validation', 'error');
      return null;
    }

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.High,
    });

    return {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    };
  };

  const handleConfirmAttendance = async () => {
    if (!photoCaptured || !photoImageUri) {
      showToast('Please capture or select a photo first.', 'error');
      return;
    }

    setIsValidating(true);
    try {
      const currentLocation = await getCurrentLocation();
      if (!currentLocation) {
        return;
      }

      const distanceMeters = getDistanceInMeters(
        currentLocation.latitude,
        currentLocation.longitude,
        ATTENDANCE_LATITUDE,
        ATTENDANCE_LONGITUDE
      );

      if (distanceMeters <= ATTENDANCE_RADIUS_METERS) {
        const result = await verifyEmployeeWithPhoto(photoImageUri);
        if (result.identified_count > 0 && result.identified.length > 0) {
          const employeeName = getIdentifiedLabel(result.identified[0], 0);
          setIdentifiedEmployeeName(employeeName);
          setAttendanceResult('success');
          showToast('Successfully attendance marked.', 'success');
        } else {
          showToast('Employee not identified.', 'error');
        }
      } else {
        setAttendanceResult('out_of_radius');
        showToast('Please be present at the office location to mark your attendance.', 'error');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to get current location. Please try again.';
      showToast(message, 'error');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#004080" />

      <View style={[styles.header, { paddingTop: insets.top + 1 }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Attendance Verification</Text>
            <Text style={styles.headerSubtitle}>Capture your attendance photo</Text>
          </View>
        </View>
      </View>

      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <Card style={styles.photoCard}>
          <View style={styles.photoHeader}>
            <CameraIcon color="#9CA3AF" width={54} height={54} />
            <Text style={styles.photoTitle}>Capture Image</Text>
            <Text style={styles.photoSubtitle}>
            Please position yourself clearly within the frame before capturing
            </Text>
          </View>

          <View style={styles.cameraPreview}>
            {!photoCaptured ? (
              <View style={styles.cameraPlaceholder}>
                <CameraIcon color="#9CA3AF" width={54} height={54} />
                <Text style={styles.cameraText}>Capture your attendance photo to continue</Text>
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
            <View style={styles.buttonGroup}>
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
            </View>
          ) : !attendanceResult ? (
            <View style={styles.buttonGroup}>
              <Button
                onPress={handleConfirmAttendance}
                variant="default"
                style={[styles.confirmButton, { width: '100%' }]}
                disabled={isValidating}
              >
                <View style={styles.buttonContent}>
                  {isValidating ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <CheckCircle2Icon color="#FFFFFF" width={20} height={20} />
                  )}
                  <Text style={styles.buttonText}>
                    {isValidating ? 'Validating...' : 'Confirm'}
                  </Text>
                </View>
              </Button>
              <Button
                onPress={handleRetakePhoto}
                variant="outline"
                style={[styles.retakeButton, { width: '100%' }]}
                disabled={isValidating}
              >
                <Text style={styles.retakeButtonText}>Retake</Text>
              </Button>
            </View>
          ) : (
            <View style={styles.buttonGroup}>
              <View style={styles.resultHeader}>
                {attendanceResult === 'success' ? (
                  <CheckCircle2Icon color="#10B981" width={22} height={22} />
                ) : (
                  <XCircleIcon color="#DC2626" width={22} height={22} />
                )}
                <Text
                  style={[
                    styles.resultTitle,
                    attendanceResult === 'out_of_radius' && styles.resultTitleError,
                  ]}
                >
                  {attendanceResult === 'success'
                    ? identifiedEmployeeName || 'Successfully attendance marked.'
                    : 'Please be present at the office location to mark your attendance.'}
                </Text>
              </View>
              <Button
                onPress={() => router.back()}
                variant="default"
                style={[styles.backResultButton, { width: '100%' }]}
              >
                <View style={styles.buttonContent}>
                  <ArrowLeftIcon color="#FFFFFF" width={20} height={20} />
                  <Text style={styles.buttonText}>Back</Text>
                </View>
              </Button>
            </View>
          )}
        </Card>
      </View>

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
  header: { backgroundColor: '#004080', paddingHorizontal: 12, paddingBottom: 12 ,paddingTop: 12},
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12,paddingBottom: 5,paddingTop: -5},
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  content: { flex: 1, padding: 16 },
  photoCard: { flex: 1, padding: 24, paddingBottom: 16 },
  photoHeader: { alignItems: 'center', marginBottom: 8 },
  photoTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', marginTop: 8, marginBottom: 4 },
  photoSubtitle: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  cameraPreview: {
    flex: 1,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
    minHeight: 200,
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
  buttonGroup: { gap: 12, paddingBottom: 8 },
  confirmButton: { height: 48, backgroundColor: '#004080' },
  retakeButton: { height: 48, borderWidth: 1, borderColor: '#D1D5DB' ,paddingTop: 5},
  retakeButtonText: { fontSize: 16, fontWeight: '600', color: '#374151' ,paddingTop: 5},
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  resultTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: '#047857' },
  resultTitleError: { color: '#DC2626' },
  backResultButton: { height: 48, backgroundColor: '#004080' },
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
