import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  TextInput,
  Image,
  ActivityIndicator,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

import { docuploadAPI, grnCreationAPI } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { TimePickerModal12h } from '@/components/ui/time-picker-modal-12h';
import { DropdownModal } from '@/components/ui/dropdown-modal';

// Icons
import ChevronRightIcon from '@/components/svg/ChevronRightIcon';
import ChevronDownIcon from '@/components/svg/ChevronDownIcon';
import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import CheckIcon from '@/components/svg/CheckIcon';
import XIcon from '@/components/svg/XIcon';
import CameraIcon from '@/components/svg/CameraIcon';
import ImageIcon from '@/components/svg/ImageIcon';
import UploadIcon from '@/components/svg/UploadIcon';
import FileTextIcon from '@/components/svg/FileTextIcon';
import AlertCircleIcon from '@/components/svg/AlertCircleIcon';
import CheckCircleIcon from '@/components/svg/CheckCircleIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import FilterIcon from '@/components/svg/FilterIcon';
import TruckIcon from '@/components/svg/TruckIcon';
import MailIcon from '@/components/svg/MailIcon';
import BikeIcon from '@/components/svg/BikeIcon';
import CalendarIcon from '@/components/svg/CalendarIcon';
import ClockIcon from '@/components/svg/ClockIcon';
import SearchIcon from '@/components/svg/SearchIcon';
import TrendingUpIcon from '@/components/svg/TrendingUpIcon';
import FileCheckIcon from '@/components/svg/FileCheckIcon';
import UserCheckIcon from '@/components/svg/UserCheckIcon';
import RefreshCwIcon from '@/components/svg/RefreshCwIcon';
import ScaleIcon from '@/components/svg/ScaleIcon';


// Mock data
import { ALL_AVAILABLE_ITEMS } from './GRNCreationScreendata';

interface MaterialItemWithPO {
  id: string;
  materialName: string;
  description: string;
  orderedQty: number;
  unit: string;
  receivedQty: number;
  balanceQty: number;
  unitPrice: number;
  poId: string;
  poNumber: string;
  vendor: string;
  poDate: string;
  projId?: string;
  branchId?: string;
  partyId?: string;
  poReferencePhoto?: string;
}

interface VahanVehicleInfo {
  ownerName: string;
  vehicleClass: string;
  fuelType: string;
  manufacturer: string;
  model: string;
  registrationDate: string;
}

interface VehicleRecord {
  id: string;
  registrationNumber: string;
  vehicleType: '2-wheeler' | '4-wheeler';
  vehicleStatus: 'non-grn' | 'grn';
  driverName?: string;
  driverPhone?: string;
  visitCount: number;
  lastVisit: string;
  hasActiveGRN?: boolean;
  grnNumber?: string;
}

export type GRNVehicleData = VehicleRecord & {
  vahanVerified?: boolean;
  vahanInfo?: VahanVehicleInfo;
};

type GRNStep =
  | 'receipt-mode-selection'
  | 'vehicle-verification'
  | 'loaded-weighbridge'
  | 'documents-check'
  | 'unloading-process'
  | 'empty-weighbridge'
  | 'item-selection'
  | 'material-details'
  | 'quality-check'
  | 'review';

type ReceiptMode = 'vehicle' | 'courier' | 'bike' | 'in-person';

/** Expo Router passes search params as strings (often JSON for objects). */
function paramToString(value: string | string[] | undefined): string | undefined {
  if (value === undefined) return undefined;
  const s = Array.isArray(value) ? value[0] : value;
  return typeof s === 'string' ? s : undefined;
}

/** PO / line items as serialized from POSelectionScreen */
interface RoutePOItemPayload {
  id: string;
  itemCode: string;
  itemName: string;
  orderedQty: number;
  receivedQty: number;
  pendingQty: number;
  unit: string;
  rate: number;
}

interface RoutePOPayload {
  id: string;
  poNumber: string;
  poDate: string;
  vendor: string;
  totalValue: number;
  status: string;
  items: RoutePOItemPayload[];
}

function parsePOParamsToSelectedItems(
  selectedPOStr: string | undefined,
  selectedItemsStr: string | undefined
): SelectedMaterialItem[] {
  if (!selectedPOStr || !selectedItemsStr) return [];
  try {
    const po = JSON.parse(selectedPOStr) as RoutePOPayload;
    const items = JSON.parse(selectedItemsStr) as RoutePOItemPayload[];
    if (!po?.id || !Array.isArray(items)) return [];
    return items.map((item) => ({
      id: item.id,
      materialName: item.itemName,
      description: `${item.itemCode} — ${item.itemName}`,
      orderedQty: item.orderedQty,
      unit: item.unit,
      receivedQty: item.receivedQty,
      balanceQty: item.pendingQty,
      unitPrice: item.rate,
      poId: po.id,
      poNumber: po.poNumber,
      vendor: po.vendor,
      poDate: po.poDate,
      receivingQty: 0,
    }));
  } catch {
    return [];
  }
}

function initialReceiptModeFromParams(vehicleDataStr: string | undefined, receiptModeStr: string | undefined): ReceiptMode {
  let hasVehicle = false;
  if (vehicleDataStr) {
    try {
      const v = JSON.parse(vehicleDataStr) as { registrationNumber?: string };
      hasVehicle = Boolean(v?.registrationNumber);
    } catch {
      /* ignore */
    }
  }
  const r = receiptModeStr?.trim();
  if (r === 'courier' || r === 'bike') return r;
  if (r === 'walk-in' || r === 'in-person') return 'in-person';
  if (r === 'vehicle') return 'vehicle';
  if (hasVehicle) return 'vehicle';
  return 'vehicle';
}

interface SelectedMaterialItem extends MaterialItemWithPO {
  receivingQty: number;
  rejectedQty?: number;
  qualityStatus?: 'approved' | 'rejected';
  qualityRemarks?: string;
  qualityDocUri?: string | null;
  qualityDocName?: string;
  qcRequired?: 'Yes' | 'No';
  qcLocationId?: string;
}

type SelectedPOGroup = { poNumber: string; vendor: string; items: SelectedMaterialItem[] };

interface VehicleInfo {
  registrationNumber: string;
  ownerName: string;
  vehicleClass: string;
  fuelType: string;
  makerModel: string;
  registrationDate: string;
  status: 'verified' | 'not-found' | 'pending';
}

const MAX_GRN_ATTACHMENT_BYTES = 5 * 1024 * 1024;

type DocumentsPickerSlot = 'eway' | 'delivery' | 'invoice';

function isWeighbridgePdfFileName(name: string): boolean {
  return name.toLowerCase().endsWith('.pdf');
}

function RowIconButton({
  label,
  onPress,
  disabled,
  variant,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant: 'primary' | 'amber' | 'green';
}) {
  const bg =
    variant === 'amber' ? styles.btnAmber : variant === 'green' ? styles.btnGreen : styles.btnPrimary;
  const textColor =
    variant === 'amber' ? styles.btnAmberText : variant === 'green' ? styles.btnGreenText : styles.btnPrimaryText;
  return (
    <TouchableOpacity
      style={[styles.fullBtn, bg, disabled && styles.btnDisabled]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
    >
      <View style={styles.btnInnerRow}>
        <Text style={[styles.fullBtnText, textColor]}>{label}</Text>
        {variant === 'primary' || variant === 'green' ? <ChevronRightIcon color="#fff" width={20} height={20} /> : null}
      </View>
    </TouchableOpacity>
  );
}

function GRNCreation() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { toasts, showToast, removeToast } = useToast();
  const { user } = useUserContext();

  const vehicleDataStr = paramToString(params.vehicleData);

  const parsedVehicle = useMemo<GRNVehicleData | undefined>(() => {
    if (!vehicleDataStr) return undefined;
    try {
      return JSON.parse(vehicleDataStr) as GRNVehicleData;
    } catch {
      return undefined;
    }
  }, [vehicleDataStr]);
  const allAvailableItems = ALL_AVAILABLE_ITEMS;

  const [currentStep, setCurrentStep] = useState<GRNStep>(
    parsedVehicle ? 'loaded-weighbridge' : 'receipt-mode-selection'
  );
  const [receiptMode, setReceiptMode] = useState<ReceiptMode>(() =>
    initialReceiptModeFromParams(vehicleDataStr, paramToString(params.receiptMode))
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPOFilter, setSelectedPOFilter] = useState<string>('all');
  const [groupingMode, setGroupingMode] = useState<'by-po' | 'by-item'>('by-item');

  const [selectedItems, setSelectedItems] = useState<SelectedMaterialItem[]>(() =>
    parsePOParamsToSelectedItems(paramToString(params.selectedPO), paramToString(params.selectedItems))
  );
  const [currentItemIndex, setCurrentItemIndex] = useState(0);

  const [vehicleNumber, setVehicleNumber] = useState(parsedVehicle?.registrationNumber || '');
  const [driverName, setDriverName] = useState(parsedVehicle?.driverName || '');
  const [driverPhone, setDriverPhone] = useState(parsedVehicle?.driverPhone || '');
  const [vahanVerified, setVahanVerified] = useState(parsedVehicle?.vahanVerified || false);
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo | null>(
    parsedVehicle?.vahanInfo
      ? {
        registrationNumber: parsedVehicle.registrationNumber,
        ownerName: parsedVehicle.vahanInfo.ownerName,
        vehicleClass: parsedVehicle.vahanInfo.vehicleClass,
        fuelType: parsedVehicle.vahanInfo.fuelType,
        makerModel: `${parsedVehicle.vahanInfo.manufacturer} ${parsedVehicle.vahanInfo.model}`,
        registrationDate: parsedVehicle.vahanInfo.registrationDate,
        status: 'verified',
      }
      : null
  );
  const [isVerifying, setIsVerifying] = useState(false);

  const [loadedWeight, setLoadedWeight] = useState('');
  const [emptyWeight, setEmptyWeight] = useState('');
  const [netWeight, setNetWeight] = useState('');

  const [ewayBillNumber, setEwayBillNumber] = useState('');
  const [ewayBillValidity, setEwayBillValidity] = useState('');
  const [deliveryBillNumber, setDeliveryBillNumber] = useState('');
  const [dcNumber, setDcNumber] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');

  const [unloadingStartTime, setUnloadingStartTime] = useState('');
  const [unloadingEndTime, setUnloadingEndTime] = useState('');

  const [loadedWeighbridgeUri, setLoadedWeighbridgeUri] = useState<string | null>(null);
  const [loadedWeighbridgeName, setLoadedWeighbridgeName] = useState('');
  const [showLoadedWeighbridgePicker, setShowLoadedWeighbridgePicker] = useState(false);

  const [emptyWeighbridgeUri, setEmptyWeighbridgeUri] = useState<string | null>(null);
  const [emptyWeighbridgeName, setEmptyWeighbridgeName] = useState('');
  const [showEmptyWeighbridgePicker, setShowEmptyWeighbridgePicker] = useState(false);

  const [documentsPickerSlot, setDocumentsPickerSlot] = useState<DocumentsPickerSlot | null>(null);
  const [ewayBillDocUri, setEwayBillDocUri] = useState<string | null>(null);
  const [ewayBillDocName, setEwayBillDocName] = useState('');
  const [deliveryBillDocUri, setDeliveryBillDocUri] = useState<string | null>(null);
  const [deliveryBillDocName, setDeliveryBillDocName] = useState('');
  const [invoiceDocUri, setInvoiceDocUri] = useState<string | null>(null);
  const [invoiceDocName, setInvoiceDocName] = useState('');

  const [showEwayValidityPicker, setShowEwayValidityPicker] = useState(false);

  const [showUnloadingStartPicker, setShowUnloadingStartPicker] = useState(false);
  const [showUnloadingEndPicker, setShowUnloadingEndPicker] = useState(false);

  const [unloadingPhotosUri, setUnloadingPhotosUri] = useState<string | null>(null);
  const [unloadingPhotosName, setUnloadingPhotosName] = useState('');
  const [showUnloadingPhotosPicker, setShowUnloadingPhotosPicker] = useState(false);

  const [showQualityDocPicker, setShowQualityDocPicker] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [receivingLocation, setReceivingLocation] = useState<string>('');
  const [receivingLocationLabel, setReceivingLocationLabel] = useState<string>('');
  const [showReceivingLocationPicker, setShowReceivingLocationPicker] = useState(false);
  const [showQCLocationPicker, setShowQCLocationPicker] = useState(false);

  const [distinctProjId, setDistinctProjId] = useState<string>('');
  const [distinctBranchId, setDistinctBranchId] = useState<string>('');
  const [distinctPoId, setDistinctPoId] = useState<string>('');
  const [distinctPartyId, setDistinctPartyId] = useState<string>('');
  const [distinctPartyName, setDistinctPartyName] = useState<string>('');
  const [distinctPoNumber, setDistinctPoNumber] = useState<string>('');

  useEffect(() => {
    const getCurrentLocation = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          const { status: requestStatus } = await Location.requestForegroundPermissionsAsync();
          if (requestStatus !== 'granted') return;
        }
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setLatitude(location.coords.latitude);
        setLongitude(location.coords.longitude);
      } catch (error) {
        console.error('Error getting location:', error);
      }
    };
    getCurrentLocation();
  }, []);

  const uniquePOs = Array.from(new Set(allAvailableItems.map((item) => item.poNumber))).map((poNumber) => {
    const item = allAvailableItems.find((i) => i.poNumber === poNumber)!;
    return { poNumber, vendor: item.vendor, poId: item.poId };
  });

  const getDuplicatePOsForMaterial = (materialName: string) => {
    return allAvailableItems
      .filter((item) => item.materialName === materialName && item.balanceQty > 0)
      .map((item) => item.poNumber);
  };

  const getTodayDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // normalize
    return today;
  };

  const filteredItems = allAvailableItems.filter((item) => {
    const matchesSearch =
      item.materialName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vendor.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPO = selectedPOFilter === 'all' || item.poNumber === selectedPOFilter;
    return matchesSearch && matchesPO && item.balanceQty > 0;
  });

  const toggleItemSelection = (item: MaterialItemWithPO) => {
    const exists = selectedItems.find((si: SelectedMaterialItem) => si.id === item.id);
    if (exists) {
      setSelectedItems(selectedItems.filter((si: SelectedMaterialItem) => si.id !== item.id));
    } else {
      setSelectedItems([...selectedItems, { ...item, receivingQty: 0 }]);
    }
  };

  const handleItemSelectionNext = () => {
    if (selectedItems.length === 0) {
      showToast('Please select at least one material item', 'error');
      return;
    }

    // Extract distinct values (using mapping from GRNCreation.tsx)
    const distinctProjIds = [...new Set(selectedItems.map((item) => (item as any).projId || ''))];
    const distinctBranchIds = [...new Set(selectedItems.map((item) => (item as any).branchId || ''))];
    const distinctPoIds = [...new Set(selectedItems.map((item) => item.poId))];
    const distinctPartyIds = [...new Set(selectedItems.map((item) => (item as any).partyId || ''))];
    const distinctPartyNames = [...new Set(selectedItems.map((item) => item.vendor))];
    const distinctPoNumbers = [...new Set(selectedItems.map((item) => item.poNumber))];

    if (distinctProjIds.length > 1) {
      showToast("Select same project's PO's only allowed", 'error');
      return;
    }

    setDistinctProjId(distinctProjIds[0] || '');
    setDistinctBranchId(distinctBranchIds[0] || '');
    setDistinctPoId(distinctPoIds.length > 1 ? '4' : distinctPoIds[0] || '');
    setDistinctPartyId(distinctPartyIds[0] || '');
    setDistinctPartyName(distinctPartyNames[0] || '');
    setDistinctPoNumber(distinctPoNumbers.length > 1 ? 'MULTIPLE' : distinctPoNumbers[0] || '');

    setCurrentItemIndex(0);
    setCurrentStep('material-details');
  };

  const handleVahanVerification = async () => {
    if (!vehicleNumber.trim()) {
      showToast('Please enter vehicle number', 'error');
      return;
    }
    setIsVerifying(true);
    setTimeout(() => {
      const mockVehicleInfo: VehicleInfo = {
        registrationNumber: vehicleNumber.toUpperCase(),
        ownerName: 'Sample Transport Pvt Ltd',
        vehicleClass: 'Heavy Goods Vehicle',
        fuelType: 'Diesel',
        makerModel: 'TATA LPT 1613',
        registrationDate: '15-Mar-2020',
        status: 'verified',
      };
      setVehicleInfo(mockVehicleInfo);
      setVahanVerified(true);
      setIsVerifying(false);
      showToast('Vehicle verified successfully via VAHAN Portal', 'success');
    }, 2000);
  };

  const handleVehicleVerificationNext = () => {
    if (!vahanVerified) {
      showToast('Please verify vehicle via VAHAN Portal', 'error');
      return;
    }
    if (!driverName.trim()) {
      showToast('Please enter driver name', 'error');
      return;
    }
    setCurrentStep('loaded-weighbridge');
  };

  const pickGrnAttachmentPdf = async (
    setUri: (u: string | null) => void,
    setName: (n: string) => void,
    closeModal: () => void
  ) => {
    closeModal();
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      if (asset.size && asset.size > MAX_GRN_ATTACHMENT_BYTES) {
        const sizeMB = (asset.size / (1024 * 1024)).toFixed(2);
        Alert.alert('File Too Large', `Selected file is ${sizeMB} MB.\nMaximum allowed size is 5 MB.`);
        return;
      }
      setUri(asset.uri);
      setName(asset.name || `Attachment_${Date.now()}.pdf`);
    } catch {
      Alert.alert('Error', 'Unable to select document.');
    }
  };

  const closeDocumentsPicker = () => setDocumentsPickerSlot(null);

  const handleDocumentsPdfSelect = () => {
    if (!documentsPickerSlot) return;
    if (documentsPickerSlot === 'eway') {
      void pickGrnAttachmentPdf(setEwayBillDocUri, setEwayBillDocName, closeDocumentsPicker);
    } else if (documentsPickerSlot === 'delivery') {
      void pickGrnAttachmentPdf(setDeliveryBillDocUri, setDeliveryBillDocName, closeDocumentsPicker);
    } else {
      void pickGrnAttachmentPdf(setInvoiceDocUri, setInvoiceDocName, closeDocumentsPicker);
    }
  };

  const handleDocumentsCamera = async (slot: DocumentsPickerSlot) => {
    closeDocumentsPicker();
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus.status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const base = slot === 'eway' ? 'EwayBill' : slot === 'delivery' ? 'DeliveryDC' : 'Invoice';
      const name = asset.fileName || `${base}_${Date.now()}.jpg`;
      if (slot === 'eway') {
        setEwayBillDocUri(asset.uri);
        setEwayBillDocName(name);
      } else if (slot === 'delivery') {
        setDeliveryBillDocUri(asset.uri);
        setDeliveryBillDocName(name);
      } else {
        setInvoiceDocUri(asset.uri);
        setInvoiceDocName(name);
      }
    }
  };

  const handleDocumentsGallery = async (slot: DocumentsPickerSlot) => {
    closeDocumentsPicker();
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const base = slot === 'eway' ? 'EwayBill' : slot === 'delivery' ? 'DeliveryDC' : 'Invoice';
      const name = asset.fileName || `${base}_${Date.now()}.jpg`;
      if (slot === 'eway') {
        setEwayBillDocUri(asset.uri);
        setEwayBillDocName(name);
      } else if (slot === 'delivery') {
        setDeliveryBillDocUri(asset.uri);
        setDeliveryBillDocName(name);
      } else {
        setInvoiceDocUri(asset.uri);
        setInvoiceDocName(name);
      }
    }
  };

  const handleLoadedWeighbridgePdfSelect = () => {
    void pickGrnAttachmentPdf(setLoadedWeighbridgeUri, setLoadedWeighbridgeName, () => setShowLoadedWeighbridgePicker(false));
  };

  const handleLoadedWeighbridgeCamera = async () => {
    setShowLoadedWeighbridgePicker(false);
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus.status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setLoadedWeighbridgeUri(asset.uri);
      setLoadedWeighbridgeName(asset.fileName || `Weighbridge_loaded_${Date.now()}.jpg`);
    }
  };

  const handleLoadedWeighbridgeGallery = async () => {
    setShowLoadedWeighbridgePicker(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setLoadedWeighbridgeUri(asset.uri);
      setLoadedWeighbridgeName(asset.fileName || `Weighbridge_loaded_${Date.now()}.jpg`);
    }
  };

  const handleEmptyWeighbridgePdfSelect = () => {
    void pickGrnAttachmentPdf(setEmptyWeighbridgeUri, setEmptyWeighbridgeName, () => setShowEmptyWeighbridgePicker(false));
  };

  const handleEmptyWeighbridgeCamera = async () => {
    setShowEmptyWeighbridgePicker(false);
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus.status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setEmptyWeighbridgeUri(asset.uri);
      setEmptyWeighbridgeName(asset.fileName || `Weighbridge_empty_${Date.now()}.jpg`);
    }
  };

  const handleEmptyWeighbridgeGallery = async () => {
    setShowEmptyWeighbridgePicker(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setEmptyWeighbridgeUri(asset.uri);
      setEmptyWeighbridgeName(asset.fileName || `Weighbridge_empty_${Date.now()}.jpg`);
    }
  };

  const handleUnloadingPhotosPdfSelect = () => {
    void pickGrnAttachmentPdf(setUnloadingPhotosUri, setUnloadingPhotosName, () => setShowUnloadingPhotosPicker(false));
  };

  const handleUnloadingPhotosCamera = async () => {
    setShowUnloadingPhotosPicker(false);
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus.status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setUnloadingPhotosUri(asset.uri);
      setUnloadingPhotosName(asset.fileName || `Unloading_${Date.now()}.jpg`);
    }
  };

  const handleUnloadingPhotosGallery = async () => {
    setShowUnloadingPhotosPicker(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setUnloadingPhotosUri(asset.uri);
      setUnloadingPhotosName(asset.fileName || `Unloading_${Date.now()}.jpg`);
    }
  };

  const handleLoadedWeighbridgeNext = () => {
    if (!loadedWeight || parseFloat(loadedWeight) <= 0) {
      showToast('Please enter valid loaded vehicle weight', 'error');
      return;
    }
    if (!loadedWeighbridgeUri?.trim()) {
      showToast('Please upload loaded weighbridge bill (photo or PDF)', 'error');
      return;
    }
    setCurrentStep('documents-check');
  };

  const handleDocumentsCheckNext = () => {
    if (!ewayBillNumber.trim()) {
      showToast('Please enter E-way Bill number', 'error');
      return;
    }
    if (!deliveryBillNumber.trim() && !dcNumber.trim()) {
      showToast('Please enter Delivery Bill or DC number', 'error');
      return;
    }
    if (!ewayBillDocUri?.trim()) {
      showToast('Please upload E-way Bill copy (photo or PDF)', 'error');
      return;
    }
    if (!deliveryBillDocUri?.trim()) {
      showToast('Please upload Delivery Bill / DC copy (photo or PDF)', 'error');
      return;
    }
    if (invoiceNumber.trim() && !invoiceDocUri?.trim()) {
      showToast('Upload invoice copy or clear the invoice number', 'error');
      return;
    }
    setCurrentStep('unloading-process');
  };

  const handleUnloadingProcessNext = () => {
    if (!unloadingStartTime) {
      showToast('Please record unloading start time', 'error');
      return;
    }
    if (!unloadingPhotosUri?.trim()) {
      showToast('Please upload unloading photo or document (image or PDF)', 'error');
      return;
    }
    setCurrentStep('empty-weighbridge');
  };

  const handleEmptyWeighbridgeNext = () => {
    if (!emptyWeight || parseFloat(emptyWeight) <= 0) {
      showToast('Please enter valid empty vehicle weight', 'error');
      return;
    }
    if (!emptyWeighbridgeUri?.trim()) {
      showToast('Please upload empty weighbridge bill (photo or PDF)', 'error');
      return;
    }
    const loaded = parseFloat(loadedWeight);
    const empty = parseFloat(emptyWeight);
    const net = loaded - empty;
    setNetWeight(net.toString());
    setCurrentStep('item-selection');
  };

  const updateItemQuantity = (qty: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].receivingQty = parseFloat(qty) || 0;
    setSelectedItems(updatedItems);
  };

  const handleMaterialDetailsNext = () => {
    const currentItem = selectedItems[currentItemIndex];
    if (!currentItem.receivingQty || currentItem.receivingQty <= 0) {
      showToast('Please enter a valid received quantity', 'error');
      return;
    }
    if (currentItem.receivingQty > currentItem.balanceQty) {
      showToast(`Quantity cannot exceed balance of ${currentItem.balanceQty} ${currentItem.unit}`, 'error');
      return;
    }
    setCurrentStep('quality-check');
  };

  const updateItemQuality = (status: 'approved' | 'rejected', remarks: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qualityStatus = status;
    updatedItems[currentItemIndex].qualityRemarks = remarks;
    setSelectedItems(updatedItems);
  };

  const patchItemQualityDoc = (itemIndex: number, uri: string | null, name: string) => {
    setSelectedItems((prev) => {
      const next = [...prev];
      const cur = next[itemIndex];
      if (!cur) return prev;
      next[itemIndex] = { ...cur, qualityDocUri: uri, qualityDocName: name };
      return next;
    });
  };

  const updateItemQCRequired = (value: 'Yes' | 'No') => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qcRequired = value;
    if (value === 'No') {
      updatedItems[currentItemIndex].qcLocationId = undefined;
    }
    setSelectedItems(updatedItems);
  };

  const updateItemQCLocation = (location: { id: string; label: string }) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qcLocationId = location.id;
    setSelectedItems(updatedItems);
  };

  const handleQualityDocPdfSelect = () => {
    const idx = currentItemIndex;
    setShowQualityDocPicker(false);
    void (async () => {
      try {
        const result = await DocumentPicker.getDocumentAsync({
          type: 'application/pdf',
          copyToCacheDirectory: true,
          multiple: false,
        });
        if (result.canceled || !result.assets?.length) return;
        const asset = result.assets[0];
        if (asset.size && asset.size > MAX_GRN_ATTACHMENT_BYTES) {
          const sizeMB = (asset.size / (1024 * 1024)).toFixed(2);
          Alert.alert('File Too Large', `Selected file is ${sizeMB} MB.\nMaximum allowed size is 5 MB.`);
          return;
        }
        patchItemQualityDoc(idx, asset.uri, asset.name || `Quality_${Date.now()}.pdf`);
      } catch {
        Alert.alert('Error', 'Unable to select document.');
      }
    })();
  };

  const handleQualityDocCamera = async () => {
    const idx = currentItemIndex;
    setShowQualityDocPicker(false);
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus.status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      patchItemQualityDoc(idx, asset.uri, asset.fileName || `Quality_${Date.now()}.jpg`);
    }
  };

  const handleQualityDocGallery = async () => {
    const idx = currentItemIndex;
    setShowQualityDocPicker(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      patchItemQualityDoc(idx, asset.uri, asset.fileName || `Quality_${Date.now()}.jpg`);
    }
  };

  const handleQualityCheckNext = () => {
    const currentItem = selectedItems[currentItemIndex];
    if (!currentItem.qualityStatus) {
      showToast('Please select quality status', 'error');
      return;
    }
    if (currentItem.qualityStatus === 'rejected' && !currentItem.qualityRemarks?.trim()) {
      showToast('Please enter rejection remarks', 'error');
      return;
    }
    if (!currentItem.qualityDocUri?.trim()) {
      showToast('Please upload material quality photo or document (image or PDF)', 'error');
      return;
    }
    if (currentItemIndex < selectedItems.length - 1) {
      setCurrentItemIndex(currentItemIndex + 1);
      setCurrentStep('material-details');
    } else {
      setCurrentStep('review');
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    if (!distinctProjId || !distinctBranchId || !distinctPoId || !distinctPartyId) {
      showToast('Missing required information. Please go back to item selection.', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const now = new Date();
      const ist = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
      const iso = now.toISOString().slice(0, 19).replace('T', ' ');
      const [datePart] = iso.split(' ');
      const timePart = ist.split(', ')[1] || '';
      const [year, month, day] = datePart.split('-');
      const created_on = `${day}/${month}/${year} ${timePart}`;
      const docdate = `${day}/${month}/${year}`;

      let currentLatitude = latitude;
      let currentLongitude = longitude;

      if (currentLatitude === null || currentLongitude === null) {
        try {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === 'granted') {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            currentLatitude = loc.coords.latitude;
            currentLongitude = loc.coords.longitude;
          }
        } catch { }
      }

      const uploadPromises: Promise<any>[] = [];

      if (ewayBillDocUri && ewayBillDocName) {
        uploadPromises.push(docuploadAPI(ewayBillDocUri, ewayBillDocName, user?.mailid || '', 'goods_received_note').then(r => ({ type: 'ewaybill', result: r })));
      }
      if (loadedWeighbridgeUri && loadedWeighbridgeName) {
        uploadPromises.push(docuploadAPI(loadedWeighbridgeUri, loadedWeighbridgeName, user?.mailid || '', 'goods_received_note').then(r => ({ type: 'loadedWeighbridge', result: r })));
      }
      if (unloadingPhotosUri && unloadingPhotosName) {
        uploadPromises.push(docuploadAPI(unloadingPhotosUri, unloadingPhotosName, user?.mailid || '', 'goods_received_note').then(r => ({ type: 'unloading', result: r })));
      }
      if (deliveryBillDocUri && deliveryBillDocName) {
        uploadPromises.push(docuploadAPI(deliveryBillDocUri, deliveryBillDocName, user?.mailid || '', 'goods_received_note').then(r => ({ type: 'deliveryBill', result: r })));
      }
      if (emptyWeighbridgeUri && emptyWeighbridgeName) {
        uploadPromises.push(docuploadAPI(emptyWeighbridgeUri, emptyWeighbridgeName, user?.mailid || '', 'goods_received_note').then(r => ({ type: 'emptyWeighbridge', result: r })));
      }

      const uploadResults = await Promise.all(uploadPromises);
      let ewaybillDocuments: { fileId: string; fileName: string } | null = null;
      const uploadedDocuments: Array<{ filename: string; objectid: string; docdesc: string }> = [];

      for (const res of uploadResults) {
        if (!res?.result) continue;
        const { type, result } = res;
        if (type === 'ewaybill') {
          ewaybillDocuments = result;
        } else {
          let desc = '';
          if (type === 'loadedWeighbridge') desc = 'LOADED WEIGHBRIDGE PHOTO';
          else if (type === 'unloading') desc = 'UNLOADING PHOTO';
          else if (type === 'deliveryBill') desc = 'DELIVERY BILL / DC DOCUMENT';
          else if (type === 'emptyWeighbridge') desc = 'EMPTY WEIGHBRIDGE PHOTO';
          uploadedDocuments.push({ filename: result.fileName, objectid: result.fileId, docdesc: desc });
        }
      }

      const response = await grnCreationAPI({
        projid: distinctProjId,
        branchid: distinctBranchId,
        po: distinctPoId,
        partyid: distinctPartyId,
        refno: deliveryBillNumber,
        refdate: dcNumber,
        locid: receivingLocation || 0,
        modeoftransports: receiptMode || 'VEHICLE',
        vchno: vehicleNumber,
        rc_number: vehicleNumber,
        drivername: driverName,
        drivermobile: driverPhone,
        registration_date: vehicleInfo?.registrationDate || '',
        owner_name: vehicleInfo?.ownerName || '',
        vehicle_category: (vehicleInfo as any)?.vehicleCategory || '',
        permanent_address: (vehicleInfo as any)?.permanentAddress || '',
        fueltype: vehicleInfo?.fuelType || '',
        vchmodel: vehicleInfo?.makerModel || '',
        remarks: `GRN From ${distinctPartyName} with RefNo/Dt : ${deliveryBillNumber} On ${dcNumber} Against PO No. ${distinctPoNumber}`,
        docdate: docdate,
        created_by: user?.mailid || '',
        created_on: created_on,
        latitude: currentLatitude,
        longitude: currentLongitude,
        weighgross: loadedWeight,
        weightare: emptyWeight,
        weighnet: netWeight,
        ewaybillno: ewayBillNumber,
        ewayvalidupto: ewayBillValidity || '',
        ewaydocupload: ewaybillDocuments?.fileId || '',
        ewaydocuploadfilename: ewaybillDocuments?.fileName || '',
        details: selectedItems.map(item => ({
          dcqty: item.receivingQty || 0,
          rejqty: item.qualityStatus === 'rejected' ? (item.receivingQty || 0) : (item.rejectedQty || 0),
          refdetailid: item.id,
          qclocid: item.qcLocationId || 0,
          reclocdetailid: receivingLocation || 0,
          qc: item.qcRequired === 'Yes' ? 'YES' : 'NO',
        })),
        documents: uploadedDocuments
      });

      if (response) {
        setResultModalType('success');
        setResultModalTitle('GRN Created Successfully!');
        setResultModalMessage('Your Goods Received Note has been created and submitted successfully.');
        setShowResultModal(true);
      } else {
        throw new Error('API returned falsy response');
      }
    } catch (error: any) {
      setResultModalType('error');
      setResultModalTitle('GRN Creation Failed');
      setResultModalMessage(error?.message || 'Unable to create GRN. Please contact the administrator for assistance.');
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStepProgress = () => {
    let steps: GRNStep[];
    if (receiptMode === 'vehicle') {
      steps = [
        'receipt-mode-selection',
        'vehicle-verification',
        'loaded-weighbridge',
        'documents-check',
        'unloading-process',
        'empty-weighbridge',
        'item-selection',
        'material-details',
        'quality-check',
        'review',
      ];
    } else {
      steps = ['receipt-mode-selection', 'item-selection', 'material-details', 'quality-check', 'review'];
    }
    const currentIndex = steps.indexOf(currentStep);
    return ((currentIndex + 1) / steps.length) * 100;
  };

  const currentItem = selectedItems[currentItemIndex];

  const selectedItemsByPO = selectedItems.reduce<Record<string, SelectedPOGroup>>(
    (acc, item: SelectedMaterialItem) => {
      if (!acc[item.poNumber]) {
        acc[item.poNumber] = { poNumber: item.poNumber, vendor: item.vendor, items: [] };
      }
      acc[item.poNumber].items.push(item);
      return acc;
    },
    {}
  );

  const subtitle =
    currentStep === 'receipt-mode-selection'
      ? 'Select Receipt Mode'
      : currentStep === 'vehicle-verification'
        ? 'Step 1: Vehicle Verification'
        : currentStep === 'loaded-weighbridge'
          ? 'Step 2: Loaded Weighbridge'
          : currentStep === 'documents-check'
            ? 'Step 3: Documents Check'
            : currentStep === 'unloading-process'
              ? 'Step 4: Unloading Process'
              : currentStep === 'empty-weighbridge'
                ? 'Step 5: Empty Weighbridge'
                : currentStep === 'item-selection'
                  ? receiptMode === 'vehicle'
                    ? 'Step 6: Select Materials from Any PO'
                    : 'Step 1: Select Materials from Any PO'
                  : currentStep === 'material-details'
                    ? receiptMode === 'vehicle'
                      ? `Step 7: Material Details (${currentItemIndex + 1}/${selectedItems.length})`
                      : `Step 2: Material Details (${currentItemIndex + 1}/${selectedItems.length})`
                    : currentStep === 'quality-check'
                      ? receiptMode === 'vehicle'
                        ? `Step 8: Quality Check (${currentItemIndex + 1}/${selectedItems.length})`
                        : `Step 3: Quality Check (${currentItemIndex + 1}/${selectedItems.length})`
                      : currentStep === 'review'
                        ? receiptMode === 'vehicle'
                          ? 'Step 9: Review & Submit'


                          : 'Step 4: Review & Submit'
                        : '';

  const handleDateSelect = (date: string) => {
    const [year, month, day] = date.split('-');
    const formattedDate = `${day}-${month}-${year}`;
    setEwayBillValidity(formattedDate);
  };

//   const params = useLocalSearchParams<{
 
// }>();

// const [currentStep, setCurrentStep] = useState<GRNStep>('receipt-mode-selection');

useEffect(() => {
  if (params.vehicleType === '2-wheeler' || params.receiptMode === 'bike') {
    setCurrentStep('documents-check');
  } else {
    setCurrentStep('vehicle-verification');
  }
}, [params.vehicleType, params.receiptMode]);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#003366" />

      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
            <ArrowLeftIcon color="#fff" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={styles.headerTitle}>Create New GRN</Text>
            <Text style={styles.headerSub}>{subtitle}</Text>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${getStepProgress()}%` }]} />
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {currentStep === 'receipt-mode-selection' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Select Receipt Mode</Text>
            <Text style={styles.muted}>Choose how the material is being received</Text>

            <TouchableOpacity
              style={[styles.modeCard, styles.modeCardBlue]}
              onPress={() => {
                setReceiptMode('vehicle');
                setCurrentStep('vehicle-verification');
              }}
              activeOpacity={0.9}
            >
              <View style={styles.modeRow}>
                <View style={[styles.modeIconWrap, { backgroundColor: '#DBEAFE' }]}>
                  <TruckIcon color="#2563EB" width={32} height={32} />
                </View>
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text style={styles.modeTitle}>Commercial Vehicle</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.modeBody}>
                    For materials received via truck, tempo, or any commercial vehicle. Can handle items from multiple
                    POs in one delivery.
                  </Text>
                  <View style={styles.tagRow}>
                    <Text style={[styles.tag, styles.tagBlue]}>VAHAN Verification</Text>
                    <Text style={[styles.tag, styles.tagBlue]}>Weighbridge</Text>
                    <Text style={[styles.tag, styles.tagBlue]}>Multi-PO Support</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeCard, styles.modeCardPurple]}
              onPress={() => {
                setReceiptMode('courier');
                setCurrentStep('item-selection');
              }}
              activeOpacity={0.9}
            >
              <View style={styles.modeRow}>
                <View style={[styles.modeIconWrap, { backgroundColor: '#EDE9FE' }]}>
                  <MailIcon color="#9333EA" width={32} height={32} />
                </View>
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text style={styles.modeTitle}>Courier Service</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.modeBody}>
                    For small consignments received through courier services like BlueDart, DTDC, FedEx, DHL, or India
                    Post.
                  </Text>
                  <View style={styles.tagRow}>
                    <Text style={[styles.tag, styles.tagPurple]}>No Weighbridge</Text>
                    <Text style={[styles.tag, styles.tagPurple]}>Quick Entry</Text>
                    <Text style={[styles.tag, styles.tagPurple]}>Photo Proof</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeCard, styles.modeCardOrange]}
              onPress={() => {
                setReceiptMode('bike');
                setCurrentStep('item-selection');
              }}
              activeOpacity={0.9}
            >
              <View style={styles.modeRow}>
                <View style={[styles.modeIconWrap, { backgroundColor: '#FFEDD5' }]}>
                  <BikeIcon color="#EA580C" width={32} height={32} />
                </View>
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text style={styles.modeTitle}>Bike / Two-Wheeler</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.modeBody}>
                    For materials picked up by staff from courier offices or vendors using bike, scooter, or two-wheeler.
                  </Text>
                  <View style={styles.tagRow}>
                    <Text style={[styles.tag, styles.tagOrange]}>No Weighbridge</Text>
                    <Text style={[styles.tag, styles.tagOrange]}>Quick Entry</Text>
                    <Text style={[styles.tag, styles.tagOrange]}>Pickup Proof</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeCard, styles.modeCardTeal]}
              onPress={() => {
                setReceiptMode('in-person');
                setCurrentStep('item-selection');
              }}
              activeOpacity={0.9}
            >
              <View style={styles.modeRow}>
                <View style={[styles.modeIconWrap, { backgroundColor: '#CCFBF1' }]}>
                  <UserCheckIcon color="#0D9488" width={32} height={32} />
                </View>
                <View style={styles.flex1}>
                  <View style={styles.titleRow}>
                    <Text style={styles.modeTitle}>Walk-in / Hand Delivery</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.modeBody}>
                    For materials hand-delivered or walk-in by vendor representative, bicycle, auto-rickshaw, or any
                    non-commercial mode.
                  </Text>
                  <View style={styles.tagRow}>
                    <Text style={[styles.tag, styles.tagTeal]}>No Weighbridge</Text>
                    <Text style={[styles.tag, styles.tagTeal]}>Quick Entry</Text>
                    <Text style={[styles.tag, styles.tagTeal]}>Person Details</Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>

            <View style={styles.helpCard}>
              <Text style={styles.helpTitle}>💡 Multi-PO Support</Text>
              <Text style={styles.helpLi}>• One vehicle can carry items from multiple Purchase Orders</Text>
              <Text style={styles.helpLi}>• After vehicle verification, you can select items from any PO</Text>
              <Text style={styles.helpLi}>• Each item shows its PO reference for easy mapping</Text>
              <Text style={styles.helpLi}>• Perfect for partial deliveries split across multiple vehicles</Text>
            </View>
          </View>
        )}

        {currentStep === 'vehicle-verification' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Vehicle Verification (VAHAN)</Text>
            <Text style={styles.muted}>Verify vehicle details via VAHAN Portal</Text>

            <View style={styles.infoCardBlue}>
              <AlertCircleIcon color="#2563EB" width={20} height={20} />
              <Text style={styles.infoCardBlueText}>
                This vehicle may contain materials from multiple POs. You'll select specific items after completing the
                vehicle and document process.
              </Text>
            </View>

            <Text style={styles.label}>Vehicle Registration Number *</Text>
            <View style={styles.rowGap}>
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder="e.g., TN 01 AB 1234"
                placeholderTextColor="#9CA3AF"
                value={vehicleNumber}
                onChangeText={(t: string) => setVehicleNumber(t.toUpperCase())}
                editable={!vahanVerified}
              />
              <TouchableOpacity
                style={[styles.verifyBtn, vahanVerified && styles.verifyBtnDone]}
                onPress={handleVahanVerification}
                disabled={isVerifying || vahanVerified}
              >
                {isVerifying ? (
                  <View style={styles.rowGapSm}>
                    <ActivityIndicator color="#003366" size="small" />
                    <Text style={styles.verifyBtnText}>Verifying...</Text>
                  </View>
                ) : vahanVerified ? (
                  <View style={styles.rowGapSm}>
                    <CheckIcon color="#003366" width={18} height={18} />
                    <Text style={styles.verifyBtnText}>Verified</Text>
                  </View>
                ) : (
                  <Text style={styles.verifyBtnText}>Verify</Text>
                )}
              </TouchableOpacity>
            </View>

            {vehicleInfo && vehicleInfo.status === 'verified' && (
              <View style={styles.vahanOkCard}>
                <View style={styles.vahanOkHeader}>
                  <View style={styles.vahanOkIcon}>
                    <CheckCircleIcon color="#fff" width={24} height={24} />
                  </View>
                  <View>
                    <Text style={styles.vahanOkTitle}>Vehicle Verified</Text>
                    <Text style={styles.vahanOkSub}>Details fetched from VAHAN Portal</Text>
                  </View>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Registration No:</Text>
                  <Text style={styles.kvVal}>{vehicleInfo.registrationNumber}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Owner Name:</Text>
                  <Text style={styles.kvVal}>{vehicleInfo.ownerName}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Vehicle Class:</Text>
                  <Text style={styles.kvVal}>{vehicleInfo.vehicleClass}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Maker/Model:</Text>
                  <Text style={styles.kvVal}>{vehicleInfo.makerModel}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Fuel Type:</Text>
                  <Text style={styles.kvVal}>{vehicleInfo.fuelType}</Text>
                </View>
                <View style={styles.kvRow}>
                  <Text style={styles.kvLabel}>Registration Date:</Text>
                  <Text style={styles.kvVal}>{vehicleInfo.registrationDate}</Text>
                </View>
              </View>
            )}

            <Text style={styles.label}>Driver Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter driver name"
              placeholderTextColor="#9CA3AF"
              value={driverName}
              onChangeText={setDriverName}
            />

            <Text style={styles.label}>Driver Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter phone number"
              placeholderTextColor="#9CA3AF"
              value={driverPhone}
              onChangeText={setDriverPhone}
              keyboardType="phone-pad"
            />

            <RowIconButton label="Next: Loaded Vehicle Weighbridge" onPress={handleVehicleVerificationNext} variant="primary" />
          </View>
        )}

        {currentStep === 'loaded-weighbridge' && (
          <View style={styles.section}>
            {parsedVehicle && (
              <View style={styles.cvBanner}>
                <View style={styles.cvBannerIcon}>
                  <TruckIcon color="#fff" width={24} height={24} />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.cvBannerTitle}>Commercial Vehicle GRN</Text>
                  <Text style={styles.cvBannerSub}>
                    Material receipt process for {parsedVehicle.vehicleStatus === 'grn' ? 'GRN' : 'Non-GRN'} commercial
                    vehicle
                  </Text>
                </View>
                {parsedVehicle.vehicleStatus === 'grn' && (
                  <View style={styles.grnPill}>
                    <Text style={styles.grnPillText}>GRN Vehicle</Text>
                  </View>
                )}
              </View>
            )}

            <Text style={styles.h2}>Loaded Vehicle Weighbridge</Text>
            <Text style={styles.muted}>Upload weighbridge bill and enter weight details</Text>

            <View
              style={[
                styles.summaryCard,
                parsedVehicle?.vahanVerified ? styles.summaryCardGreen : styles.summaryCardGray,
              ]}
            >
              <View style={styles.summaryTop}>
                <View style={styles.summaryTruckIcon}>
                  <TruckIcon color="#2563EB" width={24} height={24} />
                </View>
                <View style={styles.flex1}>
                  <Text style={styles.summaryReg}>{vehicleNumber}</Text>
                  <Text style={styles.summarySub}>
                    {driverName} • {driverPhone}
                  </Text>
                </View>
                {vahanVerified && (
                  <View style={styles.verifiedRow}>
                    <CheckCircleIcon color="#16A34A" width={16} height={16} />
                    <Text style={styles.verifiedTxt}>Verified</Text>
                  </View>
                )}
              </View>
              {vehicleInfo && (
                <View style={styles.vahanMini}>
                  <View style={styles.vahanMiniGrid}>
                    <View style={styles.vahanMiniItem}>
                      <Text style={styles.vahanMiniLbl}>Owner: </Text>
                      <Text style={styles.vahanMiniVal}>{vehicleInfo.ownerName}</Text>
                    </View>
                    <View style={styles.vahanMiniItem}>
                      <Text style={styles.vahanMiniLbl}>Class: </Text>
                      <Text style={styles.vahanMiniVal}>{vehicleInfo.vehicleClass}</Text>
                    </View>
                    <View style={styles.vahanMiniItem}>
                      <Text style={styles.vahanMiniLbl}>Vehicle: </Text>
                      <Text style={styles.vahanMiniVal}>{vehicleInfo.makerModel}</Text>
                    </View>
                    <View style={styles.vahanMiniItem}>
                      <Text style={styles.vahanMiniLbl}>Fuel: </Text>
                      <Text style={styles.vahanMiniVal}>{vehicleInfo.fuelType}</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={styles.uploadHero}
              onPress={() => setShowLoadedWeighbridgePicker(true)}
              activeOpacity={0.85}
            >
              <UploadIcon color="#2563EB" width={56} height={56} />
              <Text style={styles.uploadHeroTitle}>Upload Weighbridge Bill</Text>
              <Text style={styles.uploadHeroSub}>Please upload the weighbridge slip/bill for loaded vehicle</Text>
              {loadedWeighbridgeUri ? (
                <View style={styles.uploadHeroBadge}>
                  <CheckCircleIcon color="#16A34A" width={18} height={18} />
                  <Text style={styles.uploadHeroBadgeText}>Document attached</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <Text style={styles.label}>Loaded Vehicle Weight (in KG) *</Text>
            <TextInput
              style={[styles.input, styles.inputLg]}
              placeholder="e.g., 15000"
              placeholderTextColor="#9CA3AF"
              value={loadedWeight}
              onChangeText={setLoadedWeight}
              keyboardType="decimal-pad"
            />

            <Text style={styles.label}>Weighbridge Bill Photo/Document *</Text>
            {loadedWeighbridgeUri ? (
              <View style={styles.wbAttachCard}>
                {!isWeighbridgePdfFileName(loadedWeighbridgeName) ? (
                  <Image source={{ uri: loadedWeighbridgeUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                ) : (
                  <View style={styles.wbPdfRow}>
                    <FileTextIcon color="#2563EB" width={40} height={40} />
                    <Text style={styles.wbFileName} numberOfLines={2}>
                      {loadedWeighbridgeName || 'Weighbridge bill.pdf'}
                    </Text>
                  </View>
                )}
                <View style={styles.wbAttachActions}>
                  <TouchableOpacity onPress={() => setShowLoadedWeighbridgePicker(true)} activeOpacity={0.85}>
                    <Text style={styles.wbActionReplace}>Replace</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setLoadedWeighbridgeUri(null);
                      setLoadedWeighbridgeName('');
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.wbActionRemove}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.dashedBox}
                onPress={() => setShowLoadedWeighbridgePicker(true)}
                activeOpacity={0.85}
              >
                <CameraIcon color="#9CA3AF" width={40} height={40} />
                <Text style={styles.dashedHint}>Tap to capture or upload weighbridge bill</Text>
              </TouchableOpacity>
            )}

            <RowIconButton label="Next: Documents Check" onPress={handleLoadedWeighbridgeNext} variant="primary" />
          </View>
        )}

        {currentStep === 'documents-check' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Required Documents Check</Text>
            <Text style={styles.muted}>Verify and upload all required documents</Text>

            <View style={styles.docCardOrange}>
              <View style={styles.docCardTitleRow}>
                <FileTextIcon color="#EA580C" width={20} height={20} />
                <Text style={styles.docCardH3}>E-way Bill *</Text>
              </View>
              <Text style={styles.labelSm}>E-way Bill Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter 12-digit E-way Bill number"
                placeholderTextColor="#9CA3AF"
                value={ewayBillNumber}
                onChangeText={setEwayBillNumber}
                maxLength={12}
              />
              <Text style={styles.labelSm}>Validity Date</Text>
              <TouchableOpacity
                style={[styles.input, styles.dateRow]}
                onPress={() => setShowEwayValidityPicker(true)}
                activeOpacity={0.85}
              >
                <Text
                  style={[styles.flex1, styles.dateFieldValue, !ewayBillValidity.trim() && styles.dateFieldPlaceholder]}
                  numberOfLines={1}
                >
                  {ewayBillValidity.trim() ? ewayBillValidity : 'DD-MM-YYYY'}
                </Text>
                <CalendarIcon color="#EA580C" width={22} height={22} />
              </TouchableOpacity>
              <Text style={styles.labelSm}>E-way Bill copy *</Text>
              {ewayBillDocUri ? (
                <View style={[styles.wbAttachCard, styles.docAttachOrange]}>
                  {!isWeighbridgePdfFileName(ewayBillDocName) ? (
                    <Image source={{ uri: ewayBillDocUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                  ) : (
                    <View style={styles.wbPdfRow}>
                      <FileTextIcon color="#EA580C" width={40} height={40} />
                      <Text style={styles.wbFileName} numberOfLines={2}>
                        {ewayBillDocName || 'E-way bill.pdf'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.wbAttachActions}>
                    <TouchableOpacity onPress={() => setDocumentsPickerSlot('eway')} activeOpacity={0.85}>
                      <Text style={styles.wbActionReplace}>Replace</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setEwayBillDocUri(null);
                        setEwayBillDocName('');
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.wbActionRemove}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.dashedBoxOrange}
                  onPress={() => setDocumentsPickerSlot('eway')}
                  activeOpacity={0.85}
                >
                  <UploadIcon color="#EA580C" width={32} height={32} />
                  <Text style={styles.dashedHintOrange}>Tap to upload E-way Bill copy</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.docCardBlue}>
              <View style={styles.docCardTitleRow}>
                <FileCheckIcon color="#2563EB" width={20} height={20} />
                <Text style={styles.docCardH3}>Delivery Bill / DC *</Text>
              </View>
              <Text style={styles.labelSm}>Delivery Bill Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter delivery bill number"
                placeholderTextColor="#9CA3AF"
                value={deliveryBillNumber}
                onChangeText={setDeliveryBillNumber}
              />
              <Text style={styles.labelSm}>Delivery Challan (DC) Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter DC number"
                placeholderTextColor="#9CA3AF"
                value={dcNumber}
                onChangeText={setDcNumber}
              />
              <Text style={styles.labelSm}>Delivery Bill / DC copy *</Text>
              {deliveryBillDocUri ? (
                <View style={[styles.wbAttachCard, styles.docAttachBlue]}>
                  {!isWeighbridgePdfFileName(deliveryBillDocName) ? (
                    <Image source={{ uri: deliveryBillDocUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                  ) : (
                    <View style={styles.wbPdfRow}>
                      <FileCheckIcon color="#2563EB" width={40} height={40} />
                      <Text style={styles.wbFileName} numberOfLines={2}>
                        {deliveryBillDocName || 'Delivery or DC.pdf'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.wbAttachActions}>
                    <TouchableOpacity onPress={() => setDocumentsPickerSlot('delivery')} activeOpacity={0.85}>
                      <Text style={styles.wbActionReplace}>Replace</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setDeliveryBillDocUri(null);
                        setDeliveryBillDocName('');
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.wbActionRemove}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.dashedBoxBlue}
                  onPress={() => setDocumentsPickerSlot('delivery')}
                  activeOpacity={0.85}
                >
                  <UploadIcon color="#2563EB" width={32} height={32} />
                  <Text style={styles.dashedHintBlue}>Tap to upload Delivery Bill / DC</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.docCardWhite}>
              <View style={styles.docCardTitleRow}>
                <FileTextIcon color="#4B5563" width={20} height={20} />
                <Text style={styles.docCardH3}>Tax Invoice (Optional)</Text>
              </View>
              <Text style={styles.labelSm}>Invoice Number</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter invoice number"
                placeholderTextColor="#9CA3AF"
                value={invoiceNumber}
                onChangeText={setInvoiceNumber}
              />
              <Text style={styles.labelSm}>Invoice copy {invoiceNumber.trim() ? '(required with invoice #)' : '(optional)'}</Text>
              {invoiceDocUri ? (
                <View style={[styles.wbAttachCard, styles.docAttachGray]}>
                  {!isWeighbridgePdfFileName(invoiceDocName) ? (
                    <Image source={{ uri: invoiceDocUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                  ) : (
                    <View style={styles.wbPdfRow}>
                      <FileTextIcon color="#4B5563" width={40} height={40} />
                      <Text style={styles.wbFileName} numberOfLines={2}>
                        {invoiceDocName || 'Invoice.pdf'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.wbAttachActions}>
                    <TouchableOpacity onPress={() => setDocumentsPickerSlot('invoice')} activeOpacity={0.85}>
                      <Text style={styles.wbActionReplace}>Replace</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setInvoiceDocUri(null);
                        setInvoiceDocName('');
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.wbActionRemove}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.dashedBox}
                  onPress={() => setDocumentsPickerSlot('invoice')}
                  activeOpacity={0.85}
                >
                  <UploadIcon color="#4B5563" width={32} height={32} />
                  <Text style={styles.dashedHint}>Tap to upload invoice copy</Text>
                </TouchableOpacity>
              )}
            </View>

            <RowIconButton label="Next: Unloading Process" onPress={handleDocumentsCheckNext} variant="primary" />
          </View>
        )}

        {currentStep === 'unloading-process' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Unloading Process</Text>
            <Text style={styles.muted}>Record unloading details and timing</Text>

            <View style={styles.uploadHero}>
              <RefreshCwIcon color="#2563EB" width={56} height={56} />
              <Text style={styles.uploadHeroTitleBlue}>Material unloading in progress</Text>
            </View>

            <Text style={styles.label}>Unloading Start Time *</Text>
            <TouchableOpacity
              style={[styles.input, styles.dateRow]}
              onPress={() => setShowUnloadingStartPicker(true)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.flex1,
                  styles.dateFieldValue,
                  !unloadingStartTime.trim() && styles.dateFieldPlaceholder,
                ]}
                numberOfLines={1}
              >
                {unloadingStartTime.trim() ? unloadingStartTime : '--:-- --'}
              </Text>
              <ClockIcon color="#2563EB" width={22} height={22} />
            </TouchableOpacity>

            <Text style={styles.label}>Unloading End Time</Text>
            <TouchableOpacity
              style={[styles.input, styles.dateRow]}
              onPress={() => setShowUnloadingEndPicker(true)}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.flex1,
                  styles.dateFieldValue,
                  !unloadingEndTime.trim() && styles.dateFieldPlaceholder,
                ]}
                numberOfLines={1}
              >
                {unloadingEndTime.trim() ? unloadingEndTime : '--:-- --'}
              </Text>
              <ClockIcon color="#2563EB" width={22} height={22} />
            </TouchableOpacity>

            <Text style={styles.label}>Unloading photos / document *</Text>
            {unloadingPhotosUri ? (
              <View style={[styles.wbAttachCard, styles.docAttachGray]}>
                {!isWeighbridgePdfFileName(unloadingPhotosName) ? (
                  <Image source={{ uri: unloadingPhotosUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                ) : (
                  <View style={styles.wbPdfRow}>
                    <FileTextIcon color="#2563EB" width={40} height={40} />
                    <Text style={styles.wbFileName} numberOfLines={2}>
                      {unloadingPhotosName || 'Unloading document.pdf'}
                    </Text>
                  </View>
                )}
                <View style={styles.wbAttachActions}>
                  <TouchableOpacity onPress={() => setShowUnloadingPhotosPicker(true)} activeOpacity={0.85}>
                    <Text style={styles.wbActionReplace}>Replace</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setUnloadingPhotosUri(null);
                      setUnloadingPhotosName('');
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.wbActionRemove}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.dashedBox}
                onPress={() => setShowUnloadingPhotosPicker(true)}
                activeOpacity={0.85}
              >
                <CameraIcon color="#9CA3AF" width={40} height={40} />
                <Text style={styles.dashedHint}>Tap to capture, pick from gallery, or upload PDF</Text>
              </TouchableOpacity>
            )}

            <RowIconButton label="Next: Empty Vehicle Weighbridge" onPress={handleUnloadingProcessNext} variant="primary" />
          </View>
        )}

        {currentStep === 'empty-weighbridge' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Empty Vehicle Weighbridge</Text>
            <Text style={styles.muted}>Upload weighbridge bill and enter weight details</Text>

            <View style={styles.loadedWeightCard}>
              <View>
                <Text style={styles.loadedWeightLbl}>Loaded Weight</Text>
                <Text style={styles.loadedWeightVal}>{loadedWeight} KG</Text>
              </View>
              <ScaleIcon color="#2563EB" width={40} height={40} />
            </View>

            <TouchableOpacity
              style={styles.uploadHero}
              onPress={() => setShowEmptyWeighbridgePicker(true)}
              activeOpacity={0.85}
            >
              <UploadIcon color="#2563EB" width={56} height={56} />
              <Text style={styles.uploadHeroTitle}>Upload Weighbridge Bill</Text>
              <Text style={styles.uploadHeroSub}>Please upload the weighbridge slip/bill for empty vehicle</Text>
              {emptyWeighbridgeUri ? (
                <View style={styles.uploadHeroBadge}>
                  <CheckCircleIcon color="#16A34A" width={18} height={18} />
                  <Text style={styles.uploadHeroBadgeText}>Document attached</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <Text style={styles.label}>Empty Vehicle Weight (in KG) *</Text>
            <TextInput
              style={[styles.input, styles.inputLg]}
              placeholder="e.g., 8000"
              placeholderTextColor="#9CA3AF"
              value={emptyWeight}
              onChangeText={setEmptyWeight}
              keyboardType="decimal-pad"
            />

            {emptyWeight && loadedWeight ? (
              <View style={styles.netCard}>
                <Text style={styles.netLbl}>Calculated Net Weight</Text>
                <Text style={styles.netVal}>{(parseFloat(loadedWeight) - parseFloat(emptyWeight)).toFixed(2)} KG</Text>
                <Text style={styles.netSub}>
                  Loaded ({loadedWeight} KG) - Empty ({emptyWeight} KG)
                </Text>
              </View>
            ) : null}

            <Text style={styles.label}>Weighbridge Bill Photo/Document *</Text>
            {emptyWeighbridgeUri ? (
              <View style={styles.wbAttachCard}>
                {!isWeighbridgePdfFileName(emptyWeighbridgeName) ? (
                  <Image source={{ uri: emptyWeighbridgeUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                ) : (
                  <View style={styles.wbPdfRow}>
                    <FileTextIcon color="#2563EB" width={40} height={40} />
                    <Text style={styles.wbFileName} numberOfLines={2}>
                      {emptyWeighbridgeName || 'Weighbridge bill.pdf'}
                    </Text>
                  </View>
                )}
                <View style={styles.wbAttachActions}>
                  <TouchableOpacity onPress={() => setShowEmptyWeighbridgePicker(true)} activeOpacity={0.85}>
                    <Text style={styles.wbActionReplace}>Replace</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setEmptyWeighbridgeUri(null);
                      setEmptyWeighbridgeName('');
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.wbActionRemove}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.dashedBox}
                onPress={() => setShowEmptyWeighbridgePicker(true)}
                activeOpacity={0.85}
              >
                <CameraIcon color="#9CA3AF" width={40} height={40} />
                <Text style={styles.dashedHint}>Tap to capture or upload weighbridge bill</Text>
              </TouchableOpacity>
            )}

            <RowIconButton
              label="Next: Select Materials from POs"
              onPress={handleEmptyWeighbridgeNext}
              variant="primary"
            />
          </View>
        )}

        {currentStep === 'item-selection' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Select Material Items</Text>
            <Text style={styles.muted}>
              {receiptMode === 'vehicle'
                ? 'Select items from any PO that are in this delivery'
                : `Select items received via ${receiptMode === 'courier'
                  ? 'courier service'
                  : receiptMode === 'bike'
                    ? 'bike/two-wheeler'
                    : 'walk-in/hand delivery'
                }`}
            </Text>

            {receiptMode !== 'vehicle' && (
              <View style={styles.bannerGreen}>
                {receiptMode === 'courier' && <MailIcon color="#16A34A" width={24} height={24} />}
                {receiptMode === 'bike' && <BikeIcon color="#16A34A" width={24} height={24} />}
                {receiptMode === 'in-person' && <UserCheckIcon color="#16A34A" width={24} height={24} />}
                <View style={styles.flex1}>
                  <Text style={styles.bannerGreenTitle}>
                    {receiptMode === 'courier' && 'Courier Receipt'}
                    {receiptMode === 'bike' && 'Bike/Two-Wheeler Receipt'}
                    {receiptMode === 'in-person' && 'Walk-in Receipt'}
                  </Text>
                  <Text style={styles.bannerGreenBody}>
                    Weighbridge not required for this receipt mode. Proceed directly to item selection and quality
                    check.
                  </Text>
                </View>
              </View>
            )}

            {receiptMode === 'vehicle' && (
              <View style={styles.infoCardMix}>
                <PackageIcon color="#2563EB" width={20} height={20} />
                <Text style={styles.infoCardMixText}>
                  <Text style={{ fontWeight: '700' }}>Multi-PO Support: </Text>
                  This vehicle may contain items from different Purchase Orders. Select all items that are part of this
                  delivery.
                </Text>
              </View>
            )}

            <View style={styles.warnCard}>
              <AlertCircleIcon color="#EA580C" width={20} height={20} />
              <Text style={styles.warnCardText}>
                <Text style={{ fontWeight: '700' }}>Same Material in Multiple POs: </Text>
                Items marked with &quot;X POs&quot; badge exist in multiple Purchase Orders. Select from the correct PO
                based on the delivery documents.
              </Text>
            </View>

            <View style={styles.searchWrap}>
              <View style={styles.searchIcon}>
                <SearchIcon color="#9CA3AF" width={20} height={20} />
              </View>
              <TextInput
                style={styles.searchInput}
                placeholder="Search by material, PO number, or vendor..."
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <View style={styles.viewToggleRow}>
              <Text style={styles.viewLbl}>View:</Text>
              <View style={styles.toggleBg}>
                <TouchableOpacity
                  style={[styles.toggleBtn, groupingMode === 'by-item' && styles.toggleBtnOn]}
                  onPress={() => setGroupingMode('by-item')}
                >
                  <Text style={[styles.toggleBtnTxt, groupingMode === 'by-item' && styles.toggleBtnTxtOn]}>By Item</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.toggleBtn, groupingMode === 'by-po' && styles.toggleBtnOn]}
                  onPress={() => setGroupingMode('by-po')}
                >
                  <Text style={[styles.toggleBtnTxt, groupingMode === 'by-po' && styles.toggleBtnTxtOn]}>By PO</Text>
                </TouchableOpacity>
              </View>
            </View>

            {groupingMode === 'by-item' && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.poChipsScroll}
                nestedScrollEnabled
              >
                <View style={styles.poChipsRow}>
                  <FilterIcon color="#6B7280" width={16} height={16} />
                  <TouchableOpacity
                    style={[styles.chip, selectedPOFilter === 'all' && styles.chipOn]}
                    onPress={() => setSelectedPOFilter('all')}
                  >
                    <Text style={[styles.chipTxt, selectedPOFilter === 'all' && styles.chipTxtOn]}>All POs</Text>
                  </TouchableOpacity>
                  {uniquePOs.map((po) => (
                    <TouchableOpacity
                      key={po.poNumber}
                      style={[styles.chip, selectedPOFilter === po.poNumber && styles.chipOn]}
                      onPress={() => setSelectedPOFilter(po.poNumber)}
                    >
                      <Text style={[styles.chipTxt, selectedPOFilter === po.poNumber && styles.chipTxtOn]}>
                        {po.poNumber}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            )}

            {groupingMode === 'by-item' ? (
              <View style={{ gap: 12 }}>
                {filteredItems.map((item) => {
                  const isSelected = selectedItems.some((si: SelectedMaterialItem) => si.id === item.id);
                  const duplicatePOs = getDuplicatePOsForMaterial(item.materialName);
                  const hasDuplicates = duplicatePOs.length > 1;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.itemCard, isSelected && styles.itemCardOn]}
                      onPress={() => toggleItemSelection(item)}
                      activeOpacity={0.85}
                    >
                      <View style={styles.itemRow}>
                        <View style={[styles.checkbox, isSelected && styles.checkboxOn]}>
                          {isSelected && <CheckIcon color="#fff" width={16} height={16} />}
                        </View>
                        {item.poReferencePhoto ? (
                          <View style={styles.thumbWrap}>
                            <Image source={{ uri: item.poReferencePhoto }} style={styles.thumb} />
                            {hasDuplicates && (
                              <View style={styles.dupBadge}>
                                <Text style={styles.dupBadgeTxt}>{duplicatePOs.length}</Text>
                              </View>
                            )}
                          </View>
                        ) : null}
                        <View style={styles.flex1}>
                          <View style={styles.itemTitleRow}>
                            <Text style={styles.itemTitle} numberOfLines={2}>
                              {item.materialName}
                            </Text>
                            {hasDuplicates && (
                              <View style={styles.poBadgeSm}>
                                <Text style={styles.poBadgeSmTxt}>{duplicatePOs.length} POs</Text>
                              </View>
                            )}
                            {!item.poReferencePhoto && <ImageIcon color="#9CA3AF" width={18} height={18} />}
                          </View>
                          <Text style={styles.itemDesc} numberOfLines={2}>
                            {item.description}
                          </Text>
                          <View style={styles.badgeRow}>
                            <View style={styles.poBadge}>
                              <Text style={styles.poBadgeTxt}>{item.poNumber}</Text>
                            </View>
                            <Text style={styles.vendorTxt}>• {item.vendor}</Text>
                          </View>
                          {hasDuplicates && (
                            <Text style={styles.alsoTxt} numberOfLines={2}>
                              Also in: {duplicatePOs.filter((po) => po !== item.poNumber).join(', ')}
                            </Text>
                          )}
                          <View style={styles.qtyRow}>
                            <Text style={styles.qtyTxt}>
                              Ordered:{' '}
                              <Text style={styles.qtyBold}>
                                {item.orderedQty} {item.unit}
                              </Text>
                            </Text>
                            <Text style={styles.balTxt}>
                              Balance:{' '}
                              <Text style={styles.balBold}>
                                {item.balanceQty} {item.unit}
                              </Text>
                            </Text>
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
                {filteredItems.length === 0 && (
                  <View style={styles.emptyCard}>
                    <PackageIcon color="#D1D5DB" width={48} height={48} />
                    <Text style={styles.emptyTxt}>No items found matching your search</Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={{ gap: 16 }}>
                {uniquePOs.map((po) => {
                  const poItems = filteredItems.filter((i) => i.poNumber === po.poNumber);
                  if (poItems.length === 0) return null;
                  const selectedCount = poItems.filter((i: MaterialItemWithPO) =>
                    selectedItems.some((si: SelectedMaterialItem) => si.id === i.id)
                  ).length;
                  return (
                    <View key={po.poNumber} style={styles.poGroupCard}>
                      <View style={styles.poGroupHeader}>
                        {poItems[0].poReferencePhoto ? (
                          <Image source={{ uri: poItems[0].poReferencePhoto }} style={styles.poHeaderThumb} />
                        ) : null}
                        <View style={styles.flex1}>
                          <Text style={styles.poHeaderNum}>{po.poNumber}</Text>
                          <Text style={styles.poHeaderVendor}>{po.vendor}</Text>
                          <Text style={styles.poHeaderMeta}>
                            {poItems.length} item{poItems.length !== 1 ? 's' : ''}
                            {selectedCount > 0 ? ` • ${selectedCount} selected` : ''}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.poGroupBody}>
                        {poItems.map((item) => {
                          const isSelected = selectedItems.some((si: SelectedMaterialItem) => si.id === item.id);
                          const duplicatePOs = getDuplicatePOsForMaterial(item.materialName);
                          const hasDuplicates = duplicatePOs.length > 1;
                          return (
                            <TouchableOpacity
                              key={item.id}
                              style={[styles.poItemCard, isSelected && styles.poItemCardOn]}
                              onPress={() => toggleItemSelection(item)}
                              activeOpacity={0.85}
                            >
                              <View style={styles.itemRow}>
                                <View style={[styles.checkboxSm, isSelected && styles.checkboxOn]}>
                                  {isSelected && <CheckIcon color="#fff" width={14} height={14} />}
                                </View>
                                <View style={styles.flex1}>
                                  <View style={styles.rowStart}>
                                    <Text style={styles.itemTitle}>{item.materialName}</Text>
                                    {hasDuplicates && (
                                      <View style={styles.poBadgeSm}>
                                        <Text style={styles.poBadgeSmTxt}>{duplicatePOs.length} POs</Text>
                                      </View>
                                    )}
                                  </View>
                                  <Text style={styles.itemDesc}>
                                    {item.description}
                                    {hasDuplicates ? (
                                      <Text style={styles.alsoInline}>
                                        {' '}
                                        (Also in: {duplicatePOs.filter((p) => p !== item.poNumber).join(', ')})
                                      </Text>
                                    ) : null}
                                  </Text>
                                  <View style={styles.qtyRow}>
                                    <Text style={styles.qtyTxt}>
                                      Ordered:{' '}
                                      <Text style={styles.qtyBold}>
                                        {item.orderedQty} {item.unit}
                                      </Text>
                                    </Text>
                                    <Text style={styles.balTxt}>
                                      Balance:{' '}
                                      <Text style={styles.balBold}>
                                        {item.balanceQty} {item.unit}
                                      </Text>
                                    </Text>
                                  </View>
                                </View>
                              </View>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>
                  );
                })}
                {filteredItems.length === 0 && (
                  <View style={styles.emptyCard}>
                    <PackageIcon color="#D1D5DB" width={48} height={48} />
                    <Text style={styles.emptyTxt}>No items found matching your search</Text>
                  </View>
                )}
              </View>
            )}

            {selectedItems.length > 0 && (
              <View style={styles.selectedSummary}>
                <View style={styles.rowGapSm}>
                  <CheckCircleIcon color="#16A34A" width={20} height={20} />
                  <Text style={styles.selectedSummaryTxt}>
                    {selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected
                  </Text>
                </View>
                <Text style={styles.selectedPoCount}>
                  {
                    Object.keys(
                      selectedItems.reduce<Record<string, boolean>>(
                        (acc, item: SelectedMaterialItem) => ({ ...acc, [item.poNumber]: true }),
                        {}
                      )
                    ).length
                  }{' '}
                  PO(s)
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.fullBtn, styles.btnPrimary, selectedItems.length === 0 && styles.btnDisabled]}
              onPress={handleItemSelectionNext}
              disabled={selectedItems.length === 0}
              activeOpacity={0.85}
            >
              <View style={styles.btnInnerRow}>
                <Text style={[styles.fullBtnText, styles.btnPrimaryText]}>
                  Next: Material Details ({selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''})
                </Text>
                <ChevronRightIcon color="#fff" width={20} height={20} />
              </View>
            </TouchableOpacity>
          </View>
        )}

        {currentStep === 'material-details' && currentItem && (
          <View style={styles.section}>
            <Text style={styles.h2}>Material Receipt Details</Text>
            <Text style={styles.muted}>
              Item {currentItemIndex + 1} of {selectedItems.length}
            </Text>

            <View style={styles.curItemCard}>
              <View style={styles.curItemTop}>
                {currentItem.poReferencePhoto ? (
                  <Image source={{ uri: currentItem.poReferencePhoto }} style={styles.curThumb} />
                ) : null}
                <View style={styles.flex1}>
                  <Text style={styles.curMatTitle}>{currentItem.materialName}</Text>
                  <Text style={styles.curMatDesc}>{currentItem.description}</Text>
                  <View style={styles.badgeRow}>
                    <View style={styles.poBadge}>
                      <Text style={styles.poBadgeTxt}>{currentItem.poNumber}</Text>
                    </View>
                    <Text style={styles.vendorTxt}>{currentItem.vendor}</Text>
                  </View>
                </View>
              </View>
              <Text style={styles.balanceLine}>
                Balance: {currentItem.balanceQty} {currentItem.unit}
              </Text>
            </View>

            {netWeight ? (
              <View style={styles.netWeightSummary}>
                <View>
                  <Text style={styles.netSumLbl}>Total Net Weight (All Materials)</Text>
                  <Text style={styles.netSumVal}>{netWeight} KG</Text>
                </View>
                <PackageIcon color="#4B5563" width={32} height={32} />
              </View>
            ) : null}

            <Text style={styles.label}>Received Quantity *</Text>
            <View style={styles.rowGap}>
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder="Enter quantity"
                placeholderTextColor="#9CA3AF"
                value={currentItem.receivingQty ? String(currentItem.receivingQty) : ''}
                onChangeText={updateItemQuantity}
                keyboardType="decimal-pad"
              />
              <View style={styles.unitBox}>
                <Text style={styles.unitBoxTxt}>{currentItem.unit}</Text>
              </View>
            </View>
            {currentItem.receivingQty > currentItem.balanceQty && (
              <Text style={styles.errTxt}>
                Quantity exceeds balance of {currentItem.balanceQty} {currentItem.unit}
              </Text>
            )}

            <View style={styles.dotsRow}>
              {selectedItems.map((_: SelectedMaterialItem, idx: number) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    idx === currentItemIndex ? styles.dotActive : idx < currentItemIndex ? styles.dotDone : styles.dotIdle,
                  ]}
                />
              ))}
            </View>

            <RowIconButton label="Next: Quality Check" onPress={handleMaterialDetailsNext} variant="primary" />
          </View>
        )}

        {currentStep === 'quality-check' && currentItem && (
          <View style={styles.section}>
            <Text style={styles.h2}>Quality Inspection</Text>
            <Text style={styles.muted}>
              Item {currentItemIndex + 1} of {selectedItems.length}
            </Text>

            <View style={styles.curItemCard}>
              <View style={styles.badgeRow}>
                <View style={styles.poBadge}>
                  <Text style={styles.poBadgeTxt}>{currentItem.poNumber}</Text>
                </View>
                <Text style={styles.vendorTxt}>{currentItem.vendor}</Text>
              </View>
              <Text style={styles.curMatTitle}>{currentItem.materialName}</Text>
              <Text style={styles.curMatDesc}>
                Receiving: {currentItem.receivingQty} {currentItem.unit}
              </Text>
            </View>

            <Text style={styles.label}>Quality Status *</Text>

            <TouchableOpacity
              style={[
                styles.qualityOption,
                currentItem.qualityStatus === 'approved' ? styles.qualityOptOk : styles.qualityOptIdle,
              ]}
              onPress={() => updateItemQuality('approved', currentItem.qualityRemarks || '')}
              activeOpacity={0.9}
            >
              <View style={styles.qualityRow}>
                <View
                  style={[
                    styles.qualityCircle,
                    currentItem.qualityStatus === 'approved' ? styles.qualityCircleOk : styles.qualityCircleGray,
                  ]}
                >
                  <CheckCircleIcon color={currentItem.qualityStatus === 'approved' ? '#fff' : '#9CA3AF'} width={24} height={24} />
                </View>
                <View>
                  <Text style={styles.qualityTitle}>Approved</Text>
                  <Text style={styles.qualitySub}>Material meets quality standards</Text>
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.qualityOption,
                currentItem.qualityStatus === 'rejected' ? styles.qualityOptBad : styles.qualityOptIdle,
              ]}
              onPress={() => updateItemQuality('rejected', currentItem.qualityRemarks || '')}
              activeOpacity={0.9}
            >
              <View style={styles.qualityRow}>
                <View
                  style={[
                    styles.qualityCircle,
                    currentItem.qualityStatus === 'rejected' ? styles.qualityCircleBad : styles.qualityCircleGray,
                  ]}
                >
                  <AlertCircleIcon color={currentItem.qualityStatus === 'rejected' ? '#fff' : '#9CA3AF'} width={24} height={24} />
                </View>
                <View>
                  <Text style={styles.qualityTitle}>Rejected</Text>
                  <Text style={styles.qualitySub}>Material does not meet standards</Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={[styles.reviewCard, { marginTop: 8, padding: 12 }]}>
              <Text style={styles.label}>QC Required *</Text>
              <View style={styles.rowGap}>
                <TouchableOpacity
                  style={[styles.flex1, styles.input, styles.verifyBtn, currentItem.qcRequired === 'Yes' ? { backgroundColor: '#003366' } : { backgroundColor: '#F3F4F6' }]}
                  onPress={() => updateItemQCRequired('Yes')}
                >
                  <Text style={[styles.verifyBtnText, currentItem.qcRequired === 'Yes' ? { color: '#fff' } : { color: '#4B5563' }]}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.flex1, styles.input, styles.verifyBtn, currentItem.qcRequired === 'No' ? { backgroundColor: '#003366' } : { backgroundColor: '#F3F4F6' }]}
                  onPress={() => updateItemQCRequired('No')}
                >
                  <Text style={[styles.verifyBtnText, currentItem.qcRequired === 'No' ? { color: '#fff' } : { color: '#4B5563' }]}>No</Text>
                </TouchableOpacity>
              </View>

              {currentItem.qcRequired === 'Yes' && (
                <View style={{ marginTop: 12 }}>
                  <Text style={styles.label}>QC Location *</Text>
                  <TouchableOpacity
                    style={[styles.input, styles.dateRow]}
                    onPress={() => setShowQCLocationPicker(true)}
                  >
                    <Text style={[styles.flex1, styles.dateFieldValue, !currentItem.qcLocationId && styles.dateFieldPlaceholder]}>
                      {currentItem.qcLocationId || 'Select QC Location'}
                    </Text>
                    <ChevronRightIcon color="#6B7280" width={20} height={20} />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <Text style={styles.label}>
              Quality Remarks {currentItem.qualityStatus === 'rejected' ? '*' : ''}
            </Text>
            <TextInput
              style={styles.textArea}
              placeholder="Enter quality inspection notes..."
              placeholderTextColor="#9CA3AF"
              value={currentItem.qualityRemarks || ''}
              onChangeText={(t: string) => updateItemQuality(currentItem.qualityStatus || 'approved', t)}
              multiline
            />

            <Text style={styles.label}>Material quality photo / document *</Text>
            {currentItem.qualityDocUri ? (
              <View style={[styles.wbAttachCard, styles.docAttachGray]}>
                {!isWeighbridgePdfFileName(currentItem.qualityDocName || '') ? (
                  <Image source={{ uri: currentItem.qualityDocUri }} style={styles.wbPreviewImg} resizeMode="cover" />
                ) : (
                  <View style={styles.wbPdfRow}>
                    <FileTextIcon color="#2563EB" width={40} height={40} />
                    <Text style={styles.wbFileName} numberOfLines={2}>
                      {currentItem.qualityDocName || 'Quality document.pdf'}
                    </Text>
                  </View>
                )}
                <View style={styles.wbAttachActions}>
                  <TouchableOpacity onPress={() => setShowQualityDocPicker(true)} activeOpacity={0.85}>
                    <Text style={styles.wbActionReplace}>Replace</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => patchItemQualityDoc(currentItemIndex, null, '')}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.wbActionRemove}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.dashedBox}
                onPress={() => setShowQualityDocPicker(true)}
                activeOpacity={0.85}
              >
                <CameraIcon color="#9CA3AF" width={40} height={40} />
                <Text style={styles.dashedHint}>Tap to capture, pick from gallery, or upload PDF</Text>
              </TouchableOpacity>
            )}

            <View style={styles.dotsRow}>
              {selectedItems.map((_: SelectedMaterialItem, idx: number) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    idx === currentItemIndex ? styles.dotActive : idx < currentItemIndex ? styles.dotDone : styles.dotIdle,
                  ]}
                />
              ))}
            </View>

            <TouchableOpacity style={[styles.fullBtn, styles.btnPrimary]} onPress={handleQualityCheckNext} activeOpacity={0.85}>
              <View style={styles.btnInnerRow}>
                <Text style={[styles.fullBtnText, styles.btnPrimaryText]}>
                  {currentItemIndex < selectedItems.length - 1 ? 'Next Item: Material Details' : 'Next: Review & Submit'}
                </Text>
                <ChevronRightIcon color="#fff" width={20} height={20} />
              </View>
            </TouchableOpacity>
          </View>
        )}

        {currentStep === 'review' && (
          <View style={styles.section}>
            <Text style={styles.h2}>Review GRN Details</Text>
            <Text style={styles.muted}>Verify all information before submission</Text>

            <View style={styles.reviewCard}>
              <Text style={styles.reviewSecLbl}>Receipt Mode</Text>
              <View style={styles.rowGapSm}>
                {receiptMode === 'vehicle' && <TruckIcon color="#2563EB" width={18} height={18} />}
                {receiptMode === 'courier' && <MailIcon color="#9333EA" width={18} height={18} />}
                {receiptMode === 'bike' && <BikeIcon color="#EA580C" width={18} height={18} />}
                {receiptMode === 'in-person' && <UserCheckIcon color="#0D9488" width={18} height={18} />}
                <Text style={styles.reviewStrong}>
                  {receiptMode === 'vehicle' && 'Commercial Vehicle'}
                  {receiptMode === 'courier' && 'Courier Service'}
                  {receiptMode === 'bike' && 'Bike/Two-Wheeler'}
                  {receiptMode === 'in-person' && 'Walk-in/Hand Delivery'}
                </Text>
              </View>

              {receiptMode === 'vehicle' && (
                <>
                  <View style={styles.hr} />
                  <Text style={styles.reviewSecLbl}>Vehicle Details</Text>
                  <View style={styles.reviewGrid}>
                    <Text style={styles.reviewCell}>
                      <Text style={styles.reviewMuted}>Vehicle No: </Text>
                      <Text style={styles.reviewStrong}>{vehicleNumber}</Text>
                    </Text>
                    <Text style={styles.reviewCell}>
                      <Text style={styles.reviewMuted}>Driver: </Text>
                      <Text style={styles.reviewStrong}>{driverName}</Text>
                    </Text>
                  </View>
                  <View style={styles.hr} />
                  <Text style={styles.reviewSecLbl}>Weighbridge Details</Text>
                  <View style={styles.reviewWeighbridgeRow}>
                    <View style={styles.reviewWeighbridgeCell}>
                      <Text style={styles.reviewMuted}>Loaded Weight</Text>
                      <Text style={[styles.reviewStrong, styles.reviewWeighbridgeValue]} numberOfLines={1}>
                        {loadedWeight} KG
                      </Text>
                    </View>
                    <View style={styles.reviewWeighbridgeCell}>
                      <Text style={styles.reviewMuted}>Empty Weight</Text>
                      <Text style={[styles.reviewStrong, styles.reviewWeighbridgeValue]} numberOfLines={1}>
                        {emptyWeight} KG
                      </Text>
                    </View>
                    <View style={styles.reviewWeighbridgeCell}>
                      <Text style={styles.reviewMuted}>Net Weight</Text>
                      <Text style={[styles.reviewNet, styles.reviewWeighbridgeNet]} numberOfLines={1}>
                        {netWeight} KG
                      </Text>
                    </View>
                  </View>
                  <View style={styles.hr} />
                  <Text style={styles.reviewSecLbl}>Documents</Text>
                  <View style={{ gap: 6 }}>
                    <View style={styles.kvRow}>
                      <Text style={styles.reviewMuted}>E-way Bill:</Text>
                      <Text style={styles.reviewStrong}>{ewayBillNumber}</Text>
                    </View>
                    {deliveryBillNumber ? (
                      <View style={styles.kvRow}>
                        <Text style={styles.reviewMuted}>Delivery Bill:</Text>
                        <Text style={styles.reviewStrong}>{deliveryBillNumber}</Text>
                      </View>
                    ) : null}
                    {dcNumber ? (
                      <View style={styles.kvRow}>
                        <Text style={styles.reviewMuted}>DC Number:</Text>
                        <Text style={styles.reviewStrong}>{dcNumber}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.hr} />
                </>
              )}

              <Text style={styles.reviewSecLbl}>
                Material Items ({selectedItems.length} items from {Object.keys(selectedItemsByPO).length} PO
                {Object.keys(selectedItemsByPO).length !== 1 ? 's' : ''})
              </Text>
              {Object.values(selectedItemsByPO).map((poGroup, poIdx) => (
                <View key={poIdx} style={styles.poReviewBlock}>
                  <View style={styles.poReviewHeader}>
                    <View style={styles.poBadge}>
                      <Text style={styles.poBadgeTxt}>{poGroup.poNumber}</Text>
                    </View>
                    <Text style={styles.vendorTxt}>{poGroup.vendor}</Text>
                    <Text style={styles.poReviewCount}>
                      {poGroup.items.length} item{poGroup.items.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  {poGroup.items.map((item) => (
                    <View key={item.id} style={styles.poReviewItem}>
                      <View style={styles.itemTitleRow}>
                        <View style={styles.flex1}>
                          <Text style={styles.itemTitle}>{item.materialName}</Text>
                          <Text style={styles.itemDesc}>{item.description}</Text>
                        </View>
                        <View
                          style={[
                            styles.qPill,
                            item.qualityStatus === 'approved' ? styles.qPillOk : styles.qPillBad,
                          ]}
                        >
                          <Text
                            style={[
                              styles.qPillTxt,
                              item.qualityStatus === 'approved' ? styles.qPillTxtOk : styles.qPillTxtBad,
                            ]}
                          >
                            {item.qualityStatus}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.reviewQty}>
                        Quantity:{' '}
                        <Text style={styles.reviewStrong}>
                          {item.receivingQty} {item.unit}
                        </Text>
                      </Text>
                      {item.qualityRemarks ? (
                        <Text style={styles.remarksItalic}>{item.qualityRemarks}</Text>
                      ) : null}
                      {item.qualityDocName ? (
                        <Text style={styles.reviewMuted}>
                          QC attachment: {item.qualityDocName}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              ))}
            </View>

            <View style={[styles.reviewCard, { marginTop: 16 }]}>
              <Text style={styles.reviewSecLbl}>Receiving Location *</Text>
              <TouchableOpacity
                style={[styles.input, styles.dateRow, !receivingLocation && { borderColor: '#EF4444' }]}
                onPress={() => setShowReceivingLocationPicker(true)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.flex1,
                    styles.dateFieldValue,
                    !receivingLocationLabel && styles.dateFieldPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {receivingLocationLabel || 'Select Receiving Location'}
                </Text>
                <PackageIcon color="#2563EB" width={20} height={20} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[
                styles.fullBtn,
                styles.btnGreen,
                (!receivingLocation || isSubmitting) && styles.btnDisabled,
              ]}
              onPress={handleSubmit}
              disabled={!receivingLocation || isSubmitting}
              activeOpacity={0.85}
            >
              <View style={styles.btnInnerRow}>
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <CheckIcon color="#fff" width={20} height={20} />
                )}
                <Text style={[styles.fullBtnText, styles.btnGreenText]}>
                  {isSubmitting ? 'Submitting...' : `Submit GRN for ${selectedItems.length} Item${selectedItems.length !== 1 ? 's' : ''}`}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={showLoadedWeighbridgePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLoadedWeighbridgePicker(false)}
      >
        <TouchableOpacity
          style={styles.docPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowLoadedWeighbridgePicker(false)}
        >
          <View style={styles.docPickerSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.docPickerHeader}>
              <Text style={styles.docPickerTitle}>Loaded weighbridge bill</Text>
              <TouchableOpacity onPress={() => setShowLoadedWeighbridgePicker(false)} style={styles.docPickerClose}>
                <XIcon width={22} height={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.docPickerSub}>Photo from camera, gallery, or PDF (max 5 MB)</Text>
            <View style={styles.docPickerBtns}>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleLoadedWeighbridgeCamera()}
                activeOpacity={0.9}
              >
                <CameraIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Take photo</Text>
                  <Text style={styles.docPickerBtnSub}>Camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleLoadedWeighbridgeGallery()}
                activeOpacity={0.9}
              >
                <ImageIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Gallery</Text>
                  <Text style={styles.docPickerBtnSub}>Existing image</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={handleLoadedWeighbridgePdfSelect}
                activeOpacity={0.9}
              >
                <UploadIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>PDF</Text>
                  <Text style={styles.docPickerBtnSub}>Pick document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showEmptyWeighbridgePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmptyWeighbridgePicker(false)}
      >
        <TouchableOpacity
          style={styles.docPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowEmptyWeighbridgePicker(false)}
        >
          <View style={styles.docPickerSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.docPickerHeader}>
              <Text style={styles.docPickerTitle}>Empty weighbridge bill</Text>
              <TouchableOpacity onPress={() => setShowEmptyWeighbridgePicker(false)} style={styles.docPickerClose}>
                <XIcon width={22} height={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.docPickerSub}>Photo from camera, gallery, or PDF (max 5 MB)</Text>
            <View style={styles.docPickerBtns}>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleEmptyWeighbridgeCamera()}
                activeOpacity={0.9}
              >
                <CameraIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Take photo</Text>
                  <Text style={styles.docPickerBtnSub}>Camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleEmptyWeighbridgeGallery()}
                activeOpacity={0.9}
              >
                <ImageIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Gallery</Text>
                  <Text style={styles.docPickerBtnSub}>Existing image</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={handleEmptyWeighbridgePdfSelect}
                activeOpacity={0.9}
              >
                <UploadIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>PDF</Text>
                  <Text style={styles.docPickerBtnSub}>Pick document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showUnloadingPhotosPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowUnloadingPhotosPicker(false)}
      >
        <TouchableOpacity
          style={styles.docPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowUnloadingPhotosPicker(false)}
        >
          <View style={styles.docPickerSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.docPickerHeader}>
              <Text style={styles.docPickerTitle}>Unloading photos / document</Text>
              <TouchableOpacity onPress={() => setShowUnloadingPhotosPicker(false)} style={styles.docPickerClose}>
                <XIcon width={22} height={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.docPickerSub}>Photo from camera, gallery, or PDF (max 5 MB)</Text>
            <View style={styles.docPickerBtns}>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleUnloadingPhotosCamera()}
                activeOpacity={0.9}
              >
                <CameraIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Take photo</Text>
                  <Text style={styles.docPickerBtnSub}>Camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleUnloadingPhotosGallery()}
                activeOpacity={0.9}
              >
                <ImageIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Gallery</Text>
                  <Text style={styles.docPickerBtnSub}>Existing image</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={handleUnloadingPhotosPdfSelect}
                activeOpacity={0.9}
              >
                <UploadIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>PDF</Text>
                  <Text style={styles.docPickerBtnSub}>Pick document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showQualityDocPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowQualityDocPicker(false)}
      >
        <TouchableOpacity
          style={styles.docPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowQualityDocPicker(false)}
        >
          <View style={styles.docPickerSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.docPickerHeader}>
              <Text style={styles.docPickerTitle}>Quality verification</Text>
              <TouchableOpacity onPress={() => setShowQualityDocPicker(false)} style={styles.docPickerClose}>
                <XIcon width={22} height={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.docPickerSub}>Photo from camera, gallery, or PDF (max 5 MB)</Text>
            <View style={styles.docPickerBtns}>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleQualityDocCamera()}
                activeOpacity={0.9}
              >
                <CameraIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Take photo</Text>
                  <Text style={styles.docPickerBtnSub}>Camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => void handleQualityDocGallery()}
                activeOpacity={0.9}
              >
                <ImageIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Gallery</Text>
                  <Text style={styles.docPickerBtnSub}>Existing image</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={handleQualityDocPdfSelect}
                activeOpacity={0.9}
              >
                <UploadIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>PDF</Text>
                  <Text style={styles.docPickerBtnSub}>Pick document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={documentsPickerSlot !== null}
        transparent
        animationType="fade"
        onRequestClose={closeDocumentsPicker}
      >
        <TouchableOpacity style={styles.docPickerOverlay} activeOpacity={1} onPress={closeDocumentsPicker}>
          <View style={styles.docPickerSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.docPickerHeader}>
              <Text style={styles.docPickerTitle}>
                {documentsPickerSlot === 'eway'
                  ? 'E-way bill copy'
                  : documentsPickerSlot === 'delivery'
                    ? 'Delivery bill / DC'
                    : 'Tax invoice'}
              </Text>
              <TouchableOpacity onPress={closeDocumentsPicker} style={styles.docPickerClose}>
                <XIcon width={22} height={22} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.docPickerSub}>Photo from camera, gallery, or PDF (max 5 MB)</Text>
            <View style={styles.docPickerBtns}>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => {
                  const s = documentsPickerSlot;
                  if (s) void handleDocumentsCamera(s);
                }}
                activeOpacity={0.9}
              >
                <CameraIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Take photo</Text>
                  <Text style={styles.docPickerBtnSub}>Camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={() => {
                  const s = documentsPickerSlot;
                  if (s) void handleDocumentsGallery(s);
                }}
                activeOpacity={0.9}
              >
                <ImageIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>Gallery</Text>
                  <Text style={styles.docPickerBtnSub}>Existing image</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.docPickerBtn, styles.docPickerBtnPrimary]}
                onPress={handleDocumentsPdfSelect}
                activeOpacity={0.9}
              >
                <UploadIcon width={22} height={22} color="#fff" />
                <View style={styles.flex1}>
                  <Text style={styles.docPickerBtnTitle}>PDF</Text>
                  <Text style={styles.docPickerBtnSub}>Pick document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <DatePickerModal
        visible={showEwayValidityPicker}
        onClose={() => setShowEwayValidityPicker(false)}
        // onSelect={(dateYyyyMmDd) => setEwayBillValidity(dateYyyyMmDd)}
        onSelect={(date) => handleDateSelect(date)}
        selectedDate={/^\d{4}-\d{2}-\d{2}$/.test(ewayBillValidity.trim()) ? ewayBillValidity.trim() : undefined}
        title="E-way Bill validity"
        maximumDate={getTodayDate()}
      />

      <DropdownModal
        visible={showReceivingLocationPicker}
        onClose={() => setShowReceivingLocationPicker(false)}
        items={(() => {
          if (!distinctProjId) return [];
          const locations: any[] = selectByKey('select_receiving_location_list', [distinctProjId]) || [];
          return locations.map(loc => ({
            id: loc.id,
            label: loc.locationId
          }));
        })()}
        onSelect={(item: any) => {
          if (item?.id) {
            setReceivingLocation(item.id);
            setReceivingLocationLabel(item.label);
          }
          setShowReceivingLocationPicker(false);
        }}
        selectedValue={receivingLocation}
        title="Select Receiving Location"
      />

      <DropdownModal
        visible={showQCLocationPicker}
        onClose={() => setShowQCLocationPicker(false)}
        items={(() => {
          const pid = (currentItem as any)?.projId || distinctProjId;
          if (!pid) return [];
          const locations: any[] = selectByKey('select_qc_location_list', [pid]) || [];
          return locations.map(loc => ({
            id: loc.id,
            label: loc.locationId
          }));
        })()}
        onSelect={(item: any) => {
          if (item?.id) {
            updateItemQCLocation(item);
          }
          setShowQCLocationPicker(false);
        }}
        selectedValue={currentItem?.qcLocationId}
        title="Select QC Location"
      />

      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            router.push('/(inventory)/(dashboard)/SiteInventory');
          }
        }}
      />

      <TimePickerModal12h
        visible={showUnloadingStartPicker}
        onClose={() => setShowUnloadingStartPicker(false)}
        onConfirm={(t) => setUnloadingStartTime(t)}
        initialTime={unloadingStartTime.trim() || undefined}
        title="Unloading start time"
      />

      <TimePickerModal12h
        visible={showUnloadingEndPicker}
        onClose={() => setShowUnloadingEndPicker(false)}
        onConfirm={(t) => setUnloadingEndTime(t)}
        initialTime={unloadingEndTime.trim() || undefined}
        title="Unloading end time"
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    backgroundColor: '#003366',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  backBtn: { padding: 4 },
  headerTextCol: { flex: 1 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '600' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 },
  progressTrack: { height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999 },
  progressFill: { height: 8, backgroundColor: '#FFC107', borderRadius: 999 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  section: { gap: 16 },
  h2: { fontSize: 18, fontWeight: '600', color: '#1F2937' },
  muted: { fontSize: 14, color: '#4B5563' },
  flex1: { flex: 1 },
  modeCard: {
    borderRadius: 12,
    borderWidth: 2,
    padding: 20,
  },
  modeCardBlue: { borderColor: '#BFDBFE', backgroundColor: '#fff' },
  modeCardPurple: { borderColor: '#DDD6FE', backgroundColor: '#fff' },
  modeCardOrange: { borderColor: '#FED7AA', backgroundColor: '#fff' },
  modeCardTeal: { borderColor: '#99F6E4', backgroundColor: '#fff' },
  modeRow: { flexDirection: 'row', gap: 16, alignItems: 'flex-start' },
  modeIconWrap: { padding: 16, borderRadius: 12 },
  modeTitle: { fontWeight: '600', color: '#1F2937', fontSize: 16 },
  modeBody: { fontSize: 13, color: '#4B5563', marginTop: 4, marginBottom: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { fontSize: 11, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, overflow: 'hidden' },
  tagBlue: { backgroundColor: '#DBEAFE', color: '#1D4ED8' },
  tagPurple: { backgroundColor: '#EDE9FE', color: '#6D28D9' },
  tagOrange: { backgroundColor: '#FFEDD5', color: '#C2410C' },
  tagTeal: { backgroundColor: '#CCFBF1', color: '#0F766E' },
  helpCard: {
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  helpTitle: { fontSize: 14, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  helpLi: { fontSize: 12, color: '#4B5563', marginBottom: 4 },
  infoCardBlue: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoCardBlueText: { flex: 1, fontSize: 12, color: '#1E40AF' },
  label: { fontSize: 14, color: '#374151', marginBottom: 6, fontWeight: '500' },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#111827',
  },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  rowGapSm: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifyBtn: {
    height: 48,
    paddingHorizontal: 20,
    backgroundColor: '#FFC107',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifyBtnDone: { opacity: 0.85 },
  verifyBtnText: { color: '#003366', fontWeight: '700', fontSize: 14 },
  vahanOkCard: {
    padding: 16,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#22C55E',
    gap: 8,
  },
  vahanOkHeader: { flexDirection: 'row', gap: 12, marginBottom: 8, alignItems: 'center' },
  vahanOkIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vahanOkTitle: { fontWeight: '600', color: '#166534', fontSize: 16 },
  vahanOkSub: { fontSize: 13, color: '#15803D' },
  kvRow: { flexDirection: 'row', justifyContent: 'space-between' },
  kvLabel: { fontSize: 13, color: '#6B7280' },
  kvVal: { fontSize: 13, fontWeight: '600', color: '#1F2937' },
  cvBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#002952',
    borderWidth: 2,
    borderColor: '#60A5FA',
  },
  cvBannerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cvBannerTitle: { color: '#fff', fontWeight: '600', fontSize: 16 },
  cvBannerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 4 },
  grnPill: {
    backgroundColor: '#FBBF24',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  grnPillText: { color: '#78350F', fontSize: 11, fontWeight: '700' },
  summaryCard: { padding: 16, borderRadius: 12, borderWidth: 2 },
  summaryCardGreen: { backgroundColor: '#ECFDF5', borderColor: '#86EFAC' },
  summaryCardGray: { backgroundColor: '#F9FAFB', borderColor: '#E5E7EB' },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryTruckIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryReg: { fontWeight: '700', color: '#111827', fontSize: 18, fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) },
  summarySub: { fontSize: 14, color: '#4B5563', marginTop: 2 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verifiedTxt: { fontSize: 12, color: '#16A34A', fontWeight: '600' },
  vahanMini: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  vahanMiniGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vahanMiniItem: { width: '48%', flexDirection: 'row', flexWrap: 'wrap' },
  vahanMiniLbl: { fontSize: 11, color: '#6B7280' },
  vahanMiniVal: { fontSize: 11, fontWeight: '600', color: '#111827' },
  uploadHero: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
  },
  uploadHeroTitle: { fontSize: 14, fontWeight: '600', color: '#334155', marginTop: 12 },
  uploadHeroTitleBlue: { fontSize: 14, fontWeight: '600', color: '#1D4ED8', marginTop: 12 },
  uploadHeroSub: { fontSize: 12, color: '#6B7280', marginTop: 4, textAlign: 'center' },
  uploadHeroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#DCFCE7',
    borderRadius: 999,
  },
  uploadHeroBadgeText: { fontSize: 12, fontWeight: '600', color: '#166534' },
  wbAttachCard: {
    borderWidth: 2,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
    gap: 10,
  },
  wbPreviewImg: { width: '100%', height: 180, borderRadius: 8, backgroundColor: '#F3F4F6' },
  wbPdfRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  wbFileName: { flex: 1, fontSize: 14, color: '#1F2937', fontWeight: '500' },
  wbAttachActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16 },
  wbActionReplace: { fontSize: 14, fontWeight: '600', color: '#2563EB' },
  wbActionRemove: { fontSize: 14, fontWeight: '600', color: '#DC2626' },
  docAttachOrange: { borderColor: '#FDBA74', backgroundColor: '#FFFBEB' },
  docAttachBlue: { borderColor: '#93C5FD', backgroundColor: '#F8FAFC' },
  docAttachGray: { borderColor: '#D1D5DB', backgroundColor: '#F9FAFB' },
  docPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  docPickerSheet: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  docPickerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  docPickerTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', flex: 1, paddingRight: 8 },
  docPickerClose: { padding: 4 },
  docPickerSub: { fontSize: 13, color: '#6B7280', marginBottom: 16 },
  docPickerBtns: { gap: 10 },
  docPickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  docPickerBtnPrimary: { backgroundColor: '#003366' },
  docPickerBtnTitle: { fontSize: 15, fontWeight: '600', color: '#fff' },
  docPickerBtnSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  inputLg: { fontSize: 18, fontWeight: '600' },
  dashedBox: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  dashedHint: { fontSize: 14, color: '#4B5563', marginTop: 8, textAlign: 'center' },
  docCardOrange: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FDBA74',
    backgroundColor: '#FFF7ED',
    gap: 12,
  },
  docCardBlue: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
    gap: 12,
  },
  docCardWhite: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
    gap: 12,
  },
  docCardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  docCardH3: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  labelSm: { fontSize: 13, color: '#374151', marginBottom: 6, fontWeight: '500' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dateFieldValue: { fontSize: 16, color: '#111827' },
  dateFieldPlaceholder: { color: '#9CA3AF' },
  dashedBoxOrange: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#FB923C',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  dashedHintOrange: { fontSize: 14, color: '#C2410C', marginTop: 4 },
  dashedBoxBlue: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#60A5FA',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  dashedHintBlue: { fontSize: 14, color: '#1D4ED8', marginTop: 4 },
  loadedWeightCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  loadedWeightLbl: { fontSize: 12, color: '#6B7280' },
  loadedWeightVal: { fontSize: 24, fontWeight: '700', color: '#1F2937' },
  netCard: {
    padding: 16,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#22C55E',
    alignItems: 'center',
  },
  netLbl: { fontSize: 12, color: '#15803D' },
  netVal: { fontSize: 28, fontWeight: '700', color: '#166534' },
  netSub: { fontSize: 12, color: '#16A34A', marginTop: 8 },
  bannerGreen: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  bannerGreenTitle: { fontWeight: '600', color: '#14532D', fontSize: 16 },
  bannerGreenBody: { fontSize: 14, color: '#15803D', marginTop: 4 },
  infoCardMix: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  infoCardMixText: { flex: 1, fontSize: 12, color: '#1E40AF' },
  warnCard: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: '#FFF7ED',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  warnCardText: { flex: 1, fontSize: 12, color: '#9A3412' },
  searchWrap: { position: 'relative' },
  searchIcon: { position: 'absolute', left: 12, top: 14, zIndex: 1 },
  searchInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#111827',
  },
  viewToggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  viewLbl: { fontSize: 12, color: '#4B5563', fontWeight: '600' },
  toggleBg: { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 8, padding: 4 },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  toggleBtnOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 2, elevation: 1 },
  toggleBtnTxt: { fontSize: 12, color: '#4B5563', fontWeight: '600' },
  toggleBtnTxtOn: { color: '#003366' },
  poChipsScroll: { maxHeight: 48 },
  poChipsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3F4F6',
  },
  chipOn: { backgroundColor: '#003366' },
  chipTxt: { fontSize: 12, fontWeight: '600', color: '#374151' },
  chipTxtOn: { color: '#fff' },
  itemCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: '#fff',
  },
  itemCardOn: { backgroundColor: '#EFF6FF', borderColor: '#003366' },
  itemRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginTop: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSm: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxOn: { backgroundColor: '#003366', borderColor: '#003366' },
  thumbWrap: { width: 64, height: 64, borderRadius: 8, overflow: 'hidden', backgroundColor: '#F3F4F6' },
  thumb: { width: 64, height: 64 },
  dupBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#EA580C',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderBottomLeftRadius: 6,
  },
  dupBadgeTxt: { color: '#fff', fontSize: 10, fontWeight: '700' },
  itemTitleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  itemTitle: { fontWeight: '600', color: '#1F2937', fontSize: 14, flex: 1 },
  itemDesc: { fontSize: 12, color: '#4B5563', marginTop: 4, marginBottom: 8 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  poBadge: { backgroundColor: '#003366', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  poBadgeTxt: { color: '#fff', fontSize: 11, fontWeight: '600' },
  poBadgeSm: { backgroundColor: '#FFEDD5', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  poBadgeSmTxt: { color: '#C2410C', fontSize: 10, fontWeight: '700' },
  vendorTxt: { fontSize: 12, color: '#6B7280' },
  alsoTxt: { fontSize: 11, color: '#EA580C', fontStyle: 'italic', marginBottom: 4 },
  alsoInline: { color: '#EA580C', fontStyle: 'italic' },
  qtyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  qtyTxt: { fontSize: 12, color: '#4B5563' },
  qtyBold: { fontWeight: '700' },
  balTxt: { fontSize: 12, color: '#EA580C' },
  balBold: { fontWeight: '700' },
  emptyCard: { padding: 32, alignItems: 'center', backgroundColor: '#fff', borderRadius: 12 },
  emptyTxt: { fontSize: 14, color: '#6B7280', marginTop: 12 },
  poGroupCard: { borderRadius: 12, overflow: 'hidden', backgroundColor: '#fff' },
  poGroupHeader: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    backgroundColor: '#003366',
  },
  poHeaderThumb: { width: 64, height: 64, borderRadius: 8 },
  poHeaderNum: { color: '#fff', fontWeight: '600', fontSize: 16 },
  poHeaderVendor: { color: 'rgba(255,255,255,0.85)', fontSize: 14, marginTop: 2 },
  poHeaderMeta: { color: 'rgba(255,255,255,0.65)', fontSize: 12, marginTop: 4 },
  poGroupBody: { padding: 12, backgroundColor: '#F9FAFB', gap: 8 },
  poItemCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#fff',
  },
  poItemCardOn: { backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: '#003366' },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  selectedSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  selectedSummaryTxt: { fontSize: 14, fontWeight: '600', color: '#14532D' },
  selectedPoCount: { fontSize: 12, color: '#4B5563' },
  curItemCard: {
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#003366',
  },
  curItemTop: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  curThumb: { width: 80, height: 80, borderRadius: 8, backgroundColor: '#F3F4F6' },
  curMatTitle: { fontWeight: '600', color: '#003366', fontSize: 16 },
  curMatDesc: { fontSize: 14, color: '#374151', marginTop: 4, marginBottom: 8 },
  balanceLine: { fontSize: 12, color: '#4B5563' },
  netWeightSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  netSumLbl: { fontSize: 12, color: '#4B5563' },
  netSumVal: { fontSize: 20, fontWeight: '700', color: '#1F2937', marginTop: 4 },
  unitBox: {
    width: 88,
    height: 48,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBoxTxt: { fontSize: 16, fontWeight: '600', color: '#4B5563' },
  errTxt: { fontSize: 12, color: '#DC2626', marginTop: 6 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  dot: { height: 8, borderRadius: 4 },
  dotActive: { width: 32, backgroundColor: '#003366' },
  dotDone: { width: 8, backgroundColor: '#22C55E' },
  dotIdle: { width: 8, backgroundColor: '#D1D5DB' },
  qualityOption: { padding: 16, borderRadius: 12, borderWidth: 2 },
  qualityOptIdle: { borderColor: '#E5E7EB', backgroundColor: '#fff' },
  qualityOptOk: { borderColor: '#22C55E', backgroundColor: '#ECFDF5' },
  qualityOptBad: { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },
  qualityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qualityCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qualityCircleOk: { backgroundColor: '#22C55E' },
  qualityCircleBad: { backgroundColor: '#EF4444' },
  qualityCircleGray: { backgroundColor: '#E5E7EB' },
  qualityTitle: { fontWeight: '600', color: '#1F2937', fontSize: 16 },
  qualitySub: { fontSize: 14, color: '#4B5563', marginTop: 2 },
  textArea: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
    color: '#111827',
    textAlignVertical: 'top',
  },
  reviewCard: {
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 16,
  },
  reviewSecLbl: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  reviewStrong: { fontWeight: '600', color: '#1F2937', fontSize: 15 },
  reviewMuted: { color: '#4B5563', fontSize: 14 },
  hr: { height: 1, backgroundColor: '#E5E7EB' },
  reviewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  reviewCell: { width: '45%' },
  reviewWeighbridgeRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'flex-start',
    gap: 8,
  },
  reviewWeighbridgeCell: { flex: 1, minWidth: 0 },
  reviewWeighbridgeValue: { marginTop: 2 },
  reviewNet: { fontWeight: '700', color: '#15803D', fontSize: 18, marginTop: 4 },
  reviewWeighbridgeNet: { marginTop: 2, fontSize: 16 },
  poReviewBlock: { backgroundColor: '#F9FAFB', padding: 12, borderRadius: 8 },
  poReviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  poReviewCount: { fontSize: 12, color: '#6B7280', marginLeft: 'auto' },
  poReviewItem: {
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
  },
  qPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  qPillOk: { backgroundColor: '#DCFCE7' },
  qPillBad: { backgroundColor: '#FEE2E2' },
  qPillTxt: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  qPillTxtOk: { color: '#15803D' },
  qPillTxtBad: { color: '#B91C1C' },
  reviewQty: { fontSize: 14, color: '#4B5563', marginTop: 4 },
  remarksItalic: { fontSize: 12, color: '#4B5563', marginTop: 4, fontStyle: 'italic' },
  fullBtn: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  fullBtnText: { fontSize: 16, fontWeight: '600' },
  btnInnerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnPrimary: { backgroundColor: '#003366' },
  btnPrimaryText: { color: '#fff' },
  btnAmber: { backgroundColor: '#FFC107' },
  btnAmberText: { color: '#003366' },
  btnGreen: { backgroundColor: '#16A34A' },
  btnGreenText: { color: '#fff' },
  btnDisabled: { opacity: 0.5 },
});

export default function GRNCreationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicleData?: string; receiptMode?: string; selectedPO?: string; selectedItems?: string ; vehicleType?: string;}>();

  const parsedVehicle = useMemo<GRNVehicleData | undefined>(() => {
    if (!params.vehicleData || typeof params.vehicleData !== 'string') return undefined;
    try {
      return JSON.parse(params.vehicleData) as GRNVehicleData;
    } catch {
      return undefined;
    }
  }, [params.vehicleData]);

  return (
    <GRNCreation />
  );
}
