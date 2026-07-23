import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { saveHeldGrn, getHeldGrn, deleteHeldGrn } from "@/services/sqlitedb/grnHold";
import { runForceSync } from "@/services/forceSyncFunc";
import { ActivityIndicator, Alert, BackHandler, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, ToastAndroid,  type ViewStyle  } from "react-native";
import DateTimePicker from '@react-native-community/datetimepicker';
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeftIcon, BikeIcon, CalendarIcon, CameraIcon, ChevronDownIcon, ChevronRightIcon, ClockIcon, UploadIcon, XIcon } from "@/components/svg";
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import {
  DateTimePickerModal,
  formatDatetimeLocalDisplay,
} from '@/components/ui/date-time-picker-modal';
import { useToast } from "@/components/ui/toast";
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { ensureLocationEnabled } from '@/utils/location';
import { useUserContext } from "@/context/UserContext";
import { docuploadAPI, grnCreationAPI } from "@/services/api/postAPI";
import { selectByKey, insertByKey } from "@/services/sqlitedb/db";
import { GRNResultModal } from "@/components/ui/grn-result-modal";
import QRScannerRaw from "@/utils/qrscanner";
const QRScanner = QRScannerRaw as React.ComponentType<{
  onScanned: (data: any) => void;
  onClose?: () => void;
}>;


type ReceiptMode = "vehicle" | "courier" | "bike" | "in-person";
type MaterialCategory = "BULK MATERIALS" | "STEEL -TMT" | "STEEL -STRUCTURAL" | "CEMENT" | "TIMBER & PLYWOOD" | "hardware";
type GRNStep =
  | "receipt-mode-selection"
  | "vehicle-verification"
  | 'bike-pickup-details'
  | 'COURIER'
  | 'WALKIN'
  | "loaded-weighbridge"
  | "documents-check"
  | "unloading-process"
  | "empty-weighbridge"
  | "courier-details"
  | "bike-details"
  | "walkin-details"
  | "item-selection"
  | "bulk-material-challan"
  | "steel-material-challan"
  | "cement-weighment"
  | "cement-site-measurement"
  | "timber-receipt"
  | "hardware-receipt"
  | "material-details"
  | "quality-check"
  | "quality-check-checklist"
  | "review";

interface MaterialItem {
  id: string;
  poDetailId?: string;
  poNumber: string;
  vendor: string;
  category: MaterialCategory;
  itemName: string;
  itemCode: string;
  orderedQty: number;
  receivedQty: number;
  pendingQty: number;
  unit: string;
  rate: number;
  projId: string;
  branchId: string;
  poId: string;
  partyId: string;
  receivingQty?: string;
  rejectedQty?: string;
  qcRequired?: 'Yes' | 'No';
  qcLocation?: string;
  qcLocationId?: string;
  weighmntyn: string;
  poDate: string;
  totalValue: number;
  status: string;
  unitmastid: string;
  hardwareItemCount?: number;
  hardwarePackagePhotoUri?: string;
  hardwarePackagePhotoName?: string;
  hardwarePackagephotoType?: string;
}

interface ReceivingLocation {
  id: string;
  locationId: string;
}

interface BrandNameOption {
  id: string;
  brandname: string;
}

interface EmployeeDropdown {
  EMPMASTID: string;
  EMPID: string;
  EMPNAME: string;
}

function PrimaryButton({
  children,
  onPress,
  disabled,
  variant = 'primary',
}: {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'green' | 'gray' | 'ghost';
}) {
  const bg =
    variant === 'green'
      ? styles.btnGreen
      : variant === 'gray'
        ? styles.btnGray
        : variant === 'ghost'
          ? styles.btnGhost
          : styles.btnPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        bg,
        disabled && styles.btnDisabled,
        pressed && !disabled && { opacity: 0.9 },
      ]}
    >
      {typeof children === 'string' ? (
        <Text style={styles.btnText}>{children}</Text>
      ) : (
        <View style={styles.btnRow}>{children}</View>
      )}
    </Pressable>
  );
}

const err = (m: string) => Alert.alert("Error", m);
const ok = (m: string) => Alert.alert("Success", m);

/** Keeps digits and a single decimal point (for measurements). */
const sanitizeDecimalInput = (value: string) => {
  let v = value.replace(/[^\d.]/g, "");
  const dotIdx = v.indexOf(".");
  if (dotIdx !== -1) {
    v = v.slice(0, dotIdx + 1) + v.slice(dotIdx + 1).replace(/\./g, "");
  }
  return v;
};

// const inferCategory = (itemCode: string, itemName: string): MaterialCategory => {
//   const code = itemCode.toLowerCase();
//   const name = itemName.toLowerCase();
//   if (code.includes("stl") || name.includes("steel") || name.includes("tmt")) return "steel";
//   if (name.includes("cement") && (name.includes("bulk") || name.includes("opc"))) return "cement-bulker";
//   if (name.includes("cement")) return "cement-bags";
//   if (name.includes("sand") || name.includes("aggregate") || name.includes("brick") || code.includes("snd") || code.includes("agg")) return "bulk-material";
//   if (name.includes("plywood") || name.includes("timber") || name.includes("wood")) return "timber";
//   return "hardware";
// };

export default function GRNCreationScreen() {
  const params = useLocalSearchParams<{
    poNumber?: string;
    vendor?: string;
    selectedItems?: string;
    registrationNumber?: string;
    vehicleType?: string;
    vehicleStatus?: string;
    driverName?: string;
    driverPhone?: string;
    registrationDate?: string;
    vehicleCategory?: string;
    permanentAddress?: string;
    ownerName?: string;
    ownerPhone?: string;
    fromNewGRN?: string;
    receiptMode?: string;
    projId?: string;
    fromNewVehicle?: string;
    resumeId?: string;
    // E-way bill + delivery challan captured on the EwayBillEntry screen
    gstNumber?: string;
    ewayBillNumber?: string;
    ewayBillDate?: string;
    ewayBillValidity?: string;
    ewaybillPhotoUri?: string;
    ewaybillPhotoName?: string;
    deliveryBillNumber?: string;
    deliveryBillDate?: string;
    deliveryBillPhotoUri?: string;
    deliveryBillPhotoName?: string;
  }>();
  console.log('params', params);
  const itemsFromPOSelection = useMemo<MaterialItem[]>(() => {
    const normalizeCategory = (value?: string): MaterialCategory => {
      switch (value) {
        case "BULK MATERIALS":
        case "STEEL -TMT":
        case "STEEL -STRUCTURAL":
        case "CEMENT":
        case "TIMBER & PLYWOOD":
        case "hardware":
          return value;
        default:
          return "hardware";
      }
    };

    try {
      const raw = params.selectedItems ? JSON.parse(params.selectedItems) : [];
      if (!Array.isArray(raw)) return [];
      return raw
        .filter((item): item is Partial<MaterialItem> & { itemName?: string; itemCode?: string; id?: string } =>
          item != null && typeof item === "object"
        )
        .map((item) => ({
          id: String(item.id ?? item.poDetailId ?? ""),
          poDetailId: String(item.poDetailId ?? item.id ?? ""),
          // #9 — prefer the item's own PO/vendor so items from multiple POs are kept
          // distinct (the single `params.poNumber` is only a fallback for legacy single-PO).
          poNumber: item.poNumber ?? params.poNumber ?? "-",
          vendor: item.vendor ?? params.vendor ?? "-",
          itemName: item.itemName ?? "Material",
          itemCode: item.itemCode ?? "ITEM",
          orderedQty: Number(item.orderedQty ?? 0),
          receivedQty: Number(item.receivedQty ?? 0),
          pendingQty: Number(item.pendingQty ?? 0),
          unit: item.unit ?? "Nos",
          rate: Number(item.rate ?? 0),
          projId: item.projId ?? "",
          branchId: item.branchId ?? "",
          poId: item.poId ?? "",
          partyId: item.partyId ?? "",
          category: normalizeCategory(item.category),
          weighmntyn: item.weighmntyn ?? "",
          poDate: item.poDate ?? "",
          totalValue: item.totalValue ?? 0,
          status: item.status ?? "",
          unitmastid: item.unitmastid ?? "",

        }));
    } catch {
      return [];
    }
  }, [params.poNumber, params.selectedItems, params.vendor, params.projId]);

  // console.log('itemsFromPOSelection', itemsFromPOSelection);

  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    return `${day}/${month}/${year}`;
  };
  const getYearStartDate = () => {
    const today = new Date(); // current date
    const yearStart = new Date(today.getFullYear(), 0, 1); // Jan 1st
    const dd = String(yearStart.getDate()).padStart(2, "0");
    const mm = String(yearStart.getMonth() + 1).padStart(2, "0");
    const yyyy = yearStart.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const { user } = useUserContext();
  const { toasts, showToast, removeToast } = useToast();
  // const [currentStep, setCurrentStep] = useState<GRNStep>(
  //   params.registrationNumber || params.vehicleType || params.fromNewGRN === "true"
  //     ? "vehicle-verification"
  //     : "receipt-mode-selection"
  // );
  const [currentStep, setCurrentStep] = useState<GRNStep>(() => {
    const isNewGRN = params.fromNewGRN === "true";
    const hasOtherParams = params.registrationNumber || params.vehicleType;

    if (isNewGRN && params.receiptMode === "COURIER") {
      return "COURIER";
    }
    if (isNewGRN && params.receiptMode === "WALKIN") {
      return "WALKIN";
    }
    if (isNewGRN && hasOtherParams && (params.vehicleType === "2-wheeler" || params.receiptMode === "BIKE")) {
      return "bike-pickup-details";
    }

    // if(isNewGRN && params.receiptMode === "BIKE" && !params.registrationNumber){
    //   return "vehicle-verification";
    // }

    return (params.registrationNumber || params.vehicleType || isNewGRN)
      ? "vehicle-verification"
      : "receipt-mode-selection";
  });
  // const [currentStep, setCurrentStep] = useState<GRNStep>(params.registrationNumber ? "vehicle-verification" : "receipt-mode-selection");
  const [receiptMode, setReceiptMode] = useState<ReceiptMode>("vehicle");
  const [showScanner, setShowScanner] = useState(false);
  const [selectedItems, setSelectedItems] = useState<MaterialItem[]>(itemsFromPOSelection);
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [hardwareItemIndex, setHardwareItemIndex] = useState(0);
  const [fromNewVehicle, setFromNewVehicle] = useState(params.fromNewVehicle ?? "");
  const selectedItemsByPO = useMemo(() => {
    const grouped: Record<string, { poNumber: string; vendor: string; items: MaterialItem[] }> = {};
    for (const item of selectedItems) {
      if (!grouped[item.poNumber]) {
        grouped[item.poNumber] = { poNumber: item.poNumber, vendor: item.vendor, items: [] };
      }
      grouped[item.poNumber].items.push(item);
    }
    return Object.values(grouped);
  }, [selectedItems]);
  const currentItem = selectedItems[currentItemIndex];
  const currentHardwareItem = selectedItems[hardwareItemIndex];

  const firstCategory = selectedItems[0]?.category;
  const firstWeighmntyn = selectedItems[0]?.weighmntyn;
  const [vehicleNumber, setVehicleNumber] = useState(params.registrationNumber ?? "");
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [vehicleVerified, setVehicleVerified] = useState(Boolean(params.registrationNumber));
  const [loadedWeight, setLoadedWeight] = useState("");
  const [emptyWeight, setEmptyWeight] = useState("");
  const [emptyWeighbridgeBillUploaded, setEmptyWeighbridgeBillUploaded] = useState(false);

  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  // const [expectedDate, setExpectedDate] = useState(getCurrentDate());
  const [activePickerField, setActivePickerField] = useState<'start' | 'end' | null>(null);
  const [startDate, setStartDate] = useState(getYearStartDate());
  const [endDate, setEndDate] = useState(getCurrentDate());
  // const [pickupTime, setPickupTime] = useState("10:30 AM");
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [ewayBillNumber, setEwayBillNumber] = useState("");
  const [gstNo, setGstNo] = useState("");
  const [gstMatched, setGstMatched] = useState<boolean | null>(null);
  // Manual picker for the e-way bill created date & time (used when the
  // scanned QR / printed bill has no time component).
  const [showEwayGenDatePicker, setShowEwayGenDatePicker] = useState(false);

  const [deliveryBillNumber, setDeliveryBillNumber] = useState("");
  const [ewayUploaded, setEwayUploaded] = useState(false);
  const [deliveryUploaded, setDeliveryUploaded] = useState(false);
  const [unloadingStartTime, setUnloadingStartTime] = useState("");
  const [unloadingEndTime, setUnloadingEndTime] = useState("");
  // New states for unloading start/end photo/document uploads
  const [unloadingStartPhotoUri, setUnloadingStartPhotoUri] = useState<string | null>(null);
  const [unloadingStartPhotoName, setUnloadingStartPhotoName] = useState('');
  const [unloadingStartPhotoType, setUnloadingStartPhotoType] = useState('');
  const [unloadingEndPhotoUri, setUnloadingEndPhotoUri] = useState<string | null>(null);
  const [unloadingEndPhotoName, setUnloadingEndPhotoName] = useState('');
  const [unloadingEndPhotoType, setUnloadingEndPhotoType] = useState('');

  const [bulkLength, setBulkLength] = useState("");
  const [bulkBreadth, setBulkBreadth] = useState("");
  const [bulkDepth, setBulkDepth] = useState("");
  const [bulkMeasurementPhoto, setBulkMeasurementPhoto] = useState(false);
  const [steelChallanNumber, setSteelChallanNumber] = useState("");
  const [steelChallanDate, setSteelChallanDate] = useState("");
  const [steelLoadedWeight, setSteelLoadedWeight] = useState("");
  const [steelEmptyWeight, setSteelEmptyWeight] = useState("");
  const [steelChallanPhoto, setSteelChallanPhoto] = useState(false);
  const [bulkerLoadedWeight, setBulkerLoadedWeight] = useState("");
  const [bulkerEmptyWeight, setBulkerEmptyWeight] = useState("");
  const [weighbridgeTicket, setWeighbridgeTicket] = useState("");
  const [numberOfBags, setNumberOfBags] = useState("");
  const [weightPerBag, setWeightPerBag] = useState("");
  const [bagCountPhoto, setBagCountPhoto] = useState(false);
  const [timberLength, setTimberLength] = useState("");
  const [timberWidth, setTimberWidth] = useState("");
  const [timberThickness, setTimberThickness] = useState("");
  const [timberPhoto, setTimberPhoto] = useState(false);
  const [hardwareItemCount, setHardwareItemCount] = useState("");
  const [hardwarePackagePhoto, setHardwarePackagePhoto] = useState(false);
  const [showPhotoPicker, setShowPhotoPicker] = useState(false);
  const [photopickerType, setPhotopickerType] = useState<string>('');
  const [ewaybillPhotoUri, setEwaybillPhotoUri] = useState<string | null>(null);
  const [ewaybillPhotoName, setEwaybillPhotoName] = useState<string>('');
  const [ewaybillphotoType, setEwaybillphotoType] = useState<string>('');
  const [deliveryBillPhotoUri, setDeliveryBillPhotoUri] = useState<string | null>(null);
  const [deliveryBillPhotoName, setDeliveryBillPhotoName] = useState<string>('');
  const [deliveryBillphotoType, setDeliveryBillphotoType] = useState<string>('');
  const [deliveryBillValidity, setDeliveryBillValidity] = useState('');
  const [showDeliveryBillDatePicker, setShowDeliveryBillDatePicker] = useState(false);
  const [ewayBillValidity, setEwayBillValidity] = useState('');
  const [showEwayBillValidityPicker, setShowEwayBillValidityPicker] = useState(false);
  const [bulkMeasurementPhotoUri, setBulkMeasurementPhotoUri] = useState<string | null>(null);
  const [bulkMeasurementPhotoName, setBulkMeasurementPhotoName] = useState<string>('');
  const [bulkMeasurementphotoType, setBulkMeasurementphotoType] = useState<string>('');
  const [steelChallanPhotoUri, setSteelChallanPhotoUri] = useState<string | null>(null);
  const [steelChallanPhotoName, setSteelChallanPhotoName] = useState<string>('');
  const [steelChallanphotoType, setSteelChallanphotoType] = useState<string>('');
  const [showUnloadingStartPicker, setShowUnloadingStartPicker] = useState(false);
  const [showUnloadingEndPicker, setShowUnloadingEndPicker] = useState(false);
  const [emptyWeighbridgePhotoUri, setEmptyWeighbridgePhotoUri] = useState<string | null>(null);
  const [emptyWeighbridgePhotoName, setEmptyWeighbridgePhotoName] = useState<string>('');
  const [emptyWeighbridgephotoType, setEmptyWeighbridgephotoType] = useState<string>('');
  const [bagCountPhotoUri, setBagCountPhotoUri] = useState<string | null>(null);
  const [bagCountPhotoName, setBagCountPhotoName] = useState<string>('');
  const [bagCountphotoType, setBagCountphotoType] = useState<string>('');
  const [timberPhotoUri, setTimberPhotoUri] = useState<string | null>(null);
  const [timberPhotoName, setTimberPhotoName] = useState<string>('');
  const [timberphotoType, setTimberphotoType] = useState<string>('');
  const [hardwarePackagePhotoUri, setHardwarePackagePhotoUri] = useState<string | null>(null);
  const [hardwarePackagePhotoName, setHardwarePackagePhotoName] = useState<string>('');
  const [hardwarePackagephotoType, setHardwarePackagephotoType] = useState<string>('');
  const [receivingLocation, setReceivingLocation] = useState<string>(''); // Stores id for API
  const [receivingLocationLabel, setReceivingLocationLabel] = useState<string>('');
  const [firstItemCategoryName, setFirstItemCategoryName] = useState<string>('');
  const [qualityDocumentationPhotoUri, setQualityDocumentationPhotoUri] = useState<string | null>(null);
  const [qualityDocumentationPhotoName, setQualityDocumentationPhotoName] = useState<string>('');
  const [qualityDocumentationphotoType, setQualityDocumentationphotoType] = useState<string>('');
  const [showSteelChallanDatePicker, setShowSteelChallanDatePicker] = useState(false);

  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');

  const [courierService, setCourierService] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [awbNumber, setAwbNumber] = useState("");
  const [consignmentNumber, setConsignmentNumber] = useState("");
  const [courierPerson, setCourierPerson] = useState("");
  const [courierPhone, setCourierPhone] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderLocation, setSenderLocation] = useState("");
  const [receiptDate, setReceiptDate] = useState("");
  const [receiptTime, setReceiptTime] = useState("");
  const [receivedBy, setReceivedBy] = useState("");
  const [remarks, setRemarks] = useState("");
  const [employeeDropdown, setEmployeeDropdown] = useState<EmployeeDropdown[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [selectedCourierEmployeeId, setSelectedCourierEmployeeId] = useState<string>("");
  const [selectedWalkingEmployeeId, setSelectedWalkingEmployeeId] = useState<string>("");

  const [partyDetails, setPartyDetails] = useState<any>(null);

  /* ===============================
     HOLD (PAUSE) GRN — state
  =============================== */
  const HOLD_REASONS = [
    'Lunch / Tea Break',
    'End of Shift — Resuming Tomorrow',
    'Waiting for Supervisor Approval',
    'Waiting for Documents from Vendor',
    'Vehicle / Equipment Issue on Site',
    'Site Emergency',
    'Material Shortage / Mismatch Found',
    'Other',
  ];
  const heldGrnIdRef = useRef<string>('');
  const didHydrateResumeRef = useRef(false);
  const [showHoldDialog, setShowHoldDialog] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const [showHoldReasonDropdown, setShowHoldReasonDropdown] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const getHeldGrnId = () => {
    if (!heldGrnIdRef.current) {
      const who = (user?.mailid || 'user').replace(/[^a-zA-Z0-9]/g, '');
      heldGrnIdRef.current = `HOLD-${who}-${Date.now()}`;
    }
    return heldGrnIdRef.current;
  };

  // Prefill e-way bill / GST / delivery challan captured on the EwayBillEntry screen.
  useEffect(() => {
    if (params?.resumeId) return; // resume restores its own data
    if (params?.gstNumber && !gstNo) {
      setGstNo(params.gstNumber);
      if (params.ewayBillNumber) setEwayBillNumber(params.ewayBillNumber);
      try {
        const result = selectByKey('Select_gst_details', [params.gstNumber]) as any[];
        if (result?.length) {
          setPartyDetails({
            ...result[0],
            EWAYBILLNO: params.ewayBillNumber ?? '',
            GENERATEDDATE: params.ewayBillDate ?? '',
          });
          setGstMatched(true);
        }
      } catch (e) {
        console.error('GST prefill lookup failed:', e);
      }
    }
    if (params?.deliveryBillNumber && !deliveryBillNumber) {
      setDeliveryBillNumber(params.deliveryBillNumber);
    }
    if (params?.deliveryBillDate && !deliveryBillValidity) {
      setDeliveryBillValidity(params.deliveryBillDate);
    }
    if (params?.deliveryBillPhotoUri && !deliveryBillPhotoUri) {
      setDeliveryBillPhotoUri(params.deliveryBillPhotoUri);
      setDeliveryBillPhotoName(params.deliveryBillPhotoName ?? '');
      setDeliveryBillphotoType('camera');
    }
    if (params?.ewaybillPhotoUri && !ewaybillPhotoUri) {
      setEwaybillPhotoUri(params.ewaybillPhotoUri);
      setEwaybillPhotoName(params.ewaybillPhotoName ?? '');
      setEwaybillphotoType('camera');
    }
    if (params?.ewayBillValidity && !ewayBillValidity) {
      setEwayBillValidity(params.ewayBillValidity);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  console.log(partyDetails, "partyDetails")

  // ==============================
  // STATES
  // ==============================

  const [deliveryMode, setDeliveryMode] = useState("");
  const [deliveryPersonName, setDeliveryPersonName] = useState("");
  const [deliveryContact, setDeliveryContact] = useState("");

  const [idType, setIdType] = useState("");
  const [idNumber, setIdNumber] = useState("");

  const [supplierName, setSupplierName] = useState("");
  const [supplierLocation, setSupplierLocation] = useState("");

  const [receivedByPerson, setReceivedByPerson] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [remarksByPerson, setRemarksByPerson] = useState("");


  // ==============================
  // VALIDATION FUNCTION
  // ==============================

  const fetchGSTDetails = (gstNo: string) => {
    const result = selectByKey("Select_gst_details", [gstNo]) || [];

    console.log("GST Result:", result);

    if (result.length > 0) {
      setPartyDetails(result[0]);

      Alert.alert(
        "GST Verified",
        `Party: ${result[0].partyname}\nGST: ${result[0].gstno}`
      );
    } else {
      setPartyDetails(null);

      Alert.alert(
        "GST Not Found",
        "Scanned GST number is not available in Party Master."
      );
    }
  };
  const validateNonVehicleReceipt = () => {
    if (!deliveryMode.trim()) {
      err("Please select delivery mode");
      return false;
    }

    if (!deliveryPersonName.trim()) {
      err("Please enter delivery person name");
      return false;
    }

    if (!receivedByPerson.trim()) {
      err("Please enter receiver name");
      return false;
    }

    return true;
  };


  // ==============================
  // NEXT STEP FUNCTION
  // ==============================

  const handleNonVehicleNext = () => {
    const isValid = validateNonVehicleReceipt();

    if (!isValid) return;

    setCurrentStep("documents-check");
  };


  // ==============================
  // RESET FUNCTION (OPTIONAL)
  // ==============================

  const resetNonVehicleForm = () => {
    setDeliveryMode("");
    setDeliveryPersonName("");
    setDeliveryContact("");

    setIdType("");
    setIdNumber("");

    setSupplierName("");
    setSupplierLocation("");

    setReceivedBy("");
    setInvoiceNumber("");
    setRemarks("");
  };


  // ==============================
  // PAYLOAD FUNCTION (OPTIONAL)
  // ==============================

  const getNonVehiclePayload = () => {
    return {
      deliveryMode,
      deliveryPersonName,
      deliveryContact,

      idProof: {
        idType,
        idNumber,
      },

      supplierDetails: {
        supplierName,
        supplierLocation,
      },

      receiptDetails: {
        receivedBy,
        invoiceNumber,
        remarks,
      },
    };
  };


  const getTodayDateString = (): string => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };



  const [numberOfPieces, setNumberOfPieces] = useState("");
  const [timberDepth, setTimberDepth] = useState("");
  const [manufacturer, setManufacturer] = useState("");
  const [brandName, setBrandName] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [grade, setGrade] = useState("");
  const [qualityCheck, setQualityCheck] = useState({
    dimensionsCheck: false,
    damageCheck: false,
    brandVerification: false,
    quantityVerification: false,
    photoDocumentation: false,
    remarks: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [showReceivingLocationPicker, setShowReceivingLocationPicker] = useState(false);
  const [showBrandNamePicker, setShowBrandNamePicker] = useState(false);
  const [showQCLocationPicker, setShowQCLocationPicker] = useState(false);


  const [staffName, setStaffName] = useState("");
  const [bikeNumber, setBikeNumber] = useState(params.registrationNumber ?? "");
  const [expectedDate, setExpectedDate] = useState(getCurrentDate());
  const [pickupTime, setPickupTime] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [courierName, setCourierName] = useState("");
  const [consignmentNo, setConsignmentNo] = useState("");
  const [awbNo, setAwbNo] = useState("");
  const [roleDesignation, setRoleDesignation] = useState("");
  const [partyName, setPartyName] = useState("");
  const [bikePickupRemarks, setBikePickupRemarks] = useState("");
  const [bikePickupData, setBikePickupData] = useState({
    cordelpname: "",
    cordelpmobno: "",
    corsendby: "",
    corsenloc: "",
    correcpdt: "",
    correctime: "",
    correcvby: "",
  });

  const [courierData, setCourierData] = useState({
    cordelpname: "",
    cordelpmobno: "",
    corsendby: "",
    corsenloc: "",
    correcpdt: "",
    correctime: "",
    correcvby: "",
    corsername: "",
    cortrackno: "",
    corawbno: "",
    corconsno: "",
  });

  const bulkCFT = bulkLength && bulkBreadth && bulkDepth ? ((Number(bulkLength) * Number(bulkBreadth) * Number(bulkDepth)) * 35.314).toFixed(2) : "";
  const steelNetWeight = steelLoadedWeight && steelEmptyWeight ? String(Math.max(0, Number(steelLoadedWeight) - Number(steelEmptyWeight)).toFixed(4)) : "";
  const bulkerNetWeight = bulkerLoadedWeight && bulkerEmptyWeight ? String(Math.max(0, Number(bulkerLoadedWeight) - Number(bulkerEmptyWeight))) : "";
  const totalCementWeight = numberOfBags && weightPerBag ? String(Number(numberOfBags) * Number(weightPerBag)) : "";
  const timberCFT = timberLength && timberWidth && timberThickness && numberOfPieces ? (Number(timberLength) * Number(timberWidth) * Number(timberThickness) * Number(numberOfPieces)).toFixed(2) : "";
  const timberRM = timberCFT && timberThickness && timberWidth && timberLength ? (Number(timberCFT) / (Number(timberThickness) * Number(timberWidth)) / 3.28084).toFixed(2) : "";
  const unloadingDuration = useMemo(() => {
    if (!unloadingStartTime || !unloadingEndTime) return "";
    const start = new Date(unloadingStartTime);
    const end = new Date(unloadingEndTime);
    const diff = end.getTime() - start.getTime();
    if (Number.isNaN(diff) || diff < 0) return "";
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  }, [unloadingEndTime, unloadingStartTime]);
  const emptyNetWeight = useMemo(() => {
    if (!loadedWeight || !emptyWeight) return "";
    const loaded = Number(loadedWeight);
    const empty = Number(emptyWeight);
    if (Number.isNaN(loaded) || Number.isNaN(empty) || empty >= loaded) return "";
    return String(loaded - empty);
  }, [emptyWeight, loadedWeight]);

  const progressSteps: GRNStep[] = ["documents-check", "unloading-process", "item-selection", "material-details", "quality-check", "quality-check-checklist", "review"];
  const progress = ((Math.max(0, progressSteps.indexOf(currentStep)) + 1) / progressSteps.length) * 100;

  useEffect(() => {
    const backAction = () => {
      handleBack();
      return true; // consume event so default back doesn't run
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [currentStep, currentItemIndex, selectedItems.length, hardwareItemIndex]);

  const resolvedProjId = selectedItems[0]?.projId || params.projId || "";

  useEffect(() => {
    getEmployeeDropdown();
  }, [resolvedProjId]);

  const goCategoryStep = () => {
    if (!selectedItems.length) return err("Please select at least one material item");
    if (firstCategory === "BULK MATERIALS") return setCurrentStep("bulk-material-challan");
    if (firstCategory === "STEEL -TMT") return setCurrentStep("steel-material-challan");
    if (firstCategory === "STEEL -STRUCTURAL") return setCurrentStep("steel-material-challan");
    if (firstCategory === "CEMENT" && selectedItems[0]?.weighmntyn === "YES") return setCurrentStep("cement-weighment");
    if (firstCategory === "CEMENT" && selectedItems[0]?.weighmntyn === "NO") return setCurrentStep("cement-site-measurement");
    if (firstCategory === "TIMBER & PLYWOOD") return setCurrentStep("timber-receipt");
    setCurrentStep("unloading-process");
  };

  // #3 — e-way bill + delivery challan are captured on the EwayBillEntry screen (before PO
  // selection) and prefilled into this screen; when present, the documents-check step is a
  // duplicate and is skipped after vehicle verification.
  const ewayCapturedFromEway = Boolean(params?.gstNumber) && Boolean(params?.deliveryBillNumber);

  const cftToUnit = (cft: number) => {
    return Number((cft / 100).toFixed(4));
  };

  const unit = cftToUnit(Number(bulkCFT));
  const autoReceivedQty = useMemo(() => {
    if (firstCategory === "BULK MATERIALS" && bulkCFT) {
      return unit;
    } else if ((firstCategory === "STEEL -TMT" || firstCategory === "STEEL -STRUCTURAL" || firstCategory === "CEMENT") && steelNetWeight) {
      return Number(steelNetWeight);
    }
    if (firstCategory === "hardware") {
      return Number(hardwareItemCount);
    }
    if (firstCategory === "CEMENT" && numberOfBags && weightPerBag) {
      return Number(numberOfBags);
    }
    if (firstCategory === "TIMBER & PLYWOOD" && timberRM) {
      return Number(timberRM);
    }
    return null;
  }, [bulkCFT, firstCategory, steelNetWeight, unit, hardwareItemCount, numberOfBags, timberRM, weightPerBag]);

  useEffect(() => {
    if (firstCategory === "hardware") return;
    if (autoReceivedQty === null || !Number.isFinite(autoReceivedQty)) return;
    setSelectedItems((prev) => {
      if (!prev.length || currentItemIndex < 0 || currentItemIndex >= prev.length) return prev;
      const qtyText = String(autoReceivedQty);
      const current = prev[currentItemIndex];
      if (current.receivedQty === autoReceivedQty && current.receivingQty === qtyText) return prev;
      const updated = [...prev];
      updated[currentItemIndex] = { ...current, receivedQty: autoReceivedQty, receivingQty: qtyText };
      return updated;
    });
  }, [autoReceivedQty, currentItemIndex, firstCategory]);

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);

    if (params.vehicleType === "2-wheeler" || params.receiptMode === "BIKE") {
      if (selectedTime) {
        const formattedTime = selectedTime.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });

        setPickupTime(formattedTime);
      }
    } else {
      if (selectedTime) {
        const formattedTime = selectedTime.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });

        setReceiptTime(formattedTime);
      }

    }
  };
  const parseDDMMYYYY = (dateStr: string) => {
    const [dd, mm, yyyy] = dateStr.split("-");
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  };

  const captureLocationForCamera = async (): Promise<{
    latitude: number;
    longitute: number;
  } | null> => {
    try {
      if (latitude !== null && longitude !== null) {
        return { latitude, longitute: longitude };
      }

      const { status } = await Location.getForegroundPermissionsAsync();

      if (status !== 'granted') {
        const { status: requestStatus } =
          await Location.requestForegroundPermissionsAsync();
        if (requestStatus !== 'granted') {
          console.warn('Location permission denied');
          return null;
        }
      }

      const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: 300000 });
      const location = lastKnown ?? await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        latitude: location.coords.latitude,
        longitute: location.coords.longitude,
      };
      setLatitude(coords.latitude);
      setLongitude(coords.longitute);
      return coords;
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  const ensureLocationForCameraIfOnline = async (): Promise<boolean> => {
    const networkState = await NetInfo.fetch();
    const isOnline = networkState.isConnected ?? false;

    // Offline mode: location is not mandatory for camera capture
    if (!isOnline) return true;

    if (latitude !== null && longitude !== null) {
      return true;
    }

    const cameraLocation = await captureLocationForCamera();
    if (!cameraLocation) {
      const locationEnabled = await ensureLocationEnabled();
      if (!locationEnabled) return false;
      showToast(
        'Could not get your location. Please enable location and try again.',
        'error',
      );
      return false;
    }

    return true;
  };

  const handlePhotoCameraSelect = async (val: any) => {
    setShowPhotoPicker(false);
    try {
      const canProceed = await ensureLocationForCameraIfOnline();
      if (!canProceed) return;

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const fileName = `${val}_${Date.now()}.jpg`;
        if (val === 'EwayBillPhoto') {
          setEwaybillphotoType('camera');
          setEwaybillPhotoUri(asset.uri);
          setEwaybillPhotoName(fileName);
        } else if (val === 'DeliveryBillPhoto') {
          setDeliveryBillphotoType('camera');
          setDeliveryBillPhotoUri(asset.uri);
          setDeliveryBillPhotoName(fileName);
        } else if (val === 'BulkMeasurementPhoto') {
          setBulkMeasurementphotoType('camera');
          setBulkMeasurementPhotoUri(asset.uri);
          setBulkMeasurementPhotoName(fileName);
        } else if (val === 'SteelChallanPhoto') {
          setSteelChallanphotoType('camera');
          setSteelChallanPhotoUri(asset.uri);
          setSteelChallanPhotoName(fileName);
        } else if (val === 'EmptyWeighbridgePhoto') {
          setEmptyWeighbridgephotoType('camera');
          setEmptyWeighbridgePhotoUri(asset.uri);
          setEmptyWeighbridgePhotoName(fileName);
        } else if (val === 'BagCountPhoto') {
          setBagCountphotoType('camera');
          setBagCountPhotoUri(asset.uri);
          setBagCountPhotoName(fileName);
        } else if (val === 'TimberPhoto') {
          setTimberphotoType('camera');
          setTimberPhotoUri(asset.uri);
          setTimberPhotoName(fileName);
        } else if (val === 'HardwarePackagePhoto') {
          setHardwarePackagephotoType('camera');
          setHardwarePackagePhotoUri(asset.uri);
          setHardwarePackagePhotoName(fileName);
          setSelectedItems((prev) => {
            const updated = [...prev];
            updated[hardwareItemIndex] = {
              ...updated[hardwareItemIndex],
              hardwarePackagePhotoUri: asset.uri,
              hardwarePackagePhotoName: fileName,
              hardwarePackagephotoType: 'camera',
            };
            return updated;
          });
        } else if (val === 'UnloadingStartPhoto') {
          setUnloadingStartPhotoType('camera');
          setUnloadingStartPhotoUri(asset.uri);
          setUnloadingStartPhotoName(fileName);
        } else if (val === 'UnloadingEndPhoto') {
          setUnloadingEndPhotoType('camera');
          setUnloadingEndPhotoUri(asset.uri);
          setUnloadingEndPhotoName(fileName);
        } else if (val === 'QualityDocumentationPhoto') {
          setQualityDocumentationphotoType('camera');
          setQualityDocumentationPhotoUri(asset.uri);
          setQualityDocumentationPhotoName(fileName);
        }
      }
    } catch (error) {
      console.log('Camera Error:', error);
      Alert.alert('Error', 'Unable to capture photo. Please try again.');
    }
  };

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const pickPdfDocument = async (
    val: any,
  ) => {
    setShowPhotoPicker(false);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];

        // ✅ FILE SIZE CHECK
        if (asset.size && asset.size > MAX_FILE_SIZE) {
          const sizeMB = (asset.size / (1024 * 1024)).toFixed(2);

          Alert.alert(
            'File Too Large',
            `Selected file is ${sizeMB} MB.\nMaximum allowed size is 5MB.`
          );
          return;
        }

        // ✅ Normalize URI (important for iOS sometimes)
        const fileUri =
          Platform.OS === 'android'
            ? asset.uri
            : asset.uri.replace('file://', '');

        if (val === 'EwayBillPhoto') {
          setEwaybillphotoType('document');
          setEwaybillPhotoUri(fileUri);
          setEwaybillPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'DeliveryBillPhoto') {
          setDeliveryBillphotoType('document');
          setDeliveryBillPhotoUri(fileUri);
          setDeliveryBillPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'BulkMeasurementPhoto') {
          setBulkMeasurementphotoType('document');
          setBulkMeasurementPhotoUri(fileUri);
          setBulkMeasurementPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'SteelChallanPhoto') {
          setSteelChallanphotoType('document');
          setSteelChallanPhotoUri(fileUri);
          setSteelChallanPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'EmptyWeighbridgePhoto') {
          setEmptyWeighbridgephotoType('document');
          setEmptyWeighbridgePhotoUri(fileUri);
          setEmptyWeighbridgePhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'BagCountPhoto') {
          setBagCountphotoType('document');
          setBagCountPhotoUri(fileUri);
          setBagCountPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'TimberPhoto') {
          setTimberphotoType('document');
          setTimberPhotoUri(fileUri);
          setTimberPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'HardwarePackagePhoto') {
          setHardwarePackagephotoType('document');
          setHardwarePackagePhotoUri(fileUri);
          setHardwarePackagePhotoName(asset.name || `Document_${Date.now()}.pdf`);
          setSelectedItems((prev) => {
            const updated = [...prev];
            updated[hardwareItemIndex] = {
              ...updated[hardwareItemIndex],
              hardwarePackagePhotoUri: fileUri,
              hardwarePackagePhotoName: asset.name || `Document_${Date.now()}.pdf`,
              hardwarePackagephotoType: 'document',
            };
            return updated;
          });
        } else if (val === 'UnloadingStartPhoto') {
          setUnloadingStartPhotoType('document');
          setUnloadingStartPhotoUri(fileUri);
          setUnloadingStartPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'UnloadingEndPhoto') {
          setUnloadingEndPhotoType('document');
          setUnloadingEndPhotoUri(fileUri);
          setUnloadingEndPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        } else if (val === 'QualityDocumentationPhoto') {
          setQualityDocumentationphotoType('document');
          setQualityDocumentationPhotoUri(fileUri);
          setQualityDocumentationPhotoName(asset.name || `Document_${Date.now()}.pdf`);
        }
      }
    } catch (error) {
      console.log('PDF Pick Error:', error);
      Alert.alert('Error', 'Unable to select document.');
    }
  };

  const handlePhotoPdfSelect = (val: any) => {
    pickPdfDocument(
      val,
    );
  };

  const handlePhotoGallerySelect = async (val: any) => {
    setShowPhotoPicker(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select files.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const fileName = asset.fileName || `PickupPhoto_${Date.now()}.jpg`;
      if (val === 'EwayBillPhoto') {
        setEwaybillphotoType('camera');
        setEwaybillPhotoUri(asset.uri);
        setEwaybillPhotoName(fileName);
      }
      if (val === 'DeliveryBillPhoto') {
        setDeliveryBillphotoType('camera');
        setDeliveryBillPhotoUri(asset.uri);
        setDeliveryBillPhotoName(fileName);
      }
      if (val === 'BulkMeasurementPhoto') {
        setBulkMeasurementphotoType('camera');
        setBulkMeasurementPhotoUri(asset.uri);
        setBulkMeasurementPhotoName(fileName);
      }
      if (val === 'SteelChallanPhoto') {
        setSteelChallanphotoType('camera');
        setSteelChallanPhotoUri(asset.uri);
        setSteelChallanPhotoName(fileName);
      }
      if (val === 'EmptyWeighbridgePhoto') {
        setEmptyWeighbridgephotoType('camera');
        setEmptyWeighbridgePhotoUri(asset.uri);
        setEmptyWeighbridgePhotoName(fileName);
      }
      if (val === 'BagCountPhoto') {
        setBagCountphotoType('camera');
        setBagCountPhotoUri(asset.uri);
        setBagCountPhotoName(fileName);
      }
      if (val === 'TimberPhoto') {
        setTimberphotoType('camera');
        setTimberPhotoUri(asset.uri);
        setTimberPhotoName(fileName);
      }
      if (val === 'HardwarePackagePhoto') {
        setHardwarePackagephotoType('camera');
        setHardwarePackagePhotoUri(asset.uri);
        setHardwarePackagePhotoName(fileName);
        setSelectedItems((prev) => {
          const updated = [...prev];
          updated[hardwareItemIndex] = {
            ...updated[hardwareItemIndex],
            hardwarePackagePhotoUri: asset.uri,
            hardwarePackagePhotoName: fileName,
            hardwarePackagephotoType: 'camera',
          };
          return updated;
        });
      }
      if (val === 'UnloadingStartPhoto') {
        setUnloadingStartPhotoType('camera');
        setUnloadingStartPhotoUri(asset.uri);
        setUnloadingStartPhotoName(fileName);
      }
      if (val === 'UnloadingEndPhoto') {
        setUnloadingEndPhotoType('camera');
        setUnloadingEndPhotoUri(asset.uri);
        setUnloadingEndPhotoName(fileName);
      }
      if (val === 'QualityDocumentationPhoto') {
        setQualityDocumentationphotoType('camera');
        setQualityDocumentationPhotoUri(asset.uri);
        setQualityDocumentationPhotoName(fileName);
      }
    }
  };

  const updateItemQuantity = (qty: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].receivingQty = qty;
    updatedItems[currentItemIndex].receivedQty = Number(qty) || 0;
    setSelectedItems(updatedItems);
  };

  const updateItemRejectedQuantity = (qty: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].rejectedQty = qty;
    setSelectedItems(updatedItems);
  };

  const updateItemQCRequired = (value: 'Yes' | 'No') => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qcRequired = value;
    if (value === 'No') {
      updatedItems[currentItemIndex].qcLocation = undefined;
      updatedItems[currentItemIndex].qcLocationId = undefined;
    }
    setSelectedItems(updatedItems);
  };

  const updateItemQCLocation = (location: { id: string; label: string }) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qcLocation = location.label;
    updatedItems[currentItemIndex].qcLocationId = location.id;
    setSelectedItems(updatedItems);
  };

  const getEmployeeDropdown = () => {
    const projId = selectedItems[0]?.projId || params.projId || "";
    if (!projId) {
      setEmployeeDropdown([]);
      return;
    }
    try {
      const result: EmployeeDropdown[] = selectByKey("Select_GRN_Employee_Dropdown", [projId, projId]);
      setEmployeeDropdown(result ?? []);
    } catch {
      setEmployeeDropdown([]);
    }
  };

  const handleQualityCheckNext = () => {
    const item = selectedItems[currentItemIndex];
    if (!item?.qcRequired) return err("Please select QC Required (Yes/No)");
    if (item.qcRequired === 'Yes' && !item.qcLocation?.trim()) {
      return err("Please select QC Location");
    }

    if (currentItemIndex < selectedItems.length - 1) {
      setCurrentItemIndex((prev) => prev + 1);
      // Reset per-item material-detail fields for the next item.
      setManufacturer("");
      setBrandName("");
      setBatchNumber("");
      setGrade("");
      setCurrentStep("material-details");
      return;
    }
    setCurrentStep("quality-check-checklist");
  };

  const handleMaterialSelectionPoNext = () => {
    if (selectedItems.length === 0) {
      showToast('Please select at least one material item', 'error');
      return;
    }

    // Determine the category of selected items
    // All items should be from the same category for this flow
    const firstItemCategory = selectedItems[0].category;
    setFirstItemCategoryName(firstItemCategory);
    if (firstItemCategory === 'BULK MATERIALS') {
      setCurrentStep('bulk-material-challan');
      return;
    } else if (firstItemCategory === 'STEEL -TMT' || firstItemCategory === 'STEEL -STRUCTURAL') {
      setCurrentStep('steel-material-challan');
      return;
    } else if (firstItemCategory === 'CEMENT' && firstWeighmntyn == "YES") {
      setCurrentStep('cement-weighment');
      return;
    } else if (firstItemCategory === 'CEMENT' && firstWeighmntyn == "NO") {
      setCurrentStep('cement-site-measurement');
      return;
    } else if (firstItemCategory === 'TIMBER & PLYWOOD') {
      setCurrentStep('timber-receipt');
      return;
    } else if (firstItemCategory === 'hardware') {
      setCurrentStep('unloading-process');
      return;
    } else {
      setCurrentStep('material-details');
      return;
    }

    // Route to appropriate category-specific step
    // switch (firstItemCategory) {
    //   case 'BULK MATERIALS':
    //     setCurrentStep('bulk-material-challan');
    //     break;
    //   case 'STEEL -TMT':
    //     setCurrentStep('steel-material-challan');
    //     break;
    //   case 'STEEL -STRUCTURAL':
    //     setCurrentStep('steel-material-challan');
    //     break;
    //   case 'CEMENT' && firstWeighmntyn === "YES":
    //     setCurrentStep('cement-weighment');
    //     break;
    //   case 'CEMENT' && firstWeighmntyn === "NO":
    //     setCurrentStep('cement-site-measurement');
    //     break;
    //   case 'TIMBER & PLYWOOD':
    //     setCurrentStep('timber-receipt');
    //     break;
    //   case 'hardware':
    //     setCurrentStep('hardware-receipt');
    //     break;
    //   default:
    //     setCurrentStep('material-details');
    // }

    setCurrentItemIndex(0);
  };

  const formatDateDDMMYY = (dateValue: any) => {
    if (!dateValue) return '';

    if (typeof dateValue === 'string') {
      const trimmed = dateValue.trim();
      const parts = trimmed.includes('/')
        ? trimmed.split('/')
        : trimmed.includes('-')
          ? trimmed.split('-')
          : null;
      if (parts?.length === 3) {
        const [day, month, year] = parts.map((p) => p.trim());
        if (
          day &&
          month &&
          year &&
          day.length <= 2 &&
          month.length <= 2 &&
          (year.length === 2 || year.length === 4)
        ) {
          const yy = year.length === 4 ? year.slice(-2) : year;
          return `${day.padStart(2, '0')}-${month.padStart(2, '0')}-${yy}`;
        }
      }
    }

    const d = dateValue instanceof Date ? dateValue : new Date(dateValue);

    if (isNaN(d.getTime())) {
      return '';
    }

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);

    return `${day}-${month}-${year}`;
  };

  const collectLocalGRNDocuments = (): { uri: string; name: string; docdesc: string; isEwaybill?: boolean }[] => {
    const localDocuments: { uri: string; name: string; docdesc: string; isEwaybill?: boolean }[] = [];
    if (ewaybillPhotoUri && ewaybillPhotoName) {
      localDocuments.push({
        uri: ewaybillPhotoUri,
        name: ewaybillPhotoName,
        docdesc: 'EWAY BILL',
        isEwaybill: true,
      });
    }
    if (deliveryBillPhotoUri && deliveryBillPhotoName) {
      localDocuments.push({
        uri: deliveryBillPhotoUri,
        name: deliveryBillPhotoName,
        docdesc: 'DELIVERY BILL',
      });
    }
    if (emptyWeighbridgePhotoUri && emptyWeighbridgePhotoName) {
      localDocuments.push({
        uri: emptyWeighbridgePhotoUri,
        name: emptyWeighbridgePhotoName,
        docdesc: 'EMPTY WEIGHBRIDGE',
      });
    }
    if (bulkMeasurementPhotoUri && bulkMeasurementPhotoName) {
      localDocuments.push({
        uri: bulkMeasurementPhotoUri,
        name: bulkMeasurementPhotoName,
        docdesc: 'BULK MEASUREMENT',
      });
    }
    if (steelChallanPhotoUri && steelChallanPhotoName) {
      localDocuments.push({
        uri: steelChallanPhotoUri,
        name: steelChallanPhotoName,
        docdesc: 'STEEL CHALLAN',
      });
    }
    if (bagCountPhotoUri && bagCountPhotoName) {
      localDocuments.push({
        uri: bagCountPhotoUri,
        name: bagCountPhotoName,
        docdesc: 'BAG COUNT',
      });
    }
    if (timberPhotoUri && timberPhotoName) {
      localDocuments.push({
        uri: timberPhotoUri,
        name: timberPhotoName,
        docdesc: 'TIMBER',
      });
    }
    if (hardwarePackagePhotoUri && hardwarePackagePhotoName) {
      localDocuments.push({
        uri: hardwarePackagePhotoUri,
        name: hardwarePackagePhotoName,
        docdesc: 'HARDWARE PACKAGE',
      });
    }
    if (unloadingStartPhotoUri && unloadingStartPhotoName) {
      localDocuments.push({
        uri: unloadingStartPhotoUri,
        name: unloadingStartPhotoName,
        docdesc: 'UNLOADING START',
      });
    }
    if (unloadingEndPhotoUri && unloadingEndPhotoName) {
      localDocuments.push({
        uri: unloadingEndPhotoUri,
        name: unloadingEndPhotoName,
        docdesc: 'UNLOADING END',
      });
    }
    if (qualityDocumentationPhotoUri && qualityDocumentationPhotoName) {
      localDocuments.push({
        uri: qualityDocumentationPhotoUri,
        name: qualityDocumentationPhotoName,
        docdesc: 'QUALITY DOCUMENTATION',
      });
    }
    return localDocuments;
  };

  const saveGRNLocally = (
    localTransId: string,
    payload: any,
    localDocuments: { uri: string; name: string; docdesc: string; isEwaybill?: boolean }[],
  ) => {
    try {
      const toDbText = (val: unknown) => (val == null ? '' : String(val));
      const ewayDoc = localDocuments.find((doc) => doc.isEwaybill || doc.docdesc === 'EWAY BILL');
      const otherDocuments = localDocuments.filter((doc) => !doc.isEwaybill && doc.docdesc !== 'EWAY BILL');

      insertByKey('insert_grn_post', [
        localTransId,
        toDbText(payload.projid),
        toDbText(payload.branchid),
        toDbText(payload.po),
        toDbText(payload.partyid),
        toDbText(payload.refno),
        toDbText(payload.refdate),
        toDbText(payload.locid),
        toDbText(payload.modeoftransports),
        toDbText(payload.vchno),
        toDbText(payload.drivername),
        toDbText(payload.registration_date),
        toDbText(payload.owner_name),
        toDbText(payload.vehicle_category),
        toDbText(payload.permanent_address),
        toDbText(payload.grossvalidation),
        toDbText(payload.remarks),
        toDbText(payload.docdate),
        toDbText(payload.created_by),
        toDbText(payload.created_on),
        toDbText(payload.drivermobile),
        toDbText(payload.weighgross),
        toDbText(payload.weightare),
        toDbText(payload.weighnet),
        toDbText(payload.ewaybillno),
        toDbText(payload.ewayvalidupto),
        toDbText(ewayDoc?.uri ?? payload.ewaydocupload),
        toDbText(ewayDoc?.name ?? payload.ewaydocuploadfilename),
        toDbText(payload.cordelpname),
        toDbText(payload.cordelpmobno),
        toDbText(payload.corsendby),
        toDbText(payload.corsenloc),
        toDbText(payload.correcpdt),
        toDbText(payload.correctime),
        toDbText(payload.correcvby),
        toDbText(payload.corsername),
        toDbText(payload.cortrackno),
        toDbText(payload.corawbno),
        toDbText(payload.corconsno),
        toDbText(payload.idprftype),
        toDbText(payload.idprfno),
        toDbText(payload.gstno),
        toDbText(payload.ewaybilldate),
      ]);

      (payload.details ?? []).forEach((detail: any, index: number) => {
        insertByKey('insert_grn_details_post', [
          localTransId,
          toDbText(detail.refdno),
          toDbText(detail.podate),
          toDbText(detail.itemid),
          toDbText(detail.itembrand),
          toDbText(detail.itemcolor),
          toDbText(detail.itemsize),
          toDbText(detail.unit),
          toDbText(detail.pcf),
          toDbText(detail.pendqty),
          toDbText(detail.dcqty),
          toDbText(detail.rejqty),
          toDbText(detail.refdetailid),
          toDbText(detail.qclocid),
          toDbText(detail.reclocdetailid),
          toDbText(detail.qc),
        ]);
      });

      (payload.mesmdt ?? []).forEach((mes: any, index: number) => {
        insertByKey('insert_grn_mesmdt_post', [
          `${localTransId}_mesmdt_${index}`,
          localTransId,
          toDbText(mes.mesaccqty),
          toDbText(mes.mesrejqty),
          toDbText(mes.mesqty),
          toDbText(mes.mesdepth),
          toDbText(mes.mesbrdth),
          toDbText(mes.meslen),
          toDbText(mes.mesnos),
          toDbText(mes.mesunit),
          toDbText(mes.mesitem),
        ]);
      });

      (payload.mesmqc ?? []).forEach((qc: any, index: number) => {
        insertByKey('insert_grn_mesmqc_post', [
          `${localTransId}_mesmqc_${index}`,
          localTransId,
          toDbText(qc.msqcstatus),
          toDbText(qc.msvisqcparam),
        ]);
      });

      (payload.unloaddets ?? []).forEach((unload: any, index: number) => {
        insertByKey('insert_grn_unloaddets_post', [
          `${localTransId}_unload_${index}`,
          localTransId,
          toDbText(unload.fromtime),
          toDbText(unload.totime),
        ]);
      });

      otherDocuments.forEach((doc, index) => {
        if (!doc?.uri) return;
        insertByKey('insert_grn_documents_post', [
          `${localTransId}_doc_${index}`,
          localTransId,
          doc.uri,
          doc.name || `Doc_${Date.now()}_${index}.jpg`,
          doc.docdesc || 'DOCUMENT',
        ]);
      });
    } catch (err) {
      console.error('saveGRNLocally error', err);
      throw err;
    }
  };

  const handleGRNSubmit = async () => {
    if (isSubmitting) return;

    // Validate required distinct values
    const firstItem = selectedItems[0];
    if (!firstItem) {
      err("No items selected");
      return;
    }

    const networkState = await NetInfo.fetch();
    const isOnline = networkState.isConnected ?? false;

    // Online mode: location is required before submit; offline mode: location is not mandatory
    if (isOnline && (latitude === null || longitude === null)) {
      const submitLocation = await captureLocationForCamera();
      if (!submitLocation) {
        const locationEnabled = await ensureLocationEnabled();
        if (!locationEnabled) return;
        showToast(
          'Could not get your location. Please enable location and try again.',
          'error',
        );
        return;
      }
    }

    setIsSubmitting(true);
    let grnPayload: any = null;

    try {
      // 1. Upload Documents (online only; offline keeps local URIs for sync later)
      const uploadResults: { type: string; res: any }[] = [];
      if (isOnline) {
        const uploadTasks: { type: string; uri: string; name: string }[] = [];
        if (ewaybillPhotoUri && ewaybillPhotoName) {
          uploadTasks.push({ type: 'ewaybill', uri: ewaybillPhotoUri, name: ewaybillPhotoName });
        }
        if (deliveryBillPhotoUri && deliveryBillPhotoName) {
          uploadTasks.push({ type: 'delivery', uri: deliveryBillPhotoUri, name: deliveryBillPhotoName });
        }
        if (emptyWeighbridgePhotoUri && emptyWeighbridgePhotoName) {
          uploadTasks.push({ type: 'emptyWeighbridge', uri: emptyWeighbridgePhotoUri, name: emptyWeighbridgePhotoName });
        }
        if (bulkMeasurementPhotoUri && bulkMeasurementPhotoName) {
          uploadTasks.push({ type: 'bulk', uri: bulkMeasurementPhotoUri, name: bulkMeasurementPhotoName });
        }
        if (steelChallanPhotoUri && steelChallanPhotoName) {
          uploadTasks.push({ type: 'steelChallan', uri: steelChallanPhotoUri, name: steelChallanPhotoName });
        }
        if (bagCountPhotoUri && bagCountPhotoName) {
          uploadTasks.push({ type: 'bagCount', uri: bagCountPhotoUri, name: bagCountPhotoName });
        }
        if (timberPhotoUri && timberPhotoName) {
          uploadTasks.push({ type: 'timber', uri: timberPhotoUri, name: timberPhotoName });
        }
        if (hardwarePackagePhotoUri && hardwarePackagePhotoName) {
          uploadTasks.push({ type: 'hardwarePackage', uri: hardwarePackagePhotoUri, name: hardwarePackagePhotoName });
        }
        if (selectedItems.some(item => item.hardwarePackagePhotoUri && item.hardwarePackagePhotoName)) {
          uploadTasks.push({ type: 'hardwarePackage', uri: selectedItems.find(item => item.hardwarePackagePhotoUri && item.hardwarePackagePhotoName)?.hardwarePackagePhotoUri || '', name: selectedItems.find(item => item.hardwarePackagePhotoUri && item.hardwarePackagePhotoName)?.hardwarePackagePhotoName || '' });
        }
        if (unloadingStartPhotoUri && unloadingStartPhotoName) {
          uploadTasks.push({ type: 'unloadingStart', uri: unloadingStartPhotoUri, name: unloadingStartPhotoName });
        }
        if (unloadingEndPhotoUri && unloadingEndPhotoName) {
          uploadTasks.push({ type: 'unloadingEnd', uri: unloadingEndPhotoUri, name: unloadingEndPhotoName });
        }
        if (qualityDocumentationPhotoUri && qualityDocumentationPhotoName) {
          uploadTasks.push({ type: 'qualityDocumentation', uri: qualityDocumentationPhotoUri, name: qualityDocumentationPhotoName });
        }

        for (const task of uploadTasks) {
          try {
            const res = await docuploadAPI(task.uri, task.name, user?.mailid || '', 'goods_received_note');
            if (res) uploadResults.push({ type: task.type, res });
          } catch (uploadError) {
            console.error(`GRN document upload failed (${task.type}):`, uploadError);
          }
        }
      }
      let ewaybillDocData: any = null;
      const uploadedDocs: any[] = [];

      uploadResults.forEach(ur => {
        if (!ur.res) return;
        if (ur.type === 'ewaybill') {
          ewaybillDocData = ur.res;
        } else {
          let desc = 'DOCUMENT';
          if (ur.type === 'delivery') desc = 'DELIVERY BILL';
          if (ur.type === 'emptyWeighbridge') desc = 'EMPTY WEIGHBRIDGE';
          if (ur.type === 'bulk') desc = 'BULK MEASUREMENT';
          if (ur.type === 'unloadingStart') desc = 'UNLOADING START';
          if (ur.type === 'unloadingEnd') desc = 'UNLOADING END';
          if (ur.type === 'qualityDocumentation') desc = 'QUALITY DOCUMENTATION';
          if (ur.type === 'steelChallan') desc = 'STEEL CHALLAN';
          if (ur.type === 'bagCount') desc = 'BAG COUNT';
          if (ur.type === 'timber') desc = 'TIMBER';
          if (ur.type === 'hardwarePackage') desc = 'HARDWARE PACKAGE';
          uploadedDocs.push({ filename: ur.res.fileName, objectid: ur.res.fileId, docdesc: desc });
        }
      });

      // 2. Prepare Payload
      const now = new Date();
      const docdate = formatDateDDMMYY(now);

      const created_on_iso = now
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");
      const ist = now.toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour12: false,
      });
      const [datePart] = created_on_iso.split(" ");
      const timePart = ist.split(", ")[1] || "";
      const [y, m, d] = datePart.split("-");
      const created_on = `${d}/${m}/${y} ${timePart}`;
      const docdatenew = `${d}/${m}/${y}`;
      if (!unloadingStartTime) {
        err("Please capture the unloading start time.");
        return;
      }

      if (!unloadingEndTime) {
        err("Please capture the unloading end time.");
        return;
      }

      const formatTo12Hour = (dateTime: string) => {
        if (!dateTime) return "";

        const date = new Date(dateTime);

        return date
          .toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
          .replace(/\b(am|pm)\b/i, (match) => match.toUpperCase());
      };

      if (firstItemCategoryName === 'BULK MATERIALS') {
        grnPayload = {
          projid: firstItem.projId,
          branchid: firstItem.branchId,
          po: firstItem.poId,
          partyid: firstItem.partyId,
          refno: deliveryBillNumber,
          refdate: deliveryBillValidity ? formatDateDDMMYY(deliveryBillValidity) : '',
          locid: receivingLocation,
          modeoftransports: params.receiptMode ? params.receiptMode.toUpperCase() : receiptMode.toUpperCase(),
          vchno: vehicleNumber,
          drivername: driverName,
          registration_date: params.registrationDate ?? '',
          owner_name: params.ownerName ?? '',
          vehicle_category: params.vehicleCategory ?? '',
          permanent_address: params.permanentAddress ?? '',
          grossvalidation: '',
          remarks: `GRN From ${firstItem.vendor} with RefNo/Dt : ${deliveryBillNumber} On ${deliveryBillValidity} Against PO No. ${firstItem.poNumber}`,
          docdate: docdate,
          created_by: user?.mailid || '',
          created_on: created_on,
          drivermobile: driverPhone,
          weighgross: loadedWeight,
          weightare: emptyWeight,
          weighnet: emptyNetWeight,
          ewaybillno: ewayBillNumber,
          ewayvalidupto: ewayBillValidity ? formatDateDDMMYY(ewayBillValidity) : '',
          ewaydocupload: ewaybillDocData?.fileId || '',
          ewaydocuploadfilename: ewaybillDocData?.fileName || '',
          cordelpname: params.receiptMode === 'COURIER' ? courierData.cordelpname : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpname ?? '' : params.receiptMode === 'WALKIN' ? deliveryPersonName : '',
          cordelpmobno: params.receiptMode === 'COURIER' ? courierData.cordelpmobno : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpmobno ?? '' : params.receiptMode === 'WALKIN' ? deliveryContact : '',
          corsendby: params.receiptMode === 'COURIER' ? courierData.corsendby : params.vehicleType === "2-wheeler" ? bikePickupData.corsendby ?? '' : params.receiptMode === 'WALKIN' ? supplierName : '',
          corsenloc: params.receiptMode === 'COURIER' ? courierData.corsenloc : params.vehicleType === "2-wheeler" ? bikePickupData.corsenloc ?? '' : params.receiptMode === 'WALKIN' ? supplierLocation : '',
          correcpdt: params.receiptMode === 'COURIER' ? courierData.correcpdt : bikePickupData.correcpdt ?? '',
          correctime: params.receiptMode === 'COURIER' ? courierData.correctime : bikePickupData.correctime ?? '',
          correcvby: params.receiptMode === 'COURIER' ? courierData.correcvby : params.vehicleType === "2-wheeler" ? bikePickupData.correcvby ?? '' : params.receiptMode === 'WALKIN' ? selectedWalkingEmployeeId : '',
          corsername: params.receiptMode === 'COURIER' ? courierData.corsername : '',
          cortrackno: params.receiptMode === 'COURIER' ? courierData.cortrackno : '',
          corawbno: params.receiptMode === 'COURIER' ? courierData.corawbno : '',
          corconsno: params.receiptMode === 'COURIER' ? courierData.corconsno : '',
          idprftype: idType,
          idprfno: idNumber,
          details: selectedItems.map(item => {
            const isQC = item.qcRequired?.toLowerCase() === 'yes';
            return {
              refdno: item.poNumber,
              podate: item.poDate ?? "",
              itemid: item.id,
              itembrand: "",
              itemcolor: "",
              itemsize: "",
              unit: "",
              pcf: "",
              pendqty: "",
              dcqty: Number(item.receivingQty) || 0,
              rejqty: Number(item.rejectedQty) || 0,
              refdetailid: Number(item.id),
              qclocid: isQC ? Number(item.qcLocationId) : "",
              reclocdetailid: receivingLocation || 0,
              qc: isQC ? 'YES' : 'NO',
            };
          }),
          mesmdt: selectedItems.map(item => {
            return {
              "mesaccqty": "",
              "mesrejqty": Number(item.rejectedQty) || 0,
              "mesqty": unit,
              "mesdepth": bulkDepth,
              "mesbrdth": bulkBreadth,
              "meslen": bulkLength,
              "mesnos": selectedItems.length,
              "mesunit": selectedItems[0].unitmastid ?? "",
              "mesitem": selectedItems[0].itemCode,

            };
          }),
          documents: uploadedDocs,
          mesmqc: [
            // {
            //  "msqcstatus": "PASS",
            //   "msvisqcparam": 'Dimensions/Size'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'No Physical Damage'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Brand Verified'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Qty Matches PO'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Photo Documentation'
            // }
          ],
          unloaddets: [
            {
              fromtime: formatTo12Hour(unloadingStartTime),
              totime: formatTo12Hour(unloadingEndTime),
            },
          ],
        };
      } else if (firstItemCategoryName === 'STEEL -TMT' || firstItemCategoryName === 'STEEL -STRUCTURAL' || (firstItemCategoryName === 'CEMENT' && firstWeighmntyn === "YES")) {
        grnPayload = {
          projid: firstItem.projId,
          branchid: firstItem.branchId,
          po: firstItem.poId,
          partyid: firstItem.partyId,
          refno: deliveryBillNumber,
          refdate: deliveryBillValidity ? formatDateDDMMYY(deliveryBillValidity) : '',
          locid: receivingLocation,
          modeoftransports: params.receiptMode ? params.receiptMode.toUpperCase() : receiptMode.toUpperCase(),
          vchno: vehicleNumber,
          drivername: driverName,
          registration_date: params.registrationDate ?? '',
          owner_name: params.ownerName ?? '',
          vehicle_category: params.vehicleCategory ?? '',
          permanent_address: params.permanentAddress ?? '',
          grossvalidation: '',
          remarks: `GRN From ${firstItem.vendor} with RefNo/Dt : ${deliveryBillNumber} On ${deliveryBillValidity} Against PO No. ${firstItem.poNumber}`,
          docdate: docdate,
          created_by: user?.mailid || '',
          created_on: created_on,
          drivermobile: driverPhone,
          weighgross: steelLoadedWeight,
          weightare: steelEmptyWeight,
          weighnet: steelNetWeight,
          ewaybillno: ewayBillNumber,
          ewayvalidupto: ewayBillValidity ? formatDateDDMMYY(ewayBillValidity) : '',
          ewaydocupload: ewaybillDocData?.fileId || '',
          ewaydocuploadfilename: ewaybillDocData?.fileName || '',
          cordelpname: params.receiptMode === 'COURIER' ? courierData.cordelpname : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpname ?? '' : params.receiptMode === 'WALKIN' ? deliveryPersonName : '',
          cordelpmobno: params.receiptMode === 'COURIER' ? courierData.cordelpmobno : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpmobno ?? '' : params.receiptMode === 'WALKIN' ? deliveryContact : '',
          corsendby: params.receiptMode === 'COURIER' ? courierData.corsendby : params.vehicleType === "2-wheeler" ? bikePickupData.corsendby ?? '' : params.receiptMode === 'WALKIN' ? supplierName : '',
          corsenloc: params.receiptMode === 'COURIER' ? courierData.corsenloc : params.vehicleType === "2-wheeler" ? bikePickupData.corsenloc ?? '' : params.receiptMode === 'WALKIN' ? supplierLocation : '',
          correcpdt: params.receiptMode === 'COURIER' ? courierData.correcpdt : bikePickupData.correcpdt ?? '',
          correctime: params.receiptMode === 'COURIER' ? courierData.correctime : bikePickupData.correctime ?? '',
          correcvby: params.receiptMode === 'COURIER' ? courierData.correcvby : params.vehicleType === "2-wheeler" ? bikePickupData.correcvby ?? '' : params.receiptMode === 'WALKIN' ? selectedWalkingEmployeeId : '',
          corsername: params.receiptMode === 'COURIER' ? courierData.corsername : '',
          cortrackno: params.receiptMode === 'COURIER' ? courierData.cortrackno : '',
          corawbno: params.receiptMode === 'COURIER' ? courierData.corawbno : '',
          corconsno: params.receiptMode === 'COURIER' ? courierData.corconsno : '',
          idprftype: idType,
          idprfno: idNumber,
          details: selectedItems.map(item => {
            const isQC = item.qcRequired?.toLowerCase() === 'yes';
            return {
              refdno: item.poNumber,
              podate: item.poDate ?? "",
              itemid: item.id,
              itembrand: "",
              itemcolor: "",
              itemsize: "",
              unit: "",
              pcf: "",
              pendqty: "",
              dcqty: Number(item.receivingQty) || 0,
              rejqty: Number(item.rejectedQty) || 0,
              refdetailid: Number(item.id),
              qclocid: isQC ? Number(item.qcLocationId) : "",
              reclocdetailid: receivingLocation || 0,
              qc: isQC ? 'YES' : 'NO',
            };
          }),
          mesmdt: selectedItems.map(item => {
            return {
              "mesaccqty": "",
              "mesrejqty": Number(item.rejectedQty) || 0,
              "mesqty": unit,
              "mesdepth": bulkDepth,
              "mesbrdth": bulkBreadth,
              "meslen": bulkLength,
              "mesnos": selectedItems.length,
              "mesunit": selectedItems[0].unitmastid ?? "",
              "mesitem": selectedItems[0].itemCode,

            };
          }),
          documents: uploadedDocs,
          mesmqc: [
            // {
            //  "msqcstatus": "PASS",
            //   "msvisqcparam": 'Dimensions/Size'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'No Physical Damage'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Brand Verified'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Qty Matches PO'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Photo Documentation'
            // }
          ],
          unloaddets: [
            {
              fromtime: formatTo12Hour(unloadingStartTime),
              totime: formatTo12Hour(unloadingEndTime),
            },
          ],
        };
      } else if (firstItemCategoryName === 'CEMENT' && firstWeighmntyn === "NO") {
        grnPayload = {
          projid: firstItem.projId,
          branchid: firstItem.branchId,
          po: firstItem.poId,
          partyid: firstItem.partyId,
          refno: deliveryBillNumber,
          refdate: deliveryBillValidity ? formatDateDDMMYY(deliveryBillValidity) : '',
          locid: receivingLocation,
          modeoftransports: params.receiptMode ? params.receiptMode.toUpperCase() : receiptMode.toUpperCase(),
          vchno: vehicleNumber,
          drivername: driverName,
          registration_date: params.registrationDate ?? '',
          owner_name: params.ownerName ?? '',
          vehicle_category: params.vehicleCategory ?? '',
          permanent_address: params.permanentAddress ?? '',
          grossvalidation: '',
          remarks: `GRN From ${firstItem.vendor} with RefNo/Dt : ${deliveryBillNumber} On ${deliveryBillValidity} Against PO No. ${firstItem.poNumber}`,
          docdate: docdate,
          created_by: user?.mailid || '',
          created_on: created_on,
          drivermobile: driverPhone,
          weighgross: steelLoadedWeight,
          weightare: steelEmptyWeight,
          weighnet: steelNetWeight,
          ewaybillno: ewayBillNumber,
          ewayvalidupto: ewayBillValidity ? formatDateDDMMYY(ewayBillValidity) : '',
          ewaydocupload: ewaybillDocData?.fileId || '',
          ewaydocuploadfilename: ewaybillDocData?.fileName || '',
          cordelpname: params.receiptMode === 'COURIER' ? courierData.cordelpname : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpname ?? '' : params.receiptMode === 'WALKIN' ? deliveryPersonName : '',
          cordelpmobno: params.receiptMode === 'COURIER' ? courierData.cordelpmobno : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpmobno ?? '' : params.receiptMode === 'WALKIN' ? deliveryContact : '',
          corsendby: params.receiptMode === 'COURIER' ? courierData.corsendby : params.vehicleType === "2-wheeler" ? bikePickupData.corsendby ?? '' : params.receiptMode === 'WALKIN' ? supplierName : '',
          corsenloc: params.receiptMode === 'COURIER' ? courierData.corsenloc : params.vehicleType === "2-wheeler" ? bikePickupData.corsenloc ?? '' : params.receiptMode === 'WALKIN' ? supplierLocation : '',
          correcpdt: params.receiptMode === 'COURIER' ? courierData.correcpdt : bikePickupData.correcpdt ?? '',
          correctime: params.receiptMode === 'COURIER' ? courierData.correctime : bikePickupData.correctime ?? '',
          correcvby: params.receiptMode === 'COURIER' ? courierData.correcvby : params.vehicleType === "2-wheeler" ? bikePickupData.correcvby ?? '' : params.receiptMode === 'WALKIN' ? selectedWalkingEmployeeId : '',
          corsername: params.receiptMode === 'COURIER' ? courierData.corsername : '',
          cortrackno: params.receiptMode === 'COURIER' ? courierData.cortrackno : '',
          corawbno: params.receiptMode === 'COURIER' ? courierData.corawbno : '',
          corconsno: params.receiptMode === 'COURIER' ? courierData.corconsno : '',
          idprftype: idType,
          idprfno: idNumber,
          details: selectedItems.map(item => {
            const isQC = item.qcRequired?.toLowerCase() === 'yes';
            return {
              refdno: item.poNumber,
              podate: item.poDate ?? "",
              itemid: item.id,
              itembrand: "",
              itemcolor: "",
              itemsize: "",
              unit: selectedItems[0].unit,
              pcf: "",
              pendqty: "",
              dcqty: Number(numberOfBags) || 0,
              rejqty: Number(item.rejectedQty) || 0,
              refdetailid: Number(item.id),
              qclocid: isQC ? Number(item.qcLocationId) : "",
              reclocdetailid: receivingLocation || 0,
              qc: isQC ? 'YES' : 'NO',
            };
          }),
          mesmdt: selectedItems.map(item => {
            return {
              "mesaccqty": "",
              "mesrejqty": Number(item.rejectedQty) || 0,
              "mesqty": unit,
              "mesdepth": bulkDepth,
              "mesbrdth": bulkBreadth,
              "meslen": bulkLength,
              "mesnos": selectedItems.length,
              "mesunit": selectedItems[0].unitmastid ?? "",
              "mesitem": selectedItems[0].itemCode,

            };
          }),
          documents: uploadedDocs,
          mesmqc: [
            // {
            //  "msqcstatus": "PASS",
            //   "msvisqcparam": 'Dimensions/Size'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'No Physical Damage'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Brand Verified'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Qty Matches PO'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Photo Documentation'
            // }
          ],
          unloaddets: [
            {
              fromtime: formatTo12Hour(unloadingStartTime),
              totime: formatTo12Hour(unloadingEndTime),
            },
          ],
        };
      } else if (firstItemCategoryName === 'TIMBER & PLYWOOD') {
        grnPayload = {
          projid: firstItem.projId,
          branchid: firstItem.branchId,
          po: firstItem.poId,
          partyid: firstItem.partyId,
          refno: deliveryBillNumber,
          refdate: deliveryBillValidity ? formatDateDDMMYY(deliveryBillValidity) : '',
          locid: receivingLocation,
          modeoftransports: params.receiptMode ? params.receiptMode.toUpperCase() : receiptMode.toUpperCase(),
          vchno: vehicleNumber,
          drivername: driverName,
          registration_date: params.registrationDate ?? '',
          owner_name: params.ownerName ?? '',
          vehicle_category: params.vehicleCategory ?? '',
          permanent_address: params.permanentAddress ?? '',
          grossvalidation: '',
          remarks: `GRN From ${firstItem.vendor} with RefNo/Dt : ${deliveryBillNumber} On ${deliveryBillValidity} Against PO No. ${firstItem.poNumber}`,
          docdate: docdate,
          created_by: user?.mailid || '',
          created_on: created_on,
          drivermobile: driverPhone,
          weighgross: steelLoadedWeight,
          weightare: steelEmptyWeight,
          weighnet: steelNetWeight,
          ewaybillno: ewayBillNumber,
          ewayvalidupto: ewayBillValidity ? formatDateDDMMYY(ewayBillValidity) : '',
          ewaydocupload: ewaybillDocData?.fileId || '',
          ewaydocuploadfilename: ewaybillDocData?.fileName || '',
          cordelpname: params.receiptMode === 'COURIER' ? courierData.cordelpname : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpname ?? '' : params.receiptMode === 'WALKIN' ? deliveryPersonName : '',
          cordelpmobno: params.receiptMode === 'COURIER' ? courierData.cordelpmobno : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpmobno ?? '' : params.receiptMode === 'WALKIN' ? deliveryContact : '',
          corsendby: params.receiptMode === 'COURIER' ? courierData.corsendby : params.vehicleType === "2-wheeler" ? bikePickupData.corsendby ?? '' : params.receiptMode === 'WALKIN' ? supplierName : '',
          corsenloc: params.receiptMode === 'COURIER' ? courierData.corsenloc : params.vehicleType === "2-wheeler" ? bikePickupData.corsenloc ?? '' : params.receiptMode === 'WALKIN' ? supplierLocation : '',
          correcpdt: params.receiptMode === 'COURIER' ? courierData.correcpdt : bikePickupData.correcpdt ?? '',
          correctime: params.receiptMode === 'COURIER' ? courierData.correctime : bikePickupData.correctime ?? '',
          correcvby: params.receiptMode === 'COURIER' ? courierData.correcvby : params.vehicleType === "2-wheeler" ? bikePickupData.correcvby ?? '' : params.receiptMode === 'WALKIN' ? selectedWalkingEmployeeId : '',
          corsername: params.receiptMode === 'COURIER' ? courierData.corsername : '',
          cortrackno: params.receiptMode === 'COURIER' ? courierData.cortrackno : '',
          corawbno: params.receiptMode === 'COURIER' ? courierData.corawbno : '',
          corconsno: params.receiptMode === 'COURIER' ? courierData.corconsno : '',
          idprftype: idType,
          idprfno: idNumber,
          details: selectedItems.map(item => {
            const isQC = item.qcRequired?.toLowerCase() === 'yes';
            return {
              refdno: item.poNumber,
              podate: item.poDate ?? "",
              itemid: item.id,
              itembrand: "",
              itemcolor: "",
              itemsize: "",
              unit: "",
              pcf: "",
              pendqty: "",
              dcqty: Number(item.receivingQty) || 0,
              rejqty: Number(item.rejectedQty) || 0,
              refdetailid: Number(item.id),
              qclocid: isQC ? Number(item.qcLocationId) : "",
              reclocdetailid: receivingLocation || 0,
              qc: isQC ? 'YES' : 'NO',
            };
          }),
          mesmdt: selectedItems.map(item => {
            return {
              "mesaccqty": "",
              "mesrejqty": Number(item.rejectedQty) || 0,
              "mesqty": item.receivedQty,
              "mesdepth": timberThickness,
              "mesbrdth": timberWidth,
              "meslen": timberLength,
              "mesnos": numberOfPieces,
              "mesunit": selectedItems[0].unitmastid ?? "",
              "mesitem": selectedItems[0].itemCode,

            };
          }),
          documents: uploadedDocs,
          unloaddets: [
            {
              fromtime: formatTo12Hour(unloadingStartTime),
              totime: formatTo12Hour(unloadingEndTime),
            },
          ],
          mesmqc: [
            // {
            //  "msqcstatus": "PASS",
            //   "msvisqcparam": 'Dimensions/Size'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'No Physical Damage'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Brand Verified'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Qty Matches PO'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Photo Documentation'
            // }
          ]
        };
      } else if (firstItemCategoryName === 'hardware') {
        grnPayload = {
          projid: firstItem.projId,
          branchid: firstItem.branchId,
          po: firstItem.poId,
          partyid: firstItem.partyId,
          refno: deliveryBillNumber,
          refdate: deliveryBillValidity ? formatDateDDMMYY(deliveryBillValidity) : '',
          locid: receivingLocation,
          modeoftransports: params.receiptMode ? params.receiptMode.toUpperCase() : receiptMode.toUpperCase(),
          vchno: vehicleNumber,
          drivername: driverName,
          registration_date: params.registrationDate ?? '',
          owner_name: params.ownerName ?? '',
          vehicle_category: params.vehicleCategory ?? '',
          permanent_address: params.permanentAddress ?? '',
          grossvalidation: '',
          remarks: `GRN From ${firstItem.vendor} with RefNo/Dt : ${deliveryBillNumber} On ${deliveryBillValidity} Against PO No. ${firstItem.poNumber}`,
          docdate: docdate,
          created_by: user?.mailid || '',
          created_on: created_on,
          drivermobile: driverPhone,
          weighgross: steelLoadedWeight,
          weightare: steelEmptyWeight,
          weighnet: steelNetWeight,
          ewaybillno: ewayBillNumber,
          ewayvalidupto: ewayBillValidity ? formatDateDDMMYY(ewayBillValidity) : '',
          ewaydocupload: ewaybillDocData?.fileId || '',
          ewaydocuploadfilename: ewaybillDocData?.fileName || '',
          cordelpname: params.receiptMode === 'COURIER' ? courierData.cordelpname : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpname ?? '' : params.receiptMode === 'WALKIN' ? deliveryPersonName : '',
          cordelpmobno: params.receiptMode === 'COURIER' ? courierData.cordelpmobno : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpmobno ?? '' : params.receiptMode === 'WALKIN' ? deliveryContact : '',
          corsendby: params.receiptMode === 'COURIER' ? courierData.corsendby : params.vehicleType === "2-wheeler" ? bikePickupData.corsendby ?? '' : params.receiptMode === 'WALKIN' ? supplierName : '',
          corsenloc: params.receiptMode === 'COURIER' ? courierData.corsenloc : params.vehicleType === "2-wheeler" ? bikePickupData.corsenloc ?? '' : params.receiptMode === 'WALKIN' ? supplierLocation : '',
          correcpdt: params.receiptMode === 'COURIER' ? courierData.correcpdt : bikePickupData.correcpdt ?? '',
          correctime: params.receiptMode === 'COURIER' ? courierData.correctime : bikePickupData.correctime ?? '',
          correcvby: params.receiptMode === 'COURIER' ? courierData.correcvby : params.vehicleType === "2-wheeler" ? bikePickupData.correcvby ?? '' : params.receiptMode === 'WALKIN' ? selectedWalkingEmployeeId : '',
          corsername: params.receiptMode === 'COURIER' ? courierData.corsername : '',
          cortrackno: params.receiptMode === 'COURIER' ? courierData.cortrackno : '',
          corawbno: params.receiptMode === 'COURIER' ? courierData.corawbno : '',
          corconsno: params.receiptMode === 'COURIER' ? courierData.corconsno : '',
          idprftype: idType,
          idprfno: idNumber,
          details: selectedItems.map(item => {
            const isQC = item.qcRequired?.toLowerCase() === 'yes';
            return {
              refdno: item.poNumber,
              podate: item.poDate ?? "",
              itemid: item.id,
              itembrand: "",
              itemcolor: "",
              itemsize: "",
              unit: "",
              pcf: "",
              pendqty: "",
              dcqty: Number(item.receivingQty) || 0,
              rejqty: Number(item.rejectedQty) || 0,
              refdetailid: Number(item.id),
              qclocid: isQC ? Number(item.qcLocationId) : "",
              reclocdetailid: receivingLocation || 0,
              qc: isQC ? 'YES' : 'NO',
            };
          }),
          mesmdt: selectedItems.map(item => {
            return {
              "mesaccqty": "",
              "mesrejqty": Number(item.rejectedQty) || 0,
              "mesqty": item.receivedQty,
              "mesdepth": timberThickness,
              "mesbrdth": timberWidth,
              "meslen": timberLength,
              "mesnos": numberOfPieces,
              "mesunit": selectedItems[0].unitmastid ?? "",
              "mesitem": selectedItems[0].itemCode,

            };
          }),
          documents: uploadedDocs,
          mesmqc: [
            // {
            //  "msqcstatus": "PASS",
            //   "msvisqcparam": 'Dimensions/Size'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'No Physical Damage'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Brand Verified'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Qty Matches PO'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Photo Documentation'
            // }
          ],
          unloaddets: [
            {
              fromtime: formatTo12Hour(unloadingStartTime),
              totime: formatTo12Hour(unloadingEndTime),
            },
          ],
        };
      } else {
        grnPayload = {
          projid: firstItem.projId,
          branchid: firstItem.branchId,
          po: firstItem.poId,
          partyid: firstItem.partyId,
          refno: deliveryBillNumber,
          refdate: deliveryBillValidity ? formatDateDDMMYY(deliveryBillValidity) : '',
          locid: receivingLocation,
          modeoftransports: params.receiptMode ? params.receiptMode.toUpperCase() : receiptMode.toUpperCase(),
          vchno: vehicleNumber,
          drivername: driverName,
          registration_date: params.registrationDate ?? '',
          owner_name: params.ownerName ?? '',
          vehicle_category: params.vehicleCategory ?? '',
          permanent_address: params.permanentAddress ?? '',
          grossvalidation: '',
          remarks: `GRN From ${firstItem.vendor} with RefNo/Dt : ${deliveryBillNumber} On ${deliveryBillValidity} Against PO No. ${firstItem.poNumber}`,
          docdate: docdate,
          created_by: user?.mailid || '',
          created_on: created_on,
          drivermobile: driverPhone,
          weighgross: steelLoadedWeight,
          weightare: steelEmptyWeight,
          weighnet: steelNetWeight,
          ewaybillno: ewayBillNumber,
          ewayvalidupto: ewayBillValidity ? formatDateDDMMYY(ewayBillValidity) : '',
          ewaydocupload: ewaybillDocData?.fileId || '',
          ewaydocuploadfilename: ewaybillDocData?.fileName || '',
          cordelpname: params.receiptMode === 'COURIER' ? courierData.cordelpname : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpname ?? '' : params.receiptMode === 'WALKIN' ? deliveryPersonName : '',
          cordelpmobno: params.receiptMode === 'COURIER' ? courierData.cordelpmobno : params.vehicleType === "2-wheeler" ? bikePickupData.cordelpmobno ?? '' : params.receiptMode === 'WALKIN' ? deliveryContact : '',
          corsendby: params.receiptMode === 'COURIER' ? courierData.corsendby : params.vehicleType === "2-wheeler" ? bikePickupData.corsendby ?? '' : params.receiptMode === 'WALKIN' ? supplierName : '',
          corsenloc: params.receiptMode === 'COURIER' ? courierData.corsenloc : params.vehicleType === "2-wheeler" ? bikePickupData.corsenloc ?? '' : params.receiptMode === 'WALKIN' ? supplierLocation : '',
          correcpdt: params.receiptMode === 'COURIER' ? courierData.correcpdt : bikePickupData.correcpdt ?? '',
          correctime: params.receiptMode === 'COURIER' ? courierData.correctime : bikePickupData.correctime ?? '',
          correcvby: params.receiptMode === 'COURIER' ? courierData.correcvby : params.vehicleType === "2-wheeler" ? bikePickupData.correcvby ?? '' : params.receiptMode === 'WALKIN' ? selectedWalkingEmployeeId : '',
          corsername: params.receiptMode === 'COURIER' ? courierData.corsername : '',
          cortrackno: params.receiptMode === 'COURIER' ? courierData.cortrackno : '',
          corawbno: params.receiptMode === 'COURIER' ? courierData.corawbno : '',
          corconsno: params.receiptMode === 'COURIER' ? courierData.corconsno : '',
          idprftype: idType,
          idprfno: idNumber,
          details: selectedItems.map(item => {
            const isQC = item.qcRequired?.toLowerCase() === 'yes';
            return {
              refdno: item.poNumber,
              podate: item.poDate ?? "",
              itemid: item.id,
              itembrand: "",
              itemcolor: "",
              itemsize: "",
              unit: "",
              pcf: "",
              pendqty: "",
              dcqty: Number(item.receivingQty) || 0,
              rejqty: Number(item.rejectedQty) || 0,
              refdetailid: Number(item.id),
              qclocid: isQC ? Number(item.qcLocationId) : "",
              reclocdetailid: receivingLocation || 0,
              qc: isQC ? 'YES' : 'NO',
            };
          }),
          mesmdt: selectedItems.map(item => {
            return {
              "mesaccqty": "",
              "mesrejqty": Number(item.rejectedQty) || 0,
              "mesqty": item.receivedQty,
              "mesdepth": timberThickness,
              "mesbrdth": timberWidth,
              "meslen": timberLength,
              "mesnos": numberOfPieces,
              "mesunit": selectedItems[0].unitmastid ?? "",
              "mesitem": selectedItems[0].itemCode,

            };
          }),
          documents: uploadedDocs,
          mesmqc: [
            // {
            //  "msqcstatus": "PASS",
            //   "msvisqcparam": 'Dimensions/Size'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'No Physical Damage'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Brand Verified'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Qty Matches PO'
            // },
            // {
            //   "msqcstatus": "PASS",
            //   "msvisqcparam": 'Photo Documentation'
            // }
          ],
          unloaddets: [
            {
              fromtime: formatTo12Hour(unloadingStartTime),
              totime: formatTo12Hour(unloadingEndTime),
            },
          ],
        };
      }

      console.log('grnPayload first:', grnPayload);
      

      if (grnPayload) {
        const toNumOrNull = (val: unknown) => {
          if (val === '' || val == null) return null;
          const n = Number(val);
          return Number.isNaN(n) ? null : n;
        };

        grnPayload.projid = Number(grnPayload.projid) || 0;
        grnPayload.branchid = Number(grnPayload.branchid) || 0;
        grnPayload.po = Number(grnPayload.po) || 0;
        grnPayload.partyid = Number(grnPayload.partyid) || 0;
        grnPayload.locid = Number(grnPayload.locid) || 0;
        grnPayload.docdate = docdate;
        grnPayload.weighgross = toNumOrNull(grnPayload.weighgross);
        grnPayload.weightare = toNumOrNull(grnPayload.weightare);
        grnPayload.weighnet = toNumOrNull(grnPayload.weighnet);
        if (!grnPayload.refdate) grnPayload.refdate = null;
        if (!grnPayload.ewayvalidupto) grnPayload.ewayvalidupto = null;

        if (params.receiptMode === 'COURIER') {
          const receiptIso = toPickerSelectedDate(receiptDate);
          grnPayload.cordelpname = courierPerson;
          grnPayload.cordelpmobno = courierPhone;
          grnPayload.corsendby = senderName;
          grnPayload.corsenloc = senderLocation;
          grnPayload.correcpdt = receiptIso ? formatDateDDMMYY(new Date(receiptIso)) : null;
          grnPayload.correctime = receiptTime || null;
          grnPayload.correcvby = toNumOrNull(selectedCourierEmployeeId);
          grnPayload.corsername = courierService;
          grnPayload.cortrackno = trackingNumber;
          grnPayload.corawbno = awbNumber;
          grnPayload.corconsno = consignmentNumber;
        }

        if (Array.isArray(grnPayload.details)) {
          grnPayload.details = grnPayload.details.map((detail: any) => ({
            ...detail,
            itemid: detail.itemid ? Number(detail.itemid) : 0,
            qclocid: detail.qclocid === '' || detail.qclocid == null ? null : Number(detail.qclocid),
            reclocdetailid: detail.reclocdetailid ? Number(detail.reclocdetailid) : 0,
          }));
        }
        grnPayload.unloaddets = grnPayload.unloaddets.map((unload: any) => ({
          ...unload,
          fromtime: unload.fromtime || null,
          totime: unload.totime || null,
        }));
        grnPayload.latitude = latitude;
        grnPayload.longitude = longitude;

        // E-way bill QR scan data (GST number + created date & time)
        grnPayload.gstno = gstNo || '';
        grnPayload.ewaybilldate = partyDetails?.GENERATEDDATE || '';
      }

      const localDocuments = collectLocalGRNDocuments();

      if (!isOnline) {
        if (!grnPayload) {
          err('Unable to prepare GRN data. Please verify all required fields.');
          return;
        }
        const localTransId = `grn_entry_${Date.now()}`;
        saveGRNLocally(localTransId, grnPayload, localDocuments);
        // The final entry is saved for sync — remove any held copy of this GRN.
        if (heldGrnIdRef.current) {
          try { deleteHeldGrn(heldGrnIdRef.current); } catch {}
          heldGrnIdRef.current = '';
        }
        setResultModalType('success');
        setResultModalTitle('GRN Saved Locally');
        setResultModalMessage('GRN saved locally. It will sync automatically when you are back online.');
        setShowResultModal(true);
        return;
      }

      console.log("GRN Payload:", grnPayload);
      
      const response = await grnCreationAPI(grnPayload);
      if (response) {

        console.log("GRN Creation Response:", response);
        // If this GRN was previously held, remove the held copy — it is now final.
        if (heldGrnIdRef.current) {
          try { deleteHeldGrn(heldGrnIdRef.current); } catch {}
          heldGrnIdRef.current = '';
        }
        // Show success modal with confetti
        setResultModalType('success');
        setResultModalTitle('GRN Created Successfully!');
        setResultModalMessage('Your GRN has been created and submitted successfully.');
        setShowResultModal(true);
      } else {
        try {
          const localTransId = `grn_entry_${Date.now()}`;
          saveGRNLocally(localTransId, grnPayload, localDocuments);
          setResultModalType('success');
          setResultModalTitle('GRN Saved Locally');
          setResultModalMessage('GRN saved locally. It will sync automatically when you are back online.');
          setShowResultModal(true);
        } catch (saveError) {
          console.error('GRN local save error:', saveError);
          setResultModalType('error');
          setResultModalTitle('GRN Creation Failed');
          setResultModalMessage('Unable to create GRN. Please contact the administrator for assistance.');
          setShowResultModal(true);
        }
      }
    } catch (error: any) {
      const errorMsg = error?.message || '';
      const isAuthError =
        errorMsg.includes('Session expired') ||
        errorMsg.includes('login again') ||
        errorMsg.includes('HTTP 401');

      if (isAuthError) {
        err(errorMsg.includes('HTTP 401')
          ? 'Authentication failed. Please login again and try creating the GRN.'
          : 'Your session has expired. Please login again and try creating the GRN.');
      } else if (grnPayload) {
        try {
          const localTransId = `grn_entry_${Date.now()}`;
          saveGRNLocally(localTransId, grnPayload, collectLocalGRNDocuments());
          setResultModalType('success');
          setResultModalTitle('GRN Saved Locally');
          setResultModalMessage('GRN saved locally. It will sync automatically when you are back online.');
          setShowResultModal(true);
        } catch (saveError) {
          console.error('GRN local save error:', saveError);
          err(error?.message || 'An unexpected error occurred');
        }
      } else {
        err(error?.message || "An unexpected error occurred");
      }
    } finally {
      setIsSubmitting(false);
    }
  };



  /* ===============================
     HOLD (PAUSE) GRN — save everything captured so far locally.
     Re-holding the same GRN any number of times is allowed
     (same grnbasicid is re-used, the snapshot is rewritten).
  =============================== */
  const confirmHoldGRN = async () => {
    if (!holdReason) {
      showToast('Please select a reason to hold', 'error');
      return;
    }
    if (isHolding) return;
    setIsHolding(true);
    try {
      const grnbasicid = getHeldGrnId();
      const firstItem: any = (selectedItems || [])[0] || {};
      const nowDate = getCurrentDate();
      const basic: Record<string, any> = {
        projid: firstItem.projId || params.projId || undefined,
        branchid: firstItem.branchId || undefined,
        po: firstItem.poId || undefined,
        partyid: firstItem.partyId || undefined,
        refno: deliveryBillNumber || undefined,
        refdate: deliveryBillValidity || undefined,
        locid: receivingLocation || undefined,
        modeoftransports: (params.receiptMode || receiptMode || '').toString().toUpperCase() || undefined,
        vchno: vehicleNumber || undefined,
        drivername: driverName || undefined,
        drivermobile: driverPhone || undefined,
        registration_date: params.registrationDate || undefined,
        owner_name: params.ownerName || undefined,
        vehicle_category: params.vehicleCategory || undefined,
        permanent_address: params.permanentAddress || undefined,
        docdate: nowDate || undefined,
        created_by: user?.mailid || undefined,
        created_on: nowDate || undefined,
        weighgross: loadedWeight || undefined,
        weightare: emptyWeight || undefined,
        ewaybillno: ewayBillNumber || undefined,
        ewayvalidupto: ewayBillValidity || undefined,
        gstno: gstNo || undefined,
        ewaybilldate: partyDetails?.GENERATEDDATE || undefined,
        idprftype: idType || undefined,
        idprfno: idNumber || undefined,
      };
      const details = (selectedItems || []).map((item: any) => ({
        refdno: item.poNumber ?? undefined,
        podate: item.poDate ?? undefined,
        itemid: item.id ?? undefined,
        unit: item.unit ?? undefined,
        pendqty: item.pendingQty != null ? String(item.pendingQty) : undefined,
        dcqty: item.receivingQty ?? undefined,
        rejqty: item.rejectedQty ?? undefined,
        refdetailid: item.id ?? undefined,
        qclocid: item.qcLocationId ?? undefined,
        reclocdetailid: receivingLocation || undefined,
        qc: item.qcRequired ? (String(item.qcRequired).toLowerCase() === 'yes' ? 'YES' : 'NO') : undefined,
      }));
      const documents = collectLocalGRNDocuments().map((doc: any, i: number) => ({
        grndocdetailid: `${grnbasicid}-DOC-${i}`,
        docupload: doc.uri,
        docuploadfilename: doc.name,
        docdesc: doc.docdesc,
      }));

      // FULL snapshot: route params + complete items + every wizard field.
      const holdsnapshot = JSON.stringify({
        routeParams: {
          ...params,
          resumeId: undefined,
          selectedItems: JSON.stringify(selectedItems ?? []),
        },
        wizard: {
          selectedItems, currentItemIndex, hardwareItemIndex, firstItemCategoryName,
          receivingLocation, receivingLocationLabel,
          vehicleNumber, driverName, driverPhone,
          loadedWeight, emptyWeight,
          bulkLength, bulkBreadth, bulkDepth,
          steelChallanNumber, steelChallanDate, steelLoadedWeight, steelEmptyWeight,
          bulkerLoadedWeight, bulkerEmptyWeight, weighbridgeTicket, numberOfBags, weightPerBag,
          timberLength, timberWidth, timberThickness, timberDepth, numberOfPieces,
          hardwareItemCount, manufacturer, brandName, batchNumber, grade,
          unloadingStartTime, unloadingEndTime,
          gstNo, gstMatched, partyDetails,
          ewayBillNumber, ewayBillValidity,
          deliveryBillNumber, deliveryBillValidity,
          idType, idNumber,
          courierData, bikePickupData,
          courierPerson, courierPhone, senderName, senderLocation, receiptDate, receiptTime,
          selectedCourierEmployeeId, courierService, trackingNumber, awbNumber, consignmentNumber,
          deliveryMode, deliveryPersonName, deliveryContact, supplierName, supplierLocation,
          selectedWalkingEmployeeId,
          qualityCheck, remarks, receivedBy, receivedByPerson, invoiceNumber, remarksByPerson,
          staffName, bikeNumber, expectedDate, pickupTime, selectedEmployeeId,
          photos: {
            ewaybill: { uri: ewaybillPhotoUri, name: ewaybillPhotoName, type: ewaybillphotoType },
            deliveryBill: { uri: deliveryBillPhotoUri, name: deliveryBillPhotoName, type: deliveryBillphotoType },
            unloadingStart: { uri: unloadingStartPhotoUri, name: unloadingStartPhotoName, type: unloadingStartPhotoType },
            unloadingEnd: { uri: unloadingEndPhotoUri, name: unloadingEndPhotoName, type: unloadingEndPhotoType },
            emptyWeighbridge: { uri: emptyWeighbridgePhotoUri, name: emptyWeighbridgePhotoName, type: emptyWeighbridgephotoType },
            bulkMeasurement: { uri: bulkMeasurementPhotoUri, name: bulkMeasurementPhotoName, type: bulkMeasurementphotoType },
            steelChallan: { uri: steelChallanPhotoUri, name: steelChallanPhotoName, type: steelChallanphotoType },
            bagCount: { uri: bagCountPhotoUri, name: bagCountPhotoName, type: bagCountphotoType },
            timber: { uri: timberPhotoUri, name: timberPhotoName, type: timberphotoType },
            hardwarePackage: { uri: hardwarePackagePhotoUri, name: hardwarePackagePhotoName, type: hardwarePackagephotoType },
            qualityDocumentation: { uri: qualityDocumentationPhotoUri, name: qualityDocumentationPhotoName, type: qualityDocumentationphotoType },
          },
        },
      });

      saveHeldGrn({
        grnbasicid,
        holdreason: holdReason,
        holdstep: currentStep,
        holditemindex: currentItemIndex,
        heldby: user?.mailid || '',
        heldon: new Date().toISOString(),
        basic,
        details,
        documents,
        holdsnapshot,
      });

      setShowHoldDialog(false);
      showToast('GRN held — resume it from Held GRNs', 'success');
      runForceSync().catch(() => {});
      setTimeout(() => router.push('/(inventory)/(grn)/HeldGRNList' as any), 700);
    } catch (e) {
      console.error('Hold GRN failed:', e);
      showToast('Could not hold GRN. Please try again.', 'error');
    } finally {
      setIsHolding(false);
    }
  };

  // Resume a held GRN: restore the full snapshot (items, fields, photos, GST data).
  useEffect(() => {
    if (didHydrateResumeRef.current) return;
    const resumeId = params?.resumeId ? String(params.resumeId) : '';
    if (!resumeId) return;
    didHydrateResumeRef.current = true;
    try {
      const { basic } = getHeldGrn(resumeId);
      if (!basic) return;
      heldGrnIdRef.current = resumeId;

      const mode = String(basic.modeoftransports || '').toLowerCase();
      if (mode) setReceiptMode(mode as ReceiptMode);
      setVehicleNumber((basic.vchno as string) || '');
      setDriverName((basic.drivername as string) || '');
      setDriverPhone((basic.drivermobile as string) || '');

      try {
        const snapRaw = basic.holdsnapshot ? String(basic.holdsnapshot) : '';
        if (snapRaw) {
          const snap = JSON.parse(snapRaw);
          const w = snap?.wizard ?? {};
          if (Array.isArray(w.selectedItems) && w.selectedItems.length) setSelectedItems(w.selectedItems);
          if (w.firstItemCategoryName != null) setFirstItemCategoryName(w.firstItemCategoryName);
          if (w.hardwareItemIndex != null) setHardwareItemIndex(Number(w.hardwareItemIndex) || 0);
          if (w.receivingLocation != null) setReceivingLocation(String(w.receivingLocation));
          if (w.receivingLocationLabel != null) setReceivingLocationLabel(String(w.receivingLocationLabel));
          if (w.loadedWeight) setLoadedWeight(w.loadedWeight);
          if (w.emptyWeight) setEmptyWeight(w.emptyWeight);
          if (w.bulkLength) setBulkLength(w.bulkLength);
          if (w.bulkBreadth) setBulkBreadth(w.bulkBreadth);
          if (w.bulkDepth) setBulkDepth(w.bulkDepth);
          if (w.steelChallanNumber) setSteelChallanNumber(w.steelChallanNumber);
          if (w.steelChallanDate) setSteelChallanDate(w.steelChallanDate);
          if (w.steelLoadedWeight) setSteelLoadedWeight(w.steelLoadedWeight);
          if (w.steelEmptyWeight) setSteelEmptyWeight(w.steelEmptyWeight);
          if (w.bulkerLoadedWeight) setBulkerLoadedWeight(w.bulkerLoadedWeight);
          if (w.bulkerEmptyWeight) setBulkerEmptyWeight(w.bulkerEmptyWeight);
          if (w.weighbridgeTicket) setWeighbridgeTicket(w.weighbridgeTicket);
          if (w.numberOfBags) setNumberOfBags(w.numberOfBags);
          if (w.weightPerBag) setWeightPerBag(w.weightPerBag);
          if (w.timberLength) setTimberLength(w.timberLength);
          if (w.timberWidth) setTimberWidth(w.timberWidth);
          if (w.timberThickness) setTimberThickness(w.timberThickness);
          if (w.timberDepth) setTimberDepth(w.timberDepth);
          if (w.numberOfPieces) setNumberOfPieces(w.numberOfPieces);
          if (w.hardwareItemCount) setHardwareItemCount(w.hardwareItemCount);
          if (w.manufacturer) setManufacturer(w.manufacturer);
          if (w.brandName) setBrandName(w.brandName);
          if (w.batchNumber) setBatchNumber(w.batchNumber);
          if (w.grade) setGrade(w.grade);
          if (w.unloadingStartTime) setUnloadingStartTime(w.unloadingStartTime);
          if (w.unloadingEndTime) setUnloadingEndTime(w.unloadingEndTime);
          if (w.gstNo) setGstNo(w.gstNo);
          if (w.gstMatched != null) setGstMatched(w.gstMatched);
          if (w.partyDetails) setPartyDetails(w.partyDetails);
          if (w.ewayBillNumber) setEwayBillNumber(w.ewayBillNumber);
          if (w.ewayBillValidity) setEwayBillValidity(w.ewayBillValidity);
          if (w.deliveryBillNumber) setDeliveryBillNumber(w.deliveryBillNumber);
          if (w.deliveryBillValidity) setDeliveryBillValidity(w.deliveryBillValidity);
          if (w.idType) setIdType(w.idType);
          if (w.idNumber) setIdNumber(w.idNumber);
          if (w.courierData) setCourierData(w.courierData);
          if (w.bikePickupData) setBikePickupData(w.bikePickupData);
          if (w.courierPerson) setCourierPerson(w.courierPerson);
          if (w.courierPhone) setCourierPhone(w.courierPhone);
          if (w.senderName) setSenderName(w.senderName);
          if (w.senderLocation) setSenderLocation(w.senderLocation);
          if (w.receiptDate) setReceiptDate(w.receiptDate);
          if (w.receiptTime) setReceiptTime(w.receiptTime);
          if (w.selectedCourierEmployeeId) setSelectedCourierEmployeeId(w.selectedCourierEmployeeId);
          if (w.courierService) setCourierService(w.courierService);
          if (w.trackingNumber) setTrackingNumber(w.trackingNumber);
          if (w.awbNumber) setAwbNumber(w.awbNumber);
          if (w.consignmentNumber) setConsignmentNumber(w.consignmentNumber);
          if (w.deliveryMode) setDeliveryMode(w.deliveryMode);
          if (w.deliveryPersonName) setDeliveryPersonName(w.deliveryPersonName);
          if (w.deliveryContact) setDeliveryContact(w.deliveryContact);
          if (w.supplierName) setSupplierName(w.supplierName);
          if (w.supplierLocation) setSupplierLocation(w.supplierLocation);
          if (w.selectedWalkingEmployeeId) setSelectedWalkingEmployeeId(w.selectedWalkingEmployeeId);
          if (w.qualityCheck) setQualityCheck(w.qualityCheck);
          if (w.remarks) setRemarks(w.remarks);
          if (w.receivedBy) setReceivedBy(w.receivedBy);
          if (w.receivedByPerson) setReceivedByPerson(w.receivedByPerson);
          if (w.invoiceNumber) setInvoiceNumber(w.invoiceNumber);
          if (w.remarksByPerson) setRemarksByPerson(w.remarksByPerson);
          if (w.staffName) setStaffName(w.staffName);
          if (w.bikeNumber) setBikeNumber(w.bikeNumber);
          if (w.expectedDate) setExpectedDate(w.expectedDate);
          if (w.pickupTime) setPickupTime(w.pickupTime);
          if (w.selectedEmployeeId) setSelectedEmployeeId(w.selectedEmployeeId);

          const ph = w.photos ?? {};
          const setPhoto = (
            p: any,
            setUri: (v: any) => void,
            setName: (v: string) => void,
            setType: (v: string) => void,
            setFlag?: (v: boolean) => void
          ) => {
            if (p?.uri) {
              setUri(p.uri);
              setName(p.name || '');
              setType(p.type || 'camera');
              setFlag?.(true);
            }
          };
          setPhoto(ph.ewaybill, setEwaybillPhotoUri, setEwaybillPhotoName, setEwaybillphotoType);
          setPhoto(ph.deliveryBill, setDeliveryBillPhotoUri, setDeliveryBillPhotoName, setDeliveryBillphotoType);
          setPhoto(ph.unloadingStart, setUnloadingStartPhotoUri, setUnloadingStartPhotoName, setUnloadingStartPhotoType);
          setPhoto(ph.unloadingEnd, setUnloadingEndPhotoUri, setUnloadingEndPhotoName, setUnloadingEndPhotoType);
          setPhoto(ph.emptyWeighbridge, setEmptyWeighbridgePhotoUri, setEmptyWeighbridgePhotoName, setEmptyWeighbridgephotoType, setEmptyWeighbridgeBillUploaded);
          setPhoto(ph.bulkMeasurement, setBulkMeasurementPhotoUri, setBulkMeasurementPhotoName, setBulkMeasurementphotoType, setBulkMeasurementPhoto);
          setPhoto(ph.steelChallan, setSteelChallanPhotoUri, setSteelChallanPhotoName, setSteelChallanphotoType, setSteelChallanPhoto);
          setPhoto(ph.bagCount, setBagCountPhotoUri, setBagCountPhotoName, setBagCountphotoType, setBagCountPhoto);
          setPhoto(ph.timber, setTimberPhotoUri, setTimberPhotoName, setTimberphotoType, setTimberPhoto);
          setPhoto(ph.hardwarePackage, setHardwarePackagePhotoUri, setHardwarePackagePhotoName, setHardwarePackagephotoType, setHardwarePackagePhoto);
          setPhoto(ph.qualityDocumentation, setQualityDocumentationPhotoUri, setQualityDocumentationPhotoName, setQualityDocumentationphotoType);
        }
      } catch (snapErr) {
        console.error('Hold snapshot restore failed:', snapErr);
      }

      const idx = Number(basic.holditemindex ?? 0);
      if (!Number.isNaN(idx)) setCurrentItemIndex(idx);
      setHoldReason((basic.holdreason as string) || '');
      if (basic.holdstep) setCurrentStep(basic.holdstep as GRNStep);
      showToast('Resumed held GRN', 'success');
    } catch (e) {
      console.error('Resume held GRN failed:', e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.resumeId]);

  const handleBack = () => {
    console.log("currentStep", currentStep);
    switch (currentStep) {

      // =========================
      // ENTRY LEVEL FLOWS
      // =========================

      case "vehicle-verification":
        router.back();
        break;

      case "receipt-mode-selection":
        router.back();
        break;

      case "bike-pickup-details":
        router.push({
          pathname: '/(inventory)/(vehicles_reached-site)/PO-Selection',
          params: {
            receiptMode: 'BIKE',
            fromNewVehicle: fromNewVehicle ?? "",
          },
        });
        break;

      case "COURIER":
        router.push({
          pathname: '/(inventory)/(vehicles_reached-site)/PO-Selection',
          params: {
            receiptMode: 'COURIER',
          },
        });
        break;

      case "WALKIN":
        router.push({
          pathname: '/(inventory)/(vehicles_reached-site)/PO-Selection',
          params: {
            receiptMode: 'WALKIN',
          },
        });
        break;
      // =========================
      // DOCUMENT FLOW
      // =========================

      case "documents-check":
        setGstNo('')
        setPartyDetails(null);
        if (params.vehicleType === "2-wheeler") {
          setCurrentStep("bike-pickup-details");
        } else if (params.receiptMode === "COURIER") {
          setCurrentStep("COURIER");
        } else if (params.receiptMode === "WALKIN") {
          setCurrentStep("WALKIN");
        } else {
          setCurrentStep("vehicle-verification");
        }
        break;

      // =========================
      // CATEGORY ENTRY STEPS
      // =========================

      case "bulk-material-challan":
      case "steel-material-challan":
      case "cement-weighment":
      case "cement-site-measurement":
      case "timber-receipt":
        // #3 — skip the duplicate documents-check when e-way/challan came from EwayBillEntry.
        setCurrentStep(ewayCapturedFromEway ? "vehicle-verification" : "documents-check");
        break;

      case "hardware-receipt":
        if (selectedItems.length > 1 && hardwareItemIndex > 0) {
          setHardwareItemIndex(prev => prev - 1);
          setCurrentStep("hardware-receipt");
        } else {
          setCurrentStep("unloading-process");
        }
        // setCurrentStep("documents-check");
        break;

      // =========================
      // UNLOADING FLOW
      // =========================

      case "unloading-process":
        // go back to category step based on selection
        if (firstItemCategoryName === "BULK MATERIALS") {
          setCurrentStep("bulk-material-challan");
        } else if (
          firstItemCategoryName === "STEEL -TMT" ||
          firstItemCategoryName === "STEEL -STRUCTURAL"
        ) {
          setCurrentStep("steel-material-challan");
        } else if (
          firstItemCategoryName === "CEMENT" &&
          firstWeighmntyn === "YES"
        ) {
          setCurrentStep("cement-weighment");
        } else if (
          firstItemCategoryName === "CEMENT" &&
          firstWeighmntyn === "NO"
        ) {
          setCurrentStep("cement-site-measurement");
        } else if (firstItemCategoryName === "TIMBER & PLYWOOD") {
          setCurrentStep("timber-receipt");
        } else if (firstItemCategoryName === "hardware") {
          if (selectedItems.length > 1 && hardwareItemIndex > 0) {
            setHardwareItemIndex(prev => prev - 1);
            setCurrentStep("hardware-receipt");
          } else {
            setCurrentStep(ewayCapturedFromEway ? "vehicle-verification" : "documents-check");
          }
          // setCurrentStep("hardware-receipt");
        } else {
          setCurrentStep(ewayCapturedFromEway ? "vehicle-verification" : "documents-check");
        }
        break;

      // =========================
      // ITEM / MATERIAL FLOW
      // =========================

      // case "item-selection":
      //   setCurrentStep("unloading-process");
      //   break;

      case "material-details":
        // go back to item selection if multiple items
        if (selectedItems.length > 1 && currentItemIndex > 0) {
          console.log('material-details');

          setCurrentItemIndex(prev => prev - 1);
          setCurrentStep("material-details");
        } else if (selectedItems[0].category === 'hardware') {
          console.log('hardware-receipt');
          setCurrentStep("hardware-receipt");
        } else {
          console.log('unloading-process');
          setCurrentStep("unloading-process");
        }
        break;

      // =========================
      // QC FLOW
      // =========================

      case "quality-check":
        setCurrentStep("material-details");
        break;

      case "quality-check-checklist":
        setCurrentStep("quality-check");
        break;

      case "review":
        setCurrentStep("quality-check-checklist");
        break;

      // =========================
      // DEFAULT SAFETY
      // =========================

      default:
        router.back();
        break;
    }
  };

  console.log('currentStep', currentStep);

  const params1 = useLocalSearchParams();

  const isBikeFlow = params.receiptMode === "bike";

  const handleBikePickupNext = () => {
    if (!selectedLocation.trim()) {
      return err("Please enter pickup location");
    }

    // if (!staffName.trim()) {
    //   return err("Please enter staff name");
    // }

    if (!bikeNumber.trim()) {
      return err("Please enter bike/two-wheeler number");
    }

    // Pickup Date validation
    if (!expectedDate?.trim()) {
      return err("Please select pickup date");
    }

    // Pickup Time validation
    if (!pickupTime?.trim()) {
      return err("Please select pickup time");
    }

    if (!selectedEmployeeId.trim()) {
      return err("Please select employee");
    }

    setBikePickupData({
      cordelpname: staffName,
      cordelpmobno: contactNumber,
      corsendby: senderName,
      corsenloc: selectedLocation,
      correcpdt: expectedDate,
      correctime: pickupTime,
      correcvby: selectedEmployeeId,
    });

    setCurrentStep("documents-check");
  };
  const isBikePickupFormValid =
    selectedLocation.trim() &&
    selectedEmployeeId.trim() &&
    bikeNumber.trim() &&
    expectedDate.trim() &&
    pickupTime.trim();
  useEffect(() => {
    if (isBikeFlow) {
      setVehicleNumber(params.registrationNumber ?? "");
      setDriverName(params.ownerName ?? "");
      setDriverPhone(params.ownerPhone ?? "");
      setVehicleVerified(true);
      getEmployeeDropdown();
      setCurrentStep("documents-check");
    }
  }, []);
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

  const isFourWheeler = params.vehicleType === "4-wheeler";

  // useEffect(() => {
  //   console.log("Bike Pickup Data", bikePickupData);
  // }, [bikePickupData]);

  useEffect(() => {
    if (params.receiptMode) {
      setReceiptMode(params.receiptMode as ReceiptMode);
    }

    if (params.vehicleType === "2-wheeler") {
      setReceiptMode("bike");
    }
  }, [params.receiptMode, params.vehicleType]);


  const onChangeEmployee = (item: { id?: string } | string | null) => {
    if (!item) {
      setSelectedEmployeeId('');
      return;
    }
    setSelectedEmployeeId(typeof item === 'string' ? item : item.id ?? '');
  }


  const onPressCourierNext = () => {
    if (!courierService.trim()) {
      return err("Please select courier service");
    }
    if (!selectedCourierEmployeeId.trim()) {
      return err("Please select courier employee");
    }

    setCurrentStep("documents-check");
    setCourierData({
      cordelpname: courierPerson,
      cordelpmobno: courierPhone,
      corsendby: senderName,
      corsenloc: senderLocation,
      correcpdt: receiptDate,
      correctime: receiptTime,
      correcvby: selectedCourierEmployeeId,
      corsername: courierService,
      cortrackno: trackingNumber,
      corawbno: awbNumber,
      corconsno: consignmentNumber,

    })
  };

  const onChangeCourierEmployee = (item: { id?: string } | string | null) => {
    if (!item) {
      setSelectedCourierEmployeeId('');
      return;
    }
    setSelectedCourierEmployeeId(typeof item === 'string' ? item : item.id ?? '');
  };

  const onChangeWalkingEmployee = (item: { id?: string } | string | null) => {
    if (!item) {
      setSelectedWalkingEmployeeId('');
      return;
    }
    setSelectedWalkingEmployeeId(typeof item === 'string' ? item : item.id ?? '');
  };

  /** dd/mm/yyyy or dd-mm-yyyy → yyyy-mm-dd for DatePickerModal */
  const toPickerSelectedDate = (display: string): string | undefined => {
    const trimmed = display?.trim();
    if (!trimmed) return undefined;
    const parts = trimmed.includes('/') ? trimmed.split('/') : trimmed.split('-');
    if (parts.length !== 3) return undefined;
    const [day, month, year] = parts.map((p) => p.trim());
    if (!day || !month || !year || year.length !== 4) return undefined;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  };

  const onSelectDateChange = (date: string) => {
    if (params.vehicleType === "2-wheeler") {
      const [year, month, day] = date.split('-');
      setExpectedDate(`${day}/${month}/${year}`);
      setShowDatePicker(false);
    } else {
      const [year, month, day] = date.split('-');
      setReceiptDate(`${day}/${month}/${year}`);
      setShowDatePicker(false);
    }
  };

  const onSelectedDate = (): string | undefined => {
    if (params.vehicleType === "2-wheeler") {
      return toPickerSelectedDate(expectedDate);
    }
    if (params.receiptMode === "COURIER") {
      return toPickerSelectedDate(receiptDate);
    }
    return toPickerSelectedDate(getCurrentDate());
  };

  const onChangeHardwareItemCount = (hardwareItemCount: number, hardwareItemIndex: number) => {
    setSelectedItems((prev) => {
      const updated = [...prev];
      updated[hardwareItemIndex].hardwareItemCount = hardwareItemCount;
      updated[hardwareItemIndex].receivingQty = hardwareItemCount.toString();
      return updated;
    });
  };

  console.log('currentHardwareItem', currentHardwareItem);
  console.log('hardwareItemIndex', hardwareItemIndex);
  console.log('selectedItems', selectedItems);
  console.log('currentItem', currentItem);
  console.log('currentItemIndex', currentItemIndex);

  const parseEWayBillQRCode = (data: string) => {
    const qr = data.trim();


    console.log("Parsing E-Way Bill QR Code:", qr);

    let ewayNo = "";
    let gstNo = "";
    let generatedDate = "";

    // Validate GSTIN
    const gstRegex =
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

    // ---------- FORMAT 1 ----------
    // 541922778087/33AGZPB9335N1ZP/12/12/2025 2:38:00 PM
    if (/^\d+\//.test(qr)) {
      const parts = qr.split("/");

      ewayNo = parts[0]?.trim() || "";
      gstNo = parts[1]?.trim() || "";

      if (parts.length >= 5) {
        const generatedDateTime = parts.slice(2).join("/");

        const [datePart, timePart, meridian] =
          generatedDateTime.split(" ");

        const [month, day, year] = datePart.split("/");

        generatedDate =
          `${day.padStart(2, "0")}-${month.padStart(
            2,
            "0"
          )}-${year} ${timePart.substring(0, 5)} ${meridian}`;
      }

      // ---------- FORMAT 2 ----------
      // 551852941442/33ANUPS5006M1ZG/2025-07-29 23:14:00

      else if (parts.length === 3) {
        const rawDate = parts[2].trim();

        const d = new Date(rawDate.replace(" ", "T"));

        if (!isNaN(d.getTime())) {
          const day = String(d.getDate()).padStart(2, "0");
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const year = d.getFullYear();

          const hours = String(d.getHours()).padStart(2, "0");
          const minutes = String(d.getMinutes()).padStart(2, "0");

          generatedDate =
            `${day}-${month}-${year} ${hours}:${minutes}`;
        } else {
          generatedDate = rawDate;
        }
      }
    }

    // ---------- FORMAT 3 ----------
    // EWB No. : XXXXX / GSTIN : XXXXX / Date : XXXXX

    else if (qr.includes("GSTIN")) {
      const ewbMatch = qr.match(
        /EWB\s*No\.?\s*:\s*([0-9]+)/i
      );

      const gstMatch = qr.match(
        /GSTIN\s*:\s*([A-Z0-9]+)/i
      );

      const dateMatch = qr.match(
        /Date\s*:\s*(.+)$/i
      );

      if (ewbMatch) ewayNo = ewbMatch[1].trim();
      if (gstMatch) gstNo = gstMatch[1].trim();

      if (dateMatch) {
        const rawDate = dateMatch[1].trim();

        const d = new Date(rawDate);

        if (!isNaN(d.getTime())) {
          const day = String(d.getDate()).padStart(2, "0");
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const year = d.getFullYear();

          let hours = d.getHours();
          const minutes = String(d.getMinutes()).padStart(2, "0");
          const ampm = hours >= 12 ? "PM" : "AM";

          hours = hours % 12 || 12;

          generatedDate =
            `${day}-${month}-${year} ${String(hours).padStart(
              2,
              "0"
            )}:${minutes} ${ampm}`;
        } else {
          generatedDate = rawDate;
        }
      }
    }

    // ---------- FORMAT 4 ----------
    // Pipe separated

    else if (qr.includes("|")) {
      const parts = qr.split("|");

      ewayNo = parts[0]?.trim() || "";
      gstNo = parts[1]?.trim() || "";
      generatedDate = parts[2]?.trim() || "";
    }

    // ---------- FORMAT 5 ----------
    // Comma separated

    else if (qr.includes(",")) {
      const parts = qr.split(",");

      ewayNo = parts[0]?.trim() || "";
      gstNo = parts[1]?.trim() || "";
      generatedDate = parts[2]?.trim() || "";
    }

    // ---------- FORMAT 6 ----------
    // New line separated

    else if (qr.includes("\n")) {
      const parts = qr.split("\n");

      ewayNo = parts[0]?.trim() || "";
      gstNo = parts[1]?.trim() || "";
      generatedDate = parts[2]?.trim() || "";
    }

    // ---------- FORMAT 7 ----------
    // JSON

    else if (qr.startsWith("{")) {
      try {
        const json = JSON.parse(qr);

        ewayNo =
          json.ewayBillNo ||
          json.ewaybillno ||
          json.ewayNo ||
          "";

        gstNo =
          json.gstin ||
          json.gstNo ||
          "";

        generatedDate =
          json.date ||
          json.generatedDate ||
          "";
      } catch { }
    }

    // ---------- FORMAT 8 ----------
    // URL

    else if (/^https?:\/\//i.test(qr)) {
      try {
        const url = new URL(qr);

        ewayNo =
          url.searchParams.get("ewb") ||
          "";

        gstNo =
          url.searchParams.get("gstin") ||
          "";

        generatedDate =
          url.searchParams.get("date") ||
          "";
      } catch { }
    }

    // Validate

    if (!/^\d{12}$/.test(ewayNo)) {
      throw new Error("Invalid E-Way Bill Number");
    }

    if (!gstRegex.test(gstNo)) {
      throw new Error("Invalid GST Number");
    }

    return {
      ewayNo,
      gstNo,
      generatedDate,
    };
  };
  return (
    <>
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Pressable onPress={() => handleBack()} style={styles.iconBtn}>
              <Ionicons name="arrow-back" size={22} color="#fff" />
            </Pressable>
            <View style={styles.headerTxt}>
              <Text style={styles.headerTitle}>Create New GRN</Text>
              <Text style={styles.headerSub}>PO: {params.poNumber ?? "-"}</Text>
            </View>
            {/* <Pressable
              onPress={() => setShowHoldDialog(true)}
              style={{
                backgroundColor: 'rgba(255,255,255,0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.4)',
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>⏸ Hold</Text>
            </Pressable> */}
          </View>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${Math.max(progress, 5)}%` }]} />
          </View>
        </View>

        <KeyboardAwareScrollView
          style={styles.flex1}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          bottomOffset={100}
          extraKeyboardSpace={16}
          showsVerticalScrollIndicator
        >
          {currentStep === "receipt-mode-selection" && (
            <View style={styles.block}>
              <SectionTitle title="Select Receipt Mode" sub="Choose how materials are received" />
              <Card>
                {(["vehicle", "courier", "bike", "in-person"] as ReceiptMode[]).map((mode) => (
                  <Pressable key={mode} style={styles.modeRow} onPress={() => {
                    setReceiptMode(mode);
                    setCurrentStep("vehicle-verification");
                  }}>
                    <Text style={styles.itemName}>{mode}</Text>
                    <Ionicons name="chevron-forward" size={16} color="#003366" />
                  </Pressable>
                ))}
              </Card>
            </View>
          )}

          {currentStep === "vehicle-verification" && (
            <View style={styles.block}>
              <SectionTitle title="Vehicle Verification" sub="Verify vehicle and driver details" />
              <Card>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Vehicle Number *</Text>
                  {/* #7 — vehicle number is fetched from the selected vehicle and must stay read-only */}
                  <TextInput
                    value={vehicleNumber}
                    editable={false}
                    style={[styles.input, styles.inputReadonly]}
                    placeholder="Enter vehicle number"
                  />
                </View>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Driver Name *</Text>
                  <TextInput
                    value={driverName}
                    onChangeText={setDriverName}
                    style={styles.input}
                    placeholder="Enter driver name"
                  />
                </View>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Driver Phone *</Text>
                  <TextInput
                    value={driverPhone}
                    onChangeText={(text) => setDriverPhone(text.replace(/\D/g, ""))}
                    style={styles.input}
                    placeholder="Enter the 10 Digits Mobile Number"
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>
                {/* #15 — "Verify via VAHAN / Vehicle Verified" button removed; the vehicle is
                    already verified at vehicle selection (Start GRN), so re-verifying is redundant. */}

                {/* PO Selection - ONLY for 4 wheeler */}
                {isFourWheeler && (
                  <View style={{ marginTop: 12 }}>
                    <RowIconButton
                      onPress={() => {
                        if (!driverName.trim()) return err("Please enter driver name");
                        if (!driverPhone.trim()) return err("Please enter driver phone number");
                        if (driverPhone.trim().length !== 10) return err("Please enter valid driver phone number");
                        // #3 — e-way bill & delivery challan were already captured on the
                        // EwayBillEntry screen (and prefilled here), so skip the duplicate
                        // documents-check step and go straight to the material step.
                        if (ewayCapturedFromEway && gstMatched === true) {
                          goCategoryStep();
                        } else {
                          setCurrentStep("documents-check");
                        }
                      }}
                      label={ewayCapturedFromEway ? "Next: Material Details" : "Next: Documents Check"}
                      variant="primary"
                      disabled={!driverName.trim() || !driverPhone.trim() || driverPhone.trim().length !== 10} // important
                    />
                  </View>
                )}
                {/* <RowIconButton onPress={() => setCurrentStep("po-selection")} label="Next: PO Selection" variant="primary" /> */}
              </Card>
              {/* <Primary title="Next: Documents Check" onPress={() => {
                  if (!vehicleVerified) return err("Please verify vehicle");
                  if (!driverPhone.trim() || driverPhone.trim().length !== 10) return err("Please enter valid driver phone number");
                  if (!driverName.trim()) return err("Please enter driver name");
                  setCurrentStep("documents-check");
                }} /> */}
              {params.vehicleType === "2-wheeler" && (
                <PrimaryButton
                  onPress={() => {
                    if (
                      !driverPhone.trim() ||
                      driverPhone.trim().length !== 10
                    ) {
                      return err("Please enter valid driver phone number");
                    }

                    if (!driverName.trim()) {
                      return err("Please enter driver name");
                    }

                    if (params.vehicleType === "2-wheeler") {
                      setCurrentStep("bike-pickup-details");
                    } else {
                      setCurrentStep("documents-check");
                    }
                  }}

                >
                  <Text style={styles.btnText}>
                    Go to Bike Pickup Details
                  </Text>
                </PrimaryButton>
              )}
            </View>
          )}
          {currentStep === "bike-pickup-details" && (

            <View style={styles.block}>
              <SectionTitle
                title="Bike/Two-Wheeler Pickup"
                sub="Staff collection receipt"
              />

              <Card style={{ borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>
                    Pickup Location *
                  </Text>

                  <TextInput
                    value={selectedLocation}
                    onChangeText={setSelectedLocation}
                    style={styles.input}
                    placeholder="Enter pickup location"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>
                    Pickup Address
                  </Text>

                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    style={[styles.input, { height: 80 }]}
                    multiline
                    placeholder="Enter address"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>
                    Courier Service Name
                  </Text>

                  <TextInput
                    placeholder="Name of Sender/supplier"
                    style={styles.input}
                    value={courierName}
                    onChangeText={setCourierName}
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>
                    Consignment No
                  </Text>

                  <TextInput
                    style={styles.input}
                    placeholder="Consignment No"
                    value={consignmentNo}
                    onChangeText={setConsignmentNo}
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>
                    AWB No
                  </Text>

                  <TextInput
                    style={styles.input}
                    placeholder="AWB No"
                    value={awbNo}
                    onChangeText={setAwbNo}
                  />
                </View>

                {/* <Card style={[styles.card, { marginTop: 16 }]}> */}
                <View style={styles.field}>
                  <Text style={styles.label}>
                    Staff Name
                  </Text>

                  <TextInput
                    style={styles.input}
                    placeholder="Staff Name"
                    value={staffName}
                    onChangeText={setStaffName}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    Role / Designation
                  </Text>

                  <TextInput
                    placeholder="Site Engineer, Supervisor, etc."
                    style={styles.input}
                    value={roleDesignation}
                    onChangeText={setRoleDesignation}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    Employee ID *
                  </Text>
                  <TouchableOpacity
                    style={styles.filterButton}
                    onPress={() => setShowEmployeePicker(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.filterButtonText} numberOfLines={1}>
                      {employeeDropdown?.find(p => p.EMPMASTID === selectedEmployeeId)?.EMPID || 'Select Employee'}
                    </Text>
                    {selectedEmployeeId ? (
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          setSelectedEmployeeId('');
                        }}
                        style={styles.filterClearButton}
                        activeOpacity={0.7}
                      >
                        <XIcon width={16} height={16} color="#6B7280" />
                      </TouchableOpacity>
                    ) : (
                      <ChevronDownIcon width={16} height={16} color="#6B7280" />
                    )}
                  </TouchableOpacity>

                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    Contact Number
                  </Text>

                  <TextInput
                    placeholder="+91 XXXXXXXXXX"
                    style={styles.input}
                    value={contactNumber}
                    onChangeText={(text) =>
                      setContactNumber(text.replace(/\D/g, ""))
                    }
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>
                    Bike/Two-Wheeler Number *
                  </Text>

                  <TextInput
                    placeholder="TN 01 AB 1234"
                    value={bikeNumber}
                    editable={false}
                    onChangeText={setBikeNumber}
                    style={styles.input}
                  />
                </View>
                {/* </Card> */}
                <>
                  {/* <Card style={[styles.card, styles.sectionCard]}> */}
                  <Text style={styles.sectionTitle}>
                    Pickup Schedule
                  </Text>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Pickup Date *
                    </Text>

                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={() => setShowDatePicker(true)}
                    >
                      <Text style={styles.dateText}>
                        {expectedDate || "Select pickup date"}
                      </Text>

                      <CalendarIcon
                        width={18}
                        height={18}
                        color="#6B7280"
                      />
                    </TouchableOpacity>
                  </View>



                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Pickup Time *
                    </Text>

                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={() => setShowTimePicker(true)}
                    >
                      <Text style={styles.dateText}>
                        {pickupTime || "Select pickup time"}
                      </Text>

                      <ClockIcon
                        width={18}
                        height={18}
                        color="#6B7280"
                      />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Party Name
                    </Text>

                    <TextInput
                      placeholder="Name of Sender/supplier"
                      style={styles.input}
                      value={partyName}
                      onChangeText={setPartyName}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Remarks
                    </Text>

                    <TextInput
                      placeholder="Any additional info about the pickup"
                      style={styles.remarksinput}
                      multiline numberOfLines={3}
                      value={bikePickupRemarks}
                      onChangeText={setBikePickupRemarks}
                    />
                  </View>
                  {/* </Card> */}
                </>
                {/* <View style={styles.inputWrap}>
                    <Text style={styles.label}>
                      Bike Number
                    </Text>

                    <TextInput
                      value={vehicleNumber}
                      editable={false}
                      style={styles.input}
                    />
                  </View> */}


                <Primary
                  style={styles.btnPrimary}
                  title="Next: Documents Check"
                  disabled={!isBikePickupFormValid}
                  onPress={handleBikePickupNext}
                />
              </Card>
            </View>
          )}

          {currentStep === "COURIER" && (

            <View style={styles.block}>
              <SectionTitle
                title="Courier Receipt"
                sub="Record courier delivery"
              />

              {/* Step Progress */}
              <View style={styles.stepContainer}>
              </View>


              {/* Courier Service Details */}
              <Card style={{ borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Courier Service *</Text>
                  <TextInput
                    value={courierService}
                    onChangeText={setCourierService}
                    style={styles.input}
                    placeholder="Select courier service"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Tracking Number</Text>
                  <TextInput
                    value={trackingNumber}
                    onChangeText={setTrackingNumber}
                    style={styles.input}
                    placeholder="Enter tracking number"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>AWB Number</Text>
                  <TextInput
                    value={awbNumber}
                    onChangeText={setAwbNumber}
                    style={styles.input}
                    placeholder="Enter AWB number"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Consignment Number</Text>
                  <TextInput
                    value={consignmentNumber}
                    onChangeText={setConsignmentNumber}
                    style={styles.input}
                    placeholder="Enter consignment number"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Courier Person Name</Text>
                  <TextInput
                    value={courierPerson}
                    onChangeText={setCourierPerson}
                    style={styles.input}
                    placeholder="Courier person name"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Phone</Text>
                  <TextInput
                    value={courierPhone}
                    onChangeText={(text) =>
                      setCourierPhone(text.replace(/\D/g, ""))
                    }
                    style={styles.input}
                    placeholder="+91 XXXXX XXXXX"
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>
              </Card>

              {/* Sender Details */}
              <View style={{ marginTop: 16 }}>
                <SectionTitle title="Sender Details" sub="Record courier delivery" />

                <Card style={{ marginTop: 10, borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Sender Name</Text>
                    <TextInput
                      value={senderName}
                      onChangeText={setSenderName}
                      style={styles.input}
                      placeholder="Enter sender name"
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Sender Location</Text>
                    <TextInput
                      value={senderLocation}
                      onChangeText={setSenderLocation}
                      style={styles.input}
                      placeholder="City/State"
                    />
                  </View>
                </Card>
              </View>



              {/* Receipt Details */}
              <View style={{ marginTop: 10 }}>
                <Card style={{ borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                  <View style={styles.row}>
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <Text style={styles.label}>Receipt Date</Text>
                      {/* <TextInput
                          value={receiptDate}
                          onChangeText={setReceiptDate}
                          style={styles.input}
                          placeholder="DD-MM-YYYY"
                        /> */}
                      <TouchableOpacity
                        style={styles.datePickerButton}
                        onPress={() => setShowDatePicker(true)}
                      >
                        <Text style={styles.dateText}>
                          {receiptDate || "Select pickup date"}
                        </Text>

                        <CalendarIcon
                          width={18}
                          height={18}
                          color="#6B7280"
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>Receipt Time</Text>
                      {/* <TextInput
                          value={receiptTime}
                          onChangeText={setReceiptTime}
                          style={styles.input}
                          placeholder="HH:MM"
                        /> */}
                      <TouchableOpacity
                        style={styles.datePickerButton}
                        onPress={() => setShowTimePicker(true)}
                      >
                        <Text style={styles.dateText}>
                          {receiptTime || "Select pickup time"}
                        </Text>

                        <ClockIcon
                          width={18}
                          height={18}
                          color="#6B7280"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={[styles.inputWrap, { marginTop: 10 }]}>
                    <Text style={styles.label}>Received By *</Text>
                    {/* <TextInput
                        value={receivedBy}
                        onChangeText={setReceivedBy}
                        style={styles.input}
                        placeholder="Name of person receiving"
                      /> */}
                    <TouchableOpacity
                      style={styles.filterButton}
                      onPress={() => setShowEmployeePicker(true)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.filterButtonText} numberOfLines={1}>
                        {employeeDropdown?.find(p => p.EMPMASTID === selectedCourierEmployeeId)?.EMPID || 'Select Employee'}
                      </Text>
                      {selectedCourierEmployeeId ? (
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            setSelectedCourierEmployeeId('');
                          }}
                          style={styles.filterClearButton}
                          activeOpacity={0.7}
                        >
                          <XIcon width={16} height={16} color="#6B7280" />
                        </TouchableOpacity>
                      ) : (
                        <ChevronDownIcon width={16} height={16} color="#6B7280" />
                      )}
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Remarks</Text>
                    <TextInput
                      value={remarks}
                      onChangeText={setRemarks}
                      style={[styles.input, { height: 100 }]}
                      placeholder="Any additional notes..."
                      multiline
                      textAlignVertical="top"
                    />
                  </View>
                </Card>
              </View>

              {/* Next Button */}
              <View style={{ marginTop: 18 }}>
                <PrimaryButton
                  onPress={() => {
                    if (!courierService.trim()) {
                      return err("Please select courier service");
                    }
                    if (!selectedCourierEmployeeId.trim()) {
                      return err("Please select courier employee");
                    }
                    setCurrentStep("documents-check");
                    onPressCourierNext();
                  }}
                >
                  <Text style={styles.btnText}>Next Step</Text>
                </PrimaryButton>
              </View>
            </View>
          )}

          {currentStep === "WALKIN" && (
            <View style={styles.block}>
              <SectionTitle
                title="Non-Vehicle Receipt"
                sub="Hand delivery / Walk-in"
              />
              {/* Delivery Mode & Person Details */}
              <Card style={{ borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                <SectionTitle
                  title="Delivery Mode & Person Details"
                  sub=""
                />

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Delivery Mode *</Text>

                  <TextInput
                    value={deliveryMode}
                    onChangeText={setDeliveryMode}
                    style={styles.input}
                    placeholder="Select delivery mode"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Delivery Person Name *</Text>

                  <TextInput
                    value={deliveryPersonName}
                    onChangeText={setDeliveryPersonName}
                    style={styles.input}
                    placeholder="Enter person name"
                  />
                </View>

                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Contact Number</Text>

                  <TextInput
                    value={deliveryContact}
                    onChangeText={(text) =>
                      setDeliveryContact(text.replace(/\D/g, ""))
                    }
                    style={styles.input}
                    placeholder="+91 XXXXX XXXXX"
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                </View>

                {/* ID Proof */}
                <View style={{ marginTop: 10 }}>
                  <Text style={styles.subsectionTitle}>ID Proof (Optional)</Text>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>ID Type</Text>

                    <TextInput
                      value={idType}
                      onChangeText={setIdType}
                      style={styles.input}
                      placeholder="Select ID type"
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>ID Number</Text>

                    <TextInput
                      value={idNumber}
                      onChangeText={setIdNumber}
                      style={styles.input}
                      placeholder="Enter ID number"
                    />
                  </View>
                </View>
              </Card>

              {/* Supplier / Source Details */}
              <View style={{ marginTop: 10 }}>
                <Card style={{ borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                  <SectionTitle
                    title="Supplier/Source Details"
                    sub=""
                  />

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Supplier Name</Text>

                    <TextInput
                      value={supplierName}
                      onChangeText={setSupplierName}
                      style={styles.input}
                      placeholder="Enter supplier/vendor name"
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Supplier Location</Text>

                    <TextInput
                      value={supplierLocation}
                      onChangeText={setSupplierLocation}
                      style={styles.input}
                      placeholder="Area/City"
                    />
                  </View>
                </Card>
              </View>

              {/* Receipt Details */}
              <View style={{ marginTop: 10 }}>
                <Card style={{ borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db" }}>
                  <SectionTitle
                    title="Receipt Details"
                    sub=""
                  />

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Received By *</Text>

                    {/* <TextInput
                        value={receivedByPerson}
                        onChangeText={setReceivedByPerson}
                        style={styles.input}
                        placeholder="Name of person receiving"
                      /> */}
                    <TouchableOpacity
                      style={styles.filterButton}
                      onPress={() => setShowEmployeePicker(true)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.filterButtonText} numberOfLines={1}>
                        {employeeDropdown?.find(p => p.EMPMASTID === selectedWalkingEmployeeId)?.EMPID || 'Select Employee'}
                      </Text>
                      {selectedWalkingEmployeeId ? (
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            setSelectedWalkingEmployeeId('');
                          }}
                          style={styles.filterClearButton}
                          activeOpacity={0.7}
                        >
                          <XIcon width={16} height={16} color="#6B7280" />
                        </TouchableOpacity>
                      ) : (
                        <ChevronDownIcon width={16} height={16} color="#6B7280" />
                      )}
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Invoice/Bill Number</Text>

                    <TextInput
                      value={invoiceNumber}
                      onChangeText={setInvoiceNumber}
                      style={styles.input}
                      placeholder="Enter invoice number (if any)"
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Remarks</Text>

                    <TextInput
                      value={remarks}
                      onChangeText={setRemarks}
                      style={[styles.input, { height: 100 }]}
                      placeholder="Any additional notes..."
                      multiline
                      textAlignVertical="top"
                    />
                  </View>
                </Card>
              </View>

              {/* Info Box */}
              <View style={styles.infoBox}>
                <Text style={styles.infoTitle}>ⓘ Non-Vehicle Delivery</Text>

                <Text style={styles.infoText}>
                  This mode is for materials delivered by hand, walk-in,
                  bicycle, auto-rickshaw, or any non-commercial vehicle
                  mode. Delivery person photo will serve as proof of
                  arrival.
                </Text>
              </View>

              {/* Next Button */}
              <View style={{ marginTop: 18 }}>
                <PrimaryButton
                  onPress={() => {
                    if (!deliveryMode.trim()) {
                      return err("Please select delivery mode");
                    }

                    if (!deliveryPersonName.trim()) {
                      return err("Please enter delivery person name");
                    }

                    if (!selectedWalkingEmployeeId.trim()) {
                      return err("Please enter received by name");
                    }

                    setCurrentStep("documents-check");
                  }}
                // onPress={handleNonVehicleNext}
                >
                  <Text style={styles.btnText}>Next Step</Text>
                </PrimaryButton>
              </View>
            </View>
          )}

          {currentStep === "loaded-weighbridge" && (
            <View style={styles.block}>
              <SectionTitle title="Loaded Vehicle Weighbridge" sub="Record loaded weight before unloading" />
              <Card>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Loaded Weight (KG) *</Text>
                  <TextInput
                    value={loadedWeight}
                    onChangeText={setLoadedWeight}
                    style={styles.input}
                    placeholder="Enter loaded weight"
                  />
                </View>
              </Card>
              <Primary title="Next: Documents Check" onPress={() => {
                if (!loadedWeight || Number(loadedWeight) <= 0) return err("Please enter valid loaded weight");
                setCurrentStep("documents-check");
              }} />
            </View>
          )}

          {currentStep === "documents-check" && (
            <View style={styles.block}>
              <SectionTitle title="Documents Verification" sub="Upload and verify required transport documents" />
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <View style={styles.docHeader}>
                  <Ionicons name="document-text-outline" size={18} color="#003366" />
                  {/* <Text style={styles.docTitle}>E-way Bill</Text> */}

                  <Text style={styles.label}>E-way Bill<Text style={styles.required}>*</Text></Text>

                </View>
                <View style={styles.inputWrap}>
                  {!gstNo && (
                    <Text style={styles.label}>
                      Scan the E-way Bill QR Code to get the GST Number
                    </Text>
                  )}
                  {!gstNo ? (
                    <TouchableOpacity
                      onPress={() => setShowScanner(true)}
                      style={styles.qrContainer}
                    >
                      <Ionicons
                        name="qr-code-outline"
                        size={90}
                        color="#2563EB"
                      />

                      <Text style={styles.scanTitle}>
                        Tap to Scan QR Code
                      </Text>

                      <Text style={styles.scanSubTitle}>
                        Scan the E-way Bill QR Code
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.inputWrap}>
                      <Text style={styles.label}>GST Number</Text>

                      <TextInput
                        value={gstNo}
                        editable={false}
                        style={styles.input}
                      />
                    </View>

                  )}
                  {!partyDetails && gstNo !== "" && (
                    <TouchableOpacity
                      style={styles.rescanButton}
                      onPress={() => {
                        setGstNo("");
                        setEwayBillNumber("");
                        setGstMatched(null);
                        setShowScanner(true);
                      }}
                    >
                      <Ionicons
                        name="qr-code-outline"
                        size={18}
                        color="#fff"
                      />
                      <Text style={styles.rescanText}>Scan Again</Text>
                    </TouchableOpacity>
                  )}
                  {gstMatched === false && (
                    <View style={styles.errorCard}>
                      <Ionicons
                        name="alert-circle"
                        size={22}
                        color="#DC2626"
                      />

                      <Text style={styles.errorText}>
                        The GST No. in the E-way Bill is not available in our Party List.
                        {"\n\n"}
                        Please contact the Project Manager.
                      </Text>
                    </View>
                  )}
                  {showScanner && (
                    <Modal
                      visible={showScanner}
                      animationType="slide"
                      presentationStyle="pageSheet"
                    >
                      <QRScanner
                        onClose={() => setShowScanner(false)}

                        onScanned={(data) => {
                          try {
                            const parsed = parseEWayBillQRCode(data);

                            const result =
                              selectByKey("Select_gst_details", [parsed.gstNo]) || [];

                            setGstNo(parsed.gstNo);
                            setEwayBillNumber(parsed.ewayNo);

                            if (result.length > 0) {
                              setPartyDetails({
                                ...result[0],
                                EWAYBILLNO: parsed.ewayNo,
                                GENERATEDDATE: parsed.generatedDate,
                              });

                              setGstMatched(true);

                              ToastAndroid.show(
                                "GST Number matched successfully.",
                                ToastAndroid.SHORT
                              );
                            } else {
                              setPartyDetails(null);
                              setGstMatched(false);

                              ToastAndroid.show(
                                "The GST No. in the E-way Bill is not available in our Party List. Please contact the Project Manager.",
                                ToastAndroid.LONG
                              );
                            }
                          } catch (error: any) {
                            ToastAndroid.show(
                              error.message || "Unable to read the QR Code.",
                              ToastAndroid.SHORT
                            );
                          } finally {
                            setShowScanner(false);
                          }
                        }}
                      />
                    </Modal>
                  )}
                  {gstMatched && partyDetails && (
                    <Card style={styles.partyCard}>
                      <View style={styles.partyHeader}>
                        <Ionicons
                          name="business-outline"
                          size={20}
                          color="#166534"
                        />
                        <Text style={styles.partyTitle}>
                          Party Details
                        </Text>
                      </View>

                      <View style={styles.partyRow}>
                        <Text style={styles.partyLabel}>Party ID</Text>
                        <Text style={styles.partyValue}>{partyDetails.PARTYID}</Text>
                      </View>

                      <View style={styles.partyRow}>
                        <Text style={styles.partyLabel}>Party Name</Text>
                        <Text style={styles.partyValue}>
                          {partyDetails.PARTYNAME}
                        </Text>
                      </View>

                      <View style={styles.partyRow}>
                        <Text style={styles.partyLabel}>E-Way Bill Number</Text>
                        <Text style={styles.partyValue}>{partyDetails.EWAYBILLNO}</Text>
                      </View>

                      <View style={styles.partyRow}>
                        <Text style={styles.partyLabel}>GST Number</Text>
                        <Text style={styles.partyValue}>
                          {partyDetails.GSTNO}
                        </Text>
                      </View>

                      <View style={styles.partyRow}>
                        <Text style={styles.partyLabel}>Generated Date & Time:</Text>
                        {partyDetails.GENERATEDDATE ? (
                          <Text style={styles.partyValue}>{partyDetails.GENERATEDDATE}</Text>
                        ) : (
                          // Some e-way bills print only a date (or the QR is the e-invoice
                          // QR) — let the user pick the created date & time manually.
                          <TouchableOpacity
                            onPress={() => setShowEwayGenDatePicker(true)}
                            style={{
                              backgroundColor: '#003366',
                              borderRadius: 8,
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                            }}
                          >
                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>
                              📅 Set date & time
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      <View style={styles.divider} />



                      <View style={styles.divider} />


                    </Card>
                  )}
                </View>
                <View style={styles.datewrap}>
                  <Text style={styles.label}>Valid Until</Text>
                  <View style={styles.inputRow}>
                    <TouchableOpacity
                      style={styles.timePickerInput}
                      onPress={() => setShowEwayBillValidityPicker(true)}
                    >
                      <Text style={ewayBillValidity ? styles.inputText : styles.inputPlaceholder}>
                        {ewayBillValidity || "Select Validity Date"}
                      </Text>
                      <CalendarIcon width={18} height={18} color="#6B7280" />
                    </TouchableOpacity>
                    {ewayBillValidity && (
                      <TouchableOpacity
                        onPress={() => setEwayBillValidity("")}
                        style={styles.clearButton}
                      >
                        <XIcon color="#FFFFFF" width={20} height={20} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <Pressable onPress={() => {
                  setShowPhotoPicker(true);
                  setPhotopickerType('EwayBillPhoto');
                }} style={styles.captureBox}>
                  {(ewaybillPhotoUri) ? (
                    ewaybillphotoType === 'camera' ? (
                      <Image source={{ uri: ewaybillPhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={ewaybillphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{ewaybillPhotoUri && ewaybillphotoType === 'camera' ? "✓ E-way Bill Captured" : ewaybillphotoType === 'document' ? ewaybillPhotoName : "Capture E-way Bill"}</Text>
                </Pressable>
              </Card>
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <View style={styles.docHeader}>
                  <Ionicons name="document-text-outline" size={18} color="#003366" />
                  <Text style={styles.docTitle}>Delivery Bill / Challan</Text>
                </View>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Bill/Challan Number <Text style={styles.required}>*</Text></Text>
                  <TextInput
                    value={deliveryBillNumber}
                    onChangeText={setDeliveryBillNumber}
                    placeholder="Enter Bill/Challan number"
                    style={styles.input}
                    returnKeyType="done"
                  />
                </View>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('DeliveryBillPhoto') }} style={styles.captureBox}>
                  {deliveryBillPhotoUri ? (
                    deliveryBillphotoType === 'camera' ? (
                      <Image source={{ uri: deliveryBillPhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={deliveryBillphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{deliveryBillPhotoUri && deliveryBillphotoType === 'camera' ? "✓ Delivery Bill Captured" : deliveryBillphotoType === 'document' ? deliveryBillPhotoName : "Capture Delivery Bill *"}</Text>
                </Pressable>
              </Card>
              <View style={styles.datewrap}>
                <Text style={styles.label}>Bill/Challan Date <Text style={styles.required}>*</Text></Text>
                <View style={styles.inputRow}>
                  <TouchableOpacity
                    style={styles.timePickerInput}
                    onPress={() => setShowDeliveryBillDatePicker(true)}
                  >
                    <Text style={deliveryBillValidity ? styles.inputText : styles.inputPlaceholder}>
                      {deliveryBillValidity || "Select Bill/Challan Date"}
                    </Text>
                    <CalendarIcon width={18} height={18} color="#6B7280" />
                  </TouchableOpacity>
                  {deliveryBillValidity && (
                    <TouchableOpacity
                      onPress={() => setDeliveryBillValidity("")}
                      style={styles.clearButton}
                    >
                      <XIcon color="#FFFFFF" width={20} height={20} />
                    </TouchableOpacity>
                  )}
                </View>
              </View>
              <PrimaryButton
                onPress={() => {
                  if (!gstNo) {
                    return err("Please scan the E-way Bill QR Code.");
                  }

                  if (gstMatched !== true) {
                    return err(
                      "The GST No. in the E-way Bill is not available in our Party List. Please contact the Project Manager."
                    );
                  }

                  if (!deliveryBillNumber.trim()) {
                    return err("Please enter Delivery Bill number");
                  }

                  if (!deliveryBillValidity.trim()) {
                    return err("Please select Bill/Challan Date");
                  }

                  if (!deliveryBillPhotoUri) {
                    return err("Please capture or upload Delivery Bill");
                  }

                  goCategoryStep();
                  handleMaterialSelectionPoNext();
                }}
                disabled={
                  selectedItems.length === 0 ||
                  !deliveryBillNumber.trim() ||
                  !gstNo ||
                  gstMatched !== true ||
                  !deliveryBillValidity.trim() ||
                  !deliveryBillPhotoUri
                }>
                <Text style={styles.btnText}>
                  {selectedItems.length > 0
                    ? selectedItems[0].category === 'BULK MATERIALS'
                      ? 'Next: Cubic Measurement'
                      : selectedItems[0].category === 'STEEL -TMT' || selectedItems[0].category === 'STEEL -STRUCTURAL'
                        ? 'Next: Challan & Weighbridge'
                        : selectedItems[0].category === 'CEMENT' && selectedItems[0].weighmntyn === "YES"
                          ? 'Next: Weighment'
                          : selectedItems[0].category === 'CEMENT' && selectedItems[0].weighmntyn === "NO"
                            ? 'Next: Bag Count'
                            : selectedItems[0].category === 'TIMBER & PLYWOOD'
                              ? 'Next: CFT Measurement'
                              : selectedItems[0].category === 'hardware'
                                ? 'Next: Unloading Process'
                                : 'Next'
                    : 'Select items to continue'}
                </Text>
                <ChevronRightIcon color="#FFFFFF" width={20} height={20} />
              </PrimaryButton>
            </View>
          )}

          {currentStep === "unloading-process" && (
            <View style={styles.block}>
              <SectionTitle title="Unloading Process" sub="Record unloading timeline" />
              <Card style={styles.unloadingInfoCard}>
                <View style={styles.unloadingInfoRow}>
                  <Ionicons name="timer-outline" size={24} color="#003366" />
                  <View>
                    <Text style={styles.unloadingInfoTitle}>Unloading Timeline</Text>
                    <Text style={styles.unloadingInfoSub}>Track material unloading from vehicle</Text>
                  </View>
                </View>
              </Card>

              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Unloading Start Time <Text style={styles.required}>*</Text></Text>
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
                      {unloadingStartTime.trim()
                        ? formatDatetimeLocalDisplay(unloadingStartTime)
                        : 'dd/mm/yyyy --:-- --'}
                    </Text>
                    <Ionicons name="calendar-outline" size={22} color="#2563eb" />
                  </TouchableOpacity>
                </View>
                <View style={styles.inputWrap}>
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
                      {unloadingEndTime.trim()
                        ? formatDatetimeLocalDisplay(unloadingEndTime)
                        : 'dd/mm/yyyy --:-- --'}
                    </Text>
                    <Ionicons name="calendar-outline" size={22} color="#2563eb" />
                  </TouchableOpacity>
                </View>
              </Card>
              <View style={styles.inputWrap}>
                <Text style={styles.label}>Unloading Start Photo <Text style={styles.required}>*</Text></Text>
                <Pressable
                  onPress={() => { setShowPhotoPicker(true); setPhotopickerType('UnloadingStartPhoto'); }}
                  style={styles.captureBox}
                >
                  {unloadingStartPhotoUri ? (
                    unloadingStartPhotoType === 'camera' ? (
                      <Image source={{ uri: unloadingStartPhotoUri }} style={styles.platePreview} />
                    ) : null
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text
                    style={unloadingStartPhotoType === 'document' ? styles.attachmentName : styles.captureText}
                    numberOfLines={1}
                  >
                    {unloadingStartPhotoUri && unloadingStartPhotoType === 'camera'
                      ? '✓ Unloading Start Photo Captured'
                      : unloadingStartPhotoType === 'document'
                        ? unloadingStartPhotoName
                        : 'Capture / Upload Unloading Start Photo'}
                  </Text>
                </Pressable>
              </View>
              <View style={styles.inputWrap}>
                <Text style={styles.label}>Unloading End Photo <Text style={styles.required}>*</Text></Text>
                <Pressable
                  onPress={() => { setShowPhotoPicker(true); setPhotopickerType('UnloadingEndPhoto'); }}
                  style={styles.captureBox}
                >
                  {unloadingEndPhotoUri ? (
                    unloadingEndPhotoType === 'camera' ? (
                      <Image source={{ uri: unloadingEndPhotoUri }} style={styles.platePreview} />
                    ) : null
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text
                    style={unloadingEndPhotoType === 'document' ? styles.attachmentName : styles.captureText}
                    numberOfLines={1}
                  >
                    {unloadingEndPhotoUri && unloadingEndPhotoType === 'camera'
                      ? '✓ Unloading End Photo Captured'
                      : unloadingEndPhotoType === 'document'
                        ? unloadingEndPhotoName
                        : 'Capture / Upload Unloading End Photo'}
                  </Text>
                </Pressable>
              </View>
              <View style={{ height: 16 }} />
              {unloadingDuration ? (
                <Card style={styles.durationCard}>
                  <View style={styles.durationRow}>
                    <Text style={styles.durationLabel}>Total Duration</Text>
                    <Text style={styles.durationValue}>{unloadingDuration}</Text>
                  </View>
                </Card>
              ) : null}
              {/* <PrimaryButton
                onPress={() => {
                  if (!unloadingStartTime.trim()) return err("Please record unloading start time");
                  goCategoryStep();
                  handleMaterialSelectionPoNext();
                }}
                disabled={selectedItems.length === 0 || !unloadingStartPhotoUri || !unloadingEndPhotoUri}>
                <Text style={styles.btnText}>
                  {selectedItems.length > 0
                    ? selectedItems[0].category === 'BULK MATERIALS'
                      ? 'Next: Cubic Feet Measurement'
                      : selectedItems[0].category === 'STEEL -TMT' || selectedItems[0].category === 'STEEL -STRUCTURAL'
                        ? 'Next: Challan & Weighbridge'
                        : selectedItems[0].category === 'CEMENT' && selectedItems[0].weighmntyn === "YES"
                          ? 'Next: Weighment'
                          : selectedItems[0].category === 'CEMENT' && selectedItems[0].weighmntyn === "NO"
                            ? 'Next: Bag Count'
                            : selectedItems[0].category === 'TIMBER & PLYWOOD'
                              ? 'Next: CFT Measurement'
                              : selectedItems[0].category === 'hardware'
                                ? 'Next: Item Count'
                                : 'Next'
                    : 'Select items to continue'}
                </Text>
                <ChevronRightIcon color="#FFFFFF" width={20} height={20} />
              </PrimaryButton> */}
              <Primary title={`Next: ${selectedItems[0].category === 'hardware' ? 'Item Count' : 'Material Details'}`} disabled={!unloadingStartTime.trim() || !unloadingEndTime.trim() || !unloadingStartPhotoUri || !unloadingEndPhotoUri} onPress={() => {
                // if (!ewayBillNumber.trim()) return err("Please enter E-way Bill number");
                if (!unloadingStartTime.trim()) return err("Please select Unloading Start Time");
                if (!unloadingEndTime.trim()) return err("Please select Unloading End Time");
                if (!unloadingStartPhotoUri) return err("Please capture or upload Unloading Start Photo");
                if (!unloadingEndPhotoUri) return err("Please capture or upload Unloading End Photo");
                // setCurrentStep("material-details");
                if (selectedItems[0].category === 'hardware') {
                  setCurrentStep("hardware-receipt");
                } else {
                  setCurrentStep("material-details");
                }
              }} />
            </View>
          )}

          {currentStep === "empty-weighbridge" && (
            <View style={styles.block}>
              <SectionTitle title="Empty Vehicle Weighbridge" sub="Upload weighbridge bill and enter weight details" />
              <Card style={styles.loadedWeightCard}>
                <View style={styles.loadedWeightRow}>
                  <Text style={styles.loadedWeightLabel}>Loaded Weight</Text>
                  <Text style={styles.loadedWeightValue}>{loadedWeight || "0"} KG</Text>
                </View>
              </Card>
              <Card style={styles.weighbridgeUploadCard}>
                <View style={styles.weighbridgeUploadInner}>
                  <Ionicons name="cloud-upload-outline" size={56} color="#2563eb" />
                  <Text style={styles.weighbridgeUploadTitle}>Upload Weighbridge Bill</Text>
                  <Text style={styles.weighbridgeUploadSub}>Please upload the weighbridge slip/bill for empty vehicle</Text>
                </View>
              </Card>
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Empty Weight (KG) *</Text>
                  <TextInput
                    value={emptyWeight}
                    onChangeText={setEmptyWeight}
                    style={styles.input}
                    placeholder="Enter empty weight"
                  />
                </View>
              </Card>
              {emptyNetWeight ? (
                <Card style={styles.emptyNetCard}>
                  <View style={styles.emptyNetInner}>
                    <Text style={styles.emptyNetLabel}>Net Material Weight</Text>
                    <Text style={styles.emptyNetValue}>{emptyNetWeight} KG</Text>
                    <Text style={styles.emptyNetSub}>
                      ({loadedWeight} KG - {emptyWeight} KG)
                    </Text>
                  </View>
                </Card>
              ) : null}
              <View>
                <Text style={styles.label}>Weighbridge Bill Photo/Document *</Text>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('EmptyWeighbridgePhoto') }} style={styles.captureBox}>
                  {emptyWeighbridgePhotoUri ? (
                    emptyWeighbridgephotoType === 'camera' ? (
                      <Image source={{ uri: emptyWeighbridgePhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={emptyWeighbridgephotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{emptyWeighbridgePhotoUri && emptyWeighbridgephotoType === 'camera' ? "✓ Empty Weighbridge Photo Captured" : emptyWeighbridgephotoType === 'document' ? emptyWeighbridgePhotoName : "Capture Empty Weighbridge Photo"}</Text>
                </Pressable>
              </View>
              <Primary title="Next: Select Materials" onPress={() => {
                if (!emptyWeight || Number(emptyWeight) <= 0) return err("Please enter valid empty weight");
                if (Number(emptyWeight) >= Number(loadedWeight)) return err("Empty weight cannot be greater than loaded weight");
                if (!emptyWeighbridgeBillUploaded) return err("Please capture or upload weighbridge bill");
                setCurrentStep("item-selection");
              }} />
            </View>
          )}

          {currentStep === "bulk-material-challan" && (
            <View style={styles.block}>
              <SectionTitle title="Bulk Material Measurement" sub="Measure volume in cubic feet (L × B × D)" />
              <Card style={styles.bulkCalcCard}>
                <Text style={styles.bulkCalcTitle}>Cubic Calculation</Text>
                <View style={styles.bulkGridRow}>
                  <Input
                    label="Length (mt) *"
                    value={bulkLength}
                    onChange={setBulkLength}
                    placeholder="L"
                    keyboardType="decimal-pad"
                    containerStyle={styles.bulkGridItem}
                  />
                  <Input
                    label="Breadth (mt) *"
                    value={bulkBreadth}
                    onChange={setBulkBreadth}
                    placeholder="B"
                    keyboardType="decimal-pad"
                    containerStyle={styles.bulkGridItem}
                  />
                  <Input
                    label="Depth (mt) *"
                    value={bulkDepth}
                    onChange={setBulkDepth}
                    placeholder="D"
                    keyboardType="decimal-pad"
                    containerStyle={styles.bulkGridItem}
                  />
                </View>
                {bulkCFT ? (
                  <>
                    <Card style={styles.bulkVolumeCard}>
                      <View style={styles.bulkVolumeRow}>
                        <Text style={styles.bulkVolumeLabel}>Total Volume</Text>
                        <Text style={styles.bulkVolumeValue}>{bulkCFT} CFT</Text>
                      </View>
                    </Card>
                    <Card style={styles.bulkVolumeCard}>
                      <View style={styles.bulkVolumeRow}>
                        <Text style={styles.bulkVolumeLabel}>Total Unit</Text>
                        <Text style={styles.bulkVolumeValue}>{unit} Unit</Text>
                      </View>
                    </Card>
                  </>
                ) : null}
              </Card>
              <View>
                <Text style={styles.label}>Measurement Photo *</Text>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('BulkMeasurementPhoto') }} style={styles.captureBox}>
                  {bulkMeasurementPhotoUri ? (
                    bulkMeasurementphotoType === 'camera' ? (
                      <Image source={{ uri: bulkMeasurementPhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={bulkMeasurementphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{bulkMeasurementPhotoUri && bulkMeasurementphotoType === 'camera' ? "✓ Bulk Measurement Photo Captured" : bulkMeasurementphotoType === 'document' ? bulkMeasurementPhotoName : "Capture Bulk Measurement Photo"}</Text>
                </Pressable>
              </View>
              <Primary title="Next: Unloading Process" disabled={!bulkLength || !bulkBreadth || !bulkDepth || !bulkMeasurementPhotoUri} onPress={() => {
                if (!bulkLength || !bulkBreadth || !bulkDepth || !bulkMeasurementPhotoUri) return err("Please fill all required fields");
                // setCurrentStep("material-details");Unloading Process
                setCurrentStep("unloading-process");
              }} />
            </View>
          )}

          {currentStep === "steel-material-challan" && (
            <View style={styles.block}>
              <SectionTitle
                title="Steel Material Receipt"
                sub={receiptMode === "vehicle" ? "Material receipt challan and weighbridge measurement" : "Material receipt challan details"}
              />
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <Text style={styles.steelSectionTitle}>Weighbridge Receipt Challan</Text>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Challan Number *</Text>
                  <TextInput
                    value={steelChallanNumber}
                    onChangeText={setSteelChallanNumber}
                    style={styles.input}
                    placeholder="Enter challan number"
                  />
                </View>
                {/* <View style={styles.inputWrap}>
                  <Text style={styles.label}>Challan Date *</Text>
                  <TextInput
                    value={steelChallanDate}
                    onChangeText={setSteelChallanDate}
                    style={styles.input}
                    placeholder="Select challan date"
                  />
                </View> */}
                <View style={styles.datewrap}>
                  <Text style={styles.label}>Challan Date <Text style={styles.required}>*</Text></Text>
                  <View style={styles.inputRow}>
                    <TouchableOpacity
                      style={styles.timePickerInput}
                      onPress={() => setShowSteelChallanDatePicker(true)}
                    >
                      <Text style={steelChallanDate ? styles.inputText : styles.inputPlaceholder}>
                        {steelChallanDate || "Select Challan Date"}
                      </Text>
                      <CalendarIcon width={18} height={18} color="#6B7280" />
                    </TouchableOpacity>
                    {steelChallanDate && (
                      <TouchableOpacity
                        onPress={() => setSteelChallanDate("")}
                        style={styles.clearButton}
                      >
                        <XIcon color="#FFFFFF" width={20} height={20} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <View>
                  <Text style={styles.label}>Upload Challan Photo *</Text>
                  <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('SteelChallanPhoto') }} style={styles.captureBox}>
                    {steelChallanPhotoUri ? (
                      steelChallanphotoType === 'camera' ? (
                        <Image source={{ uri: steelChallanPhotoUri }} style={styles.platePreview} />
                      ) : (
                        null
                      )
                    ) : (
                      <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                    )}
                    <Text style={steelChallanphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{steelChallanPhotoUri && steelChallanphotoType === 'camera' ? "✓ Steel Challan Photo Captured" : steelChallanphotoType === 'document' ? steelChallanPhotoName : "Capture Steel Challan Photo"}</Text>
                  </Pressable>
                </View>
              </Card>
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <Text style={styles.steelSectionTitle}>Weighbridge Measurement</Text>
                <Input
                  label={`Loaded Weight (${currentItem.unit}) *`}
                  value={steelLoadedWeight}
                  onChange={setSteelLoadedWeight}
                  placeholder="Enter loaded weight"
                  keyboardType="decimal-pad"
                />
                <Input
                  label={`Empty Weight (${currentItem.unit}) *`}
                  value={steelEmptyWeight}
                  onChange={setSteelEmptyWeight}
                  placeholder="Enter empty weight"
                  keyboardType="decimal-pad"
                />
                {steelNetWeight ? (
                  <Card style={styles.steelNetCard}>
                    <View style={styles.steelNetRow}>
                      <Text style={styles.steelNetLabel}>Net Weight</Text>
                      <Text style={styles.steelNetValue}>{steelNetWeight} {currentItem.unit}</Text>
                    </View>
                  </Card>
                ) : null}
              </Card>

              <Primary
                title="Next: Unloading Process"
                disabled={
                  !steelChallanNumber ||
                  !steelChallanDate ||
                  !steelChallanPhotoUri ||
                  (receiptMode === "vehicle" && (!steelLoadedWeight || !steelEmptyWeight))
                }
                onPress={() => {
                  if (!steelChallanNumber || !steelChallanDate || !steelChallanPhotoUri) return err("Please fill all required fields");
                  if (receiptMode === "vehicle" && (!steelLoadedWeight || !steelEmptyWeight)) return err("Please fill all required fields");
                  // setCurrentStep("material-details");
                  setCurrentStep("unloading-process");
                }}
              />
            </View>
          )}

          {currentStep === "cement-weighment" && (
            <View style={styles.block}>
              <SectionTitle
                title="Cement Bulker Weighment"
                sub={receiptMode === "vehicle" ? "Record weighbridge measurements for bulk cement" : "Record cement bulker details"}
              />
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <Text style={styles.steelSectionTitle}>Weighbridge Receipt Challan</Text>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>Challan Number *</Text>
                  <TextInput
                    value={steelChallanNumber}
                    onChangeText={setSteelChallanNumber}
                    style={styles.input}
                    placeholder="Enter challan number"
                  />
                </View>
                {/* <View style={styles.inputWrap}>
                  <Text style={styles.label}>Challan Date *</Text>
                  <TextInput
                    value={steelChallanDate}
                    onChangeText={setSteelChallanDate}
                    style={styles.input}
                    placeholder="Select challan date"
                  />
                </View> */}
                <View style={styles.datewrap}>
                  <Text style={styles.label}>Challan Date <Text style={styles.required}>*</Text></Text>
                  <View style={styles.inputRow}>
                    <TouchableOpacity
                      style={styles.timePickerInput}
                      onPress={() => setShowSteelChallanDatePicker(true)}
                    >
                      <Text style={steelChallanDate ? styles.inputText : styles.inputPlaceholder}>
                        {steelChallanDate || "Select Challan Date"}
                      </Text>
                      <CalendarIcon width={18} height={18} color="#6B7280" />
                    </TouchableOpacity>
                    {steelChallanDate && (
                      <TouchableOpacity
                        onPress={() => setSteelChallanDate("")}
                        style={styles.clearButton}
                      >
                        <XIcon color="#FFFFFF" width={20} height={20} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
                <View>
                  <Text style={styles.label}>Upload Challan Photo *</Text>
                  <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('SteelChallanPhoto') }} style={styles.captureBox}>
                    {steelChallanPhotoUri ? (
                      steelChallanphotoType === 'camera' ? (
                        <Image source={{ uri: steelChallanPhotoUri }} style={styles.platePreview} />
                      ) : (
                        null
                      )
                    ) : (
                      <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                    )}
                    <Text style={steelChallanphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{steelChallanPhotoUri && steelChallanphotoType === 'camera' ? "✓ Steel Challan Photo Captured" : steelChallanphotoType === 'document' ? steelChallanPhotoName : "Capture Steel Challan Photo"}</Text>
                  </Pressable>
                </View>
              </Card>
              <Card style={{ ...styles.formCard, backgroundColor: '#eff6ff' }}>
                <Text style={styles.steelSectionTitle}>Weighbridge Measurement</Text>
                <Input
                  label={`Loaded Weight (${currentItem.unit}) *`}
                  value={steelLoadedWeight}
                  onChange={setSteelLoadedWeight}
                  placeholder="Enter loaded weight"
                  keyboardType="decimal-pad"
                />
                <Input
                  label={`Empty Weight (${currentItem.unit}) *`}
                  value={steelEmptyWeight}
                  onChange={setSteelEmptyWeight}
                  placeholder="Enter empty weight"
                  keyboardType="decimal-pad"
                />
                {steelNetWeight ? (
                  <Card style={styles.steelNetCard}>
                    <View style={styles.steelNetRow}>
                      <Text style={styles.steelNetLabel}>Net Weight</Text>
                      <Text style={styles.steelNetValue}>{steelNetWeight} {currentItem.unit}</Text>
                    </View>
                  </Card>
                ) : null}
              </Card>
              <Primary
                title="Next: Unloading Process"
                disabled={
                  !steelChallanNumber ||
                  !steelChallanDate ||
                  !steelChallanPhotoUri ||
                  (receiptMode === "vehicle" && (!steelLoadedWeight || !steelEmptyWeight))
                }
                onPress={() => {
                  if (!steelChallanNumber || !steelChallanDate || !steelChallanPhotoUri) return err("Please fill all required fields");
                  if (receiptMode === "vehicle" && (!steelLoadedWeight || !steelEmptyWeight)) return err("Please fill all required fields");
                  // setCurrentStep("material-details");
                  setCurrentStep("unloading-process");
                }}
              />
            </View>
          )}

          {currentStep === "cement-site-measurement" && (
            <View style={styles.block}>
              <SectionTitle title="Cement Bags - Count & Weight" sub="Record number of bags and calculate total weight" />
              <Card style={styles.bulkCalcCard}>
                <Input
                  label="Number of Bags *"
                  value={numberOfBags}
                  onChange={(value) => setNumberOfBags(value.replace(/\D/g, ""))}
                  placeholder="Enter bag count"
                  keyboardType="numeric"
                />
                <Input
                  label="Weight Per Bag (KG) *"
                  value={weightPerBag}
                  onChange={(value) => setWeightPerBag(value.replace(/\D/g, ""))}
                  placeholder="Enter weight per bag"
                  keyboardType="decimal-pad"
                />
                {totalCementWeight ? (
                  <Card style={styles.bulkVolumeCard}>
                    <View style={styles.bulkVolumeRow}>
                      <Text style={styles.bulkVolumeLabel}>Total Weight</Text>
                      <Text style={styles.bulkVolumeValue}>{totalCementWeight} KG</Text>
                    </View>
                  </Card>
                ) : null}
              </Card>
              <View>
                <Text style={styles.label}>Bag Count Photo *</Text>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('BagCountPhoto') }} style={styles.captureBox}>
                  {bagCountPhotoUri ? (
                    bagCountphotoType === 'camera' ? (
                      <Image source={{ uri: bagCountPhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={bagCountphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{bagCountPhotoUri && bagCountphotoType === 'camera' ? "✓ Bag Count Photo Captured" : bagCountphotoType === 'document' ? bagCountPhotoName : "Capture Bag Count Photo"}</Text>
                </Pressable>
              </View>
              <Primary title="Next: Unloading Process" disabled={!numberOfBags || !bagCountPhotoUri} onPress={() => {
                if (!numberOfBags || !bagCountPhotoUri) return err("Please fill all required fields");
                setCurrentStep("unloading-process");
              }} />
            </View>
          )}

          {currentStep === "timber-receipt" && (
            <View style={styles.block}>
              <SectionTitle title="Timber - CFT Measurement" sub="Calculate cubic feet for timber materials" />
              <Card style={styles.bulkCalcCard}>
                <Text style={styles.bulkCalcTitle}>CFT Calculation</Text>
                <Input
                  label="Length (m) *"
                  value={timberLength}
                  onChange={(value) => setTimberLength(sanitizeDecimalInput(value))}
                  placeholder="Enter length"
                  keyboardType="decimal-pad"
                />
                <Input
                  label="Width (m) *"
                  value={timberWidth}
                  onChange={(value) => setTimberWidth(sanitizeDecimalInput(value))}
                  placeholder="Enter width"
                  keyboardType="decimal-pad"
                />
                <Input
                  label="Thickness (m) *"
                  value={timberThickness}
                  onChange={(value) => setTimberThickness(sanitizeDecimalInput(value))}
                  placeholder="Enter thickness"
                  keyboardType="decimal-pad"
                />
                <Input
                  label="Number of Pieces *"
                  value={numberOfPieces}
                  onChange={(value) => setNumberOfPieces(value.replace(/\D/g, ""))}
                  placeholder="Enter number of pieces"
                  keyboardType="decimal-pad"
                />
                {timberCFT ? (
                  <Card style={styles.bulkVolumeCard}>
                    <View style={styles.bulkVolumeRow}>
                      <Text style={styles.bulkVolumeLabel}>Total CFT</Text>
                      <Text style={styles.bulkVolumeValue}>{timberCFT} CFT</Text>
                    </View>
                  </Card>
                ) : null}
              </Card>
              <View>
                <Text style={styles.label}>Timber Photo *</Text>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('TimberPhoto') }} style={styles.captureBox}>
                  {timberPhotoUri ? (
                    timberphotoType === 'camera' ? (
                      <Image source={{ uri: timberPhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={timberphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{timberPhotoUri && timberphotoType === 'camera' ? "✓ Timber Photo Captured" : timberphotoType === 'document' ? timberPhotoName : "Capture Timber Photo"}</Text>
                </Pressable>
              </View>
              <Primary title="Next: Unloading Process" disabled={!timberLength || !timberWidth || !timberThickness || !timberPhotoUri} onPress={() => {
                if (!timberLength || !timberWidth || !timberThickness || !timberPhotoUri) return err("Please fill all required fields");
                setCurrentStep("unloading-process");
              }} />
            </View>
          )}

          {currentStep === "hardware-receipt" && currentHardwareItem && (
            <View style={styles.block}>
              <SectionTitle title="Hardware - Item Count"
                // sub="Record number of hardware items received" 
                sub={`Item ${hardwareItemIndex + 1} of ${selectedItems.length}`}
              />
              <Card style={styles.currentItemCard}>
                <View style={styles.currentItemHeader}>
                  <View style={styles.currentItemInfo}>
                    <Text style={styles.currentItemName}>{currentHardwareItem.itemName}</Text>
                    <Text style={styles.currentItemVendor}>{currentHardwareItem.vendor}</Text>
                    <View style={styles.currentItemMeta}>
                      <View style={styles.poBadge}>
                        <Text style={styles.poBadgeText}>{currentHardwareItem.poNumber}</Text>
                      </View>
                    </View>
                    <Text style={styles.currentItemBalance}>
                      Qty: {currentHardwareItem.pendingQty} {currentHardwareItem.unit}
                    </Text>
                  </View>
                </View>
              </Card>
              <Card style={styles.bulkCalcCard}>
                <Input
                  label="Number of Items/Pieces *"
                  value={currentHardwareItem.hardwareItemCount?.toString() || ''}
                  onChange={(value) => onChangeHardwareItemCount(Number(value), hardwareItemIndex)}
                  placeholder="Enter item count"
                  keyboardType="numeric"
                />
              </Card>
              <View>
                <Text style={styles.label}>Package/Items Photo *</Text>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('HardwarePackagePhoto') }} style={styles.captureBox}>
                  {currentHardwareItem.hardwarePackagePhotoUri ? (
                    currentHardwareItem.hardwarePackagephotoType === 'camera' ? (
                      <Image source={{ uri: selectedItems[hardwareItemIndex].hardwarePackagePhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={currentHardwareItem.hardwarePackagephotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{selectedItems[hardwareItemIndex].hardwarePackagePhotoUri && selectedItems[hardwareItemIndex].hardwarePackagephotoType === 'camera' ? "✓ Hardware Package Photo Captured" : selectedItems[hardwareItemIndex].hardwarePackagephotoType === 'document' ? selectedItems[hardwareItemIndex].hardwarePackagePhotoName : "Capture Hardware Package Photo"}</Text>
                </Pressable>
              </View>
              {/* <Primary title="Next: Unloading Process" disabled={!hardwareItemCount || !hardwarePackagePhotoUri} onPress={() => {
                  if (!hardwareItemCount || !hardwarePackagePhotoUri) return err("Please fill all required fields");
                  setCurrentStep("unloading-process");
                }} /> */}
              <Primary
                title={hardwareItemIndex < selectedItems.length - 1 ? "Next Item" : "Next: Material Details"}
                disabled={!currentHardwareItem.hardwareItemCount || !currentHardwareItem.hardwarePackagePhotoUri}
                onPress={() => {
                  if (!currentHardwareItem.hardwareItemCount || !currentHardwareItem.hardwarePackagePhotoUri) return err("Please fill required details");
                  if (hardwareItemIndex < selectedItems.length - 1) {
                    setHardwareItemIndex((p) => p + 1);
                    setHardwareItemCount('');
                  } else {
                    // setHardwareItemIndex(0);
                    // setHardwareItemIndex((p) => p + 1);
                    setCurrentStep("material-details");
                  }
                }} />
            </View>
          )}

          {currentStep === "material-details" && currentItem && (
            <View style={styles.block}>
              <SectionTitle title="Material Details" sub={`Item ${currentItemIndex + 1} of ${selectedItems.length}`} />
              <Card style={styles.currentItemCard}>
                <View style={styles.currentItemHeader}>
                  <View style={styles.currentItemInfo}>
                    <Text style={styles.currentItemName}>{currentItem.itemName}</Text>
                    <Text style={styles.currentItemVendor}>{currentItem.vendor}</Text>
                    <View style={styles.currentItemMeta}>
                      <View style={styles.poBadge}>
                        <Text style={styles.poBadgeText}>{currentItem.poNumber}</Text>
                      </View>
                    </View>
                    <Text style={styles.currentItemBalance}>
                      Qty: {currentItem.pendingQty} {currentItem.unit}
                    </Text>
                  </View>
                </View>
              </Card>
              <Card style={styles.formCard}>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Receiving Location <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity
                    onPress={() => setShowReceivingLocationPicker(true)}
                    style={styles.qcLocationButton}
                  >
                    <Text style={[
                      styles.qcLocationButtonText,
                      !receivingLocation && styles.qcLocationButtonTextPlaceholder
                    ]}>
                      {receivingLocationLabel || 'Select Receiving Location'}
                    </Text>
                    <ChevronDownIcon color="#6B7280" width={20} height={20} />
                  </TouchableOpacity>
                </View>
              </Card>
              {/* <Input
                  label="Manufacturer Name *"
                  value={manufacturer}
                  onChange={setManufacturer}
                  placeholder="Enter manufacturer name"
                /> */}
              <Card style={[styles.formCard, { backgroundColor: '#FFFFFF' }]}>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Brand Name <Text style={styles.required}>*</Text></Text>
                  <TouchableOpacity
                    onPress={() => setShowBrandNamePicker(true)}
                    style={styles.qcLocationButton}
                  >
                    <Text style={[
                      styles.qcLocationButtonText,
                      !brandName && styles.qcLocationButtonTextPlaceholder
                    ]}>
                      {brandName || 'Select Brand Name'}
                    </Text>
                    <ChevronDownIcon color="#6B7280" width={20} height={20} />
                  </TouchableOpacity>
                </View>
              </Card>
              {/* <Input
                  label="Batch Number"
                  value={batchNumber}
                  onChange={setBatchNumber}
                  placeholder="Enter batch/lot number"
                /> */}
              {/* <Input
                  label="Grade/Quality"
                  value={grade}
                  onChange={setGrade}
                  placeholder="e.g., Grade A, Premium"
                /> */}
              <Card style={styles.formCard}>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Received Quantity <Text style={styles.required}>*</Text></Text>
                  <View style={styles.quantityRow}>
                    <TextInput value={currentItem.receivingQty ?? (currentItem.receivedQty ? String(currentItem.receivedQty) : '')} onChangeText={updateItemQuantity} placeholder="Enter quantity" keyboardType="numeric" style={[styles.input, styles.inputFlex]} autoComplete="off" autoCorrect={false} editable={false} />
                    <View style={styles.unitBadge}><Text style={styles.unitText}>{currentItem.unit}</Text></View>
                  </View>
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Rejected Quantity</Text>
                  <View style={styles.quantityRow}>
                    <TextInput value={currentItem.rejectedQty || ''} onChangeText={updateItemRejectedQuantity} placeholder="Enter rejected quantity" keyboardType="numeric" style={[styles.input, styles.inputFlex]} autoComplete="off" autoCorrect={false} />
                    <View style={styles.unitBadge}><Text style={styles.unitText}>{currentItem.unit}</Text></View>
                  </View>
                </View>
              </Card>
              <Primary
                title={`Next: Quality Check (Item ${currentItemIndex + 1}/${selectedItems.length})`}
                disabled={!brandName.trim() || !receivingLocation}
                onPress={() => {
                  if (!brandName.trim() || !receivingLocation) return err("Please fill required details");
                  // QC Required is asked PER ITEM: each item goes Material Details → Quality Check.
                  // handleQualityCheckNext then advances to the next item's Material Details.
                  setCurrentStep("quality-check");
                }} />
            </View>
          )}


          {/* Quality Check */}
          {currentStep === 'quality-check' && currentItem && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>
                  <Card style={styles.currentItemCard}>
                    <View style={styles.currentItemMeta}>
                      <View style={styles.poBadge}><Text style={styles.poBadgeText}>{currentItem.poNumber}</Text></View>
                    </View>
                    <Text style={styles.vendorText}>{currentItem.vendor}</Text>
                    <Text style={styles.currentItemName}>{currentItem.itemName}</Text>
                    <Text style={styles.balanceInfo}>Balance: {currentItem.pendingQty} {currentItem.unit}</Text>
                    <Text style={styles.currentItemName}>Receiving: {currentItem.receivingQty || '0'} {currentItem.unit}</Text>
                    <Text style={styles.balanceInfo}>Rejected: {currentItem.rejectedQty || '0'} {currentItem.unit}</Text>
                  </Card>

                  {/* QC Card */}
                  <Card style={styles.formCard}>
                    <Text style={styles.label}>QC Required <Text style={styles.required}>*</Text></Text>
                    <View style={styles.qcButtonsRow}>
                      <TouchableOpacity
                        onPress={() => updateItemQCRequired('Yes')}
                        style={[
                          styles.qcButton,
                          currentItem.qcRequired === 'Yes' && styles.qcButtonActive
                        ]}
                      >
                        <Text style={[
                          styles.qcButtonText,
                          currentItem.qcRequired === 'Yes' && styles.qcButtonTextActive
                        ]}>
                          Yes
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => updateItemQCRequired('No')}
                        style={[
                          styles.qcButton,
                          currentItem.qcRequired === 'No' && styles.qcButtonActive
                        ]}
                      >
                        <Text style={[
                          styles.qcButtonText,
                          currentItem.qcRequired === 'No' && styles.qcButtonTextActive
                        ]}>
                          No
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {currentItem.qcRequired === 'Yes' && (
                      <View style={[styles.formGroup]}>
                        <Text style={styles.label}>QC Location <Text style={styles.required}>*</Text></Text>
                        <TouchableOpacity
                          onPress={() => setShowQCLocationPicker(true)}
                          style={styles.qcLocationButton}
                        >
                          <Text style={[
                            styles.qcLocationButtonText,
                            !currentItem.qcLocation && styles.qcLocationButtonTextPlaceholder
                          ]}>
                            {currentItem.qcLocation || 'Select QC Location'}
                          </Text>
                          <ChevronDownIcon color="#6B7280" width={20} height={20} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </Card>

                  <View style={styles.progressDots}>
                    {selectedItems.map((_, idx) => (
                      <View key={idx} style={[styles.dot, idx === currentItemIndex ? styles.dotActive : idx < currentItemIndex ? styles.dotComplete : styles.dotInactive]} />
                    ))}
                  </View>

                  <Primary onPress={handleQualityCheckNext} title={currentItemIndex < selectedItems.length - 1 ? 'Next Item: Material Details' : 'Next: Quality Checklist'} />
                </View>
              </KeyboardAwareScrollView>
            </>
          )}


          {currentStep === "quality-check-checklist" && (
            <View style={styles.block}>
              <SectionTitle title="Quality Check" sub="Complete quality verification for all materials" />
              {/* #4 — show which materials this quality check covers (material-wise) */}
              <Card>
                <Text style={styles.qualityTitle}>Materials for Quality Check</Text>
                {selectedItems.map((it, idx) => (
                  <View key={`${it.itemName}_${idx}`} style={styles.qcMaterialRow}>
                    <Ionicons name="cube-outline" size={16} color="#003366" />
                    <Text style={styles.qcMaterialName} numberOfLines={1}>{it.itemName}</Text>
                    <Text style={styles.qcMaterialQty}>{it.receivingQty || '0'} {it.unit}</Text>
                  </View>
                ))}
              </Card>
              <Card>
                <Text style={styles.qualityTitle}>Quality Checklist</Text>
                <CheckRow label="Dimensions/Size Verified" checked={qualityCheck.dimensionsCheck} onToggle={() => setQualityCheck((p) => ({ ...p, dimensionsCheck: !p.dimensionsCheck }))} />
                <CheckRow label="No Physical Damage" checked={qualityCheck.damageCheck} onToggle={() => setQualityCheck((p) => ({ ...p, damageCheck: !p.damageCheck }))} />
                <CheckRow label="Brand/Manufacturer Verified" checked={qualityCheck.brandVerification} onToggle={() => setQualityCheck((p) => ({ ...p, brandVerification: !p.brandVerification }))} />
                <CheckRow label="Quantity Matches PO Passed" checked={qualityCheck.quantityVerification} onToggle={() => setQualityCheck((p) => ({ ...p, quantityVerification: !p.quantityVerification }))} />
                <CheckRow label="Photo Documentation Complete" checked={qualityCheck.photoDocumentation} onToggle={() => setQualityCheck((p) => ({ ...p, photoDocumentation: !p.photoDocumentation }))} />
              </Card>
              <View>
                <Text style={styles.label}>Quality Documentation Photo </Text>
                <Pressable onPress={() => { setShowPhotoPicker(true); setPhotopickerType('QualityDocumentationPhoto') }} style={styles.captureBox}>
                  {qualityDocumentationPhotoUri ? (
                    qualityDocumentationphotoType === 'camera' ? (
                      <Image source={{ uri: qualityDocumentationPhotoUri }} style={styles.platePreview} />
                    ) : (
                      null
                    )
                  ) : (
                    <Ionicons name="camera-outline" size={28} color="#9ca3af" />
                  )}
                  <Text style={qualityDocumentationphotoType === 'document' ? styles.attachmentName : styles.captureText} numberOfLines={1}>{qualityDocumentationPhotoUri && qualityDocumentationphotoType === 'camera' ? "✓ Quality Documentation Photo Captured" : qualityDocumentationphotoType === 'document' ? qualityDocumentationPhotoName : "Capture Quality Documentation Photo"}</Text>
                </Pressable>
              </View>
              <Input
                label="Quality Check Remarks *"
                value={qualityCheck.remarks}
                onChange={(v) => setQualityCheck((p) => ({ ...p, remarks: v }))}
                multiline
                placeholder="Enter any observations or remarks"
              />
              <Primary
                title="Next: Review & Submit"
                disabled={
                  !qualityCheck.remarks
                  // !qualityCheck.damageCheck ||
                  // !qualityCheck.brandVerification ||
                  // !qualityCheck.quantityVerification ||
                  // !qualityCheck.photoDocumentation
                }
                onPress={() => {
                  const q = qualityCheck;
                  if (!q.remarks) return err("Please complete all quality checks");
                  setCurrentStep("review");
                }} />
            </View>
          )}

          {currentStep === "review" && (
            <View style={styles.block}>
              <SectionTitle title="Review GRN Details" sub="Verify all information before submitting" />

              {/* ── Receipt Mode & Vehicle ── */}
              <Card style={styles.reviewModeCard}>
                <View style={styles.reviewModeRow}>
                  <Ionicons
                    name={
                      receiptMode === "vehicle"
                        ? "car-outline"
                        : params.receiptMode === "COURIER"
                          ? "cube-outline"
                          : (params.vehicleType === "2-wheeler" || params.receiptMode === 'BIKE')
                            ? "bicycle-outline"
                            : "person-outline"
                    }
                    size={24}
                    color="#ffffff"
                  />
                  <View style={styles.reviewModeTextWrap}>
                    <Text style={styles.reviewModeTitle}>
                      {receiptMode === "vehicle" && "Commercial Vehicle GRN"}
                      {params.receiptMode === "COURIER" && "Courier Receipt"}
                      {(params.vehicleType === "2-wheeler" || params.receiptMode === 'BIKE') && "Bike/Two-wheeler Pickup"}
                      {params.receiptMode === "WALKIN" && "Walk-in Receipt"}
                    </Text>
                    {receiptMode === "vehicle" && vehicleNumber ? <Text style={styles.reviewModeSub}>Vehicle: {vehicleNumber}</Text> : params.vehicleType === "2-wheeler" ? <Text style={styles.reviewModeSub}>{bikeNumber}</Text> : null}
                  </View>
                </View>
              </Card>
              {receiptMode === "bike" && bikePickupData && (
                <Card style={styles.formCard}>
                  <Text style={styles.qualityTitle}>Bike Pickup Details</Text>

                  {!!bikePickupData.corsenloc && (
                    <View style={styles.reviewRow}>
                      <Text style={styles.reviewLabel}>Pickup Location</Text>
                      <Text style={styles.reviewValue}>
                        {bikePickupData.corsenloc}
                      </Text>
                    </View>
                  )}

                  {!!bikePickupData.cordelpname && (
                    <View style={styles.reviewRow}>
                      <Text style={styles.reviewLabel}>Staff Name</Text>
                      <Text style={styles.reviewValue}>
                        {bikePickupData.cordelpname}
                      </Text>
                    </View>
                  )}

                  {!!bikePickupData.cordelpmobno && (
                    <View style={styles.reviewRow}>
                      <Text style={styles.reviewLabel}>Contact Number</Text>
                      <Text style={styles.reviewValue}>
                        {bikePickupData.cordelpmobno}
                      </Text>
                    </View>
                  )}

                  {!!bikePickupData.correcvby && (
                    <View style={styles.reviewRow}>
                      <Text style={styles.reviewLabel}>Employee ID</Text>
                      <Text style={styles.reviewValue}>
                        {bikePickupData.correcvby}
                      </Text>
                    </View>
                  )}

                  {!!bikePickupData.correcpdt && (
                    <View style={styles.reviewRow}>
                      <Text style={styles.reviewLabel}>Pickup Date</Text>
                      <Text style={styles.reviewValue}>
                        {bikePickupData.correcpdt}
                      </Text>
                    </View>
                  )}

                  {!!bikePickupData.correctime && (
                    <View style={styles.reviewRow}>
                      <Text style={styles.reviewLabel}>Pickup Time</Text>
                      <Text style={styles.reviewValue}>
                        {bikePickupData.correctime}
                      </Text>
                    </View>
                  )}
                </Card>
              )}
              {/* ── Vehicle & Driver Details ── */}
              {receiptMode === "vehicle" && (
                <Card style={styles.formCard}>
                  <Text style={styles.qualityTitle}>Vehicle & Driver</Text>
                  {!!vehicleNumber && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Vehicle No.</Text><Text style={styles.reviewValue}>{vehicleNumber}</Text></View>}
                  {!!driverName && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Driver Name</Text><Text style={styles.reviewValue}>{driverName}</Text></View>}
                  {!!driverPhone && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Driver Mobile</Text><Text style={styles.reviewValue}>{driverPhone}</Text></View>}
                  {!!loadedWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Loaded Weight</Text><Text style={styles.reviewValue}>{loadedWeight} KG</Text></View>}
                  {!!emptyWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Empty Weight</Text><Text style={styles.reviewValue}>{emptyWeight} KG</Text></View>}
                  {!!emptyNetWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Net Weight</Text><Text style={[styles.reviewValue, { color: '#16a34a', fontWeight: '700' }]}>{emptyNetWeight} KG</Text></View>}
                </Card>
              )}

              {/* ── Documents ── */}
              <Card style={styles.formCard}>
                <Text style={styles.qualityTitle}>Documents</Text>
                {!!ewayBillNumber && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>E-way Bill No.</Text><Text style={styles.reviewValue}>{ewayBillNumber}</Text></View>}
                {!!ewayBillValidity && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>E-way Validity</Text><Text style={styles.reviewValue}>{ewayBillValidity}</Text></View>}
                {!!ewaybillPhotoName && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>E-way Bill Doc</Text>
                    <View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View>
                  </View>
                )}
                {!!deliveryBillNumber && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Delivery Bill No.</Text><Text style={styles.reviewValue}>{deliveryBillNumber}</Text></View>}
                {!!deliveryBillValidity && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Bill Date</Text><Text style={styles.reviewValue}>{deliveryBillValidity}</Text></View>}
                {!!deliveryBillPhotoName && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Delivery Bill Doc</Text>
                    <View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View>
                  </View>
                )}
              </Card>

              {/* ── Unloading ── */}
              <Card style={styles.formCard}>
                <Text style={styles.qualityTitle}>Unloading Details</Text>
                {!!unloadingStartTime && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Start Time</Text><Text style={styles.reviewValue}>{formatDatetimeLocalDisplay(unloadingStartTime)}</Text></View>}
                {!!unloadingEndTime && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>End Time</Text><Text style={styles.reviewValue}>{formatDatetimeLocalDisplay(unloadingEndTime)}</Text></View>}
                {!!unloadingDuration && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Duration</Text><Text style={[styles.reviewValue, { color: '#2563eb', fontWeight: '700' }]}>{unloadingDuration}</Text></View>}
                {!!unloadingStartPhotoName && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Start Photo</Text>
                    <View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>{unloadingStartPhotoType === 'document' ? unloadingStartPhotoName : 'Photo Captured'}</Text></View>
                  </View>
                )}
                {!!unloadingEndPhotoName && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>End Photo</Text>
                    <View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>{unloadingEndPhotoType === 'document' ? unloadingEndPhotoName : 'Photo Captured'}</Text></View>
                  </View>
                )}
              </Card>

              {/* ── Material Measurement (category-specific) ── */}
              {(!!bulkCFT || !!steelChallanNumber || !!weighbridgeTicket || !!numberOfBags || !!timberCFT || !!hardwareItemCount) && (
                <Card style={styles.formCard}>
                  <Text style={styles.qualityTitle}>Material Measurement</Text>
                  {!!bulkCFT && (
                    <>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Length</Text><Text style={styles.reviewValue}>{bulkLength} m</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Breadth</Text><Text style={styles.reviewValue}>{bulkBreadth} m</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Depth</Text><Text style={styles.reviewValue}>{bulkDepth} m</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Total Volume</Text><Text style={[styles.reviewValue, { color: '#2563eb', fontWeight: '700' }]}>{bulkCFT} CFT</Text></View>
                      {!!bulkMeasurementPhotoName && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Measurement Photo</Text><View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View></View>}
                    </>
                  )}
                  {!!steelChallanNumber && (
                    <>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Challan No.</Text><Text style={styles.reviewValue}>{steelChallanNumber}</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Challan Date</Text><Text style={styles.reviewValue}>{steelChallanDate}</Text></View>
                      {!!steelLoadedWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Loaded Weight</Text><Text style={styles.reviewValue}>{steelLoadedWeight} {currentItem.unit}</Text></View>}
                      {!!steelEmptyWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Empty Weight</Text><Text style={styles.reviewValue}>{steelEmptyWeight} {currentItem.unit}</Text></View>}
                      {!!steelNetWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Net Weight</Text><Text style={[styles.reviewValue, { color: '#16a34a', fontWeight: '700' }]}>{steelNetWeight} {currentItem.unit}</Text></View>}
                      {!!steelChallanPhotoName && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Challan Photo</Text><View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View></View>}
                    </>
                  )}
                  {!!weighbridgeTicket && (
                    <>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Weighbridge Ticket</Text><Text style={styles.reviewValue}>{weighbridgeTicket}</Text></View>
                      {!!bulkerLoadedWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Bulker Loaded Wt</Text><Text style={styles.reviewValue}>{bulkerLoadedWeight} KG</Text></View>}
                      {!!bulkerEmptyWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Bulker Empty Wt</Text><Text style={styles.reviewValue}>{bulkerEmptyWeight} KG</Text></View>}
                      {!!bulkerNetWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Bulker Net Wt</Text><Text style={[styles.reviewValue, { color: '#16a34a', fontWeight: '700' }]}>{bulkerNetWeight} KG</Text></View>}
                    </>
                  )}
                  {!!numberOfBags && (
                    <>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>No. of Bags</Text><Text style={styles.reviewValue}>{numberOfBags}</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Weight / Bag</Text><Text style={styles.reviewValue}>{weightPerBag} KG</Text></View>
                      {!!totalCementWeight && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Total Weight</Text><Text style={[styles.reviewValue, { color: '#16a34a', fontWeight: '700' }]}>{totalCementWeight} KG</Text></View>}
                      {!!bagCountPhotoName && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Bag Count Photo</Text><View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View></View>}
                    </>
                  )}
                  {!!timberCFT && (
                    <>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Length</Text><Text style={styles.reviewValue}>{timberLength} m</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Width</Text><Text style={styles.reviewValue}>{timberWidth} m</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Thickness</Text><Text style={styles.reviewValue}>{timberThickness} m</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Total CFT</Text><Text style={[styles.reviewValue, { color: '#2563eb', fontWeight: '700' }]}>{timberCFT} CFT</Text></View>
                      {!!timberPhotoName && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Timber Photo</Text><View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View></View>}
                    </>
                  )}
                  {!!hardwareItemCount && (
                    <>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Item Count</Text><Text style={styles.reviewValue}>{hardwareItemCount}</Text></View>
                      {!!hardwarePackagePhotoName && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Package Photo</Text><View style={styles.reviewBadge}><Ionicons name="checkmark-circle" size={14} color="#16a34a" /><Text style={styles.reviewBadgeText}>Uploaded</Text></View></View>}
                    </>
                  )}
                </Card>
              )}

              {/* ── Materials Received ── */}
              <Card>
                <Text style={styles.qualityTitle}>Materials Received</Text>
                {selectedItemsByPO.map((po) => (
                  <View key={po.poNumber} style={styles.poGroupCard}>
                    <Text style={styles.poGroupTitle}>{po.poNumber}</Text>
                    <Text style={styles.poGroupVendor}>{po.vendor}</Text>
                    {po.items.map((item) => (
                      <View key={item.id} style={styles.reviewItemRow}>
                        <Text style={styles.reviewItemName}>• {item.itemName}</Text>
                        <View style={styles.reviewItemMeta}>
                          <Text style={styles.reviewItemQty}>Recv: <Text style={{ color: '#16a34a', fontWeight: '700' }}>{item.receivingQty || '0'} {item.unit}</Text></Text>
                          {!!item.rejectedQty && Number(item.rejectedQty) > 0 && (
                            <Text style={styles.reviewItemQty}>Rej: <Text style={{ color: '#ef4444', fontWeight: '700' }}>{item.rejectedQty} {item.unit}</Text></Text>
                          )}
                          <Text style={styles.reviewItemQty}>QC: <Text style={{ color: item.qcRequired === 'Yes' ? '#f59e0b' : '#6b7280' }}>{item.qcRequired || 'N/A'}</Text></Text>
                          {item.qcRequired === 'Yes' && !!item.qcLocation && (
                            <Text style={styles.reviewItemQty}>Location: {item.qcLocation}</Text>
                          )}
                        </View>
                      </View>
                    ))}
                  </View>
                ))}
              </Card>

              {/* ── Quality Checklist ── */}
              <Card style={styles.reviewQualityCard}>
                <View style={styles.reviewQualityHeader}>
                  <Ionicons name="checkmark-circle" size={20} color="#16a34a" />
                  <Text style={styles.reviewQualityTitle}>Quality Check Completed</Text>
                </View>
                <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Dimensions/Size</Text><Text style={[styles.reviewValue, { color: qualityCheck.dimensionsCheck ? '#16a34a' : '#ef4444' }]}>{qualityCheck.dimensionsCheck ? '✓ Verified' : '✗ Not Verified'}</Text></View>
                <View style={styles.reviewRow}><Text style={styles.reviewLabel}>No Physical Damage</Text><Text style={[styles.reviewValue, { color: qualityCheck.damageCheck ? '#16a34a' : '#ef4444' }]}>{qualityCheck.damageCheck ? '✓ Verified' : '✗ Not Verified'}</Text></View>
                <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Brand Verified</Text><Text style={[styles.reviewValue, { color: qualityCheck.brandVerification ? '#16a34a' : '#ef4444' }]}>{qualityCheck.brandVerification ? '✓ Verified' : '✗ Not Verified'}</Text></View>
                <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Qty Matches PO</Text><Text style={[styles.reviewValue, { color: qualityCheck.quantityVerification ? '#16a34a' : '#ef4444' }]}>{qualityCheck.quantityVerification ? '✓ Verified' : '✗ Not Verified'}</Text></View>
                <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Photo Documentation</Text><Text style={[styles.reviewValue, { color: qualityCheck.photoDocumentation ? '#16a34a' : '#ef4444' }]}>{qualityCheck.photoDocumentation ? '✓ Complete' : '✗ Incomplete'}</Text></View>
                {qualityCheck.remarks ? (
                  <Text style={styles.reviewQualityRemark}>
                    Remarks: {qualityCheck.remarks}
                  </Text>
                ) : null}
              </Card>

              <Pressable
                style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
                onPress={handleGRNSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={styles.submitBtnText}>Submit GRN</Text>
                  </>
                )}
              </Pressable>
            </View>
          )}
        </KeyboardAwareScrollView>

        <Modal
          visible={showPhotoPicker}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowPhotoPicker(false)}
        >
          <TouchableOpacity
            style={styles.documentPickerOverlay}
            activeOpacity={1}
            onPress={() => setShowPhotoPicker(false)}
          >
            <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
              <View style={styles.documentPickerHeader}>
                <Text style={styles.documentPickerTitle}>Select Pickup Photo</Text>
                <TouchableOpacity
                  onPress={() => setShowPhotoPicker(false)}
                  style={styles.documentPickerCloseButton}
                >
                  <XIcon width={24} height={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              <Text style={styles.documentPickerSubtitle}>Take a Photo of the document</Text>

              <View style={styles.documentPickerButtons}>
                <TouchableOpacity
                  style={[styles.documentPickerButton, styles.cameraButton]}
                  onPress={() => handlePhotoCameraSelect(photopickerType)}
                >
                  <View style={styles.documentPickerButtonIcon}>
                    <CameraIcon width={24} height={24} color="#FFFFFF" />
                  </View>
                  <View style={styles.documentPickerButtonTextContainer}>
                    <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                    <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                  </View>
                </TouchableOpacity>
                {/* <TouchableOpacity
                    style={[styles.documentPickerButton, styles.fileButton]}
                    onPress={() => handlePhotoPdfSelect(photopickerType)}
                  >
                    <View style={styles.documentPickerButtonIcon}>
                      <UploadIcon width={24} height={24} color="#FFFFFF" />
                    </View>
                    <View style={styles.documentPickerButtonTextContainer}>
                      <Text style={styles.documentPickerButtonText}>Upload PDF</Text>
                      <Text style={styles.documentPickerButtonSubtext}>Select PDF document</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.documentPickerButton, styles.fileButton]}
                    onPress={() => handlePhotoGallerySelect(photopickerType)}
                  >
                    <View style={styles.documentPickerButtonIcon}>
                      <UploadIcon width={24} height={24} color="#FFFFFF" />
                    </View>
                    <View style={styles.documentPickerButtonTextContainer}>
                      <Text style={styles.documentPickerButtonText}>Select from Gallery</Text>
                      <Text style={styles.documentPickerButtonSubtext}>Choose existing photo</Text>
                    </View>
                  </TouchableOpacity> */}
              </View>
            </View>
          </TouchableOpacity>
        </Modal>
        <DatePickerModal
          visible={showDeliveryBillDatePicker}
          onClose={() => setShowDeliveryBillDatePicker(false)}
          onSelect={(date) => {
            const [year, month, day] = date.split("-");
            setDeliveryBillValidity(`${day}/${month}/${year}`);
            setShowDeliveryBillDatePicker(false);
          }}
          selectedDate={
            deliveryBillValidity
              ? (() => {
                try {
                  const [day, month, year] = deliveryBillValidity.split("/");
                  if (day && month && year) {
                    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                  }
                } catch (e) {
                }
                return undefined;
              })()
              : undefined
          }
          title="Select Bill/Challan Date"
          maximumDate={new Date()}
        />
        <DatePickerModal
          visible={showSteelChallanDatePicker}
          onClose={() => setShowSteelChallanDatePicker(false)}
          onSelect={(date) => {
            const [year, month, day] = date.split("-");
            setSteelChallanDate(`${day}/${month}/${year}`);
            setShowSteelChallanDatePicker(false);
          }}
          selectedDate={
            steelChallanDate
              ? (() => {
                try {
                  const [day, month, year] = steelChallanDate.split("/");
                  if (day && month && year) {
                    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                  }
                } catch (e) {
                }
                return undefined;
              })()
              : undefined
          }
          title="Select Challan Date"
          maximumDate={new Date()}
        />
        <DatePickerModal
          visible={showEwayBillValidityPicker}
          onClose={() => setShowEwayBillValidityPicker(false)}
          onSelect={(date) => {
            const [year, month, day] = date.split("-");
            setEwayBillValidity(`${day}/${month}/${year}`);
            setShowEwayBillValidityPicker(false);
          }}
          selectedDate={
            ewayBillValidity
              ? (() => {
                try {
                  const [day, month, year] = ewayBillValidity.split("/");
                  if (day && month && year) {
                    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                  }
                } catch (e) {
                }
                return undefined;
              })()
              : undefined
          }
          title="Select Pickup Date"
        // maximumDate={new Date()}
        />
        <DateTimePickerModal
          visible={showUnloadingStartPicker}
          onClose={() => setShowUnloadingStartPicker(false)}
          value={unloadingStartTime}
          onChange={setUnloadingStartTime}
          maximumDateTime={unloadingEndTime.trim() ? new Date(unloadingEndTime) : undefined}
        />
        <DateTimePickerModal
          visible={showUnloadingEndPicker}
          onClose={() => setShowUnloadingEndPicker(false)}
          value={unloadingEndTime}
          onChange={setUnloadingEndTime}
          minimumDateTime={
            unloadingStartTime.trim()
              ? new Date(unloadingStartTime)
              : undefined
          }
        />

        <DatePickerModal
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          onSelect={onSelectDateChange}
          selectedDate={onSelectedDate()}
          minimumDate={new Date()}
        />

        {showTimePicker && (
          <DateTimePicker
            value={new Date()}
            mode="time"
            display={
              Platform.OS === 'ios'
                ? 'spinner'
                : 'default'
            }
            onChange={onTimeChange}
          />
        )}

        {currentStep === "material-details" && currentItem && showReceivingLocationPicker && (
          <DropdownModal
            visible={showReceivingLocationPicker}
            onClose={() => setShowReceivingLocationPicker(false)}
            items={(selectByKey('select_receiving_location_list', [currentItem.projId]) || []).map((loc: ReceivingLocation) => ({
              id: loc.id,
              label: loc.locationId
            }))}
            onSelect={(item) => {
              if (item && typeof item === 'object' && 'id' in item) {
                setReceivingLocation(item.id);
                setReceivingLocationLabel(item.label);
              } else if (item && typeof item === 'string') {
                setReceivingLocation(item);
                const options: ReceivingLocation[] = selectByKey('select_receiving_location_list', [currentItem.projId]) || [];
                const foundLocation = options.find((loc) => loc.id === item);
                if (foundLocation) {
                  setReceivingLocationLabel(foundLocation.locationId);
                }
              }
              setShowReceivingLocationPicker(false);
            }}
            selectedValue={receivingLocation}
            title="Select Receiving Location"
          />
        )}
        {currentStep === "material-details" && currentItem && showBrandNamePicker && (
          <DropdownModal
            visible={showBrandNamePicker}
            onClose={() => setShowBrandNamePicker(false)}
            items={(selectByKey('select_grn_brand_name_list', [currentItem.poDetailId || currentItem.id]) || []).map((brand: BrandNameOption) => ({
              id: brand.id,
              label: brand.brandname
            }))}
            onSelect={(item) => {
              if (item && typeof item === 'object' && 'label' in item) {
                setBrandName(item.label);
              } else if (item && typeof item === 'string') {
                setBrandName(item);
              }
              setShowBrandNamePicker(false);
            }}
            selectedValue={brandName}
            title="Select Brand Name"
          />
        )}
        {currentStep === 'quality-check' && currentItem && showQCLocationPicker && (
          <DropdownModal
            visible={showQCLocationPicker}
            onClose={() => setShowQCLocationPicker(false)}
            items={(selectByKey('select_qc_location_list', [currentItem.projId]) || []).map((loc: ReceivingLocation) => ({
              id: loc.id,
              label: loc.locationId
            }))}
            onSelect={(item) => {
              if (item && typeof item === 'object' && 'id' in item) {
                updateItemQCLocation({ id: item.id, label: item.label });
              } else if (item && typeof item === 'string') {
                updateItemQCLocation({ id: item, label: item });
              }
              setShowQCLocationPicker(false);
            }}
            selectedValue={currentItem?.qcLocation || ''}
            title="Select QC Location"
          />
        )}
      </View>
      {/* Manual e-way bill created date & time (QR/print had no usable time) */}
      <DateTimePickerModal
        visible={showEwayGenDatePicker}
        onClose={() => setShowEwayGenDatePicker(false)}
        value=""
        onChange={(v: string) => {
          if (v) {
            const [d, t] = v.split('T');
            const [y, m, day] = (d ?? '').split('-');
            const formatted = `${day}-${m}-${y} ${t ?? ''}`.trim();
            setPartyDetails((prev: any) => (prev ? { ...prev, GENERATEDDATE: formatted } : prev));
          }
          setShowEwayGenDatePicker(false);
        }}
      />

      {/* HOLD GRN dialog — choose a reason, everything captured so far is saved locally */}
      <Modal visible={showHoldDialog} transparent animationType="fade" onRequestClose={() => setShowHoldDialog(false)}>
        <View style={{ flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)', padding: 24 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 12, padding: 20 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 6 }}>Hold this GRN?</Text>
            <Text style={{ color: '#6B7280', marginBottom: 14 }}>
              All details and photos captured so far will be saved on this device. You can resume anytime from Held GRNs.
            </Text>

            <Text style={{ fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 }}>Reason *</Text>
            <Pressable
              onPress={() => setShowHoldReasonDropdown(true)}
              style={{
                borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10,
                paddingHorizontal: 12, paddingVertical: 12, marginBottom: 16,
                flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
              }}
            >
              <Text style={{ color: holdReason ? '#111827' : '#9CA3AF', fontSize: 14 }}>
                {holdReason || 'Select a reason'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#6B7280" />
            </Pressable>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', backgroundColor: '#F3F4F6' }}
                onPress={() => setShowHoldDialog(false)}
              >
                <Text style={{ color: '#374151', fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{ flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center', backgroundColor: '#B45309', opacity: isHolding ? 0.6 : 1 }}
                onPress={() => void confirmHoldGRN()}
                disabled={isHolding}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>{isHolding ? 'Holding…' : 'Hold GRN'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <DropdownModal
        visible={showHoldReasonDropdown}
        onClose={() => setShowHoldReasonDropdown(false)}
        title="Reason for hold"
        items={HOLD_REASONS}
        onSelect={(item: any) => {
          setHoldReason(typeof item === 'string' ? item : item?.label ?? '');
          setShowHoldReasonDropdown(false);
        }}
        selectedValue={holdReason}
      />

      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            // Replace so hardware back does not return to this completed Create GRN flow
            router.replace('/(inventory)/(dashboard)/SiteInventory');
          }
          // On error, just close the modal and stay on the page
        }}
      />
      <DropdownModal
        visible={showEmployeePicker}
        onClose={() => setShowEmployeePicker(false)}
        items={employeeDropdown.map(emp => ({
          id: emp.EMPMASTID,
          label: emp.EMPID,
          value: emp.EMPMASTID
        }))}
        onSelect={(item) => {
          if (params.receiptMode === "COURIER") {
            onChangeCourierEmployee(item); setShowEmployeePicker(false);
          } else if (params.receiptMode === "WALKIN") {
            onChangeWalkingEmployee(item); setShowEmployeePicker(false);
          } else {
            onChangeEmployee(item); setShowEmployeePicker(false);
          }
        }}
        selectedValue={params.receiptMode === "COURIER" ? selectedCourierEmployeeId : params.receiptMode === "WALKIN" ? selectedWalkingEmployeeId : selectedEmployeeId}
        title="Select Employee"
      />
    </>
  );
}



function StepCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <SectionTitle title={title} sub={sub} />
      <Card>{children}</Card>
    </View>
  );
}

function SectionTitle({ title, sub }: { title: string; sub: string }) {
  return <View><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.sectionSub}>{sub}</Text></View>;
}
function Card({ children, style }: { children: React.ReactNode; style?: object }) { return <View style={[styles.card, style]}>{children}</View>; }
function Input({
  label,
  value,
  onChange,
  multiline,
  maxLength,
  placeholder,
  keyboardType,
  containerStyle,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  maxLength?: number;
  placeholder?: string;
  keyboardType?: "default" | "numeric" | "decimal-pad";
  containerStyle?: object;
}) {
  return (
    <View style={[styles.inputWrap, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        maxLength={maxLength}
        placeholder={placeholder}
        keyboardType={keyboardType}
        style={[styles.input, multiline && styles.inputMulti]}
        multiline={multiline}
      />
    </View>
  );
}
function PhotoButton({ done, title, onPress }: { done: boolean; title: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.photoBtn, done && styles.photoBtnDone]}><Ionicons name="camera" size={16} color="#fff" /><Text style={styles.photoBtnTxt}>{title}</Text></Pressable>;
}
function Primary({ title, onPress, green, disabled, style }: { title: string; onPress: () => void; green?: boolean; disabled?: boolean; style?: ViewStyle }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.primary, green && { backgroundColor: "#16a34a" }, disabled && styles.primaryDisabled, style]}>
      <Text style={styles.primaryTxt}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color="#fff" />
    </Pressable>
  );
}
function CheckRow({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return <Pressable onPress={onToggle} style={styles.checkRow}><Ionicons name={checked ? "checkbox" : "square-outline"} size={20} color="#003366" /><Text style={styles.checkLabel}>{label}</Text></Pressable>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f8fafc" },
  platePreview: { width: "100%", height: 140, borderRadius: 10, resizeMode: "cover" },
  header: { backgroundColor: "#003366", paddingHorizontal: 16, paddingVertical: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  iconBtn: { padding: 4 },
  headerTxt: { flex: 1 },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "700" },
  headerSub: { color: "rgba(255,255,255,0.8)", fontSize: 12 },
  progressBg: { width: "100%", height: 8, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.2)" },
  progressFill: { height: 8, borderRadius: 999, backgroundColor: "#fff" },
  content: { padding: 16, paddingBottom: 150 },
  block: { gap: 8, marginBottom: 8 },
  sectionTitle: { color: "#1f2937", fontSize: 18, fontWeight: "600", marginTop: 12 },
  sectionSub: { color: "#6b7280", fontSize: 13, marginTop: 10 },
  subsectionTitle: { color: "#374151", fontSize: 14, fontWeight: "600", marginBottom: 8 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 12 },
  unloadingInfoCard: { backgroundColor: "#eff6ff" },
  unloadingInfoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  unloadingInfoTitle: { color: "#1f2937", fontSize: 14, fontWeight: "700" },
  unloadingInfoSub: { color: "#6b7280", fontSize: 12, marginTop: 2 },
  durationCard: { backgroundColor: "#f0fdf4", borderWidth: 2, borderColor: "#22c55e" },
  durationRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  durationLabel: { color: "#374151", fontSize: 13 },
  durationValue: { color: "#15803d", fontSize: 13, fontWeight: "700" },
  docHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  docTitle: { color: "#1f2937", fontSize: 14, fontWeight: "700" },
  modeRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#e5e7eb", flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  inputWrap: { marginBottom: 10 },
  datewrap: { marginBottom: 10 },
  inputRow: { flexDirection: 'row', gap: 4 },
  flex1: { flex: 1 },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
  },
  dateFieldValue: { fontSize: 14, color: "#111827" },
  dateFieldPlaceholder: { color: "#9ca3af" },

  label: { color: "#374151", fontSize: 13, fontWeight: "600", marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10, height: 42, backgroundColor: "#fff",
    paddingHorizontal: 10
  },
  inputReadonly: { backgroundColor: "#f3f4f6", color: "#6b7280" },
  qcMaterialRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: "#f3f4f6",
  },
  qcMaterialName: { flex: 1, fontSize: 14, fontWeight: "600", color: "#111827" },
  qcMaterialQty: { fontSize: 12, color: "#6b7280" },
  remarksinput: {
    borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10, height: 70, backgroundColor: "#fff",
    paddingHorizontal: 10
  },
  inputMulti: { height: 84, textAlignVertical: "top", paddingTop: 10 },
  primary: { height: 48, borderRadius: 10, backgroundColor: "#003366", alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 4, marginTop: 4 },
  primaryDisabled: { opacity: 0.5 },
  primaryTxt: { color: "#fff", fontWeight: "600", fontSize: 15 },
  captureBox: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#d1d5db",
    borderRadius: 10,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  captureText: { color: "#4b5563", fontSize: 13, marginTop: 6 },
  photoBtn: { height: 42, borderRadius: 10, backgroundColor: "#4b5563", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 6 },
  photoBtnDone: { backgroundColor: "#16a34a" },
  photoBtnTxt: { color: "#fff", fontSize: 13, fontWeight: "600" },
  itemCard: { backgroundColor: "#fff", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "#d1d5db", marginBottom: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  itemName: { color: "#111827", fontWeight: "600", fontSize: 14 },
  itemSub: { color: "#6b7280", fontSize: 12, marginTop: 2 },
  calcText: { color: "#166534", fontSize: 14, fontWeight: "700", marginTop: 2 },
  loadedWeightCard: { backgroundColor: "#eff6ff", borderWidth: 2, borderColor: "#93c5fd" },
  loadedWeightRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  loadedWeightLabel: { color: "#374151", fontSize: 13 },
  loadedWeightValue: { color: "#003366", fontSize: 22, fontWeight: "700" },
  weighbridgeUploadCard: { borderWidth: 2, borderColor: "#93c5fd", backgroundColor: "#dbeafe" },
  weighbridgeUploadInner: { alignItems: "center", paddingVertical: 8 },
  weighbridgeUploadTitle: { color: "#334155", fontSize: 14, fontWeight: "600", marginTop: 8, marginBottom: 4 },
  weighbridgeUploadSub: { color: "#4b5563", fontSize: 12, textAlign: "center" },
  emptyNetCard: { backgroundColor: "#f0fdf4", borderWidth: 2, borderColor: "#22c55e" },
  emptyNetInner: { alignItems: "center" },
  emptyNetLabel: { color: "#374151", fontSize: 13, marginBottom: 4 },
  emptyNetValue: { color: "#15803d", fontSize: 30, fontWeight: "700" },
  emptyNetSub: { color: "#6b7280", fontSize: 12, marginTop: 6 },
  captureBillBox: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#d1d5db",
    borderRadius: 12,
    paddingVertical: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  bulkCalcCard: { backgroundColor: "#eff6ff" },
  currentItemCard: {
    padding: 8,
    backgroundColor: "#EFF6FF",
    borderWidth: 2,
    borderColor: "#004080",
    borderRadius: 8,
  },
  currentItemHeader: { flexDirection: "row", gap: 12, marginBottom: 12 },
  currentItemInfo: { flex: 1 },
  currentItemName: { fontSize: 16, fontWeight: "600", color: "#004080", marginBottom: 4 },
  currentItemVendor: { fontSize: 12, color: "#6B7280" },
  currentItemMeta: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  poBadge: {
    backgroundColor: "#004080",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
  },
  poBadgeText: { fontSize: 12, fontWeight: "600", color: "#FFFFFF" },
  currentItemBalance: { fontSize: 12, fontWeight: "600", color: "#F97316" },
  bulkCalcTitle: { color: "#1f2937", fontSize: 14, fontWeight: "700", marginBottom: 10 },
  bulkGridRow: { flexDirection: "row", gap: 8 },
  bulkGridItem: { flex: 1 },
  bulkVolumeCard: { backgroundColor: "#f0fdf4", borderWidth: 2, borderColor: "#22c55e", marginTop: 6 },
  bulkVolumeRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  bulkVolumeLabel: { color: "#374151", fontSize: 13 },
  bulkVolumeValue: { color: "#15803d", fontSize: 22, fontWeight: "700" },
  steelSectionTitle: { color: "#1f2937", fontSize: 14, fontWeight: "700", marginBottom: 10 },
  steelNetCard: { backgroundColor: "#eff6ff", borderWidth: 2, borderColor: "#003366", marginTop: 6 },
  steelNetRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  steelNetLabel: { color: "#374151", fontSize: 13 },
  steelNetValue: { color: "#003366", fontSize: 22, fontWeight: "700" },
  qualityTitle: { color: "#1f2937", fontSize: 14, fontWeight: "700", marginBottom: 10 },
  measurePhotoBtn: { height: 42, borderRadius: 10, backgroundColor: "#4b5563", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  measurePhotoBtnDone: { backgroundColor: "#16a34a" },
  checkRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  checkLabel: { color: "#374151", fontSize: 14 },
  reviewTitle: { color: "#111827", fontSize: 15, fontWeight: "700", marginTop: 8 },
  reviewModeCard: { backgroundColor: "#003366" },
  reviewModeRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  reviewModeTextWrap: { flex: 1 },
  reviewModeTitle: { color: "#fff", fontSize: 15, fontWeight: "700" },
  reviewModeSub: { color: "rgba(255,255,255,0.8)", fontSize: 12, marginTop: 2 },
  poGroupCard: { borderLeftWidth: 4, borderLeftColor: "#003366", paddingLeft: 10, marginBottom: 10 },
  poGroupTitle: { color: "#1f2937", fontSize: 13, fontWeight: "700" },
  poGroupVendor: { color: "#6b7280", fontSize: 12, marginBottom: 4 },
  poGroupItem: { color: "#374151", fontSize: 13, marginBottom: 2 },
  materialMetaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  materialMetaText: { color: "#4b5563", fontSize: 12 },
  reviewQualityCard: { backgroundColor: "#f0fdf4", borderWidth: 2, borderColor: "#22c55e" },
  reviewQualityHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  reviewQualityTitle: { color: "#166534", fontSize: 14, fontWeight: "700" },
  reviewQualityRemark: { color: "#374151", fontSize: 13, marginTop: 8 },
  submitBtn: {
    height: 48,
    borderRadius: 10,
    backgroundColor: "#16a34a",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  submitBtnText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  documentPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  documentPickerContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  documentPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  documentPickerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  documentPickerCloseButton: {
    padding: 4,
  },
  documentPickerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
  },
  documentPickerButtons: {
    gap: 12,
  },
  documentPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 16,
  },
  cameraButton: {
    backgroundColor: '#004080',
  },
  fileButton: {
    backgroundColor: '#004080',
  },
  documentPickerButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  documentPickerButtonTextContainer: {
    flex: 1,
  },
  documentPickerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  documentPickerButtonSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  attachmentName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1F2937',
    flex: 1,
    paddingLeft: 10,

  },
  timePickerInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inputText: { fontSize: 14, color: '#1F2937', textAlign: 'left' },
  inputPlaceholder: { fontSize: 14, color: '#9CA3AF', textAlign: 'left' },
  clearButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
    backgroundColor: '#004080',
    borderRadius: 8,
  },
  scanButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  formCard: { padding: 8, backgroundColor: '#FFFFFF', borderRadius: 8, marginBottom: 8, gap: 8 },
  btnGreen: { backgroundColor: '#16a34a' },
  btnGray: { backgroundColor: '#4b5563' },
  btnGhost: { backgroundColor: 'transparent' },
  btnPrimary: { backgroundColor: '#003366', marginTop: 10 },
  btn: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },

  btnDisabled: { opacity: 0.5 },
  btnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 15, flexDirection: 'row', alignItems: 'center', gap: 8 },
  submitBtnDisabled: { opacity: 0.7, backgroundColor: "#9ca3af" },
  formTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  formGroup: { marginBottom: 0 },
  required: { color: '#DC2626' },
  requiredAsterisk: { color: '#DC2626' },
  qcLocationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  qcLocationButtonText: {
    fontSize: 16,
    color: '#1F2937',
    flex: 1,
  },
  qcLocationButtonTextPlaceholder: {
    color: '#9CA3AF',
  },
  keyboardcontainer: { paddingBottom: 12 },
  keyboardcontentContainer: { flex: 1 },
  stepContainer: { gap: 12 },
  vendorText: { fontSize: 12, color: '#6B7280', marginBottom: 4 },
  balanceInfo: { fontSize: 12, color: '#374151' },
  qcButtonsRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  qcButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  qcButtonActive: { backgroundColor: '#004080', borderColor: '#004080' },
  qcButtonText: { color: '#1F2937', fontWeight: '600' },
  qcButtonTextActive: { color: '#FFFFFF' },
  progressDots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginVertical: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { backgroundColor: '#004080' },
  dotComplete: { backgroundColor: '#16A34A' },
  dotInactive: { backgroundColor: '#CBD5E1' },
  quantityRow: { flexDirection: 'row', gap: 8 },
  inputFlex: { flex: 1 },
  unitBadge: { padding: 8, backgroundColor: '#F3F4F6', borderRadius: 8 },
  unitText: { fontSize: 14, color: '#1F2937' },
  // ── Review page styles ──
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  reviewLabel: {
    fontSize: 13,
    color: '#6B7280',
    flex: 1,
    marginRight: 8,
  },
  reviewValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },
  reviewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDF4',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  reviewBadgeText: {
    fontSize: 12,
    color: '#16a34a',
    fontWeight: '600',
    maxWidth: 160,
  },
  reviewItemRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  reviewItemName: {
    fontSize: 13,
    color: '#1F2937',
    fontWeight: '600',
    marginBottom: 4,
  },
  reviewItemMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingLeft: 10,
  },
  reviewItemQty: {
    fontSize: 12,
    color: '#6B7280',
  },
  field: {
    gap: 8,
    marginTop: 12,
  },
  datePickerButton: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
  },

  dateText: {
    fontSize: 14,
    color: "#111827",
  },
  sectionCard: {
    marginTop: 16,
  },
  btnAmber: { backgroundColor: '#FFC107' },
  btnAmberText: { color: '#003366' },
  btnGreenText: { color: '#fff' },
  fullBtn: {
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  fullBtnText: { fontSize: 16, fontWeight: '600' },
  btnInnerRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  btnPrimaryText: { color: '#fff' },
  stepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  stepTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
  },

  stepBadge: {
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },

  stepBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  infoBox: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 14,
    padding: 16,
    marginTop: 18,
  },

  infoTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1D4ED8",
    marginBottom: 6,
  },

  infoText: {
    fontSize: 13,
    lineHeight: 20,

    color: "#1E40AF",
  },

  filterButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },

  filterButtonText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
    fontWeight: '500',
  },
  filterClearButton: {
    padding: 2,
    marginLeft: 8,
  },






  qrContainer: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "#3B82F6",
    borderRadius: 14,
    paddingVertical: 30,
    backgroundColor: "#F8FAFF",
  },

  scanTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: "700",
    color: "#2563EB",
  },

  scanSubTitle: {
    marginTop: 4,
    fontSize: 13,
    color: "#6B7280",
  },

  rescanButton: {
    marginTop: 15,
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  rescanText: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 8,
  },

  errorCard: {
    marginTop: 15,
    backgroundColor: "#FEF2F2",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "flex-start",
  },

  errorText: {
    flex: 1,
    marginLeft: 10,
    color: "#991B1B",
    fontSize: 14,
    lineHeight: 22,
  },
  partyCard: {
    marginTop: 16,
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },

  partyHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  partyTitle: {
    marginLeft: 8,
    fontSize: 17,
    fontWeight: "700",
    color: "#166534",
  },

  partyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },

  partyLabel: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "600",
  },

  partyValue: {
    flex: 1,
    textAlign: "right",
    marginLeft: 20,
    fontSize: 15,
    color: "#111827",
    fontWeight: "700",
  },

  divider: {
    height: 1,
    backgroundColor: "#DCFCE7",
  },
});
