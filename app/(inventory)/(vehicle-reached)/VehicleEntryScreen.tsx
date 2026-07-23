import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
  StatusBar,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { useUserContext } from '@/context/UserContext';
import { docuploadAPI, vahanAPI, createRCDetailAPI, createVehicleHistoryAPI, vahanConsumptionTrackAPI } from '@/services/api/postAPI';

import { verifyVehicle, VahanVehicleInfo } from './vahanApi';
import { detectNumberPlate, NumberPlateDetection } from './numberPlateApi';
import { AlertCircleIcon, ArrowLeftIcon, BikeIcon, CameraIcon, CheckCircleIcon, ChevronRightIcon, ClockIcon, InfoIcon, RefreshCwIcon, ShieldIcon, TruckIcon, ZapIcon } from '@/components/svg';

// ─── Types (aligned with web VehicleEntry.tsx) ───────────────────────────────

export interface VehicleEntryData {
  registrationNumber: string;
  vehicleType: VehicleType;
  vehicleStatus: VehicleStatus;
  driverName: string;
  driverPhone: string;
  vahanInfo?: VahanVehicleInfo;
  entryTime: string;
  visitCount: number;
  requiresVahan: boolean;
}

type VehicleType = '2-wheeler' | '4-wheeler';
type VehicleStatus = 'non-grn' | 'grn';
type EntryStep =
  | 'capture-plate'
  | 'classify-vehicle'
  | 'vahan-verification'
  | 'review';

interface StoredVehicleRecord {
  registrationNumber: string;
  vehicleType: VehicleType;
  vehicleStatus: VehicleStatus;
  visitCount: number;
  lastVisit: string;
  vahanInfo?: VahanVehicleInfo;
}

const VEHICLE_DB_KEY = 'vehicle_entry_database';

const C = {
  blue50: '#EFF6FF',
  blue100: '#DBEAFE',
  blue200: '#BFDBFE',
  blue600: '#2563EB',
  blue700: '#1D4ED8',
  blue900: '#1E3A8A',
  gray50: '#F9FAFB',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray900: '#111827',
  green50: '#F0FDF4',
  green200: '#BBF7D0',
  green500: '#22C55E',
  green600: '#16A34A',
  green700: '#15803D',
  green900: '#14532D',
  amber50: '#FFFBEB',
  amber200: '#FDE68A',
  amber600: '#D97706',
  amber700: '#B45309',
  amber900: '#78350F',
  red600: '#DC2626',
  white: '#FFFFFF',
};

async function getVehicleDatabase(): Promise<Record<string, StoredVehicleRecord>> {
  try {
    const data = await AsyncStorage.getItem(VEHICLE_DB_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

async function saveVehicleToDatabase(record: StoredVehicleRecord) {
  const db = await getVehicleDatabase();
  db[record.registrationNumber.replace(/\s+/g, '').toUpperCase()] = record;
  await AsyncStorage.setItem(VEHICLE_DB_KEY, JSON.stringify(db));
}

async function getVehicleFromDatabase(regNumber: string): Promise<StoredVehicleRecord | null> {
  const db = await getVehicleDatabase();
  const normalized = regNumber.replace(/\s+/g, '').toUpperCase();
  return db[normalized] || null;
}



function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.key}>{label}</Text>
      <Text style={detailStyles.val}>{value}</Text>
    </View>
  );
}

const detailStyles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 8 },
  key: { fontSize: 14, color: C.gray600, flexShrink: 0 },
  val: { fontSize: 14, fontWeight: '500', color: C.gray900, flex: 1, textAlign: 'right', flexWrap: 'wrap' },
});

export default function VehicleEntryView() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<EntryStep>('capture-plate');
  const [plateImage, setPlateImage] = useState<string | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType | null>(null);
  const [vehicleStatus, setVehicleStatus] = useState<VehicleStatus | null>(null);
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionData, setDetectionData] = useState<NumberPlateDetection | null>(null);
  const [vahanInfo, setVahanInfo] = useState<VahanVehicleInfo | null>(null);
  const [existingVehicle, setExistingVehicle] = useState<StoredVehicleRecord | null>(null);
  const [requiresVahan, setRequiresVahan] = useState(false);
  const [rawVahanData, setRawVahanData] = useState<any>(null);
  const [plateFileId, setPlateFileId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rcSuccessState, setRcSuccessState] = useState(false);
  const [historySuccessState, setHistorySuccessState] = useState(false);
  const { toasts, showToast, removeToast } = useToast();
  const { user } = useUserContext();

  const formatDateToDMY = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        // Handle case where date is in dd-mm-yyyy already or other formats
        if (dateStr.includes('-')) {
          const parts = dateStr.split('-');
          if (parts.length === 3 && parts[2].length === 4) return dateStr;
        }
        return dateStr;
      }
      const d = date.getDate().toString().padStart(2, '0');
      const m = (date.getMonth() + 1).toString().padStart(2, '0');
      const y = date.getFullYear();
      return `${d}-${m}-${y}`;
    } catch (e) {
      return dateStr;
    }
  };


  const shouldRequireVahan = useCallback((vehicle: StoredVehicleRecord): boolean => {
    return true; // Always require Vahan verification
  }, []);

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

  function showToastSuccess(message: string) {
    showToast(message, 'success');
  }

  function showToastError(message: string) {
    showToast(message, 'error');
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (registrationNumber.length >= 8) {
        const existing = await getVehicleFromDatabase(registrationNumber);
        if (cancelled) return;
        if (existing) {
          setExistingVehicle(existing);
          setVehicleType(existing.vehicleType);
          setVehicleStatus(existing.vehicleStatus);
          setRequiresVahan(true);
        } else {
          setExistingVehicle(null);
          setRequiresVahan(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [registrationNumber, shouldRequireVahan]);

  const processPickedUri = async (uri: string) => {
    console.log('📸 [VehicleEntry] Processing picked URI:', uri);
    setPlateImage(uri);
    showToastSuccess('Image captured. Detecting number plate...');
    setIsDetecting(true);
    try {
      console.log('📂 [VehicleEntry] Reading image file...');
      const base64 = await readAsStringAsync(uri, { encoding: EncodingType.Base64 });
      const dataUrl = `data:image/jpeg;base64,${base64}`;

      console.log('🔍 [VehicleEntry] Detecting number plate...');
      const detection = await detectNumberPlate(dataUrl);
      console.log('✅ [VehicleEntry] Detection result:', detection);

      setDetectionData(detection);
      setRegistrationNumber(detection.registrationNumber);
      setVehicleType(detection.vehicleType);

      console.log('📤 [VehicleEntry] Uploading number plate photo...');
      const fileName = `plate_${Date.now()}.jpg`;
      const uploadResult = await docuploadAPI(
        uri,
        fileName,
        user?.mailid || '',
        'vehicle_entry_number_plate'
      );
      console.log(' [VehicleEntry] Upload result:', uploadResult);

      if (uploadResult) {
        setPlateFileId(uploadResult.fileId);
        showToastSuccess('Photo uploaded successfully');
      }

      showToastSuccess(
        `Detected: ${detection.registrationNumber} (${detection.vehicleType}) - ${Math.round(detection.confidence * 100)}% confident`
      );
    } catch (error) {
      showToastError('Failed to detect number plate. Please enter manually.');
      console.error(' [VehicleEntry] Detection/Upload error:', error);
    } finally {
      setIsDetecting(false);
    }
  };

  const handlePickPlateImage = async () => {
    const camPerm = await ImagePicker.requestCameraPermissionsAsync();
    if (!camPerm.granted) {
      showToastError('Camera permission is required.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      await processPickedUri(result.assets[0].uri);
    }
  };

  const handlePlateCapture = () => {
    if (!registrationNumber || registrationNumber.length < 8) {
      showToastError('Please enter a valid registration number');
      return;
    }
    setCurrentStep('classify-vehicle');
  };

  const handleVehicleClassification = () => {
    if (!vehicleType) {
      showToastError('Please select vehicle type');
      return;
    }
    if (!vehicleStatus) {
      showToastError('Please mark vehicle as Non-GRN or GRN');
      return;
    }
    if (requiresVahan) {
      setCurrentStep('vahan-verification');
    } else {
      showToastSuccess('Vehicle recognized. No verification needed.');
      setCurrentStep('review');
    }
  };

  const handleVahanVerification = async () => {
    console.log('[VehicleEntry] START handleVahanVerification');
    if (!registrationNumber) {
      console.log('[VehicleEntry] No registration number');
      showToastError('Registration number is required');
      return;
    }
    setIsVerifying(true);
    try {
      const trackPayload = {
        userid: user?.mailid || '',
        vchno: registrationNumber.toUpperCase(),
        projectmastid: 1769134301408,
        docid: "Mobile App"
      };

      console.log('[VehicleEntry] Calling Vahan API and Consumption Track simultaneously...');
      console.log('[VehicleEntry] Track Parameters:', JSON.stringify(trackPayload, null, 2));
      console.log('[VehicleEntry] Registration Number:', registrationNumber);

      const [vahanResult, trackResult] = await Promise.all([
        vahanAPI(registrationNumber),
        vahanConsumptionTrackAPI(trackPayload)
      ]);

      console.log('[VehicleEntry] vahanAPI result:', JSON.stringify(vahanResult, null, 2));
      console.log('[VehicleEntry] vahanConsumptionTrackAPI result:', JSON.stringify(trackResult, null, 2));

      if (vahanResult && !vahanResult.error && vahanResult.data && trackResult && !trackResult.error) {
        setRawVahanData(vahanResult.data);
        const mappedInfo: VahanVehicleInfo = {
          registrationNumber: vahanResult.data.rc_number || registrationNumber,
          registrationDate: vahanResult.data.registration_date || '',
          ownerName: vahanResult.data.owner_name || '',
          vehicleClass: vahanResult.data.vehicle_category || '',
          vehicleClassDescription: vahanResult.data.vehicle_category_description || '',
          fuelType: vahanResult.data.fuel_type || '',
          makerModel: vahanResult.data.maker_model || '',
          makerDescription: vahanResult.data.maker_model || '',
          bodyType: '',
          color: '',
          numberOfCylinders: 0,
          cubicCapacity: '',
          seatCapacity: 0,
          standingCapacity: 0,
          wheelbase: '',
          unladenWeight: '',
          grossVehicleWeight: '',
          rcStatus: vahanResult.data.rc_status === 'Active' ? 'Active' : (vahanResult.data.rc_status === 'Suspended' ? 'Suspended' : 'Inactive'),
          registeredAt: '',
          fitnessUpto: vahanResult.data.fitness_upto || '',
          insuranceUpto: vahanResult.data.insurance_upto || '',
          puccNumber: '',
          puccUpto: '',
          taxUpto: '',
          taxMode: '',
          financed: false,
          blacklistStatus: false,
          status: 'verified',
        };
        setVahanInfo(mappedInfo);
        showToastSuccess('Vahan verification completed successfully');
        setCurrentStep('review');
      } else {
        const errorMsg = vahanResult?.message || (trackResult?.error ? 'Tracking failed' : 'Verification failed');
        throw new Error(errorMsg);
      }
    } catch (error) {
      showToastError('Failed to verify vehicle. Please try again.');
      console.error('[VehicleEntry] Vahan verification error:', error);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleComplete = async () => {
    console.log('[VehicleEntry] START handleComplete');
    if (!vehicleType || !vehicleStatus || !driverName || !driverPhone) {
      console.log('[VehicleEntry] Missing fields:', { vehicleType, vehicleStatus, driverName, driverPhone });
      showToastError('Please fill all required fields');
      return;
    }

    setIsSubmitting(true);
    let currentRcSuccess = rcSuccessState;
    let currentHistorySuccess = historySuccessState;

    try {
      if (vahanInfo && rawVahanData) {
        console.log('[VehicleEntry] Vahan info detected. Preparing API payloads...');
        const rcPayload = {
          rc_number: rawVahanData.rc_number,
          fit_up_to: formatDateToDMY(rawVahanData.fitness_upto || rawVahanData.fit_up_to),
          registration_date: formatDateToDMY(rawVahanData.registration_date),
          owner_name: rawVahanData.owner_name,
          permanent_address: rawVahanData.permanent_address,
          vehicle_category: rawVahanData.vehicle_category,
          vehicle_chasi_number: rawVahanData.chassis_number,
          vehicle_engine_number: rawVahanData.engine_number,
          maker_description: rawVahanData.maker_description,
          maker_model: rawVahanData.maker_model,
          fuel_type: rawVahanData.fuel_type,
          color: rawVahanData.color,
          insurance_company: rawVahanData.insurance_company,
          financer: rawVahanData.financer,
          financed: rawVahanData.financed,
          insurance_upto: formatDateToDMY(rawVahanData.insurance_upto),
          vehicle_gross_weight: rawVahanData.gross_vehicle_weight,
          rc_status: rawVahanData.rc_status,
        };

        const historyPayload = {
          unique_id: Date.now().toString(),
          number_plate: registrationNumber.toUpperCase(),
          auth: "0",
          is_entry: 1,
          vehicle_type: vehicleType === '2-wheeler' ? 1 : 0,
          plate_img_uri: "",
          objectid: plateFileId || "",
          vtype: vehicleType === '2-wheeler' ? 1 : 0,
        };

        console.log('[VehicleEntry] RC Payload:', JSON.stringify(rcPayload, null, 2));
        console.log('[VehicleEntry] History Payload:', JSON.stringify(historyPayload, null, 2));

        const apiTasks = [];

        if (!currentRcSuccess) {
          console.log('[VehicleEntry] Calling RC Detail API now...');
          apiTasks.push(
            (async () => {
              try {
                const res = await createRCDetailAPI(rcPayload);
                console.log('[VehicleEntry] RC Detail Response:', JSON.stringify(res, null, 2));
                if (res && !res.error) {
                  setRcSuccessState(true);
                  currentRcSuccess = true;
                  console.log('[VehicleEntry] RC Detail SUCCESS');
                } else {
                  console.error('[VehicleEntry] RC Detail FAILED:', res?.message || 'Unknown error');
                }
              } catch (e) {
                console.error('[VehicleEntry] RC Detail CRASH:', e);
              }
            })()
          );
        } else {
          console.log('[VehicleEntry] RC Detail already success, skipping...');
        }

        if (!currentHistorySuccess) {
          console.log('[VehicleEntry] Calling Vehicle History API now...');
          apiTasks.push(
            (async () => {
              try {
                const res = await createVehicleHistoryAPI(historyPayload);
                console.log('[VehicleEntry] Vehicle History Response:', JSON.stringify(res, null, 2));
                if (res && !res.error) {
                  setHistorySuccessState(true);
                  currentHistorySuccess = true;
                  console.log('[VehicleEntry] Vehicle History SUCCESS');
                } else {
                  console.error('[VehicleEntry] Vehicle History FAILED:', res?.message || 'Unknown error');
                }
              } catch (e) {
                console.error('[VehicleEntry] Vehicle History CRASH:', e);
              }
            })()
          );
        } else {
          console.log('[VehicleEntry] Vehicle History already success, skipping...');
        }

        if (apiTasks.length > 0) {
          console.log(`[VehicleEntry] Waiting for ${apiTasks.length} API tasks...`);
          await Promise.all(apiTasks);
          console.log('[VehicleEntry] API tasks settled.');
        }
      } else {
        console.log('[VehicleEntry] No Vahan/Raw data found (skipping RC/History creation). Bypass enabled.');
        currentRcSuccess = true;
        currentHistorySuccess = true;
      }

      console.log('[VehicleEntry] Current Success State - RC:', currentRcSuccess, 'History:', currentHistorySuccess);

      if (currentRcSuccess && currentHistorySuccess) {
        console.log('[VehicleEntry] Both APIs success. Saving to DB...');
        const visitCount = existingVehicle ? existingVehicle.visitCount + 1 : 1;
        const vehicleRecord: StoredVehicleRecord = {
          registrationNumber: registrationNumber.toUpperCase(),
          vehicleType,
          vehicleStatus,
          visitCount,
          lastVisit: new Date().toISOString(),
          vahanInfo: vahanInfo || existingVehicle?.vahanInfo,
        };
        await saveVehicleToDatabase(vehicleRecord);

        console.log('[VehicleEntry] Final navigation to GRN Creation');
        showToastSuccess('Vehicle entry completed successfully');
        router.push({
          pathname: '/(inventory)/(grn)/GRNCreation',
        });
      } else {
        console.log('[VehicleEntry] Navigation blocked due to API failure.');
        showToastError('Some updates failed. Please try again or check your connection.');
      }
    } catch (error) {
      console.error('[VehicleEntry] GLOBAL CRASH in handleComplete:', error);
      showToastError('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
      console.log('[VehicleEntry] handleComplete FINISHED');
    }
  };

  const renderStepIndicator = () => {
    const steps: { id: EntryStep; label: string; Icon: typeof CameraIcon }[] = [
      { id: 'capture-plate', label: 'Capture', Icon: CameraIcon },
      { id: 'classify-vehicle', label: 'Classify', Icon: TruckIcon },
      { id: 'vahan-verification', label: 'Vahan', Icon: ShieldIcon },
      { id: 'review', label: 'Review', Icon: CheckCircleIcon },
    ];
    const currentIndex = steps.findIndex((s) => s.id === currentStep);
    return (
      <View style={styles.stepRow}>
        {steps.map((step, index) => {
          const Icon = step.Icon;
          const isActive = index === currentIndex;
          const isCompleted = index < currentIndex;
          const isSkipped =
            step.id === 'vahan-verification' && !requiresVahan && currentIndex > 2;
          let circleBg = C.gray200;
          let circleFg = C.gray400;
          if (isActive) {
            circleBg = C.blue600;
            circleFg = C.white;
          } else if (isCompleted) {
            circleBg = C.green500;
            circleFg = C.white;
          } else if (isSkipped) {
            circleBg = C.gray300;
            circleFg = C.gray500;
          }
          let labelColor = C.gray400;
          if (isActive) labelColor = C.blue600;
          else if (isCompleted) labelColor = C.green600;
          return (
            <View key={step.id} style={styles.stepItemWrap}>
              <View style={styles.stepItemInner}>
                <View style={[styles.stepCircle, { backgroundColor: circleBg }]}>
                  <Icon color={circleFg} width={20} height={20} />
                </View>
                <Text style={[styles.stepLabel, { color: labelColor }, isActive && styles.stepLabelActive]}>
                  {step.label}
                </Text>
              </View>
              {index < steps.length - 1 && (
                <View style={[styles.stepLine, { backgroundColor: isCompleted ? C.green500 : C.gray200 }]} />
              )}
            </View>
          );
        })}
      </View>
    );
  };

  const renderCapturePlate = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, styles.cardBlue]}>
        <View style={styles.cardRow}>
          <View style={styles.iconTop}>
            <InfoIcon color={C.blue600} width={20} height={20} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.cardTitleBlue}>Vehicle Entry System</Text>
            <Text style={styles.cardBodyBlue}>Capture the vehicle number plate and enter registration details</Text>
          </View>
        </View>
      </View>

      <View style={styles.fieldGap}>
        <Text style={styles.label}>Capture Number Plate</Text>
        <View style={styles.dashedBox}>
          {plateImage ? (
            <View style={styles.plateCaptured}>
              <Image source={{ uri: plateImage }} style={styles.plateImg} resizeMode="contain" />
              {isDetecting && (
                <View style={styles.rowCenter}>
                  <ActivityIndicator color={C.blue600} />
                  <Text style={styles.detectingText}>Detecting number plate...</Text>
                </View>
              )}
              {detectionData && !isDetecting && (
                <View style={styles.detectBanner}>
                  <View style={styles.rowCenter}>
                    <ZapIcon color={C.green700} width={16} height={16} />
                    <Text style={styles.detectTitle}>Auto-Detected</Text>
                  </View>
                  <Text style={styles.detectSub}>
                    Confidence: {Math.round(detectionData.confidence * 100)}%
                  </Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.btnOutline}
                onPress={() => {
                  setPlateImage(null);
                  setDetectionData(null);
                  setRegistrationNumber('');
                  setVehicleType(null);
                }}
                disabled={isDetecting}
              >
                <RefreshCwIcon color={C.gray600} width={16} height={16} />
                <Text style={styles.btnOutlineText}>Recapture</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.plateEmpty}>
              <View style={styles.camCircle}>
                <CameraIcon color={C.gray400} width={32} height={32} />
              </View>
              <TouchableOpacity onPress={handlePickPlateImage} activeOpacity={0.8}>
                <Text style={styles.uploadLink}>Upload Number Plate Photo</Text>
                <Text style={styles.uploadHint}>Camera will auto-detect vehicle type</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>

      <View style={styles.fieldGap}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Registration Number *</Text>
          {detectionData ? (
            <View style={styles.rowCenter}>
              <ZapIcon color={C.green600} width={12} height={12} />
              <Text style={styles.autoFill}>Auto-filled</Text>
            </View>
          ) : null}
        </View>
        <TextInput
          placeholder="e.g., TN 01 AB 1234"
          placeholderTextColor={C.gray400}
          value={registrationNumber}
          editable={!isDetecting}
          onChangeText={(t: string) => setRegistrationNumber(t.toUpperCase())}
          style={styles.inputMono}
          autoCapitalize="characters"
        />
        {existingVehicle ? (
          <View style={styles.bannerGreen}>
            <View style={styles.rowCenter}>
              <CheckCircleIcon color={C.green700} width={16} height={16} />
              <Text style={styles.bannerGreenTitle}>
                Vehicle Recognized - Visit #{existingVehicle.visitCount + 1}
              </Text>
            </View>
            <Text style={styles.bannerGreenSub}>
              Last visit: {new Date(existingVehicle.lastVisit).toLocaleString()}
            </Text>
          </View>
        ) : null}
      </View>

      <TouchableOpacity
        style={[styles.btnPrimary, (!registrationNumber || registrationNumber.length < 8 || isDetecting) && styles.btnDisabled]}
        onPress={handlePlateCapture}
        disabled={!registrationNumber || registrationNumber.length < 8 || isDetecting}
      >
        {isDetecting ? (
          <View style={styles.rowCenter}>
            <ActivityIndicator color={C.white} />
            <Text style={styles.btnPrimaryText}>Detecting...</Text>
          </View>
        ) : (
          <View style={styles.rowCenter}>
            <Text style={styles.btnPrimaryText}>Continue</Text>
            <ChevronRightIcon color={C.white} width={20} height={20} />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderClassifyVehicle = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, styles.cardBlue]}>
        <View style={styles.cardRow}>
          <View style={styles.iconTop}>
            <InfoIcon color={C.blue600} width={20} height={20} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.cardTitleBlue}>Classify Vehicle</Text>
            <Text style={styles.cardBodyBlue}>
              {detectionData
                ? 'Vehicle type detected by camera. Mark as known or unknown'
                : 'Verify vehicle type and mark as known or unknown'}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.regBox}>
        <Text style={styles.regLabel}>Registration Number</Text>
        <Text style={styles.regValue}>{registrationNumber}</Text>
      </View>

      {existingVehicle ? (
        <View style={[styles.card, styles.cardAmber]}>
          <View style={styles.cardRow}>
            <View style={styles.iconTop}>
              <ClockIcon color={C.amber600} width={20} height={20} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.cardTitleAmber}>Previously Registered Vehicle</Text>
              <Text style={styles.cardBodyAmber}>Type: {existingVehicle.vehicleType}</Text>
              <Text style={styles.cardBodyAmber}>Status: {existingVehicle.vehicleStatus}</Text>
              <Text style={styles.cardBodyAmber}>Previous visits: {existingVehicle.visitCount}</Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.fieldGap}>
        <View style={styles.labelRow}>
          <Text style={styles.label}>Vehicle Type *</Text>
          {detectionData ? (
            <View style={styles.rowCenter}>
              <ZapIcon color={C.green600} width={12} height={12} />
              <Text style={styles.camDetect}>Camera Detection</Text>
            </View>
          ) : null}
        </View>
        {detectionData ? (
          <View style={styles.typeDetectedBox}>
            <View style={styles.typeDetectedRow}>
              {vehicleType === '2-wheeler' ? (
                <BikeIcon color={C.blue600} width={40} height={40} />
              ) : (
                <TruckIcon color={C.blue600} width={40} height={40} />
              )}
              <View style={styles.flex1}>
                <Text style={styles.typeDetectedTitle}>{vehicleType}</Text>
                <Text style={styles.typeDetectedSub}>Detected by camera system</Text>
              </View>
              <CheckCircleIcon color={C.green600} width={24} height={24} />
            </View>
          </View>
        ) : (
          <View style={styles.grid2}>
            <TouchableOpacity
              style={[styles.typeBtn, vehicleType === '2-wheeler' && styles.typeBtnActive]}
              onPress={() => setVehicleType('2-wheeler')}
            >
              <BikeIcon color={vehicleType === '2-wheeler' ? C.blue600 : C.gray400} width={32} height={32} />
              <Text style={[styles.typeBtnText, vehicleType === '2-wheeler' && styles.typeBtnTextActive]}>
                2-Wheeler
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, vehicleType === '4-wheeler' && styles.typeBtnActive]}
              onPress={() => setVehicleType('4-wheeler')}
            >
              <TruckIcon color={vehicleType === '4-wheeler' ? C.blue600 : C.gray400} width={32} height={32} />
              <Text style={[styles.typeBtnText, vehicleType === '4-wheeler' && styles.typeBtnTextActive]}>
                4-Wheeler
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View style={styles.fieldGap}>
        <Text style={styles.label}>Vehicle Status *</Text>
        <View style={styles.grid2}>
          <TouchableOpacity
            style={[styles.statusBtn, vehicleStatus === 'non-grn' && styles.statusBtnGreen]}
            onPress={() => setVehicleStatus('non-grn')}
          >
            <CheckCircleIcon color={vehicleStatus === 'non-grn' ? C.green600 : C.gray400} width={32} height={32} />
            <Text style={[styles.statusTitle, vehicleStatus === 'non-grn' && styles.statusTitleGreen]}>
              Non-GRN Vehicle
            </Text>
            <Text style={styles.statusHint}>Regular supplier</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.statusBtn, vehicleStatus === 'grn' && styles.statusBtnAmber]}
            onPress={() => setVehicleStatus('grn')}
          >
            <AlertCircleIcon color={vehicleStatus === 'grn' ? C.amber600 : C.gray400} width={32} height={32} />
            <Text style={[styles.statusTitle, vehicleStatus === 'grn' && styles.statusTitleAmber]}>
              GRN Vehicle
            </Text>
            <Text style={styles.statusHint}>First time/unverified</Text>
          </TouchableOpacity>
        </View>
      </View>

      {vehicleType && vehicleStatus ? (
        <View style={[styles.card, styles.cardBlue]}>
          <View style={styles.cardRow}>
            <View style={styles.iconTop}>
              <ShieldIcon color={C.blue600} width={20} height={20} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.cardTitleBlue}>Vahan Verification Required</Text>
              <Text style={styles.cardBodyBlue}>
                {existingVehicle
                  ? requiresVahan
                    ? vehicleStatus === 'non-grn'
                      ? 'Unknown 4-wheeler requires verification on every visit'
                      : 'Verification required for this visit'
                    : vehicleType === '2-wheeler'
                      ? '2-wheeler already verified. No repeat verification needed.'
                      : 'Known 4-wheeler already verified. No repeat verification needed.'
                  : 'First-time vehicle entry requires Vahan verification'}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      <View style={[styles.rowGap, { justifyContent: 'space-between' }]}>
        <TouchableOpacity style={[styles.btnOutlineFlex, { width: '48%' }]} onPress={() => setCurrentStep('capture-plate')}>
          <Text style={styles.btnOutlineTextDark}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btnPrimaryFlex, { width: '48%' }, (!vehicleType || !vehicleStatus) && styles.btnDisabled]}
          onPress={handleVehicleClassification}
          disabled={!vehicleType || !vehicleStatus}
        >
          <Text style={styles.btnPrimaryText}>{requiresVahan ? 'Verify with Vahan' : 'Continue'}</Text>
          <ChevronRightIcon color={C.white} width={20} height={20} />
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderVahanVerification = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, styles.cardBlue]}>
        <View style={styles.cardRow}>
          <View style={styles.iconTop}>
            <ShieldIcon color={C.blue600} width={20} height={20} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.cardTitleBlue}>Vahan Verification</Text>
            <Text style={styles.cardBodyBlue}>Verifying vehicle details with government database</Text>
          </View>
        </View>
      </View>

      <View style={styles.regBox}>
        <Text style={styles.regLabel}>Registration Number</Text>
        <Text style={styles.regValue}>{registrationNumber}</Text>
      </View>

      {vahanInfo ? (
        <View style={styles.sectionGap}>
          <View style={styles.bannerOk}>
            <CheckCircleIcon color={C.green600} width={20} height={20} />
            <Text style={styles.bannerOkText}>Verification Successful</Text>
          </View>
          <View style={[styles.card, styles.cardWhite]}>
            <Text style={styles.blockTitle}>Vehicle Details</Text>
            <DetailRow label="Owner Name:" value={vahanInfo.ownerName} />
            <DetailRow label="Vehicle Class:" value={vahanInfo.vehicleClassDescription} />
            <DetailRow label="Maker/Model:" value={vahanInfo.makerModel} />
            <DetailRow label="Fuel Type:" value={vahanInfo.fuelType} />
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>RC Status:</Text>
              <Text style={[styles.detailVal, vahanInfo.rcStatus === 'Active' ? { color: C.green600 } : { color: C.red600 }]}>
                {vahanInfo.rcStatus}
              </Text>
            </View>
            <DetailRow label="Insurance Valid Till:" value={vahanInfo.insuranceUpto} />
            <DetailRow label="Fitness Valid Till:" value={vahanInfo.fitnessUpto} />
          </View>
          <TouchableOpacity style={styles.btndark} onPress={() => setCurrentStep('review')}>
            <View style={styles.rowCenter}>
              <Text style={styles.btnPrimaryText}>Continue to Review</Text>
              <ChevronRightIcon color={C.white} width={20} height={20} />
            </View>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.centerPy}>
          <TouchableOpacity
            style={[styles.btndark, styles.minW200, isVerifying && styles.btnDisabled]}
            onPress={handleVahanVerification}
            disabled={isVerifying}
          >
            {isVerifying ? (
              <View style={styles.rowCenter}>
                <ActivityIndicator color={C.white} />
                <Text style={styles.btnPrimaryText}>Verifying...</Text>
              </View>
            ) : (
              <View style={styles.rowCenter}>
                <ShieldIcon color={C.white} width={20} height={20} />
                <Text style={styles.btnPrimaryText}>Start Verification</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}

      <TouchableOpacity
        style={[styles.btnOutlineFlex, styles.flex1, isVerifying && styles.btnDisabled]}
        onPress={() => setCurrentStep('classify-vehicle')}
        disabled={isVerifying}
      >
        <Text style={styles.btnOutlineTextDark}>Back</Text>
      </TouchableOpacity>
    </View>
  );

  const renderReview = () => (
    <View style={styles.sectionGap}>
      <View style={[styles.card, styles.cardGreen]}>
        <View style={styles.cardRow}>
          <View style={styles.iconTop}>
            <CheckCircleIcon color={C.green600} width={20} height={20} />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.cardTitleGreen}>Ready for Entry</Text>
            <Text style={styles.cardBodyGreen}>
              {vehicleType === '4-wheeler' && vehicleStatus === 'grn'
                ? 'Enter driver information for GRN 4-wheeler'
                : 'Review vehicle details and complete entry'}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.card, styles.cardWhite]}>
        <Text style={styles.blockTitle}>Vehicle Information</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailKey}>Registration Number:</Text>
          <Text style={[styles.detailVal, styles.monoBold]}>{registrationNumber}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailKey}>Vehicle Type:</Text>
          <Text style={styles.detailVal}>{vehicleType}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailKey}>Vehicle Status:</Text>
          <Text style={[styles.detailVal, { color: vehicleStatus === 'grn' ? C.green600 : C.amber600 }]}>
            {vehicleStatus}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailKey}>Visit Count:</Text>
          <Text style={styles.detailVal}>#{existingVehicle ? existingVehicle.visitCount + 1 : 1}</Text>
        </View>
        {vahanInfo ? (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Owner Name:</Text>
              <Text style={styles.detailVal}>{vahanInfo.ownerName}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Vehicle Class:</Text>
              <Text style={styles.detailVal}>{vahanInfo.vehicleClassDescription}</Text>
            </View>
          </>
        ) : null}
      </View>

      <View style={styles.fieldGap}>
        <Text style={styles.label}>Driver Name *</Text>
        <TextInput
          placeholder="Enter driver name"
          placeholderTextColor={C.gray400}
          value={driverName}
          onChangeText={setDriverName}
          style={styles.input}
        />
      </View>
      <View style={styles.fieldGap}>
        <Text style={styles.label}>Driver Phone Number *</Text>
        <TextInput
          placeholder="Enter 10-digit phone number"
          placeholderTextColor={C.gray400}
          value={driverPhone}
          onChangeText={setDriverPhone}
          keyboardType="phone-pad"
          maxLength={10}
          style={styles.input}
        />
      </View>

      <View style={styles.rowGap}>
        <TouchableOpacity
          style={[styles.btnOutlineFlex, styles.flex1]}
          onPress={() => setCurrentStep(requiresVahan ? 'vahan-verification' : 'classify-vehicle')}
        >
          <Text style={styles.btnOutlineTextDark}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.btnPrimaryFlex,
            styles.flex1,
            (!driverName || !driverPhone || driverPhone.length !== 10 || isSubmitting) && styles.btnDisabled,
          ]}
          onPress={() => void handleComplete()}
          disabled={!driverName || !driverPhone || driverPhone.length !== 10 || isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color={C.white} />
          ) : (
            <>
              <Text style={styles.btnPrimaryText}>Complete Entry</Text>
              <CheckCircleIcon color={C.white} width={20} height={20} />
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backHit}>
              <ArrowLeftIcon color={C.white} width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Vehicle Entry</Text>
              <Text style={styles.headerSub}>Gate Entry System</Text>
            </View>
          </View>
        </View>
      </View>

      <KeyboardAwareScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        extraKeyboardSpace={16}
      >
        <View style={styles.maxW}>
          {renderStepIndicator()}
          {currentStep === 'capture-plate' && renderCapturePlate()}
          {currentStep === 'classify-vehicle' && renderClassifyVehicle()}
          {currentStep === 'vahan-verification' && renderVahanVerification()}
          {currentStep === 'review' && renderReview()}
        </View>
      </KeyboardAwareScrollView>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>

  );
}

// export default function VehicleEntryScreen() {
//   const router = useRouter();
//   return (
//     <VehicleEntryView
//       onBack={() => router.back()}
//       onComplete={(vehicleData) => {
//         // router.push({
//         //   pathname: '/grn-creation',
//         //   params: { vehicleData: JSON.stringify(vehicleData) },
//         // });
//       }}
//     />
//   );
// }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.gray50 },
  flex1: { flex: 1 },
  header: {
    backgroundColor: C.blue600,
    // paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 8 : 52,
    marginBottom: 10,
    // paddingBottom: 16,
    paddingHorizontal: 16,
  },
  headerInner: {},
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  backHit: { padding: 4, borderRadius: 8 },
  headerTitle: { color: C.white, fontSize: 20, fontWeight: '700', paddingTop: 10 },
  headerSub: { color: C.blue100, fontSize: 14, marginTop: 2 },
  scrollContent: { padding: 16, paddingBottom: 80 },
  maxW: { maxWidth: 672, width: '100%', alignSelf: 'center' },
  sectionGap: { gap: 16 },
  fieldGap: { marginTop: 4, gap: 8 },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', marginBottom: 24, paddingHorizontal: 4 },
  stepItemWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  stepItemInner: { flex: 1, alignItems: 'center' },
  stepCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: { fontSize: 10, marginTop: 4, textAlign: 'center', flexWrap: 'nowrap' },
  stepLabelActive: { fontWeight: '600' },
  stepLine: { height: 2, flex: 1, marginHorizontal: 4, marginBottom: 22 },
  card: { borderRadius: 8, padding: 16, borderWidth: 1 },
  cardBlue: { backgroundColor: C.blue50, borderColor: C.blue200 },
  cardAmber: { backgroundColor: C.amber50, borderColor: C.amber200 },
  cardGreen: { backgroundColor: C.green50, borderColor: C.green200 },
  cardWhite: { backgroundColor: C.white, borderColor: C.gray200 },
  cardRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconTop: { marginTop: 2 },
  cardTitleBlue: { fontWeight: '600', color: C.blue900, fontSize: 16 },
  cardBodyBlue: { fontSize: 14, color: C.blue700, marginTop: 4, lineHeight: 20 },
  cardTitleAmber: { fontWeight: '600', color: C.amber900, fontSize: 16 },
  cardBodyAmber: { fontSize: 14, color: C.amber700, marginTop: 2 },
  cardTitleGreen: { fontWeight: '600', color: C.green900, fontSize: 16 },
  cardBodyGreen: { fontSize: 14, color: C.green700, marginTop: 4, lineHeight: 20 },
  label: { fontSize: 14, fontWeight: '500', color: C.gray900 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  dashedBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: C.gray300,
    borderRadius: 8,
    padding: 32,
    alignItems: 'center',
  },
  plateCaptured: { width: '100%', alignItems: 'center', gap: 12 },
  plateImg: { width: '100%', maxHeight: 128, minHeight: 80 },
  plateEmpty: { alignItems: 'center', gap: 12 },
  camCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.gray200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadLink: { color: C.blue600, fontWeight: '600', fontSize: 16, textAlign: 'center' },
  uploadHint: { color: C.gray500, fontSize: 14, textAlign: 'center', marginTop: 4 },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 8 },

  detectingText: { fontSize: 14, fontWeight: '500', color: C.blue600 },
  detectBanner: {
    width: '100%',
    padding: 12,
    backgroundColor: C.green50,
    borderWidth: 1,
    borderColor: C.green200,
    borderRadius: 8,
    alignItems: 'center',
  },
  detectTitle: { fontSize: 14, fontWeight: '600', color: C.green700 },
  detectSub: { fontSize: 12, color: C.green600, marginTop: 4 },
  btnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: C.gray300,
    backgroundColor: C.white,
  },
  btnOutlineText: { fontSize: 14, color: C.gray600 },
  input: {
    borderWidth: 1,
    borderColor: C.gray200,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    fontSize: 16,
    backgroundColor: C.white,
    color: C.gray900,
  },
  inputMono: {
    borderWidth: 1,
    borderColor: C.gray200,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    fontSize: 18,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    backgroundColor: C.white,
    color: C.gray900,
  },
  autoFill: { fontSize: 12, color: C.green600 },
  camDetect: { fontSize: 12, color: C.green600, fontWeight: '600' },
  bannerGreen: {
    marginTop: 8,
    padding: 12,
    backgroundColor: C.green50,
    borderWidth: 1,
    borderColor: C.green200,
    borderRadius: 8,
  },
  bannerGreenTitle: { fontSize: 14, fontWeight: '600', color: C.green700, marginLeft: 4 },
  bannerGreenSub: { fontSize: 12, color: C.green600, marginTop: 4 },
  btnPrimary: {
    backgroundColor: C.blue600,
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btndark: {
    backgroundColor: '#030213',
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  btnPrimaryFlex: {
    flexDirection: 'row',
    backgroundColor: C.blue600,
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnPrimaryText: { color: C.white, fontSize: 16, fontWeight: '600', textAlign: 'center' },

  btndarkFlex: {
    flexDirection: 'row',
    backgroundColor: '#030213',
    borderRadius: 6,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  btnDisabled: { opacity: 0.5 },
  regBox: {
    padding: 16,
    backgroundColor: C.gray50,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.gray200,
  },
  regLabel: { fontSize: 14, color: C.gray600 },
  regValue: { fontSize: 18, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: '700', color: C.gray900, marginTop: 4 },
  grid2: { flexDirection: 'row', gap: 12 },
  typeBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: C.gray200,
    alignItems: 'center',
  },
  typeBtnActive: { borderColor: C.blue600, backgroundColor: C.blue50 },
  typeBtnText: { fontSize: 14, fontWeight: '500', color: C.gray600, marginTop: 8 },
  typeBtnTextActive: { color: C.blue900 },
  typeDetectedBox: { padding: 16, borderRadius: 8, borderWidth: 2, borderColor: C.blue600, backgroundColor: C.blue50 },
  typeDetectedRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  typeDetectedTitle: { fontSize: 18, fontWeight: '600', color: C.blue900 },
  typeDetectedSub: { fontSize: 14, color: C.blue700, marginTop: 2 },
  statusBtn: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: C.gray200,
    alignItems: 'center',
  },
  statusBtnGreen: { borderColor: C.green600, backgroundColor: C.green50 },
  statusBtnAmber: { borderColor: C.amber600, backgroundColor: C.amber50 },
  statusTitle: { fontSize: 14, fontWeight: '500', color: C.gray600, marginTop: 8, textAlign: 'center' },
  statusTitleGreen: { color: C.green900 },
  statusTitleAmber: { color: C.amber900 },
  statusHint: { fontSize: 12, color: C.gray500, marginTop: 4, textAlign: 'center' },
  rowGap: { flexDirection: 'row', gap: 12, marginTop: 8, width: '100%', alignItems: 'center' },
  btnOutlineFlex: {
    borderWidth: 1,
    borderColor: C.gray300,
    borderRadius: 6,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.white,
  },
  btnOutlineTextDark: { fontSize: 16, fontWeight: '500', color: C.gray900 },
  bannerOk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: C.green50,
    borderWidth: 1,
    borderColor: C.green200,
    borderRadius: 8,
  },
  bannerOkText: { fontWeight: '600', color: C.green600, fontSize: 16 },
  blockTitle: { fontWeight: '600', color: C.gray900, fontSize: 16, marginBottom: 12 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8, gap: 8 },
  detailKey: { fontSize: 14, color: C.gray600, flexShrink: 0 },
  detailVal: { fontSize: 14, fontWeight: '500', color: C.gray900, flex: 1, textAlign: 'right', flexWrap: 'wrap' },
  monoBold: { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontWeight: '700' },
  centerPy: { paddingVertical: 32, alignItems: 'center' },
  minW200: { minWidth: 200 },
});
