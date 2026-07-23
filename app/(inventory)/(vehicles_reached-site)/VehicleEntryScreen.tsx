import React, { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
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
  Alert,
  Modal
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { ensureLocationEnabled } from '@/utils/location';
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { useUserContext } from '@/context/UserContext';
import { docuploadAPI, vahanAPI, createRCDetailAPI, createVehicleHistoryAPI, vahanConsumptionTrackAPI } from '@/services/api/postAPI';
import { initDB, insertByKey, selectByKey } from '@/services/sqlitedb/db';

import { verifyVehicle, VahanVehicleInfo } from './vaahanapi';
import { detectNumberPlate, NumberPlateDetection } from './numberPlateApi';
import { AlertCircleIcon, ArrowLeftIcon, BikeIcon, CameraIcon, CheckCircleIcon, ChevronRightIcon, ClockIcon, InfoIcon, RefreshCwIcon, ShieldIcon, TruckIcon, UploadIcon, ZapIcon } from '@/components/svg';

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

type VehicleType = '2-wheeler' | '4-wheeler' | any;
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


  const [isInsuranceValid, setIsInsuranceValid] = useState(false);
  const [isFitnessValid, setIsFitnessValid] = useState(false);

  const [isRejected, setIsRejected] = useState(false);
  const [rejectedReason, setRejectedReason] = useState('');



  const [showDecisionModal, setShowDecisionModal] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalMessage, setModalMessage] = useState('');
  const [modalYesAction, setModalYesAction] = useState<(() => void) | null>(null);
  const [modalNoAction, setModalNoAction] = useState<(() => void) | null>(null);


  const [vehicleMatchStatus, setVehicleMatchStatus] = useState<
    'matched' | 'mismatched' | null
  >(null);

  const [rejectRemarks, setRejectRemarks] = useState('');
  const [rejectPhoto, setRejectPhoto] = useState<string | null>(null);
  const [rejectPhotoFileId, setRejectPhotoFileId] = useState<string | null>(null);
  const [showMismatchModal, setShowMismatchModal] = useState(false);
  const [showRejectSection, setShowRejectSection] = useState(false);
  const [mismatchConfirmed, setMismatchConfirmed] = useState<
    'yes' | 'no' | null
  >(null);
  const [showNoResultModal, setShowNoResultModal] = useState(false);
  const [showNoResultModal1, setShowNoResultModal1] = useState(false);

  const [isNoVehicleFoundFlow, setIsNoVehicleFoundFlow] =
    useState(false);

  // Popup shown after the vehicle number is confirmed (post-Vahan): mark the
  // vehicle as Known (our) / Ignore (both only logged) or continue to GRN.
  const [showMarkVehicleModal, setShowMarkVehicleModal] = useState(false);
  // One arrival-log row per entry session: re-marking (e.g. GRN → back → Ignore)
  // REPLACES the earlier row instead of logging the vehicle twice.
  const arrivalLogIdRef = React.useRef<string>('');
  const getArrivalLogId = () => {
    if (!arrivalLogIdRef.current) arrivalLogIdRef.current = `VAL-${Date.now()}`;
    return arrivalLogIdRef.current;
  };
  // Optional remark for the arrival report (e.g. "MD car").
  const [vehicleRemarks, setVehicleRemarks] = useState('');
  const [showInvalidVehicleModal, setShowInvalidVehicleModal] =
    useState(false);
  const [vahanResultStatus, setVahanResultStatus] = useState<string>('');
  const showRetryModal = (
    title: string,
    message: string,
    onYes?: () => void,
    onNo?: () => void
  ) => {
    setModalTitle(title);
    setModalMessage(message);
    setModalYesAction(() => onYes || (() => { }));
    setModalNoAction(() => onNo || (() => { }));
    setShowDecisionModal(true);
  };

  useFocusEffect(
    React.useCallback(() => {
      const onBackPress = () => {
        if (currentStep !== 'capture-plate') {
          handleScreenBack();
          return true;
        }
        // if(currentStep === ')

        return false;
      };

      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        onBackPress
      );

      return () => subscription.remove();
    }, [currentStep])
  );

  const isFutureDate = (dateStr: string) => {
    if (!dateStr) return false;

    const expiryDate = new Date(dateStr);
    const today = new Date();

    // Remove time portion
    today.setHours(0, 0, 0, 0);
    expiryDate.setHours(0, 0, 0, 0);

    // Must be strictly greater than today
    return expiryDate.getTime() > today.getTime();
  };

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
  const handlePlateCapture = async () => {
    if (!registrationNumber || registrationNumber.length < 8) {
      showToastError('Please enter a valid registration number');
      return;
    }

    // BEFORE the Vahan check: a vehicle already marked KNOWN or IGNORED goes
    // straight to the Vehicle Arrival Report (a fresh arrival is logged) — it
    // does NOT enter the GRN process again.
    try {
      await initDB();
      const plate = registrationNumber.trim().toUpperCase();
      const last = (selectByKey('select_vehicle_last_category', [plate]) as any[])?.[0];
      const lastCat = String(last?.category ?? '').toUpperCase();
      if (lastCat === 'KNOWN' || lastCat === 'IGNORED') {
        insertByKey('insert_vehicle_arrival_log', [
          `VAL-${Date.now()}`,
          plate,
          lastCat,
          new Date().toISOString(),
          plateImage ?? '',
          last?.ownername ?? '',
          last?.makermodel ?? '',
          last?.fueltype ?? '',
          last?.vehicleclass ?? '',
          '',
          '',
          user?.mailid ?? '',
          '',
        ]);
        showToastSuccess(
          `${plate} is already marked ${lastCat === 'KNOWN' ? 'Known (Our) Vehicle' : 'Ignored'} — arrival logged`
        );
        setTimeout(() => {
          router.replace('/(inventory)/(vehicles_reached-site)/VehicleArrivalReport' as any);
        }, 1200);
        return;
      }
    } catch (e) {
      console.error('Known/ignored vehicle pre-check failed:', e);
      // fall through to the normal flow
    }

    setCurrentStep('vahan-verification');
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
      setCurrentStep('review');
    } else {
      showToastSuccess('Vehicle recognized. No verification needed.');
      setCurrentStep('review');
    }
  };
  /**
   * User marked the vehicle in the confirmation popup.
   * KNOWN / IGNORED → log the arrival locally (date-time + number-plate photo)
   * for the searchable Vehicle Arrival Report, then return to the dashboard.
   * GRN → continue the normal GRN entry flow.
   */
  const handleMarkVehicle = async (category: 'KNOWN' | 'IGNORED' | 'GRN') => {
    setShowMarkVehicleModal(false);
    if (category === 'GRN') {
      // GRN vehicles are ALSO logged so the arrival report shows every vehicle in one place.
      try {
        await initDB();
        insertByKey('insert_vehicle_arrival_log', [
          getArrivalLogId(),
          registrationNumber.trim().toUpperCase(),
          'GRN',
          new Date().toISOString(),
          plateImage ?? '',
          rawVahanData?.owner_name ?? vahanInfo?.ownerName ?? '',
          rawVahanData?.maker_model ?? '',
          rawVahanData?.fuel_type ?? '',
          rawVahanData?.vehicle_category ?? '',
          driverName,
          driverPhone,
          user?.mailid ?? '',
          vehicleRemarks,
        ]);
      } catch (e) {
        console.error('Failed to log GRN vehicle arrival:', e);
      }
      setVehicleStatus('grn');
      setCurrentStep('review');
      return;
    }
    try {
      await initDB();
      insertByKey('insert_vehicle_arrival_log', [
        getArrivalLogId(),
        registrationNumber.trim().toUpperCase(),
        category,
        new Date().toISOString(),
        plateImage ?? '',
        rawVahanData?.owner_name ?? vahanInfo?.ownerName ?? '',
        rawVahanData?.maker_model ?? '',
        rawVahanData?.fuel_type ?? '',
        rawVahanData?.vehicle_category ?? '',
        driverName,
        driverPhone,
        user?.mailid ?? '',
        vehicleRemarks,
      ]);
      showToastSuccess(
        `Arrival logged as ${category === 'KNOWN' ? 'Known (Our) Vehicle' : 'Ignored Vehicle'}`
      );
    } catch (e) {
      console.error('Failed to log vehicle arrival:', e);
      showToastError('Could not save the arrival log. Please try again.');
      return;
    }
    setTimeout(() => {
      router.replace(
        '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
      );
    }, 1200);
  };

  const handleVahanVerification = async () => {
    console.log('[VehicleEntry] START handleVahanVerification');
    console.log('START VERIFICATION CLICKED');
    console.log('Current RC:', registrationNumber);
    const regNo = registrationNumber.trim().toUpperCase();

    if (!isValidIndianVehicleNumber(regNo)) {
      setShowInvalidVehicleModal(true);
      return;
    }
    if (!registrationNumber) {
      console.log('[VehicleEntry] No registration number');
      showToastError('Registration number is required');
      return;
    }
    console.log('isVerifying:', isVerifying);

    const normalizedRc = registrationNumber
      .replace(/\s+/g, '')
      .toUpperCase();

    const rcPattern =
      /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/;

    if (!rcPattern.test(normalizedRc)) {
      showRetryModal(
        'Invalid Registration Number',
        'The registration number format is invalid. Do you want to check again?',
        () => {
          setCurrentStep('capture-plate');

          setRegistrationNumber('');
          setPlateImage(null);
          setDetectionData(null);

          setVahanInfo(null);
          setRawVahanData(null);
        },
        () => {
          router.replace(
            '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
          );
        }
      );

      return;
    }
    setIsVerifying(true);


    try {
      const trackPayload = {
        userid: user?.mailid || '',
        vchno: registrationNumber.toUpperCase(),
        projectmastid: 1769134301408,
        docid: 'Mobile App',
      };

      console.log(
        '[VehicleEntry] Calling Vahan API and Consumption Track simultaneously...'
      );

      console.log(
        '[VehicleEntry] Registration Number:',
        registrationNumber
      );

      const [vahanResult, trackResult] = await Promise.all([
        vahanAPI(registrationNumber),
        vahanConsumptionTrackAPI(trackPayload),
      ]);

      console.log('Vahan API completed');
      console.log('Response:', vahanResult?.data);

      const data = vahanResult.data;
      setRawVahanData(data);

      console.log("DDDDDDDDDDDDDDD", data);
      const vehicleTypeFromVahan = getVehicleTypeFromVahan(
        data.vehicle_category
      );

      setVehicleType(vehicleTypeFromVahan);
      const noVehicleFound =
        !data ||
        !data.rc_number ||
        (
          !data.owner_name &&
          !data.registration_date &&
          !data.vehicle_category &&
          !data.vehicle_category_description &&
          !data.maker_model &&
          !data.rc_status
        );
      if (noVehicleFound) {
        setShowNoResultModal(true);
        showRetryModal(
          'No Result Found',
          `No vehicle details found for ${registrationNumber}. Do you want to check again?`,
          () => {
            // YES
            setCurrentStep('capture-plate');

            setVahanInfo(null);
            setRawVahanData(null);

            setRegistrationNumber('');
            setPlateImage(null);
            setDetectionData(null);

            setVehicleMatchStatus(null);
            setMismatchConfirmed(null);

            setIsRejected(false);
            setRejectedReason('');

            setRejectRemarks('');
            setRejectPhoto(null);
            setRejectPhotoFileId(null);

            setIsInsuranceValid(false);
            setIsFitnessValid(false);
          },
          () => {
            // NO -> Show another confirmation
            showRetryModal(
              'Continue Without Verification',
              'Do you want to continue without Vahan verification?',
              () => {
                // YES
                setVahanResultStatus('yes');
                setCurrentStep('classify-vehicle');
              },
              () => {
                // NO
                router.replace(
                  '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
                );
              }
            );
          }
        );

        return;
      }

      console.log('Entered Registration:', registrationNumber);

      const normalizeRc = (rc: string) =>
        rc.replace(/[^A-Z0-9]/gi, '').toUpperCase();

      const enteredRc = normalizeRc(registrationNumber);
      console.log('Normalized Entered RC:', enteredRc);
      const apiRc = normalizeRc(data.rc_number || '');
      console.log('Normalized API RC:', apiRc);

      // console.log('Entered RC:', enteredRc);
      // console.log('API RC:', apiRc);

      console.log('Entered RC:', JSON.stringify(enteredRc));
      console.log('API RC:', JSON.stringify(apiRc));

      console.log("Raw Vahan Data", rawVahanData)

      console.log('Entered Length:', enteredRc.length);
      console.log('API Length:', apiRc.length);
      console.log('enteredRc === apiRc ?', enteredRc === apiRc);
      console.log('BEFORE RC CHECK');
      console.log({ enteredRc, apiRc });
      if (enteredRc !== apiRc) {

        showRetryModal(
          'Vehicle Mismatch',
          `Entered RC (${enteredRc}) does not match API RC (${apiRc}). Do you want to check again?`,
          () => {
            setCurrentStep('capture-plate');
          },
          () => {
            router.replace(
              '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
            );
          }
        );

        return;
      }
      const mappedInfo: VahanVehicleInfo = {
        registrationNumber:
          data.rc_number || registrationNumber,
        registrationDate:
          data.registration_date || '',
        ownerName:
          data?.owner_name || '',
        vehicleClass:
          data?.vehicle_category || '',
        vehicleClassDescription:
          data?.vehicle_category_description || '',
        fuelType:
          data?.fuel_type || '',
        makerModel:
          data?.maker_model || '',
        makerDescription:
          data?.maker_description || '',
        bodyType:
          data?.body_type || '',
        color:
          data?.color || '',
        numberOfCylinders:
          Number(data?.no_cylinders || 0),
        cubicCapacity:
          data?.cubic_capacity || '',
        seatCapacity:
          Number(data?.seat_capacity || 0),
        standingCapacity:
          Number(data?.standing_capacity || 0),
        wheelbase:
          data?.wheelbase || '',
        unladenWeight:
          data?.unladen_weight || '',
        grossVehicleWeight:
          data?.vehicle_gross_weight || '',
        rcStatus:
          data?.rc_status === 'ACTIVE'
            ? 'Active'
            : data?.rc_status === 'SUSPENDED'
              ? 'Suspended'
              : 'Inactive',
        registeredAt:
          data?.registered_at || '',
        fitnessUpto:
          data?.fit_up_to ||
          data?.fitness_upto ||
          '',
        insuranceUpto:
          data?.insurance_upto || '',
        puccNumber:
          data?.pucc_number || '',
        puccUpto:
          data?.pucc_upto || '',
        taxUpto:
          data?.tax_upto || '',
        taxMode: '',
        financed:
          !!data?.financed,
        blacklistStatus: false,
        status: 'verified',
      };
      setVahanInfo(mappedInfo);
      // const insuranceValid = isFutureDate(data.insurance_upto);
      const insuranceDate = new Date(
        data.insurance_upto + 'T23:59:59'
      );


      const today = new Date();

      const insuranceValid = insuranceDate >= today;

      setIsInsuranceValid(insuranceValid);
      if (!insuranceValid) {
        showToastError('Vehicle insurance has expired');

        setTimeout(() => {
          router.replace(
            '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
          );
        }, 1500);

        return;
      }
      const fitnessValid = isFutureDate(
        data.fit_up_to || data.fitness_upto
      );
      setIsInsuranceValid(insuranceValid);
      setIsFitnessValid(fitnessValid);
      if (!insuranceValid || !fitnessValid) {
        const reason =
          !insuranceValid && !fitnessValid
            ? 'Insurance and Fitness expired'
            : !insuranceValid
              ? 'Insurance expired'
              : 'Fitness expired';
        setIsRejected(true);
        setRejectedReason(reason);
        showRetryModal(
          'Verification Failed',
          'Vehicle verification failed. Do you want to check again?',
          () => setCurrentStep('capture-plate'),
          () =>
            router.replace(
              '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
            )
        );
        return;
      }
      showToastSuccess(
        'Vahan verification completed successfully'
      );

    } catch (error) {
      console.error(
        '[VehicleEntry] Vahan verification error:',
        error
      );
      console.log('ERROR OCCURRED');
      console.log(JSON.stringify(error, null, 2));
      showRetryModal(
        'Verification Failed',
        'Vehicle verification failed. Do you want to check again?',
        () => setCurrentStep('capture-plate'),
        () =>
          router.replace(
            '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
          )
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const getVehicleTypeFromVahan = (category?: string) => {
    const cat = category?.toUpperCase() || '';

    if (
      cat.includes('2WN') ||
      cat.includes('2W') ||
      cat.includes('M-CYCLE') ||
      cat.includes('SCOOTER')
    ) {
      return '2-wheeler';
    }

    return '4-wheeler';
  };

  const resolvedVehicleType =
    rawVahanData?.vehicle_category
      ? getVehicleTypeFromVahan(rawVahanData.vehicle_category)
      : vehicleType;

  console.log('Before handleComplete', {
    registrationNumber,
    currentStep,
    vehicleStatus,
    vahanResultStatus,
  });
  const handleComplete = async () => {
    console.log('🔥 HANDLE COMPLETE CALLED');
    console.log('[VehicleEntry] START handleComplete');

    if (!driverName || !driverPhone) {
      showToastError('Please fill all required fields');
      return;
    }

    setIsSubmitting(true);

    let currentRcSuccess = rcSuccessState;
    let currentHistorySuccess = historySuccessState;
    console.log('vahanResultStatus:', vahanResultStatus);
    console.log('vehicleMatchStatus:', vehicleMatchStatus);

    console.log('Vehicle Type:<<<<<<<<<<<<>>>>>>>>>>>', vehicleType);
    console.log('Vehicle Status:<<<<<<<<<>>>>>>>>>>>>>>>>>>', vehicleStatus);

    console.log('Selected vehicleType:', vehicleType);
    console.log(
      'Vahan vehicleType:',
      getVehicleTypeFromVahan(rawVahanData?.vehicle_category)
    );

    const finalVehicleType =
      rawVahanData?.vehicle_category
        ? getVehicleTypeFromVahan(rawVahanData.vehicle_category)
        : vehicleType;

    console.log('registrationNumber:', registrationNumber);
    console.log('rawVahanData rc_number:', rawVahanData?.rc_number);

    try {
      // Always create history payload
      const historyPayload = {
        unique_id: Date.now().toString(),
        number_plate: registrationNumber.toUpperCase(),
        auth: '0',
        is_entry: 1,

        vehicle_type: finalVehicleType === '2-wheeler' ? 1 : 0,
        vtype: finalVehicleType === '2-wheeler' ? 1 : 0,
        // vtype: vehicleType === '2-wheeler' ? 1 : 0,

        plate_img_uri: '',
        objectid: plateFileId || '',



        // New field for No Result Found flow
        vehicle_status: vahanResultStatus || '',

        vhcls_status:
          vehicleStatus === 'grn'
            ? 'GRN'
            : 'NON-GRN',
        vehicle_match_status: vehicleMatchStatus || '',
        mismatch_confirmed: mismatchConfirmed || '',
        is_rejected: isRejected ? 1 : 0,
        rejection_reason: rejectedReason || '',
        rejection_remarks: rejectRemarks || '',
        rejection_photo_fileid: rejectPhotoFileId || '',
      };
      console.log(
        'History Payload``````````````````',
        JSON.stringify(historyPayload, null, 2)
      );
      console.log('History Payload:', historyPayload);

      const apiTasks = [];

      // RC API only when Vahan data exists
      if (rawVahanData && !currentRcSuccess) {
        const rcPayload = {
          rc_number: rawVahanData?.rc_number,
          fit_up_to: formatDateToDMY(
            rawVahanData?.fitness_upto || rawVahanData?.fit_up_to
          ),
          registration_date: formatDateToDMY(
            rawVahanData?.registration_date
          ),
          owner_name: rawVahanData?.owner_name,
          permanent_address: rawVahanData?.permanent_address,
          vehicle_category: rawVahanData?.vehicle_category,
          vehicle_chasi_number: rawVahanData?.chassis_number,
          vehicle_engine_number: rawVahanData?.engine_number,
          maker_description: rawVahanData?.maker_description,
          maker_model: rawVahanData?.maker_model,
          fuel_type: rawVahanData?.fuel_type,
          color: rawVahanData?.color,
          insurance_company: rawVahanData?.insurance_company,
          financer: rawVahanData?.financer,
          financed: rawVahanData?.financed,
          insurance_upto: formatDateToDMY(
            rawVahanData?.insurance_upto
          ),
          vehicle_gross_weight: rawVahanData?.gross_vehicle_weight,
          rc_status: rawVahanData?.rc_status,
        };

        apiTasks.push(
          (async () => {
            try {
              const res = await createRCDetailAPI(rcPayload);

              if (res && !res.error) {
                setRcSuccessState(true);
                currentRcSuccess = true;
              }
            } catch (e) {
              console.error('RC Detail Error:', e);
            }
          })()
        );
      } else {
        // No Vahan data = RC considered skipped/success
        currentRcSuccess = true;
      }

      // Vehicle History API ALWAYS
      if (!currentHistorySuccess) {
        apiTasks.push(
          (async () => {
            try {
              console.log('Vehicle Type Debug', {
                resolvedVehicleType,
                vehicleType,
                vehicle_category: rawVahanData?.vehicle_category,
                vtype: historyPayload.vtype,
              });
              const res = await createVehicleHistoryAPI(historyPayload);

              if (res && !res.error) {
                setHistorySuccessState(true);
                currentHistorySuccess = true;
              }
            } catch (e) {
              console.error('Vehicle History Error:', e);
            }
          })()
        );
      }

      await Promise.all(apiTasks);

      if (currentRcSuccess && currentHistorySuccess) {
        const visitCount = existingVehicle
          ? existingVehicle.visitCount + 1
          : 1;



        const vehicleRecord: StoredVehicleRecord = {
          registrationNumber: registrationNumber.toUpperCase(),

          // vehicleType: finalVehicleType,
          vehicleType: finalVehicleType === '2-wheeler' ? 1 : 0,

          vehicleStatus:
            vehicleStatus ||
            existingVehicle?.vehicleStatus ||
            'non-grn',

          visitCount,
          lastVisit: new Date().toISOString(),
          vahanInfo: vahanInfo || existingVehicle?.vahanInfo,
        };

        await saveVehicleToDatabase(vehicleRecord);

        showToastSuccess('Vehicle Entry Created Successfully');

        setTimeout(() => {
          router.push({
            pathname:
              '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard',
          });
        }, 3000);
      } else {
        showToastError(
          'Some updates failed. Please try again or check your connection.'
        );
      }
    } catch (error) {
      console.error('[VehicleEntry] GLOBAL CRASH:', error);
      showToastError('An error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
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

      {/* <View style={styles.fieldGap}>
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
      </View> */}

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
          maxLength={13}
          onChangeText={(t: string) =>
            setRegistrationNumber(
              t.toUpperCase().replace(/[^A-Z0-9]/g, '')
            )
          }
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
              {/* <Text style={styles.cardBodyAmber}>Type: {existingVehicle.vehicleType}</Text> */}
              {/* <Text style={styles.cardBodyAmber}>Status: {existingVehicle.vehicleStatus}</Text> */}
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
        <TouchableOpacity style={[styles.btnOutlineFlex, { width: '48%' }]} onPress={() => setCurrentStep('vahan-verification')}>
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

  const captureLocationForCamera = async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();

      if (status !== 'granted') {
        const { status: requestStatus } =
          await Location.requestForegroundPermissionsAsync();
        if (requestStatus !== 'granted') {
          console.warn('Location permission denied');
          return null;
        }
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  const handleRejectPhoto = async (
    source: 'camera' | 'gallery'
  ) => {
    try {
      if (source === 'camera') {
        const networkState = await NetInfo.fetch();
        const isOnline = networkState.isConnected ?? false;

        if (isOnline) {
          const cameraLocation = await captureLocationForCamera();
          if (!cameraLocation) {
            const locationEnabled = await ensureLocationEnabled();
            if (!locationEnabled) return;
            showToastError('Could not get your location. Please enable location and try again.');
            return;
          }
        }

        const permission =
          await ImagePicker.requestCameraPermissionsAsync();

        if (!permission.granted) {
          showToastError('Camera permission is required');
          return;
        }
      }

      if (source === 'gallery') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          showToastError('Gallery permission is required');
          return;
        }
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          })
          : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.8,
          });

      if (result.canceled || !result.assets?.[0]?.uri) {
        return;
      }

      const imageUri = result.assets[0].uri;

      setRejectPhoto(imageUri);

      const fileName = `vehicle_reject_${Date.now()}.jpg`;

      const uploadResult = await docuploadAPI(
        imageUri,
        fileName,
        user?.mailid || '',
        'vehicle_rejection_photo'
      );

      console.log(
        '[VehicleEntry] Rejection Photo Upload:',
        uploadResult
      );

      if (uploadResult?.fileId) {
        setRejectPhotoFileId(uploadResult.fileId);

        showToastSuccess(
          'Rejection photo uploaded successfully'
        );
      } else {
        showToastError('Photo upload failed');
      }
    } catch (error) {
      console.error(
        '[VehicleEntry] Rejection photo upload error:',
        error
      );

      showToastError('Failed to upload photo');
    }
  };

  const handleSubmitRejection = async () => {
    try {
      setIsSubmitting(true);
      // const isTwoWheeler =
      //   getVehicleTypeFromVahan(
      //     rawVahanData?.vehicle_category
      //   ) === '2-wheeler';
      const finalVehicleType =
        resolvedVehicleType === '2-wheeler' ? 1 : 0;

      const historyPayload = {
        unique_id: Date.now().toString(),
        number_plate: registrationNumber.toUpperCase(),
        auth: '0',
        is_entry: 1,

        vehicle_type: finalVehicleType,
        vtype: finalVehicleType,

        plate_img_uri: '',
        objectid: plateFileId || '',

        vehicle_status: vahanResultStatus || '',

        vhcls_status:
          vehicleStatus === 'grn'
            ? 'GRN'
            : 'NON-GRN',

        vehicle_match_status: vehicleMatchStatus || '',
        mismatch_confirmed: mismatchConfirmed || '',
        is_rejected: isRejected ? 1 : 0,
        rejection_reason: rejectedReason || '',
        rejection_remarks: rejectRemarks || '',
        rejection_photo_fileid: rejectPhotoFileId || '',
      };


      console.log(
        '[VehicleEntry] Rejection Payload:',
        JSON.stringify(historyPayload, null, 2)
      );



      const response = await createVehicleHistoryAPI(historyPayload);
      console.log(
        'History Payload11111111111111111111:',
        JSON.stringify(historyPayload, null, 2)
      );

      console.log(response, 'Rejection API Response');

      if (response && !response.error) {
        showToastSuccess('Vehicle rejected successfully');

        router.replace(
          '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
        );
      } else {
        showToastError(
          response?.message || 'Failed to submit rejection'
        );
      }
    } catch (error) {
      console.error(
        '[VehicleEntry] Rejection API Error:',
        error
      );

      showToastError('Failed to submit rejection');
    } finally {
      setIsSubmitting(false);
    }
  };
  const isValidIndianVehicleNumber = (regNo: string) => {
    const cleaned = regNo.replace(/\s+/g, '').toUpperCase();

    return /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/.test(cleaned);
  };

console.log(isNoVehicleFoundFlow, 'isNoVehicleFoundFlow')

 const handleScreenBack = () => {
  switch (currentStep) {
    case 'review':
      setCurrentStep(
        !isNoVehicleFoundFlow
          ? 'classify-vehicle'
          : 'vahan-verification'
      );
      return;

    case 'classify-vehicle':
      setCurrentStep(
        isNoVehicleFoundFlow
          ? 'capture-plate'
          : 'vahan-verification'
      );
      return;

    case 'vahan-verification':
      setCurrentStep('capture-plate');

      setRawVahanData(null);
      setVahanInfo(null);

      setVehicleType(null);
      setVehicleStatus(null);

      setVehicleMatchStatus(null);
      setMismatchConfirmed(null);

      setIsInsuranceValid(false);
      setIsFitnessValid(false);

      return;

    default:
      router.back();
      return;
  }
};

  const resetVahanVerification = () => {
    setVahanInfo(null);
    setRawVahanData(null);

    setVehicleMatchStatus(null);
    setMismatchConfirmed(null);

    setIsInsuranceValid(false);
    setIsFitnessValid(false);

    setIsRejected(false);
    setRejectedReason('');

    setRejectRemarks('');
    setRejectPhoto(null);
    setRejectPhotoFileId(null);
  };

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
          {isRejected && (
            <View
              style={{
                padding: 16,
                borderRadius: 8,
                backgroundColor: '#FEF2F2',
                borderWidth: 1,
                borderColor: '#FCA5A5',
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: '#DC2626',
                  fontSize: 18,
                  fontWeight: '700',
                }}
              >
                VEHICLE REJECTED
              </Text>

              <Text
                style={{
                  color: '#991B1B',
                  marginTop: 6,
                }}
              >
                Reason: {rejectedReason}
              </Text>

              <Text
                style={{
                  color: '#991B1B',
                  marginTop: 6,
                }}
              >
                Redirecting to Vehicle Management...
              </Text>
            </View>
          )}
          <View style={[styles.card, styles.cardWhite]}>
            <Text style={styles.blockTitle}>Vehicle Details</Text>

            <DetailRow label="RC Number" value={rawVahanData?.rc_number || '-'} />
            <DetailRow label="Owner Name" value={rawVahanData?.owner_name || '-'} />
            {/* <DetailRow label="Father Name" value={rawVahanData?.father_name || '-'} /> */}

            {/* <DetailRow label="Registration Date" value={rawVahanData?.registration_date || '-'} /> */}
            {/* <DetailRow label="Manufacturing Date" value={rawVahanData?.manufacturing_date || '-'} /> */}

            <DetailRow label="Vehicle Category" value={rawVahanData?.vehicle_category || '-'} />
            <DetailRow
              label="Vehicle Class"
              value={rawVahanData?.vehicle_category_description || '-'}
            />
            <DetailRow label="Model" value={rawVahanData?.maker_model || '-'} />
            <DetailRow label="RC Status" value={rawVahanData?.rc_status || '-'} />
            <DetailRow
              label="Insurance Upto"
              value={`${rawVahanData?.insurance_upto || '-'} ${isInsuranceValid ? '(Valid)' : '(Invalid)'
                }`}
            />

            <DetailRow
              label="Fitness Upto"
              value={`${rawVahanData?.fit_up_to || '-'} ${isFitnessValid ? '(Valid)' : '(Invalid)'
                }`}
            />
          </View>

          <View style={[styles.card, styles.cardWhite]}>
            <Text style={styles.blockTitle}>Vehicle Type and Brand</Text>
            <View
              style={{
                flexDirection: 'row',
                gap: 12,
                marginTop: 12,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor:
                      vehicleMatchStatus === 'matched'
                        ? '#16A34A'
                        : '#E5E7EB',
                  },
                ]}
                onPress={() => {
                  setVehicleMatchStatus('matched');

                  // Hide rejection section
                  setShowRejectSection(false);

                  // Clear rejection data
                  setMismatchConfirmed(null);
                  setRejectRemarks('');
                  setRejectPhoto(null);
                  setRejectPhotoFileId(null);
                }}
              >
                <Text
                  style={{
                    color:
                      vehicleMatchStatus === 'matched'
                        ? '#fff'
                        : '#111827',
                    fontWeight: '600',
                  }}
                >
                  Matched
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor:
                      vehicleMatchStatus === 'mismatched'
                        ? '#DC2626'
                        : '#E5E7EB',
                  },
                ]}
                onPress={() => {
                  setVehicleMatchStatus('mismatched');
                  setMismatchConfirmed(null);
                }}
              >
                <Text
                  style={{
                    color:
                      vehicleMatchStatus === 'mismatched'
                        ? '#fff'
                        : '#111827',
                    fontWeight: '600',
                  }}
                >
                  Mismatched
                </Text>
              </TouchableOpacity>
            </View>
            {vehicleMatchStatus === 'mismatched' && (
              <View style={{ marginTop: 16 }}>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: '600',
                    marginBottom: 12,
                  }}
                >
                  Do you want to check again?
                </Text>

                <View
                  style={{
                    flexDirection: 'row',
                    gap: 12,
                  }}
                >
                  <TouchableOpacity
                    style={[
                      styles.btnPrimaryFlex,
                      {
                        flex: 1,
                        backgroundColor:
                          mismatchConfirmed === 'yes'
                            ? '#16A34A'
                            : '#E5E7EB',
                      },
                    ]}
                    onPress={() => {
                      setCurrentStep('capture-plate');

                      // Clear previous verification data
                      setVahanInfo(null);
                      setRawVahanData(null);

                      // Reset verification flags
                      setIsInsuranceValid(false);
                      setIsFitnessValid(false);

                      // Reset vehicle match flow
                      setVehicleMatchStatus(null);
                      setMismatchConfirmed(null);

                      // Reset rejection data
                      setIsRejected(false);
                      setRejectedReason('');
                      setRejectRemarks('');
                      setRejectPhoto(null);
                      setRejectPhotoFileId(null);
                    }}
                  >
                    <Text
                      style={{
                        color:
                          mismatchConfirmed === 'yes'
                            ? '#fff'
                            : '#111827',
                      }}
                    >
                      Yes
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.btnPrimaryFlex,
                      {
                        flex: 1,
                        backgroundColor:
                          mismatchConfirmed === 'no'
                            ? '#DC2626'
                            : '#E5E7EB',
                      },
                    ]}
                    onPress={() => setMismatchConfirmed('no')}
                  >
                    <Text
                      style={{
                        color:
                          mismatchConfirmed === 'no'
                            ? '#fff'
                            : '#111827',
                      }}
                    >
                      No
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
            {vehicleMatchStatus === 'mismatched' &&
              mismatchConfirmed === 'no' && (
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: '#FEF2F2',
                      borderColor: '#FCA5A5',
                      borderWidth: 1,
                      marginTop: 16,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: '700',
                      color: '#DC2626',
                      marginBottom: 12,
                    }}
                  >
                    Vehicle Rejected
                  </Text>

                  <Text
                    style={{
                      color: '#991B1B',
                      marginBottom: 8,
                    }}
                  >
                    Remarks *
                  </Text>

                  <TextInput
                    placeholder="Enter rejection remarks"
                    value={rejectRemarks}
                    onChangeText={setRejectRemarks}
                    multiline
                    style={{
                      borderWidth: 1,
                      borderColor: '#D1D5DB',
                      borderRadius: 8,
                      minHeight: 100,
                      padding: 12,
                      textAlignVertical: 'top',
                      backgroundColor: '#fff',
                    }}
                  />

                  <View
                    style={{
                      flexDirection: 'row',
                      gap: 12,
                      marginTop: 16,
                    }}
                  >
                    <TouchableOpacity
                      style={{
                        flex: 1,
                        borderWidth: 1.5,
                        borderStyle: 'dashed',
                        borderColor: C.gray300,
                        borderRadius: 12,
                        paddingVertical: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#FAFAFA',
                        minHeight: 100,
                      }}
                      onPress={() => handleRejectPhoto('camera')}
                    >
                      <CameraIcon
                        color={C.gray600}
                        width={24}
                        height={24}
                      />

                      <Text
                        style={{
                          marginTop: 8,
                          fontSize: 14,
                          fontWeight: '600',
                          color: C.gray600,
                          textAlign: 'center',
                        }}
                      >
                        Capture Photo
                      </Text>

                      <Text
                        style={{
                          marginTop: 4,
                          fontSize: 12,
                          color: C.gray500,
                          textAlign: 'center',
                        }}
                      >
                        Open Camera
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={{
                        flex: 1,
                        borderWidth: 1.5,
                        borderStyle: 'dashed',
                        borderColor: C.gray300,
                        borderRadius: 12,
                        paddingVertical: 20,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#FAFAFA',
                        minHeight: 100,
                      }}
                      onPress={() => handleRejectPhoto('gallery')}
                    >
                      <UploadIcon
                        color={C.gray600}
                        width={24}
                        height={24}
                      />

                      <Text
                        style={{
                          marginTop: 8,
                          fontSize: 14,
                          fontWeight: '600',
                          color: C.gray600,
                          textAlign: 'center',
                        }}
                      >
                        Upload Photo
                      </Text>

                      <Text
                        style={{
                          marginTop: 4,
                          fontSize: 12,
                          color: C.gray500,
                          textAlign: 'center',
                        }}
                      >
                        Choose from Gallery
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {rejectPhoto && (
                    <View style={{ marginTop: 12 }}>
                      <Image
                        source={{ uri: rejectPhoto }}
                        style={{
                          width: '100%',
                          height: 180,
                          borderRadius: 8,
                        }}
                        resizeMode="cover"
                      />

                      <TouchableOpacity
                        onPress={() => {
                          setRejectPhoto(null);
                          setRejectPhotoFileId(null);
                        }}
                        style={{
                          marginTop: 8,
                          alignSelf: 'flex-end',
                        }}
                      >
                        <Text
                          style={{
                            color: '#DC2626',
                            fontWeight: '600',
                          }}
                        >
                          Remove Photo
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <TouchableOpacity
                    style={[
                      styles.btnPrimary,
                      {
                        marginTop: 16,
                        backgroundColor: '#DC2626',
                      },
                    ]}
                    disabled={!rejectRemarks || !rejectPhotoFileId}
                    onPress={handleSubmitRejection}
                  >
                    <Text style={styles.btnPrimaryText}>
                      Submit Rejection
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
          </View>
          {vehicleMatchStatus === 'matched' &&
            !isRejected &&
            isInsuranceValid &&
            isFitnessValid && (
              <TouchableOpacity
                style={styles.btndark}
                // onPress={() => setShowMarkVehicleModal(true)}
                onPress={() => void handleMarkVehicle('GRN')}
              >
                <View style={styles.rowCenter}>
                  <Text style={styles.btnPrimaryText}>
                    Continue
                  </Text>
                  <ChevronRightIcon color={C.white} width={20} height={20} />
                </View>
              </TouchableOpacity>
            )}
        </View>
      ) : (
        <View style={styles.centerPy}>
          <TouchableOpacity
            style={[
              styles.btndark,
              styles.minW200,
            ]}
            onPress={handleVahanVerification}

          >
            {isVerifying ? (
              <View style={styles.rowCenter}>
                <ActivityIndicator color={C.white} />
                <Text style={styles.btnPrimaryText}>
                  Verifying...
                </Text>
              </View>
            ) : (
              <View style={styles.rowCenter}>
                <ShieldIcon
                  color={C.white}
                  width={20}
                  height={20}
                />
                <Text style={styles.btnPrimaryText}>
                  Start Verification
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}


      <TouchableOpacity
        style={[styles.btnOutlineFlex, styles.flex1, isVerifying && styles.btnDisabled]}
        // onPress={() => {
        //   if (currentStep === 'review') {
        //     setCurrentStep('vahan-verification');
        //     return;
        //   }

        //   if (currentStep === 'vahan-verification') {
        //     setCurrentStep('capture-plate');

        //     // Clear previous verification data
        //     setRawVahanData(null);
        //     setVahanInfo(null);

        //     setVehicleType(null);
        //     setVehicleStatus(null);

        //     setVehicleMatchStatus(null);
        //     setMismatchConfirmed(null);

        //     setIsInsuranceValid(false);
        //     setIsFitnessValid(false);

        //     return;
        //   }

        //   if (currentStep === 'classify-vehicle') {
        //     setCurrentStep('capture-plate');
        //     return;
        //   }

        //   router.back();
        // }}
        onPress={() => {
          if (currentStep === 'vahan-verification' && vahanInfo) {
            resetVahanVerification();
          } else {
            setCurrentStep('capture-plate');
          }
        }}
        disabled={isVerifying}
      >
        <Text style={styles.btnOutlineTextDark}>Back</Text>
      </TouchableOpacity>



    </View>
  );
  const hasVahanData =
    rawVahanData?.owner_name &&
    rawVahanData?.registration_date &&
    rawVahanData?.vehicle_category;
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

      {/* <View style={[styles.card, styles.cardWhite]}>
        <Text style={styles.blockTitle}>Vehicle Information</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailKey}>Registration Number:</Text>
          <Text style={[styles.detailVal, styles.monoBold]}>{registrationNumber}</Text>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.detailKey}>Visit Count:</Text>
          <Text style={styles.detailVal}>#{existingVehicle ? existingVehicle.visitCount + 1 : 1}</Text>
        </View>
        {rawVahanData && (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Owner Name:</Text>
              <Text style={styles.detailVal}>
                {rawVahanData?.owner_name || '-'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Vehicle Category:</Text>
              <Text style={styles.detailVal}>
                {rawVahanData?.vehicle_category || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Vehicle Class:</Text>
              <Text style={styles.detailVal}>
                {rawVahanData?.vehicle_category_description || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Maker:</Text>
              <Text style={styles.detailVal}>
                {rawVahanData?.maker_description || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Model:</Text>
              <Text style={styles.detailVal}>
                {rawVahanData?.maker_model || '-'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Insurance Upto:</Text>
              <Text
                style={[
                  styles.detailVal,
                  {
                    color: isInsuranceValid
                      ? C.green600
                      : C.red600,
                  },
                ]}
              >
                {rawVahanData?.insurance_upto || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>Fitness Upto:</Text>
              <Text
                style={[
                  styles.detailVal,
                  {
                    color: isFitnessValid
                      ? C.green600
                      : C.red600,
                  },
                ]}
              >
                {rawVahanData?.fit_up_to ||
                  rawVahanData?.fitness_upto ||
                  '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailKey}>RC Status:</Text>
              <Text style={styles.detailVal}>
                {rawVahanData?.rc_status || '-'}
              </Text>
            </View>
          </>
        )}
      </View> */}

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

      {hasVahanData && (
        <View style={styles.fieldGap}>
          <Text style={styles.label}>Vehicle Status *</Text>

          <View style={styles.grid2}>
            <TouchableOpacity
              style={[
                styles.statusBtn,
                vehicleStatus === 'non-grn' && styles.statusBtnGreen,
              ]}
              onPress={() => setVehicleStatus('non-grn')}
            >
              <Text>NON-GRN</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.statusBtn,
                vehicleStatus === 'grn' && styles.statusBtnAmber,
              ]}
              onPress={() => setVehicleStatus('grn')}
            >
              <Text>GRN</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.rowGap}>
        <TouchableOpacity
          style={[styles.btnOutlineFlex, styles.flex1]}
          // onPress={() => setCurrentStep('classify-vehicle')}
          onPress={() => setCurrentStep(requiresVahan ? 'classify-vehicle' : 'vahan-verification')}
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
          // disabled={!driverName || !driverPhone || driverPhone.length !== 10 || isSubmitting}
          disabled={
            !driverName ||
            !driverPhone ||
            driverPhone.length !== 10 ||
            !vehicleStatus ||
            isSubmitting
          }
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
            <TouchableOpacity onPress={handleScreenBack} style={styles.backHit}>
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
      {/* Vehicle-number confirmed → mark the vehicle (Known / Ignore / GRN) */}
      <Modal
        visible={showMarkVehicleModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowMarkVehicleModal(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.5)',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              padding: 20,
            }}
          >
            <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 6 }}>
              Vehicle Confirmed
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#1d4ed8', marginBottom: 8 }}>
              {registrationNumber.trim().toUpperCase()}
            </Text>
            <Text style={{ color: '#6B7280', marginBottom: 12 }}>
              How do you want to mark this vehicle?
            </Text>

            <TextInput
              value={vehicleRemarks}
              onChangeText={setVehicleRemarks}
              placeholder="Remarks (optional) — e.g. MD car"
              placeholderTextColor="#9CA3AF"
              style={{
                borderWidth: 1,
                borderColor: '#D1D5DB',
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                fontSize: 14,
                color: '#111827',
                marginBottom: 14,
              }}
            />

            <TouchableOpacity
              style={{
                backgroundColor: '#16A34A',
                borderRadius: 10,
                paddingVertical: 13,
                alignItems: 'center',
                marginBottom: 10,
              }}
              onPress={() => void handleMarkVehicle('KNOWN')}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>Known (Our) Vehicle</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 2 }}>
                Log arrival only — shown in Vehicle Arrival Report
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: '#6B7280',
                borderRadius: 10,
                paddingVertical: 13,
                alignItems: 'center',
                marginBottom: 10,
              }}
              onPress={() => void handleMarkVehicle('IGNORED')}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>Ignore Vehicle</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 2 }}>
                Not relevant — log arrival only
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: '#003366',
                borderRadius: 10,
                paddingVertical: 13,
                alignItems: 'center',
                marginBottom: 12,
              }}
              onPress={() => void handleMarkVehicle('GRN')}
            >
              <Text style={{ color: '#fff', fontWeight: '700' }}>Vehicle for GRN Process</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, marginTop: 2 }}>
                Material delivery — continue GRN entry
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{ alignItems: 'center', paddingVertical: 8 }}
              onPress={() => setShowMarkVehicleModal(false)}
            >
              <Text style={{ color: '#DC2626', fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showInvalidVehicleModal}
        transparent
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            backgroundColor: 'rgba(0,0,0,0.5)',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              padding: 20,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                marginBottom: 8,
              }}
            >
              Invalid Vehicle Number
            </Text>

            <Text
              style={{
                color: '#6B7280',
                marginBottom: 20,
              }}
            >
              The entered vehicle number is invalid.
              Please enter a valid Indian vehicle registration number.
              Do you wish to continue?
            </Text>

            <View
              style={{
                flexDirection: 'row',
                gap: 12,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor: '#16A34A',
                  },
                ]}
                onPress={() => {
                  setShowInvalidVehicleModal(false);

                  setCurrentStep('capture-plate');

                  setRegistrationNumber('');
                  setVahanInfo(null);
                  setRawVahanData(null);
                }}
              >
                <Text style={{ color: '#fff' }}>Yes</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor: '#DC2626',
                  },
                ]}
                onPress={() => {
                  setShowInvalidVehicleModal(false);

                  router.replace(
                    '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard'
                  );
                }}
              >
                <Text style={{ color: '#fff' }}>No</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showNoResultModal}
        transparent
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              padding: 20,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                marginBottom: 8,
              }}
            >
              No Result Found
            </Text>

            <Text
              style={{
                color: '#6B7280',
                marginBottom: 20,
              }}
            >
              Vehicle details could not be found. Do you want to check vahan again?
            </Text>

            <View
              style={{
                flexDirection: 'row',
                gap: 12,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor: '#16A34A',
                  },
                ]}
                onPress={() => {
                  setShowNoResultModal(false);

                  // Back to capture plate screen
                  setCurrentStep('capture-plate');

                  setVahanInfo(null);
                  setRawVahanData(null);
                  setRegistrationNumber('');
                }}
              >
                <Text style={{ color: '#fff' }}>
                  Yes
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor: '#DC2626',
                  },
                ]}
                onPress={() => {
                  setShowNoResultModal(false);
                  setShowNoResultModal1(true);

                  setVahanResultStatus('no');

                  setCurrentStep('classify-vehicle');
                }}
              >
                <Text style={{ color: '#fff' }}>
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showNoResultModal1}
        transparent
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: 12,
              padding: 20,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                marginBottom: 8,
              }}
            >
              No Result Found
            </Text>

            <Text
              style={{
                color: '#6B7280',
                marginBottom: 20,
              }}
            >
              VAHAN details are not available for this vehicle. Have you verified the RC details and insurance information?            </Text>

            <View
              style={{
                flexDirection: 'row',
                gap: 12,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor: '#16A34A',
                  },
                ]}
                onPress={() => {
                  setShowNoResultModal1(false);

                  // Back to capture plate screen
                  setCurrentStep('classify-vehicle');

                  setVahanInfo(null);
                  setRawVahanData(null);
                  // setRegistrationNumber('');
                }}
              >
                <Text style={{ color: '#fff' }}>
                  Yes
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.btnPrimaryFlex,
                  {
                    flex: 1,
                    backgroundColor: '#DC2626',
                  },
                ]}
                onPress={() => {
                  setShowNoResultModal1(false);
                  setShowNoResultModal1(true);

                  setVahanResultStatus('no');
                  router.replace('/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard');
                  // router.push('./(inventory)/(vehicles_reached-site)/VehicleManagementDashboard')
                  // setCurrentStep('');
                }}
              >
                <Text style={{ color: '#fff' }}>
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>


      <Modal
        visible={showMismatchModal}
        transparent
        animationType="fade"
      >
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(0,0,0,0.5)',
            padding: 20,
          }}
        >
          <View
            style={{
              width: '80%',
              backgroundColor: '#fff',

              borderRadius: 12,
              padding: 20,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
                marginBottom: 12,
              }}
            >
              Vehicle Mismatch
            </Text>

            <Text
              style={{
                color: '#444',
                marginBottom: 20,
              }}
            >
              Do you want to check the vehicle again?
            </Text>

            <View
              style={{
                flexDirection: 'row',
                gap: 12,
              }}
            >
              {/* YES */}
              <TouchableOpacity
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  backgroundColor: '#2563EB',
                  alignItems: 'center',
                }}
                onPress={() => {
                  setShowMismatchModal(false);

                  setVehicleMatchStatus(null);
                  setShowRejectSection(false);

                  setCurrentStep('capture-plate');
                }}
              >
                <Text
                  style={{
                    color: '#fff',
                    fontWeight: '600',
                  }}
                >
                  Yes
                </Text>
              </TouchableOpacity>

              {/* NO */}
              <TouchableOpacity
                style={{
                  flex: 1,
                  padding: 12,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: '#D1D5DB',
                  alignItems: 'center',
                }}
                onPress={() => {
                  setShowMismatchModal(false);
                  setShowRejectSection(true);
                }}
              >
                <Text>No</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}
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
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    padding: 4,
    marginTop: 8,
  },

  segmentButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },

  segmentButtonActive: {
    backgroundColor: '#DCFCE7',
  },

  segmentButtonReject: {
    backgroundColor: '#FEE2E2',
  },

  segmentText: {
    fontWeight: '600',
    color: '#6B7280',
  },

  segmentTextActive: {
    color: '#15803D',
  },

  segmentTextReject: {
    color: '#DC2626',
  },

  uploadOption: {
    flex: 1,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.gray300,
    borderRadius: 12,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAFAFA',
    minHeight: 100,
  },

});
