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
// const EMPLOYEE_VERIFICATION_API = 'https://mobdev.techsigaram.com/api/dev/attendance/group-photo';
const LIVENESS_API =
  `${process.env.EXPO_PUBLIC_API_BASE_URL || 'https://mobdev.techsigaram.com/api/dev/attendance/group-photo'}`;
const LIVENESS_CAPTURE_DURATION_SECONDS = 5;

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

interface LivenessApiResult {
  status?: boolean | string;
  message?: string;
  liveness_passed?: boolean;
  is_live?: boolean;
  [key: string]: unknown;
}

type LivenessStatus = 'idle' | 'capturing' | 'verifying' | 'success' | 'failed' | 'error';
type AttendanceResult = 'success' | 'out_of_radius' | null;

function getIdentifiedLabel(item: IdentifiedFace, index: number): string {
  return String(item.employee_name || item.name || item.employee_id || item.employee || `Person ${index + 1}`);
}

function isLivenessSuccessful(result: LivenessApiResult): boolean {
  if (result.liveness_passed === true || result.is_live === true) return true;
  if (result.status === true || result.status === 'success') return true;
  return false;
}

function getLivenessResultLabel(status: LivenessStatus): string {
  switch (status) {
    case 'success':
      return 'Success';
    case 'failed':
      return 'Failed';
    case 'error':
      return 'Error';
    default:
      return '';
  }
}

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

export default function OfficialAttendance() {
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();
  const cameraRef = useRef<any>(null);
  const recordingStartedRef = useRef(false);
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [photoCaptured, setPhotoCaptured] = useState(false);
  const [photoImageUri, setPhotoImageUri] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [attendanceResult, setAttendanceResult] = useState<AttendanceResult>(null);
  const [identifiedEmployeeName, setIdentifiedEmployeeName] = useState<string | null>(null);
  const [livenessStatus, setLivenessStatus] = useState<LivenessStatus>('idle');
  const [livenessMessage, setLivenessMessage] = useState<string | null>(null);
  const [captureCountdown, setCaptureCountdown] = useState(LIVENESS_CAPTURE_DURATION_SECONDS);

  const clearCountdownInterval = () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  const resetLivenessState = () => {
    clearCountdownInterval();
    recordingStartedRef.current = false;
    setLivenessStatus('idle');
    setLivenessMessage(null);
    setCaptureCountdown(LIVENESS_CAPTURE_DURATION_SECONDS);
    setPhotoCaptured(false);
    setPhotoImageUri(null);
    setAttendanceResult(null);
    setIdentifiedEmployeeName(null);
  };

  useEffect(() => {
    return () => clearCountdownInterval();
  }, []);

  useEffect(() => {
    const backAction = () => {
      if (showCamera) {
        handleCameraCancel();
        return true;
      }
      if (livenessStatus === 'capturing' || livenessStatus === 'verifying' || isValidating) {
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
  }, [showCamera, livenessStatus, isValidating]);

  const verifyLivenessWithApi = async (
    mediaUri: string,
    mediaType: 'video' | 'image' = 'video'
  ): Promise<LivenessApiResult> => {
    const accessToken = await getAccessToken();
    const formData = new FormData();
    const fieldName = mediaType === 'video' ? 'video' : 'photo';
    formData.append(fieldName, {
      uri: mediaUri,
      name: mediaType === 'video' ? `liveness_${Date.now()}.mp4` : `liveness_${Date.now()}.jpg`,
      type: mediaType === 'video' ? 'video/mp4' : 'image/jpeg',
    } as any);

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    const response = await fetch(LIVENESS_API, {
      method: 'POST',
      body: formData,
      headers,
    });

    let result: LivenessApiResult;
    try {
      result = (await response.json()) as LivenessApiResult;
    } catch {
      throw new Error('Invalid response from liveness verification service');
    }

    if (!response.ok && !result.message) {
      throw new Error('Liveness verification request failed');
    }

    return result;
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

    const response = await fetch(LIVENESS_API, {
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

  const proceedWithAttendance = async (imageUri: string) => {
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
        const result = await verifyEmployeeWithPhoto(imageUri);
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
        error instanceof Error ? error.message : 'Failed to mark attendance. Please try again.';
      showToast(message, 'error');
    } finally {
      setIsValidating(false);
    }
  };

  const performLivenessVerification = async (
    mediaUri: string,
    photoUri: string | null,
    mediaType: 'video' | 'image' = 'video'
  ) => {
    setLivenessStatus('verifying');
    try {
      const result = await verifyLivenessWithApi(mediaUri, mediaType);

      if (isLivenessSuccessful(result)) {
        const successMessage = result.message || 'Liveness verification successful';
        setLivenessStatus('success');
        setLivenessMessage(successMessage);
        showToast(successMessage, 'success');

        if (photoUri) {
          await proceedWithAttendance(photoUri);
        } else {
          showToast('Face photo not captured. Please try again.', 'error');
        }
      } else {
        const failureMessage = result.message || 'Liveness verification failed';
        setLivenessStatus('failed');
        setLivenessMessage(failureMessage);
        showToast(failureMessage, 'error');
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Liveness verification error. Please try again.';
      setLivenessStatus('error');
      setLivenessMessage(message);
      showToast(message, 'error');
    }
  };

  const captureFramesForLiveness = async (): Promise<{ photoUri: string | null; frameUris: string[] }> => {
    const frameUris: string[] = [];
    let photoUri: string | null = null;

    for (let i = 0; i < LIVENESS_CAPTURE_DURATION_SECONDS; i++) {
      setCaptureCountdown(LIVENESS_CAPTURE_DURATION_SECONDS - i);
      await new Promise((resolve) => setTimeout(resolve, 1000));

      if (!cameraRef.current) break;

      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (photo?.uri) {
        frameUris.push(photo.uri);
        photoUri = photo.uri;
      }
    }

    setCaptureCountdown(0);
    return { photoUri, frameUris };
  };

  const startLivenessRecording = async () => {
    if (!cameraRef.current || recordingStartedRef.current) return;
    recordingStartedRef.current = true;
    setLivenessStatus('capturing');
    setCaptureCountdown(LIVENESS_CAPTURE_DURATION_SECONDS);

    countdownIntervalRef.current = setInterval(() => {
      setCaptureCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    try {
      let mediaUri: string | null = null;
      let photoUri: string | null = null;
      let mediaType: 'video' | 'image' = 'video';

      if (Platform.OS === 'web') {
        clearCountdownInterval();
        const { photoUri: webPhotoUri, frameUris } = await captureFramesForLiveness();
        photoUri = webPhotoUri;
        mediaUri = frameUris[frameUris.length - 1] || null;
        mediaType = 'image';
      } else {
        const recording = await cameraRef.current.recordAsync({
          maxDuration: LIVENESS_CAPTURE_DURATION_SECONDS,
        });

        clearCountdownInterval();
        setCaptureCountdown(0);

        if (!recording?.uri) {
          throw new Error('Failed to record face video');
        }

        mediaUri = recording.uri;

        const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
        photoUri = photo?.uri || null;
      }

      if (!mediaUri) {
        throw new Error('Failed to capture face for liveness verification');
      }

      setPhotoImageUri(photoUri);
      setPhotoCaptured(!!photoUri);
      setShowCamera(false);
      setIsCameraReady(false);

      await performLivenessVerification(mediaUri, photoUri, mediaType);
    } catch (error) {
      clearCountdownInterval();
      const message =
        error instanceof Error ? error.message : 'Failed to capture face. Please try again.';
      setLivenessStatus('error');
      setLivenessMessage(message);
      setShowCamera(false);
      setIsCameraReady(false);
      showToast(message, 'error');
    } finally {
      recordingStartedRef.current = false;
    }
  };

  useEffect(() => {
    if (showCamera && isCameraReady && !recordingStartedRef.current && livenessStatus === 'idle') {
      startLivenessRecording();
    }
  }, [showCamera, isCameraReady, livenessStatus]);

  const openLivenessCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('Camera permission is required for liveness verification', 'error');
      return;
    }

    resetLivenessState();
    setIsCameraReady(false);
    setShowCamera(true);
  };

  const handleCameraCancel = () => {
    if (livenessStatus === 'capturing') {
      cameraRef.current?.stopRecording?.();
    }
    clearCountdownInterval();
    recordingStartedRef.current = false;
    setShowCamera(false);
    setIsCameraReady(false);
    if (livenessStatus === 'capturing') {
      setLivenessStatus('idle');
      setCaptureCountdown(LIVENESS_CAPTURE_DURATION_SECONDS);
    }
  };

  const handleRetryLiveness = () => {
    resetLivenessState();
    openLivenessCamera();
  };

  const isProcessing = livenessStatus === 'capturing' || livenessStatus === 'verifying' || isValidating;
  const showLivenessResult = livenessStatus === 'success' || livenessStatus === 'failed' || livenessStatus === 'error';
  const canStartLiveness = livenessStatus === 'idle' && !showCamera && !isValidating;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#004080" />

      <View style={[styles.header, { paddingTop: insets.top + 1 }]}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Offical Attendance</Text>
            <Text style={styles.headerSubtitle}>Liveness verification required</Text>
          </View>
        </View>
      </View>

      <View style={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
        <Card style={styles.photoCard}>
          <View style={styles.photoHeader}>
            <CameraIcon color="#9CA3AF" width={54} height={54} />
            <Text style={styles.photoTitle}>Liveness Verification</Text>
            <Text style={styles.photoSubtitle}>
              Position your face clearly in the frame. Your face will be captured automatically for{' '}
              {LIVENESS_CAPTURE_DURATION_SECONDS} seconds.
            </Text>
          </View>

          <View style={styles.cameraPreview}>
            {livenessStatus === 'verifying' || isValidating ? (
              <View style={styles.processingContainer}>
                <ActivityIndicator size="large" color="#004080" />
                <Text style={styles.processingText}>
                  {livenessStatus === 'verifying' ? 'Verifying liveness...' : 'Marking attendance...'}
                </Text>
              </View>
            ) : !photoCaptured ? (
              <View style={styles.cameraPlaceholder}>
                <CameraIcon color="#9CA3AF" width={54} height={54} />
                <Text style={styles.cameraText}>
                  Start liveness verification to capture your face for{' '}
                  {LIVENESS_CAPTURE_DURATION_SECONDS} seconds
                </Text>
              </View>
            ) : photoImageUri ? (
              <View style={styles.photoCaptured}>
                <Image source={{ uri: photoImageUri }} style={styles.capturedImageUnmirrored} resizeMode="cover" />
                <Text style={styles.photoCapturedText}>Face Captured</Text>
              </View>
            ) : (
              <View style={styles.photoCaptured}>
                <CheckCircle2Icon color="#047857" width={64} height={64} />
                <Text style={styles.photoCapturedText}>Face Captured</Text>
              </View>
            )}
          </View>

          {showLivenessResult && (
            <View
              style={[
                styles.livenessResultCard,
                livenessStatus === 'success' && styles.livenessResultSuccess,
                livenessStatus === 'failed' && styles.livenessResultFailed,
                livenessStatus === 'error' && styles.livenessResultError,
              ]}
            >
              <View style={styles.resultHeader}>
                {livenessStatus === 'success' ? (
                  <CheckCircle2Icon color="#10B981" width={22} height={22} />
                ) : (
                  <XCircleIcon color="#DC2626" width={22} height={22} />
                )}
                <View style={styles.livenessResultTextWrap}>
                  <Text
                    style={[
                      styles.livenessResultTitle,
                      livenessStatus !== 'success' && styles.livenessResultTitleError,
                    ]}
                  >
                    Liveness: {getLivenessResultLabel(livenessStatus)}
                  </Text>
                  {livenessMessage ? (
                    <Text style={styles.livenessResultMessage}>{livenessMessage}</Text>
                  ) : null}
                </View>
              </View>
            </View>
          )}

          {canStartLiveness && !attendanceResult ? (
            <View style={styles.buttonGroup}>
              <Button
                onPress={openLivenessCamera}
                variant="default"
                style={[styles.captureButton, { width: '100%' }]}
              >
                <View style={styles.buttonContent}>
                  <CameraIcon color="#FFFFFF" width={20} height={20} />
                  <Text style={styles.buttonText}>Start Liveness Verification</Text>
                </View>
              </Button>
            </View>
          ) : showLivenessResult && !attendanceResult ? (
            <View style={styles.buttonGroup}>
              <Button
                onPress={handleRetryLiveness}
                variant="default"
                style={[styles.captureButton, { width: '100%' }]}
                disabled={isProcessing}
              >
                <View style={styles.buttonContent}>
                  <CameraIcon color="#FFFFFF" width={20} height={20} />
                  <Text style={styles.buttonText}>Retry Liveness Verification</Text>
                </View>
              </Button>
            </View>
          ) : attendanceResult ? (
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
          ) : isProcessing ? (
            <View style={styles.buttonGroup}>
              <Button variant="default" style={[styles.confirmButton, { width: '100%' }]} disabled>
                <View style={styles.buttonContent}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.buttonText}>Processing...</Text>
                </View>
              </Button>
            </View>
          ) : null}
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
            mode="video"
            mute
            mirror
            onCameraReady={() => setIsCameraReady(true)}
          />
          <View style={styles.livenessOverlay}>
            <View style={styles.faceGuide} />
            <Text style={styles.livenessOverlayTitle}>Keep your face in the frame</Text>
            {livenessStatus === 'capturing' && captureCountdown > 0 ? (
              <Text style={styles.countdownText}>{captureCountdown}</Text>
            ) : (
              <ActivityIndicator size="large" color="#FFFFFF" style={{ marginTop: 12 }} />
            )}
            <Text style={styles.livenessOverlaySubtitle}>
              Capturing for {LIVENESS_CAPTURE_DURATION_SECONDS} seconds...
            </Text>
          </View>
          <View style={styles.cameraControls}>
            <TouchableOpacity style={styles.cameraCancelBtn} onPress={handleCameraCancel}>
              <Text style={styles.cameraCancelText}>Cancel</Text>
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
  header: { backgroundColor: '#004080', paddingHorizontal: 12, paddingBottom: 12, paddingTop: 12 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 5, paddingTop: -5 },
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
  cameraPlaceholder: { alignItems: 'center', paddingHorizontal: 16 },
  cameraText: { fontSize: 14, color: '#6B7280', marginTop: 8, textAlign: 'center' },
  processingContainer: { alignItems: 'center', gap: 12 },
  processingText: { fontSize: 14, fontWeight: '600', color: '#374151' },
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
  livenessResultCard: {
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  livenessResultSuccess: {
    borderColor: '#86EFAC',
    backgroundColor: '#ECFDF5',
  },
  livenessResultFailed: {
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
  },
  livenessResultError: {
    borderColor: '#FCD34D',
    backgroundColor: '#FFFBEB',
  },
  livenessResultTextWrap: { flex: 1 },
  livenessResultTitle: { fontSize: 15, fontWeight: '700', color: '#047857' },
  livenessResultTitleError: { color: '#DC2626' },
  livenessResultMessage: { fontSize: 13, color: '#4B5563', marginTop: 4 },
  captureButton: { height: 48, backgroundColor: '#003366' },
  buttonGroup: { gap: 12, paddingBottom: 8 },
  confirmButton: { height: 48, backgroundColor: '#004080' },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  buttonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  resultHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  resultTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: '#047857' },
  resultTitleError: { color: '#DC2626' },
  backResultButton: { height: 48, backgroundColor: '#004080' },
  livenessOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  faceGuide: {
    width: 220,
    height: 280,
    borderRadius: 110,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.85)',
    marginBottom: 20,
  },
  livenessOverlayTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  countdownText: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: '700',
    marginTop: 12,
  },
  livenessOverlaySubtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  cameraControls: {
    position: 'absolute',
    bottom: 64,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'center',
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
});
