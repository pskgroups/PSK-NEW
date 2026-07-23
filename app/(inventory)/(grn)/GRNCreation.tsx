import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  CheckCircle2Icon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  FileTextIcon,
  MailIcon,
  PackageIcon,
  RefreshCwIcon,
  SearchIcon,
  TruckIcon,
  UploadIcon,
  UserIcon,
  XIcon
} from '@/components/svg';
import dayjs from "dayjs";

import { Accordion, AccordionItem } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import * as DocumentPicker from 'expo-document-picker';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { useUserContext } from '@/context/UserContext';
import { docuploadAPI, grnCreationAPI, vahanAPI, vahanConsumptionTrackAPI } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import * as ImagePicker from 'expo-image-picker';
// import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Platform } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';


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
  projId: string;
  branchId: string;
  partyId: string;
}

interface SelectedMaterialItem extends MaterialItemWithPO {
  receivingQty?: string;
  rejectedQty?: string;
  qualityStatus?: 'approved' | 'rejected';
  qualityRemarks?: string;
  qcRequired?: 'Yes' | 'No';
  qcLocation?: string;
  qcLocationId?: string;
}

interface VehicleInfo {
  registrationNumber: string;
  ownerName: string;
  vehicleClass: string;
  fuelType: string;
  makerModel: string;
  registrationDate: string;
  vehicleCategory: string;
  permanentAddress: string;
  status: 'verified' | 'not-found' | 'pending';
}

interface DocumentStatus {
  ewayBill: { uploaded: boolean; number: string; validity: string };
  deliveryBill: { uploaded: boolean; number: string };
  weighbridgeSlip: { uploaded: boolean };
}

interface ReceivingLocation {
  id: string;
  locationId: string;
}

interface QCLocation {
  id: string;
  locationId: string;
}

export default function GRNCreation() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();
  const { toasts, showToast, removeToast } = useToast();
  const [currentStep, setCurrentStep] = useState<GRNStep>('receipt-mode-selection');
  // const [currentStep, setCurrentStep] = useState<GRNStep>('documents-check');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPOFilter, setSelectedPOFilter] = useState<string>('all');
  const [groupingMode, setGroupingMode] = useState<'by-po' | 'by-item'>('by-item');
  const [receiptMode, setReceiptMode] = useState<string>(''); // Stores selected receipt mode type

  // Project selection
  const [projects, setProjects] = useState<Array<{ id: string; projectName: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const prevProjectIdRef = useRef<string>('');
  const prevVendorIdRef = useRef<string>('');

  // Vendor filter (item-selection step)
  const [vendors, setVendors] = useState<Array<{ partymastid: string; partyid: string; }>>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>('');
  const [showVendorPicker, setShowVendorPicker] = useState(false);

  // Item selection data - load only when step 6 is reached
  const [allAvailableItems, setAllAvailableItems] = useState<MaterialItemWithPO[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [limit] = useState(10);
  const [offset, setOffset] = useState(0);
  const [hasMoreItems, setHasMoreItems] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Selected items from multiple POs
  const [selectedItems, setSelectedItems] = useState<SelectedMaterialItem[]>([]);
  const [currentItemIndex, setCurrentItemIndex] = useState(0);
  const [selectedLocationId, setSelectedLocationId] = useState(null);
  // Distinct values extracted from selectedItems (set when navigating to material details)
  const [distinctProjId, setDistinctProjId] = useState<string>('');
  const [distinctBranchId, setDistinctBranchId] = useState<string>('');
  const [distinctPoId, setDistinctPoId] = useState<string>('');
  const [distinctPartyId, setDistinctPartyId] = useState<string>('');
  const [distinctPartyName, setDistinctPartyName] = useState<string>('');
  const [distinctPoNumber, setDistinctPoNumber] = useState<string>('');

  // Vehicle verification
  // console.log("selectedLocationId:", selectedLocationId);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [vahanVerified, setVahanVerified] = useState(false);
  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Weighbridge
  const [loadedWeight, setLoadedWeight] = useState('');
  const [emptyWeight, setEmptyWeight] = useState('');
  const [tareWeight, setTareWeight] = useState('');
  const [netWeight, setNetWeight] = useState('');
  const [weighbridgeBillUri, setWeighbridgeBillUri] = useState<string | null>(null);
  const [weighbridgeBillName, setWeighbridgeBillName] = useState<string>('');
  const [showWeighbridgePicker, setShowWeighbridgePicker] = useState(false);
  const [emptyWeighbridgeBillUri, setEmptyWeighbridgeBillUri] = useState<string | null>(null);
  const [emptyWeighbridgeBillName, setEmptyWeighbridgeBillName] = useState<string>('');
  const [showEmptyWeighbridgePicker, setShowEmptyWeighbridgePicker] = useState(false);

  // Documents
  const [ewayBillNumber, setEwayBillNumber] = useState('');
  const [ewayBillValidity, setEwayBillValidity] = useState('');
  const [showEwayBillDatePicker, setShowEwayBillDatePicker] = useState(false);
  const [ewayBillDocUri, setEwayBillDocUri] = useState<string | null>(null);
  const [ewayBillDocName, setEwayBillDocName] = useState<string>('');
  const [showEwayBillDocPicker, setShowEwayBillDocPicker] = useState(false);
  const [deliveryBillNumber, setDeliveryBillNumber] = useState('');
  const [dcNumber, setDcNumber] = useState('');
  const [showSupplierDCDatePicker, setShowSupplierDCDatePicker] = useState(false);
  const [supplierDCUri, setSupplierDCUri] = useState<string | null>(null);
  const [supplierDCName, setSupplierDCName] = useState<string>('');
  const [showSupplierDCDocPicker, setShowSupplierDCDocPicker] = useState(false);
  console.log(supplierDCUri, "@@@@@@@@@@@@@@@@@")
  const [documentsUploaded, setDocumentsUploaded] = useState<DocumentStatus>({
    ewayBill: { uploaded: false, number: '', validity: '' },
    deliveryBill: { uploaded: false, number: '' },
    weighbridgeSlip: { uploaded: false }
  });






  const now = new Date();
  // const created_on = now.toISOString().replace('T', ' ').replace('Z', '');
  const created_on_iso = now
    .toISOString()
    .slice(0, 19)
    .replace('T', ' ');

  const ist = now.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: false,
  });

  // console.log(ist);

  const [datePart] = created_on_iso.split(' ');
  const timePart = ist.split(', ')[1] || '';

  const [year, month, day] = datePart.split('-');

  const created_on = `${day}/${month}/${year} ${timePart}`;

  const docdate = `${day}/${month}/${year}`;

  // Hardware back: go to previous step (or exit on first step)
  useEffect(() => {
    const backAction = () => {
      handleBack();
      return true; // consume event so default back doesn't run
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [currentStep, currentItemIndex, selectedItems.length]);

  // useEffect(() => {
  //   const getCurrentLocation = async () => {
  //     try {
  //       // Check if location permissions are granted
  //       const { status } = await Location.getForegroundPermissionsAsync();

  //       if (status !== 'granted') {
  //         // Request location permission
  //         const { status: requestStatus } = await Location.requestForegroundPermissionsAsync();
  //         if (requestStatus !== 'granted') {
  //           console.warn('Location permission denied');
  //           return;
  //         }
  //       }

  //       // Get current location
  //       const location = await Location.getCurrentPositionAsync({
  //         accuracy: Location.Accuracy.Balanced,
  //       });

  //       setLatitude(location.coords.latitude);
  //       setLongitude(location.coords.longitude);
  //     } catch (error) {
  //       console.error('Error getting location:', error);
  //       // Location will be fetched when needed in handleFollowupUpdate/handleTaskComplete
  //     }
  //   };

  //   getCurrentLocation();
  // }, []);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  // Load projects only when item-selection step is reached (lazy loading)
  useEffect(() => {
    // Only load projects when we're on the item-selection step
    if (currentStep === 'item-selection' && user?.mailid && user?.rolename && projects.length === 0) {
      try {
        const projectList = selectByKey('select_create_grn_po_projid_filter', [
          user.mailid,
          user.rolename,
          user.rolename,
          user.mailid
        ]) as Array<{ id: string; projectName: string }>;
        setProjects(projectList || []);
        // Don't auto-select project - let user select manually
      } catch (error) {
        console.error('Error loading projects:', error);
        setProjects([]);
      }
    }
  }, [currentStep, user?.mailid, user?.rolename, projects.length]);

  // Load vendors when on item-selection step (for vendor filter)
  useEffect(() => {
    if (currentStep !== 'item-selection') return;
    try {
      const vendorList = selectByKey('select_grn_vendor_list', []) as Array<{ partymastid: string; partyid: string; }>;
      setVendors(vendorList || []);
    } catch (error) {
      console.error('Error loading vendors:', error);
      setVendors([]);
    }
  }, [currentStep]);

  // Load items only when step 6 (item-selection) is reached and both project and vendor are selected
  useEffect(() => {
    // Only execute if we're on the item-selection step
    if (currentStep !== 'item-selection') {
      // Reset loading state when leaving the step
      setIsLoadingItems(false);
      return;
    }

    // Only load items if we have all required conditions (project + vendor)
    if (user?.mailid && user?.rolename && selectedProjectId && selectedVendorId) {
      if (allAvailableItems.length === 0 && !isLoadingItems) {
        // Set loading state immediately to prevent showing empty state
        setIsLoadingItems(true);
        loadItems(0, true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, user?.mailid, user?.rolename, selectedProjectId, selectedVendorId]);

  // Clear selected items and data when project changes or is cleared
  useEffect(() => {
    // Only clear if project actually changed (not on initial load)
    // Also clear when project is cleared (selectedProjectId becomes empty)
    if (prevProjectIdRef.current !== selectedProjectId) {
      // Show loading indicator when clearing project
      if (!selectedProjectId) {
        setIsLoadingItems(true);
      }
      setSelectedItems([]);
      setCurrentItemIndex(0);
      // Clear all available items when project changes or is cleared
      setAllAvailableItems([]);
      setOffset(0);
      setHasMoreItems(true);
      // Clear loading state after a brief moment to show the empty state
      if (!selectedProjectId) {
        setTimeout(() => {
          setIsLoadingItems(false);
        }, 300);
      } else {
        setIsLoadingItems(false);
      }
      // Also clear distinct values
      setDistinctProjId('');
      setDistinctBranchId('');
      setDistinctPoId('');
      setDistinctPartyId('');
      setDistinctPartyName('');
      setDistinctPoNumber('');
    }
    // Update ref to current project ID
    prevProjectIdRef.current = selectedProjectId;
  }, [selectedProjectId]);

  // Clear items when vendor changes (so data loads fresh after new vendor is selected)
  useEffect(() => {
    if (currentStep !== 'item-selection') return;
    if (prevVendorIdRef.current !== selectedVendorId) {
      setAllAvailableItems([]);
      setOffset(0);
      setHasMoreItems(true);
      if (!selectedVendorId) {
        setSelectedItems([]);
        setCurrentItemIndex(0);
      }
      prevVendorIdRef.current = selectedVendorId;
    }
  }, [currentStep, selectedVendorId]);

  // Reload items when search query, PO filter, project or vendor changes (only on item-selection step)
  useEffect(() => {
    // Only reload if we're on the item-selection step
    if (currentStep !== 'item-selection') {
      return;
    }

    // Only reload if we have all required conditions
    if (user?.mailid && user?.rolename && selectedProjectId && selectedVendorId) {
      // Set loading state immediately to prevent showing empty state
      setIsLoadingItems(true);
      loadItems(0, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, searchQuery, selectedPOFilter, selectedProjectId, selectedVendorId]);

  // Function to load items with search support
  const loadItems = (currentOffset: number, reset: boolean = false) => {
    // Only allow loading if we're on the item-selection step
    if (currentStep !== 'item-selection') {
      if (reset) setIsLoadingItems(false);
      return;
    }

    // Prevent duplicate pagination loads, but allow reset loads (loading state managed in useEffect)
    if (!reset && isLoadingMore) return;
    if (!user?.mailid || !user?.rolename || !selectedProjectId || !selectedVendorId) {
      if (reset) setIsLoadingItems(false);
      return;
    }

    if (reset) {
      // Loading state is already set in useEffect, just reset pagination
      setOffset(0);
      setHasMoreItems(true);
    } else {
      setIsLoadingMore(true);
    }

    const searchPattern = searchQuery.trim() ? `%${searchQuery.trim()}%` : '%%';
    const poFilter = selectedPOFilter || 'all';

    setTimeout(() => {
      try {
        // Always use filter query when PO filter is active or search is active
        const useFilterQuery = searchQuery.trim() || poFilter !== 'all';
        const queryKey = useFilterQuery
          ? 'select_create_grn_po_details_for_filter'
          : 'select_create_grn_po_details';

        let items: MaterialItemWithPO[];

        if (useFilterQuery) {
          // Use filter query with LIKE conditions and PO filter
          const params = [
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for first UNION
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for second UNION
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for third UNION
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for fourth UNION
            searchPattern, searchPattern, searchPattern,
            limit, currentOffset
          ];
          console.log("params ", params);

          // console.log('🔍 [GRN] Filter Query Debug:', {
          //   queryKey,
          //   params,
          //   paramCount: params.length,
          //   selectedProjectId,
          //   selectedVendorId,
          //   searchPattern,
          //   limit,
          //   currentOffset,
          //   userMailid: user.mailid,
          //   userRole: user.rolename
          // });
          items = selectByKey(queryKey, params) as MaterialItemWithPO[];
          // console.log('📦 [GRN] Filter Query Results:', {
          //   itemsCount: items?.length || 0,
          //   items: items?.slice(0, 3) // Log first 3 items for debugging
          // });
        } else {
          // Use regular query without search or PO filter
          const params = [
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for first UNION
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for second UNION
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for third UNION
            user.mailid, user.rolename, user.rolename, user.mailid,
            selectedProjectId, selectedVendorId, // Project ID for fourth UNION
            limit, currentOffset
          ];
          // console.log('🔍 [GRN] Regular Query Debug:', {
          //   queryKey,
          //   params,
          //   paramCount: params.length,
          //   selectedProjectId,
          //   limit,
          //   currentOffset,
          //   userMailid: user.mailid,
          //   userRole: user.rolename
          // });
          items = selectByKey(queryKey, params) as MaterialItemWithPO[];
          // console.log('📦 [GRN] Regular Query Results:', {
          //   itemsCount: items?.length || 0,
          //   items: items?.slice(0, 3) // Log first 3 items for debugging
          // });
        }


        console.log("item ", items);
        console.log("queryKey ", queryKey);



        if (reset) {
          setAllAvailableItems(items || []);
          setHasMoreItems((items || []).length === limit);
          setOffset(limit);
        } else {
          setAllAvailableItems(prev => [...prev, ...(items || [])]);
          setHasMoreItems((items || []).length === limit);
          setOffset(prev => prev + limit);
        }
      } catch (error) {
        console.error('Error loading items:', error);
        if (reset) {
          setAllAvailableItems([]);
        }
        setHasMoreItems(false);
      } finally {
        if (reset) {
          setIsLoadingItems(false);
        } else {
          setIsLoadingMore(false);
        }
      }
    }, 0);
  };

  // Load more items when scrolling
  const loadMoreItems = () => {
    if (!hasMoreItems || isLoadingMore || isLoadingItems || !user?.mailid || !user?.rolename) {
      return;
    }

    loadItems(offset, false);
  };

  // Unloading
  const [unloadingStartTime, setUnloadingStartTime] = useState('');
  const [unloadingEndTime, setUnloadingEndTime] = useState('');
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [showQCLocationPicker, setShowQCLocationPicker] = useState(false);
  const [showReceivingLocationPicker, setShowReceivingLocationPicker] = useState(false);
  const [receivingLocation, setReceivingLocation] = useState<string>(''); // Stores id for API
  const [receivingLocationLabel, setReceivingLocationLabel] = useState<string>(''); // Stores label for display
  const [unloadingPhotosUri, setUnloadingPhotosUri] = useState<string | null>(null);
  const [unloadingPhotosName, setUnloadingPhotosName] = useState<string>('');
  const [showUnloadingPhotosPicker, setShowUnloadingPhotosPicker] = useState(false);

  // Result modal state
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Mock data - All available items from all POs (flattened for selection)

  // Get unique POs for filter
  const uniquePOs = Array.from(new Set(allAvailableItems.map(item => item.poNumber)))
    .map(poNumber => {
      const item = allAvailableItems.find(i => i.poNumber === poNumber)!;
      return { poNumber, vendor: item.vendor || '', poId: item.poId };
    });

  // Helper function to check if material exists in multiple POs
  const getDuplicatePOsForMaterial = (materialName: string) => {
    return allAvailableItems
      .filter(item => item.materialName === materialName && item.balanceQty > 0)
      .map(item => item.poNumber);
  };

  // Filter items - PO filter and search in SQL; vendor filter and balanceQty here
  const filteredItems = allAvailableItems.filter(item => {
    if (item.balanceQty <= 0) return false;
    if (selectedVendorId && item.partyId !== selectedVendorId) return false;
    return true;
  });

  // Group filtered items by PO for grouped view
  const groupedByPO = uniquePOs.map(po => ({
    ...po,
    items: filteredItems.filter(item => item.poNumber === po.poNumber)
  })).filter(po => po.items.length > 0);

  const toggleItemSelection = (item: MaterialItemWithPO) => {
    const isSelected = selectedItems.some((si: SelectedMaterialItem) => si.id === item.id);
    if (isSelected) {
      setSelectedItems(selectedItems.filter((si: SelectedMaterialItem) => si.id !== item.id));
    } else {
      setSelectedItems([...selectedItems, { ...item, receivingQty: undefined, rejectedQty: undefined }]);
    }
  };

  const handleItemSelectionNext = () => {
    if (selectedItems.length === 0) {
      showToast('Please select at least one material item', 'error');
      return;
    }

    // Extract distinct values from selectedItems
    const distinctProjIds = [...new Set(selectedItems.map(item => item.projId))];
    const distinctBranchIds = [...new Set(selectedItems.map(item => item.branchId))];
    const distinctPoIds = [...new Set(selectedItems.map(item => item.poId))];
    const distinctPartyIds = [...new Set(selectedItems.map(item => item.partyId))];
    const distinctPartyNames = [...new Set(selectedItems.map(item => item.vendor))];
    const distinctPoNumbers = [...new Set(selectedItems.map(item => item.poNumber))];

    // Validation: Only allow items from the same project
    if (distinctProjIds.length > 1) {
      showToast('Select same project\'s PO\'s only allowed', 'error');
      return;
    }

    // Set the distinct values (using first value if multiple exist, or empty string if none)
    // Note: If multiple distinct values exist, you may want to handle differently based on business logic
    const finalProjId = distinctProjIds[0] || '';
    const finalBranchId = distinctBranchIds[0] || '';
    const finalPartyName = distinctPartyNames[0] || '';
    const finalPoNumber = distinctPoIds.length > 1 ? 'MULTIPLE' : (distinctPoNumbers[0] || '');

    // Special logic for PoId: If multiple unique POs exist, use hardcoded '4', otherwise use the single unique PO
    const finalPoId = distinctPoIds.length > 1 ? '4' : (distinctPoIds[0] || '');

    const finalPartyId = distinctPartyIds[0] || '';

    setDistinctProjId(finalProjId);
    setDistinctBranchId(finalBranchId);
    setDistinctPoId(finalPoId);
    setDistinctPartyId(finalPartyId);
    setDistinctPartyName(finalPartyName);
    setDistinctPoNumber(finalPoNumber);

    // Console log the distinct values
    // console.log('=== Distinct Values Extracted ===');
    // console.log('Distinct ProjIds:', distinctProjIds);
    // console.log('Distinct BranchIds:', distinctBranchIds);
    // console.log('Distinct PoIds:', distinctPoIds);
    // console.log('Distinct PoIds Count:', distinctPoIds.length);
    // console.log('Distinct PartyIds:', distinctPartyIds);
    // console.log('Distinct PoNumbers:', distinctPoNumbers);
    // console.log('Distinct Ponum Count:', distinctPoNumbers.length);
    // console.log('Selected ProjId:', finalProjId);
    // console.log('Selected BranchId:', finalBranchId);
    // console.log('Selected PoId:', finalPoId, distinctPoIds.length > 1 ? '(hardcoded: 4 - multiple POs)' : '(single unique PO)');
    // console.log('Selected PartyId:', finalPartyId);
    // console.log('Selected PartyName:', finalPartyName);
    // console.log('Selected PoNumber:', finalPoNumber);
    // console.log('================================');

    setCurrentItemIndex(0);
    setCurrentStep('material-details');
  };

  const handleVahanVerification = async () => {

    if (!vehicleNumber.trim()) {
      showToast('Please enter vehicle number', 'error');
      return;
    }
    setIsVerifying(true);
    handleVahanConsumptionTrack();

    try {
      const response = await vahanAPI(vehicleNumber.trim());

      if (!response || response.error) {
        throw new Error(response?.message || 'Vehicle verification failed');
      }

      // Map API response to VehicleInfo structure
      // Note: vehicleCategory and permanentAddress are stored for API use but not displayed in UI
      const vehicleInfo: VehicleInfo = {
        registrationNumber: response.data.rc_number,
        ownerName: response.data.owner_name,
        vehicleClass: response.data.vehicle_category_description || '',
        fuelType: response.data.fuel_type || '',
        makerModel: response.data.maker_model || '',
        registrationDate: response.data.registration_date || '',
        vehicleCategory: response.data.vehicle_category || '', // Used in GRNCreation API, not displayed in UI
        permanentAddress: response.data.permanent_address || '', // Used in GRNCreation API, not displayed in UI
        status: 'verified'
      };

      setVehicleInfo(vehicleInfo);
      setVahanVerified(true);
      showToast('Vehicle verified successfully via VAHAN Portal', 'success');
      // console.log('🔍 [GRN] Vehicle info:', vehicleInfo);
    } catch (error: any) {
      // console.error('VAHAN verification error:', error);
      const errorMessage = error?.message || 'Failed to verify vehicle. Please try again.';
      showToast(errorMessage, 'error');

      // Set status as not found on error
      setVehicleInfo({
        registrationNumber: vehicleNumber.toUpperCase(),
        ownerName: '',
        vehicleClass: '',
        fuelType: '',
        makerModel: '',
        registrationDate: '',
        vehicleCategory: '',
        permanentAddress: '',
        status: 'not-found'
      });
      setVahanVerified(false);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVahanConsumptionTrack = async () => {
    try {
      const response = await vahanConsumptionTrackAPI({
        userid: user?.mailid,
        vchno: vehicleNumber.trim()
      });
      if (!response || response.error) {
        throw new Error(response?.message || 'Vehicle verification failed');
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to track vehicle consumption. Please try again.';
      showToast(errorMessage, 'error');
    }
  }

  const handleVehicleVerificationNext = () => {
    debugger;
    if (!vahanVerified) {
      showToast('Please verify vehicle via VAHAN Portal', 'error');
      return;
    }
    if (!driverName.trim()) {
      showToast('Please enter driver name', 'error');
      return;
    }
    if (driverPhone.trim() && driverPhone.trim().length !== 10) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }
    if(receiptMode === "BIKE"){
      router.push({
        pathname: '/(inventory)/(vehicles_reached-site)/PO-Selection',
        params: {
          receiptMode: 'BIKE',
          registrationNumber: vehicleNumber,
          ownerName: driverName,
          ownerPhone: driverPhone,
          fromNewVehicle: 'true',
        },
      });
    }else{
      setCurrentStep('loaded-weighbridge');
    }
  };


  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const pickPdfDocument = async (
    setUri: any,
    setName: any,
    closeModal: any
  ) => {
    closeModal(false);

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

        setUri(fileUri);
        setName(asset.name || `Document_${Date.now()}.pdf`);
      }
    } catch (error) {
      console.log('PDF Pick Error:', error);
      Alert.alert('Error', 'Unable to select document.');
    }
  };
  // PDF Upload Selector ////////////
  const handleWeighbridgePdfSelect = () => {
    pickPdfDocument(
      setWeighbridgeBillUri,
      setWeighbridgeBillName,
      setShowWeighbridgePicker
    );
  };
  const handleEmptyWeighbridgePdfSelect = () => {
    pickPdfDocument(
      setEmptyWeighbridgeBillUri,
      setEmptyWeighbridgeBillName,
      setShowEmptyWeighbridgePicker
    );
  };

  const handleUnloadingPhotosPdfSelect = () => {
    pickPdfDocument(
      setUnloadingPhotosUri,
      setUnloadingPhotosName,
      setShowUnloadingPhotosPicker
    );
  };

  const handleEwayBillPdfSelect = () => {
    pickPdfDocument(
      setEwayBillDocUri,
      setEwayBillDocName,
      setShowEwayBillDocPicker
    );
  };

  const handleSupplierDCPdfSelect = () => {
    pickPdfDocument(
      setSupplierDCUri,
      setSupplierDCName,
      setShowSupplierDCDocPicker
    );
  };



  const handleWeighbridgeCameraSelect = async () => {
    setShowWeighbridgePicker(false);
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
      const fileName = `WeighbridgeBill_${Date.now()}.jpg`;
      setWeighbridgeBillUri(asset.uri);
      setWeighbridgeBillName(fileName);
    }
  };

  const handleWeighbridgeGallerySelect = async () => {
    setShowWeighbridgePicker(false);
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
      const fileName = asset.fileName || `WeighbridgeBill_${Date.now()}.jpg`;
      setWeighbridgeBillUri(asset.uri);
      setWeighbridgeBillName(fileName);
    }
  };

  const handleUnloadingPhotosCameraSelect = async () => {
    setShowUnloadingPhotosPicker(false);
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
      const fileName = `UnloadingPhoto_${Date.now()}.jpg`;
      setUnloadingPhotosUri(asset.uri);
      setUnloadingPhotosName(fileName);
    }
  };

  const handleUnloadingPhotosGallerySelect = async () => {
    setShowUnloadingPhotosPicker(false);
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
      const fileName = asset.fileName || `UnloadingPhoto_${Date.now()}.jpg`;
      setUnloadingPhotosUri(asset.uri);
      setUnloadingPhotosName(fileName);
    }
  };

  // Empty Weighbridge Bill Handlers
  const handleEmptyWeighbridgeCameraSelect = async () => {
    setShowEmptyWeighbridgePicker(false);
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
      const fileName = `EmptyWeighbridgeBill_${Date.now()}.jpg`;
      setEmptyWeighbridgeBillUri(asset.uri);
      setEmptyWeighbridgeBillName(fileName);
    }
  };

  const handleEmptyWeighbridgeGallerySelect = async () => {
    setShowEmptyWeighbridgePicker(false);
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
      const fileName = asset.fileName || `EmptyWeighbridgeBill_${Date.now()}.jpg`;
      setEmptyWeighbridgeBillUri(asset.uri);
      setEmptyWeighbridgeBillName(fileName);
    }
  };

  // E-way Bill Document Handlers
  const handleEwayBillDocCameraSelect = async () => {
    setShowEwayBillDocPicker(false);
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
      const fileName = `EwayBill_${Date.now()}.jpg`;
      setEwayBillDocUri(asset.uri);
      setEwayBillDocName(fileName);
    }
  };

  const handleEwayBillDocGallerySelect = async () => {
    setShowEwayBillDocPicker(false);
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
      const fileName = asset.fileName || `EwayBill_${Date.now()}.jpg`;
      setEwayBillDocUri(asset.uri);
      setEwayBillDocName(fileName);
    }
  };

  // Supplier DC/Invoice Document Handlers
  const handleSupplierDCCameraSelect = async () => {
    try {
      setShowSupplierDCDocPicker(false);

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
      });

      console.log("CAMERA RESULT:", result);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];

        const fileName = `SupplierDC_${Date.now()}.jpg`;

        setSupplierDCUri(asset.uri);
        setSupplierDCName(fileName);
      } else {
        console.log("No image selected or result empty");
      }

    } catch (error) {
      console.log("Camera Error:", error);
    }
  };

  const handleSupplierDCGallerySelect = async () => {
    setShowSupplierDCDocPicker(false);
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
      const fileName = asset.fileName || `SupplierDC_${Date.now()}.jpg`;
      setSupplierDCUri(asset.uri);
      setSupplierDCName(fileName);
    }
  };

  // Generate time options (12:00 AM to 11:59 PM in 1-minute intervals)
  const generateTimeOptions = (): string[] => {
    const times: string[] = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        const date = new Date();
        date.setHours(hour, minute, 0, 0);
        const timeString = date.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
        times.push(timeString);
      }
    }
    return times;
  };

  const timeOptions = generateTimeOptions();

  const handleLoadedWeighbridgeNext = () => {
    // if (!loadedWeight || parseFloat(loadedWeight) <= 0) {
    //   showToast('Please enter valid loaded vehicle weight', 'error');
    //   return;
    // }
    setCurrentStep('unloading-process');
  };

  const handleUnloadingProcessNext = () => {
    if (!unloadingStartTime) {
      showToast('Please record unloading start time', 'error');
      return;
    }
    setCurrentStep('documents-check');
  };

  const handleDocumentsCheckNext = () => {
    if (!deliveryBillNumber.trim()) {
      showToast('Please enter Supplier DC/Inv No.', 'error');
      return;
    }

    if (!dcNumber.trim()) {
      showToast('Please select Supplier DC/Inv Date', 'error');
      return;
    }

    // ✅ MAKE SUPPLIER DC DOCUMENT MANDATORY
    if (!supplierDCUri || !supplierDCName) {
      showToast('Please upload Supplier DC/Invoice Document to proceed.', 'error');
      return;
    }

    setCurrentStep('empty-weighbridge');
  };
  const handleEmptyWeighbridgeNext = () => {
    const loadedRaw = parseFloat(loadedWeight);
    const emptyRaw = parseFloat(emptyWeight);
    const loaded = Number.isNaN(loadedRaw) ? 0 : loadedRaw;
    const empty = Number.isNaN(emptyRaw) ? 0 : emptyRaw;

    // Loaded entered but empty missing or zero
    if (loaded > 0 && empty <= 0) {
      showToast('Empty vehicle weight must be greater than zero when loaded weight is entered', 'error');
      return;
    }
    // Loaded zero but empty entered (invalid)
    if (loaded <= 0 && empty > 0) {
      showToast('Please enter a valid loaded vehicle weight (must be greater than zero)', 'error');
      return;
    }
    // Empty cannot exceed loaded
    if (empty > loaded) {
      showToast('Empty vehicle weight cannot be greater than loaded weight', 'error');
      return;
    }
    // Negative weights
    if (loaded < 0 || empty < 0) {
      showToast('Weights must be positive values', 'error');
      return;
    }

    const net = loaded - empty;
    setTareWeight(empty.toString());
    setNetWeight(net.toString());

    setCurrentStep('item-selection');
  };

  const updateItemQuantity = (qty: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].receivingQty = qty;
    setSelectedItems(updatedItems);
  };

  const updateItemRejectedQuantity = (qty: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].rejectedQty = qty;
    setSelectedItems(updatedItems);
  };

  const handleMaterialDetailsNext = () => {
    const currentItem = selectedItems[currentItemIndex];
    const receivingQtyNum = currentItem.receivingQty ? parseFloat(currentItem.receivingQty) : 0;

    // Validate receiving location is set
    if (!receivingLocation || receivingLocation.trim() === '') {
      showToast('Please select Receiving Location', 'error');
      return;
    }

    // Validate receiving location is relevant to current project
    if (distinctProjId) {
      const receivingLocationOptions: ReceivingLocation[] = selectByKey('select_receiving_location_list', [distinctProjId]) || [];
      const isValidLocation = receivingLocationOptions.some(loc => loc.id === receivingLocation);
      if (!isValidLocation) {
        showToast('Selected receiving location is not valid for this project. Please select again.', 'error');
        // Clear invalid location
        setReceivingLocation('');
        setReceivingLocationLabel('');
        return;
      }
    }

    if (!currentItem.receivingQty || currentItem.receivingQty.trim() === '' || isNaN(receivingQtyNum) || receivingQtyNum <= 0) {
      showToast('Please enter a valid received quantity', 'error');
      return;
    }
    if (receivingQtyNum > currentItem.balanceQty) {
      showToast(`Received quantity cannot exceed balance of ${currentItem.balanceQty} ${currentItem.unit}`, 'error');
      return;
    }

    if (currentItem.receivingQty && currentItem.rejectedQty && parseFloat(currentItem.receivingQty) <= parseFloat(currentItem.rejectedQty)) {
      showToast(`Rejected quantity cannot exceed received quantity`, 'error');
      return;
    }
    // Validate rejected quantity doesn't exceed received quantity
    if (currentItem.rejectedQty && currentItem.rejectedQty.trim() !== '') {
      const rejectedQtyNum = parseFloat(currentItem.rejectedQty);
      if (!isNaN(rejectedQtyNum) && rejectedQtyNum > receivingQtyNum) {
        showToast(`Rejected quantity cannot exceed received quantity of ${receivingQtyNum} ${currentItem.unit}`, 'error');
        return;
      }
    }
    setCurrentStep('quality-check');
  };

  const updateItemQuality = (status: 'approved' | 'rejected', remarks: string) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qualityStatus = status;
    updatedItems[currentItemIndex].qualityRemarks = remarks;
    setSelectedItems(updatedItems);
  };

  const updateItemQCRequired = (value: 'Yes' | 'No') => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qcRequired = value;
    // Clear QC location if No is selected
    if (value === 'No') {
      updatedItems[currentItemIndex].qcLocation = undefined;
    }
    setSelectedItems(updatedItems);
  };

  const updateItemQCLocation = (location: { id: string; label: string }) => {
    const updatedItems = [...selectedItems];
    updatedItems[currentItemIndex].qcLocation = location.label;
    updatedItems[currentItemIndex].qcLocationId = location.id;
    setSelectedItems(updatedItems);
  };

  const handleQualityCheckNext = () => {
    const currentItem = selectedItems[currentItemIndex];
    // Validate QC is mandatory
    if (!currentItem.qcRequired) {
      showToast('Please select QC Required (Yes/No)', 'error');
      return;
    }
    // If QC is Yes, quality status and location are mandatory
    if (currentItem.qcRequired === 'Yes') {
      // if (!currentItem.qualityStatus) {
      //   showToast('Please select quality status', 'error');
      //   return;
      // }
      // if (currentItem.qualityStatus === 'rejected' && !currentItem.qualityRemarks?.trim()) {
      //   showToast('Please enter rejection remarks', 'error');
      //   return;
      // }
      if (!currentItem.qcLocation?.trim()) {
        showToast('Please select QC Location', 'error');
        return;
      }
    }
    // Validate rejected quantity doesn't exceed received quantity
    if (currentItem.rejectedQty && currentItem.rejectedQty.trim() !== '' &&
      currentItem.receivingQty && currentItem.receivingQty.trim() !== '') {
      const rejectedQtyNum = parseFloat(currentItem.rejectedQty);
      const receivingQtyNum = parseFloat(currentItem.receivingQty);
      if (!isNaN(rejectedQtyNum) && !isNaN(receivingQtyNum) && rejectedQtyNum > receivingQtyNum) {
        showToast(`Rejected quantity cannot exceed received quantity of ${receivingQtyNum} ${currentItem.unit}`, 'error');
        return;
      }
    }

    // Check if there are more items to process
    if (currentItemIndex < selectedItems.length - 1) {
      setCurrentItemIndex(currentItemIndex + 1);
      setCurrentStep('material-details');
    } else {
      setCurrentStep('review');
    }
  };

  // const handleSubmit = async () => {

  //   if (isSubmitting) return;
  //   // Validate distinct values are se
  //   if (!distinctProjId || !distinctBranchId || !distinctPoId || !distinctPartyId) {
  //     showToast('Missing required information. Please go back to item selection and proceed again.', 'error');
  //     return;
  //   }

  //   // Validate receiving location is set
  //   if (!receivingLocation) {
  //     showToast('Please select Receiving Location', 'error');
  //     return;
  //   }

  //   setIsSubmitting(true);
  //   // console.log('Review & Submit - Receiving Location:', receivingLocation);

  //   // Get current location before submitting
  //   let currentLatitude = latitude;
  //   let currentLongitude = longitude;
  //   try {
  //     // Get current location before submitting
  //     if (currentLatitude === null || currentLongitude === null) {
  //       try {
  //         const { status } = await Location.getForegroundPermissionsAsync();
  //         if (status === 'granted') {
  //           const location = await Location.getCurrentPositionAsync({
  //             accuracy: Location.Accuracy.Balanced,
  //           });
  //           currentLatitude = location.coords.latitude;
  //           currentLongitude = location.coords.longitude;
  //           setLatitude(currentLatitude);
  //           setLongitude(currentLongitude);
  //         }
  //       } catch (locationError) {
  //         // console.warn('Could not get location:', locationError);
  //       }
  //     }

  //     /* =====================
  //        DOCUMENT UPLOAD - Upload all documents from different steps
  //        Wait for all uploads to complete before proceeding to GRN creation
  //     ===================== */

  //     console.log('Starting document uploads...');

  //     // Create upload promises for all documents
  //     const uploadPromises: Promise<any>[] = [];

  //     // 1. Upload E-way Bill Document
  //     if (ewayBillDocUri && ewayBillDocName) {
  //       uploadPromises.push(
  //         docuploadAPI(
  //           ewayBillDocUri,
  //           ewayBillDocName,
  //           user?.mailid || '',
  //           'goods_received_note'
  //         ).then(result => ({ type: 'ewaybill', result }))
  //           .catch(error => {
  //             console.error('Error uploading E-way Bill Document:', error);
  //             return { type: 'ewaybill', result: null, error };
  //           })
  //       );
  //     }

  //     // 2. Upload Loaded Weighbridge Photo
  //     if (weighbridgeBillUri && weighbridgeBillName) {
  //       uploadPromises.push(
  //         docuploadAPI(
  //           weighbridgeBillUri,
  //           weighbridgeBillName,
  //           user?.mailid || '',
  //           'goods_received_note'
  //         ).then(result => ({ type: 'loadedWeighbridge', result }))
  //           .catch(error => {
  //             console.error('Error uploading Loaded Weighbridge Photo:', error);
  //             return { type: 'loadedWeighbridge', result: null, error };
  //           })
  //       );
  //     }

  //     // 3. Upload Unloading Photo
  //     if (unloadingPhotosUri && unloadingPhotosName) {
  //       uploadPromises.push(
  //         docuploadAPI(
  //           unloadingPhotosUri,
  //           unloadingPhotosName,
  //           user?.mailid || '',
  //           'goods_received_note'
  //         ).then(result => ({ type: 'unloading', result }))
  //           .catch(error => {
  //             console.error('Error uploading Unloading Photo:', error);
  //             return { type: 'unloading', result: null, error };
  //           })
  //       );
  //     }

  //     // 4. Upload Supplier DC/Invoice Document
  //     if (supplierDCUri && supplierDCName) {
  //       uploadPromises.push(
  //         docuploadAPI(
  //           supplierDCUri,
  //           supplierDCName,
  //           user?.mailid || '',
  //           'goods_received_note'
  //         ).then(result => ({ type: 'supplierDC', result }))
  //           .catch(error => {
  //             console.error('Error uploading Supplier DC/Invoice Document:', error);
  //             return { type: 'supplierDC', result: null, error };
  //           })
  //       );
  //     }

  //     // 5. Upload Empty Weighbridge Photo
  //     if (emptyWeighbridgeBillUri && emptyWeighbridgeBillName) {
  //       uploadPromises.push(
  //         docuploadAPI(
  //           emptyWeighbridgeBillUri,
  //           emptyWeighbridgeBillName,
  //           user?.mailid || '',
  //           'goods_received_note'
  //         ).then(result => ({ type: 'emptyWeighbridge', result }))
  //           .catch(error => {
  //             console.error('Error uploading Empty Weighbridge Photo:', error);
  //             return { type: 'emptyWeighbridge', result: null, error };
  //           })
  //       );
  //     }

  //     // Wait for all document uploads to complete
  //     console.log(`Waiting for ${uploadPromises.length} document upload(s) to complete...`);
  //     const uploadResults = await Promise.all(uploadPromises);
  //     console.log('All document uploads completed:', uploadResults);

  //     // Process upload results
  //     let ewaybillDocuments: { fileId: string; fileName: string } | null = null;
  //     const uploadedDocuments: Array<{ filename: string; objectid: string; docdesc: string }> = [];

  //     for (const uploadResult of uploadResults) {
  //       if (!uploadResult || !uploadResult.result) {
  //         continue; // Skip failed uploads
  //       }

  //       const { type, result } = uploadResult as { type: string; result: { fileId: string; fileName: string } | null };

  //       // Skip if result is invalid
  //       if (!result || !result.fileId || !result.fileName) {
  //         continue;
  //       }

  //       switch (type) {
  //         case 'ewaybill':
  //           ewaybillDocuments = {
  //             fileId: result.fileId,
  //             fileName: result.fileName,
  //           };
  //           console.log('E-way Bill Document uploaded:', result);
  //           break;

  //         case 'loadedWeighbridge':
  //           uploadedDocuments.push({
  //             filename: result.fileName,
  //             objectid: result.fileId,
  //             docdesc: 'LOADED WEIGHBRIDGE PHOTO'
  //           });
  //           console.log('Loaded Weighbridge Photo uploaded:', result);
  //           break;

  //         case 'unloading':
  //           uploadedDocuments.push({
  //             filename: result.fileName,
  //             objectid: result.fileId,
  //             docdesc: 'UNLOADING PHOTO'
  //           });
  //           console.log('Unloading Photo uploaded:', result);
  //           break;

  //         case 'supplierDC':
  //           uploadedDocuments.push({
  //             filename: result.fileName,
  //             objectid: result.fileId,
  //             docdesc: 'SUPPLIER DC/INVOICE DOCUMENT'
  //           });
  //           console.log('Supplier DC/Invoice Document uploaded:', result);
  //           break;

  //         case 'emptyWeighbridge':
  //           uploadedDocuments.push({
  //             filename: result.fileName,
  //             objectid: result.fileId,
  //             docdesc: 'EMPTY WEIGHBRIDGE PHOTO'
  //           });
  //           console.log('Empty Weighbridge Photo uploaded:', result);
  //           break;
  //       }
  //     }

  //     console.log('All uploaded documents processed:', uploadedDocuments);
  //     console.log('E-way Bill Document:', ewaybillDocuments);
  //     const response = await grnCreationAPI({
  //       projid: distinctProjId,
  //       branchid: distinctBranchId,
  //       po: distinctPoId,
  //       partyid: distinctPartyId,
  //       refno: deliveryBillNumber,
  //       refdate: dcNumber,
  //       locid: receivingLocation,
  //       modeoftransports: receiptMode || "VEHICLE",
  //       vchno: vehicleNumber,
  //       rc_number: vehicleNumber,
  //       drivername: driverName,
  //       drivermobile: driverPhone,
  //       registration_date: vehicleInfo?.registrationDate || '',
  //       owner_name: vehicleInfo?.ownerName || '',
  //       vehicle_category: vehicleInfo?.vehicleCategory || '',
  //       permanent_address: vehicleInfo?.permanentAddress || '',
  //       fueltype: vehicleInfo?.fuelType || '',
  //       vchmodel: vehicleInfo?.makerModel || '',
  //       remarks: "GRN From " + distinctPartyName + "  with RefNo/Dt : " + deliveryBillNumber + " On " + dcNumber + " Against PO No. " + distinctPoNumber,
  //       docdate: docdate,
  //       created_by: user?.mailid || '',
  //       created_on: created_on,
  //       latitude: currentLatitude,
  //       longitude: currentLongitude,
  //       weighgross: loadedWeight,
  //       weightare: emptyWeight,
  //       weighnet: netWeight,
  //       ewaybillno: ewayBillNumber,
  //       ewayvalidupto: ewayBillValidity || '',
  //       ewaydocupload: ewaybillDocuments?.fileId || '',
  //       ewaydocuploadfilename: ewaybillDocuments?.fileName || '',
  //       details: selectedItems.map(item => ({
  //         dcqty: item.receivingQty ? parseFloat(item.receivingQty) || 0 : 0,
  //         rejqty: item.rejectedQty ? parseFloat(item.rejectedQty) || 0 : 0,
  //         refdetailid: item.id,
  //         qclocid: item.qcLocationId || 0,
  //         reclocdetailid: receivingLocation || 0,
  //         qc: item.qcRequired === 'Yes' ? 'YES' : 'NO',
  //       })),
  //       documents: uploadedDocuments
  //     });

  //     if (response) {
  //       // Show success modal with confetti
  //       setResultModalType('success');
  //       setResultModalTitle('GRN Created Successfully!');
  //       setResultModalMessage('Your Goods Received Note has been created and submitted successfully.');
  //       setShowResultModal(true);
  //     } else {
  //       // Show error modal if response is falsy
  //       setResultModalType('error');
  //       setResultModalTitle('GRN Creation Failed');
  //       setResultModalMessage('Unable to create GRN. Please contact the administrator for assistance.');
  //       setShowResultModal(true);
  //     }
  //   } catch (error: any) {
  //     // Show error modal with detailed error message
  //     setResultModalType('error');
  //     setResultModalTitle('GRN Creation Failed');

  //     // Extract error message from error object
  //     let errorMessage = 'An unexpected error occurred while creating GRN.';

  //     if (error?.message) {
  //       const errorMsg = error.message;
  //       // Check for specific error types
  //       if (errorMsg.includes('Session expired') || errorMsg.includes('login again')) {
  //         errorMessage = 'Your session has expired. Please login again and try creating the GRN.';
  //       } else if (errorMsg.includes('HTTP 401')) {
  //         errorMessage = 'Authentication failed. Please login again and try creating the GRN.';
  //       } else if (errorMsg.includes('HTTP 400')) {
  //         errorMessage = 'Invalid data provided. Please check all fields and try again.';
  //       } else if (errorMsg.includes('HTTP 500') || errorMsg.includes('HTTP 503')) {
  //         errorMessage = 'Server error occurred. Please contact the administrator for assistance.';
  //       } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
  //         errorMessage = 'Network error. Please check your internet connection and try again.';
  //       } else {
  //         // Use the error message if it's meaningful, otherwise use default
  //         errorMessage = errorMsg.length > 100
  //           ? 'An error occurred while creating GRN. Please contact the administrator for assistance.'
  //           : errorMsg;
  //       }
  //     }

  //     setResultModalMessage(errorMessage);
  //     setShowResultModal(true);
  //   } finally {
  //     setIsSubmitting(false);
  //   }
  // };

  const toNumberOrNull = (value: any) => {
    if (value === null || value === undefined) return null;

    const num = Number(value);

    return isNaN(num) ? null : num;
  };


  // const handleSubmit = async () => {
  //   console.warn("🔥 handleSubmit STARTED");

  //   // Debug log to ensure we see the latest state
  //   console.log("🔍 DEBUG selectedItems[0] content:", JSON.stringify(selectedItems[0], null, 2));

  //   if (isSubmitting) return;
  //   setIsSubmitting(true);

  //   try {
  //     /* ================= 1. VALIDATIONS ================= */
  //     if (!receivingLocation) {
  //       showToast('Please select Receiving Location', 'error');
  //       setIsSubmitting(false);
  //       return;
  //     }

  //     if (selectedItems.length === 0) {
  //       showToast('Please select at least one item.', 'error');
  //       setIsSubmitting(false);
  //       return;
  //     }

  //     /* ================= 2. DOCUMENTS COMPRESSION & UPLOAD ================= */
  //     const documentsToUpload = [
  //       { uri: ewayBillDocUri, name: ewayBillDocName, type: 'ewaybill' },
  //       { uri: weighbridgeBillUri, name: weighbridgeBillName, type: 'loadedWeighbridge' },
  //       { uri: unloadingPhotosUri, name: unloadingPhotosName, type: 'unloading' },
  //       { uri: supplierDCUri, name: supplierDCName, type: 'supplierDC' },
  //       { uri: emptyWeighbridgeBillUri, name: emptyWeighbridgeBillName, type: 'emptyWeighbridge' },
  //     ].filter(d => d.uri && d.name);

  //     const uploadResults: any[] = [];

  //     for (const doc of documentsToUpload) {
  //       let result = null;
  //       let attempt = 0;
  //       const maxAttempts = 2;

  //       const isImage = /\.(jpg|jpeg|png)$/i.test(doc.uri);

  //       let workingUri = doc.uri;
  //       let mimeType = 'application/octet-stream';
  //       let finalName = doc.name || `document_${Date.now()}.jpg`;

  //       /* ========= FORCE COPY TO CACHE (VERY IMPORTANT) ========= */
  //       try {
  //         const safePath = FileSystem.cacheDirectory + finalName;

  //         await FileSystem.copyAsync({
  //           from: workingUri,
  //           to: safePath,
  //         });

  //         workingUri = safePath;

  //         console.log('✅ File copied to cache:', workingUri);

  //       } catch (err) {
  //         console.warn('⚠️ Copy failed, using original URI');
  //       }

  //       /* ========= COMPRESS IF IMAGE ========= */
  //       if (isImage) {
  //         try {
  //           const manipResult = await ImageManipulator.manipulateAsync(
  //             workingUri,
  //             [{ resize: { width: 1200 } }],
  //             { compress: 0.7, format: ImageManipulator.SaveFormat.JPEG }
  //           );

  //           workingUri = manipResult.uri;
  //           mimeType = 'image/jpeg';

  //           if (!finalName.toLowerCase().endsWith('.jpg')) {
  //             finalName = finalName.replace(/\.(png|jpeg)$/i, '.jpg');
  //           }

  //           console.log('✅ Image compressed');

  //         } catch (e) {
  //           console.warn('⚠️ Compression failed');
  //         }
  //       }

  //       /* ========= VERIFY FILE EXISTS ========= */
  //       const info = await FileSystem.getInfoAsync(workingUri);

  //       if (!info.exists) {
  //         throw new Error(`File does not exist: ${workingUri}`);
  //       }

  //       console.log('📂 Final URI:', workingUri);
  //       console.log('📦 Size MB:', (info.size || 0) / 1024 / 1024);
  //       console.log('👤 Username:', user?.mailid);

  //       /* ========= UPLOAD ========= */
  //       while (attempt < maxAttempts && !result) {
  //         try {
  //           attempt++;

  //           result = await docuploadAPI(
  //             workingUri,
  //             finalName,
  //             user?.mailid || '',
  //             'goods_received_note_txview',
  //             mimeType
  //           );

  //         } catch (err) {
  //           console.warn(`❌ Attempt ${attempt} failed`);

  //           if (attempt >= maxAttempts) {
  //             throw new Error(`Upload failed for ${doc.type}`);
  //           }

  //           await new Promise(res => setTimeout(res, 1000));
  //         }
  //       }

  //       uploadResults.push({ type: doc.type, result });
  //     }

  //     /* ================= 3. ORGANIZE UPLOADED DOCS ================= */
  //     let ewaybillDocData: any = null;
  //     const otherDocsList: any[] = [];

  //     uploadResults.forEach(u => {
  //       if (!u.result) {
  //         console.warn(`⚠️ Upload failed or empty result for ${u.type}`);
  //         return; // Skip this document
  //       }

  //       if (u.type === 'ewaybill') {
  //         ewaybillDocData = u.result;
  //       } else {
  //         const descMap: any = {
  //           loadedWeighbridge: 'LOADED WEIGHBRIDGE PHOTO',
  //           unloading: 'UNLOADING PHOTO',
  //           supplierDC: 'SUPPLIER DC/INVOICE DOCUMENT',
  //           emptyWeighbridge: 'EMPTY WEIGHBRIDGE PHOTO',
  //         };

  //         otherDocsList.push({
  //           filename: u.result?.fileName || '',
  //           objectid: u.result?.fileId ? Number(u.result.fileId) : null,
  //           docdesc: descMap[u.type] || 'DOCUMENT',
  //         });
  //       }
  //     });
  //     /* ================= 4. CONSTRUCT PAYLOAD (ORACLE-SAFE) ================= */
  //     /* ================= CONSTRUCT PAYLOAD (ORACLE-SAFE) ================= */
  //     // Helper to ensure the date is exactly what the SQL mask expects
  //     const today = new Date();
  //     const formattedDocDate =
  //       String(today.getDate()).padStart(2, '0') + '-' +
  //       String(today.getMonth() + 1).padStart(2, '0') + '-' +
  //       String(today.getFullYear()).slice(-2);


  //     /* ================= 4. CONSTRUCT PAYLOAD (STRICT POSITIONAL) ================= */
  //     // 🔹 Build details FIRST
  //     const details = selectedItems.map(item => ({
  //       materialid: Number(item.itemmasterid),
  //       pobasicid: Number(item.poId),
  //       receivedqty: item.receivingQty ? Number(item.receivingQty) : 0,
  //       unitid: Number(item.unitmastid),
  //       locid: item.qcLocationId ? Number(item.qcLocationId) : null,
  //     }));

  //     const convertToDDMMYY = (dateStr: string) => {
  //       if (!dateStr) return null;

  //       const parts = dateStr.split('/');
  //       return `${parts[0]}-${parts[1]}-${parts[2].slice(-2)}`;
  //     };
  //     const payload = {
  //       projid: Number(selectedProjectId),
  //       branchid: Number(distinctBranchId),
  //       partyid: Number(distinctPartyId),
  //       locid: selectedLocationId ? Number(selectedLocationId) : 0,

  //       po: distinctPoNumber,
  //       refno: formattedDocDate,
  //         pobasicid: details[0]?.pobasicid,  // ⭐ ADD THIS

  //       modeoftransports: null,
  //       registration_date: null,
  //       owner_name: null,
  //       vehicle_category: null,
  //       permanent_address: null,
  //       fueltype: null,
  //       vchmodel: null,
  //       ewayvalidupto: convertToDDMMYY(ewayBillValidity),
  //       vchno: vehicleNumber,
  //       drivername: driverName,

  //       drivermobile: driverPhone ? Number(driverPhone) : null,

  //       weighgross: loadedWeight ? Number(loadedWeight) : 0,
  //       weightare: tareWeight ? Number(tareWeight) : 0,
  //       weighnet: netWeight ? Number(netWeight) : 0,

  //       ewaybillno: ewayBillNumber ? Number(ewayBillNumber) : null,

  //       docdate: formattedDocDate,

  //       details,

  //       remarks: "Submitted via Mobile App",

  //       // ✅ USE REAL UPLOADED DOCS
  //       documents: otherDocsList,

  //       // ✅ USE REAL EWAY UPLOAD DATA
  //       ewaydocupload: ewaybillDocData?.fileId
  //         ? Number(ewaybillDocData.fileId)
  //         : null,

  //       ewaydocuploadfilename: ewaybillDocData?.fileName || null,
  //     };



  //     console.log("🚀 FINALIZED PAYLOAD FOR API:", JSON.stringify(payload, null, 2));

  //     /* ================= 5. EXECUTE FINAL CALL ================= */
  //     // Slight delay to ensure server-side file records are committed
  //     await new Promise(resolve => setTimeout(resolve, 1000));
  //     Object.entries(payload).forEach(([key, value]) => {
  //       if (typeof value === "string" && value.trim() === "") {
  //         console.log("⚠️ Empty string field:", key);
  //       }

  //       if (typeof value === "number" && isNaN(value)) {
  //         console.log("🚨 NaN field:", key);
  //       }
  //     });
  //     console.log('Current user mailid:', user?.mailid);

  //     console.log("Type Check:");
  //     console.log("drivermobile:", typeof payload.drivermobile);
  //     console.log("ewaybillno:", typeof payload.ewaybillno);
  //     console.log("ewaydocupload:", typeof payload.ewaydocupload);
  //     console.log("weighgross:", typeof payload.weighgross);

  //     console.log("FINAL TYPES:");
  //     Object.keys(payload).forEach(key => {
  //       console.log(key, payload[key], typeof payload[key]);
  //     });



  //     const response = await grnCreationAPI(payload);

  //     if (response && (response.status === 'success' || response.statuscode === 200)) {
  //       setResultModalType('success');
  //       setResultModalTitle('GRN Created!');
  //       setResultModalMessage('Your GRN has been successfully submitted.');
  //       setShowResultModal(true);
  //     } else {
  //       throw new Error(response?.message || "Server rejected GRN creation (500)");
  //     }

  //   } catch (error: any) {
  //     console.error("❌ ERROR CAUGHT IN SUBMISSION:", error);
  //     setResultModalType('error');
  //     setResultModalTitle('Submission Failed');
  //     setResultModalMessage(error.message || 'An unexpected error occurred.');
  //     setShowResultModal(true);
  //   } finally {
  //     setIsSubmitting(false);
  //   }
  // };



  const handleSubmit = async () => {
    if (isSubmitting) return;
    // Validate distinct values are set
    if (!distinctProjId || !distinctBranchId || !distinctPoId || !distinctPartyId) {
      showToast('Missing required information. Please go back to item selection and proceed again.', 'error');
      return;
    }

    // Validate receiving location is set
    if (!receivingLocation) {
      showToast('Please select Receiving Location', 'error');
      return;
    }

    setIsSubmitting(true);
    // console.log('Review & Submit - Receiving Location:', receivingLocation);

    // Get current location before submitting
    // let currentLatitude = latitude;
    // let currentLongitude = longitude;
    try {
      // Get current location before submitting
      // if (currentLatitude === null || currentLongitude === null) {
      //   try {
      //     const { status } = await Location.getForegroundPermissionsAsync();
      //     if (status === 'granted') {
      //       const location = await Location.getCurrentPositionAsync({
      //         accuracy: Location.Accuracy.Balanced,
      //       });
      //       currentLatitude = location.coords.latitude;
      //       currentLongitude = location.coords.longitude;
      //       setLatitude(currentLatitude);
      //       setLongitude(currentLongitude);
      //     }
      //   } catch (locationError) {
      //     // console.warn('Could not get location:', locationError);
      //   }
      // }

      /* =====================
         DOCUMENT UPLOAD - Upload all documents from different steps
         Wait for all uploads to complete before proceeding to GRN creation
      ===================== */

      console.log('Starting document uploads...');

      // Create upload promises for all documents
      const uploadPromises: Promise<any>[] = [];

      // 1. Upload E-way Bill Document
      if (ewayBillDocUri && ewayBillDocName) {
        uploadPromises.push(
          docuploadAPI(
            ewayBillDocUri,
            ewayBillDocName,
            user?.mailid || '',
            'goods_received_note'
          ).then(result => ({ type: 'ewaybill', result }))
            .catch(error => {
              console.error('Error uploading E-way Bill Document:', error);
              return { type: 'ewaybill', result: null, error };
            })
        );
      }

      // 2. Upload Loaded Weighbridge Photo
      if (weighbridgeBillUri && weighbridgeBillName) {
        uploadPromises.push(
          docuploadAPI(
            weighbridgeBillUri,
            weighbridgeBillName,
            user?.mailid || '',
            'goods_received_note'
          ).then(result => ({ type: 'loadedWeighbridge', result }))
            .catch(error => {
              console.error('Error uploading Loaded Weighbridge Photo:', error);
              return { type: 'loadedWeighbridge', result: null, error };
            })
        );
      }

      // 3. Upload Unloading Photo
      if (unloadingPhotosUri && unloadingPhotosName) {
        uploadPromises.push(
          docuploadAPI(
            unloadingPhotosUri,
            unloadingPhotosName,
            user?.mailid || '',
            'goods_received_note'
          ).then(result => ({ type: 'unloading', result }))
            .catch(error => {
              console.error('Error uploading Unloading Photo:', error);
              return { type: 'unloading', result: null, error };
            })
        );
      }

      // 4. Upload Supplier DC/Invoice Document
      if (supplierDCUri && supplierDCName) {
        uploadPromises.push(
          docuploadAPI(
            supplierDCUri,
            supplierDCName,
            user?.mailid || '',
            'goods_received_note'
          ).then(result => ({ type: 'supplierDC', result }))
            .catch(error => {
              console.error('Error uploading Supplier DC/Invoice Document:', error);
              return { type: 'supplierDC', result: null, error };
            })
        );
      }

      // 5. Upload Empty Weighbridge Photo
      if (emptyWeighbridgeBillUri && emptyWeighbridgeBillName) {
        uploadPromises.push(
          docuploadAPI(
            emptyWeighbridgeBillUri,
            emptyWeighbridgeBillName,
            user?.mailid || '',
            'goods_received_note'
          ).then(result => ({ type: 'emptyWeighbridge', result }))
            .catch(error => {
              console.error('Error uploading Empty Weighbridge Photo:', error);
              return { type: 'emptyWeighbridge', result: null, error };
            })
        );
      }

      // Wait for all document uploads to complete
      console.log(`Waiting for ${uploadPromises.length} document upload(s) to complete...`);
      const uploadResults = await Promise.all(uploadPromises);
      console.log('All document uploads completed:', uploadResults);

      // Process upload results
      let ewaybillDocuments: { fileId: string; fileName: string } | null = null;
      const uploadedDocuments: Array<{ filename: string; objectid: string; docdesc: string }> = [];

      for (const uploadResult of uploadResults) {
        if (!uploadResult || !uploadResult.result) {
          continue; // Skip failed uploads
        }

        const { type, result } = uploadResult as { type: string; result: { fileId: string; fileName: string } | null };

        // Skip if result is invalid
        if (!result || !result.fileId || !result.fileName) {
          continue;
        }

        switch (type) {
          case 'ewaybill':
            ewaybillDocuments = {
              fileId: result.fileId,
              fileName: result.fileName,
            };
            console.log('E-way Bill Document uploaded:', result);
            break;

          case 'loadedWeighbridge':
            uploadedDocuments.push({
              filename: result.fileName,
              objectid: result.fileId,
              docdesc: 'LOADED WEIGHBRIDGE PHOTO'
            });
            console.log('Loaded Weighbridge Photo uploaded:', result);
            break;

          case 'unloading':
            uploadedDocuments.push({
              filename: result.fileName,
              objectid: result.fileId,
              docdesc: 'UNLOADING PHOTO'
            });
            console.log('Unloading Photo uploaded:', result);
            break;

          case 'supplierDC':
            uploadedDocuments.push({
              filename: result.fileName,
              objectid: result.fileId,
              docdesc: 'SUPPLIER DC/INVOICE DOCUMENT'
            });
            console.log('Supplier DC/Invoice Document uploaded:', result);
            break;

          case 'emptyWeighbridge':
            uploadedDocuments.push({
              filename: result.fileName,
              objectid: result.fileId,
              docdesc: 'EMPTY WEIGHBRIDGE PHOTO'
            });
            console.log('Empty Weighbridge Photo uploaded:', result);
            break;
        }
      }

      console.log('All uploaded documents processed:', uploadedDocuments);
      console.log('E-way Bill Document:', ewaybillDocuments);
      console.log("FINAL DETAILS:", JSON.stringify(
        selectedItems.map(item => {
          const isQC = item.qcRequired?.toLowerCase() === 'yes';
          return {
            qcRequired: item.qcRequired,
            qcLocationId: item.qcLocationId,
            final_qclocid: isQC ? Number(item.qcLocationId) : null
          };
        }),
        null,
        2
      ));
      const response = await grnCreationAPI({
        projid: Number(distinctProjId),
        branchid: Number(distinctBranchId),
        po: Number(distinctPoId),
        partyid: Number(distinctPartyId),
        locid: Number(receivingLocation),
        refno: deliveryBillNumber,
        refdate: dcNumber,
        modeoftransports: receiptMode || "VEHICLE",
        vchno: vehicleNumber,
        rc_number: vehicleNumber,
        drivername: driverName,
        drivermobile: driverPhone,
        registration_date: vehicleInfo?.registrationDate || '',
        owner_name: vehicleInfo?.ownerName || '',
        vehicle_category: vehicleInfo?.vehicleCategory || '',
        permanent_address: vehicleInfo?.permanentAddress || '',
        fueltype: vehicleInfo?.fuelType || '',
        vchmodel: vehicleInfo?.makerModel || '',
        remarks: "GRN From " + distinctPartyName + "  with RefNo/Dt : " + deliveryBillNumber + " On " + dcNumber + " Against PO No. " + distinctPoNumber,
        docdate: docdate,
        created_by: user?.mailid || '',
        created_on: created_on,
        // latitude: currentLatitude,
        // longitude: currentLongitude,
        latitude: null,
        longitude: null,
        weighgross: loadedWeight,
        weightare: emptyWeight,
        weighnet: netWeight,
        ewaybillno: ewayBillNumber,
        ewayvalidupto: ewayBillValidity || '',
        ewaydocupload: ewaybillDocuments?.fileId || '',
        ewaydocuploadfilename: ewaybillDocuments?.fileName || '',

        details: selectedItems.map(item => {
          const isQC = item.qcRequired?.toLowerCase() === 'yes';
          console.log(isQC, "ISQC Enabled")

          return {
            dcqty: Number(item.receivingQty) || 0,
            rejqty: Number(item.rejectedQty) || 0,
            refdetailid: Number(item.id),
            qclocid: isQC ? Number(item.qcLocationId) : "",
            reclocdetailid: receivingLocation || 0,
            qc: isQC ? 'YES' : 'NO',

          };
        }),
        documents: uploadedDocuments,
        mesmdt: [],
        mesmqc: [],
      });
      if (response) {
        // Show success modal with confetti
        setResultModalType('success');
        setResultModalTitle('GRN Created Successfully!');
        setResultModalMessage('Your Goods Received Note has been created and submitted successfully.');
        setShowResultModal(true);
      } else {
        // Show error modal if response is falsy
        setResultModalType('error');
        setResultModalTitle('GRN Creation Failed');
        setResultModalMessage('Unable to create GRN. Please contact the administrator for assistance.');
        setShowResultModal(true);
      }
    } catch (error: any) {
      // Show error modal with detailed error message
      setResultModalType('error');
      setResultModalTitle('GRN Creation Failed');

      // Extract error message from error object
      let errorMessage = 'An unexpected error occurred while creating GRN.';

      if (error?.message) {
        const errorMsg = error.message;
        // Check for specific error types
        if (errorMsg.includes('Session expired') || errorMsg.includes('login again')) {
          errorMessage = 'Your session has expired. Please login again and try creating the GRN.';
        } else if (errorMsg.includes('HTTP 401')) {
          errorMessage = 'Authentication failed. Please login again and try creating the GRN.';
        } else if (errorMsg.includes('HTTP 400')) {
          errorMessage = 'Invalid data provided. Please check all fields and try again.';
        } else if (errorMsg.includes('HTTP 500') || errorMsg.includes('HTTP 503')) {
          errorMessage = 'Server error occurred. Please contact the administrator for assistance.';
        } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
          errorMessage = 'Network error. Please check your internet connection and try again.';
        } else {
          // Use the error message if it's meaningful, otherwise use default
          errorMessage = errorMsg.length > 100
            ? 'An error occurred while creating GRN. Please contact the administrator for assistance.'
            : errorMsg;
        }
      }

      setResultModalMessage(errorMessage);
      setShowResultModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };



  const getStepProgress = () => {
    const steps = [
      'receipt-mode-selection',
      'vehicle-verification',
      'loaded-weighbridge',
      'unloading-process',
      'documents-check',
      'empty-weighbridge',
      'item-selection',
      'material-details',
      'quality-check',
      'review'
    ];
    const currentIndex = steps.indexOf(currentStep);
    return ((currentIndex + 1) / steps.length) * 100;
  };

  const currentItem = selectedItems[currentItemIndex];

  // Group selected items by PO for review
  const selectedItemsByPO = selectedItems.reduce((acc: Record<string, { poNumber: string; poDate: string; vendor: string; items: SelectedMaterialItem[] }>, item: SelectedMaterialItem) => {
    if (!acc[item.poNumber]) {
      acc[item.poNumber] = {
        poNumber: item.poNumber,
        poDate: item.poDate,
        vendor: item.vendor,
        items: []
      };
    }
    acc[item.poNumber].items.push(item);
    return acc;
  }, {} as Record<string, { poNumber: string; poDate: string; vendor: string; items: SelectedMaterialItem[] }>);

  const getStepTitle = () => {
    switch (currentStep) {
      case 'receipt-mode-selection': return 'Select Receipt Mode';
      case 'vehicle-verification': return 'Step 1: Vehicle Verification';
      case 'loaded-weighbridge': return 'Step 2: Loaded Weighbridge';
      case 'unloading-process': return 'Step 3: Unloading Process';
      case 'documents-check': return 'Step 4: Documents Check';
      case 'empty-weighbridge': return 'Step 5: Empty Weighbridge';
      case 'item-selection': return 'Step 6: Select Materials from Any PO';
      case 'material-details': return `Step 7: Material Details (${currentItemIndex + 1}/${selectedItems.length})`;
      case 'quality-check': return `Step 8: Quality Check (${currentItemIndex + 1}/${selectedItems.length})`;
      case 'review': return 'Step 9: Review & Submit';
      default: return '';
    }
  };

  const handleBack = () => {
    // Handle back navigation based on current step
    console.log('Current Step on Back Press:', currentStep);
    switch (currentStep) {
      case 'receipt-mode-selection':
        // First step - exit the flow
        // router.back();
        router.push('/(inventory)/(dashboard)/SiteInventory');
        break;
      case 'vehicle-verification':
        setCurrentStep('receipt-mode-selection');
        break;
      case 'loaded-weighbridge':
        setCurrentStep('vehicle-verification');
        break;
      case 'unloading-process':
        setCurrentStep('loaded-weighbridge');
        break;
      case 'documents-check':
        setCurrentStep('unloading-process');
        break;
      case 'empty-weighbridge':
        setCurrentStep('documents-check');
        break;
      case 'item-selection':
        setCurrentStep('empty-weighbridge');
        break;
      case 'material-details':
        // If on first item, go back to item selection, otherwise go to previous item's quality check
        if (currentItemIndex === 0) {
          setCurrentStep('item-selection');
        } else {
          setCurrentItemIndex(currentItemIndex - 1);
          setCurrentStep('quality-check');
        }
        break;
      case 'quality-check':
        // Go back to material details for the same item
        setCurrentStep('material-details');
        break;
      case 'review':
        // Go back to last item's quality check
        if (selectedItems.length > 0) {
          setCurrentItemIndex(selectedItems.length - 1);
          setCurrentStep('quality-check');
        }
        break;
      default:
        router.push('/(inventory)/(dashboard)/SiteInventory');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Create New GRN</Text>
            <Text style={styles.headerSubtitle}>{getStepTitle()}</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${getStepProgress()}%` }]} />
        </View>
      </View>

      {currentStep === 'item-selection' ? (
        // Item Selection - Custom layout without parent ScrollView
        <View style={styles.itemSelectionContainer}>
          <View style={styles.itemSelectionContent}>
            {/* <Card style={styles.infoCard}>
              <View style={styles.infoRow}>
                <PackageIcon color="#2563EB" width={20} height={20} />
                <Text style={styles.infoText}>Multi-PO Support: This vehicle may contain items from different Purchase Orders. Select all items that are part of this delivery.</Text>
              </View>
            </Card> */}

            {/* Project Selection */}
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setShowProjectPicker(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.filterButtonText} numberOfLines={1}>
                  {projects.find(p => p.id === selectedProjectId)?.projectName || 'No project selected'}
                </Text>
                {selectedProjectId ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      setSelectedProjectId('');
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

            {/* Vendor Filter */}
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setShowVendorPicker(true)}
                activeOpacity={0.7}
              >
                <Text style={styles.filterButtonText} numberOfLines={1}>
                  {vendors.find(v => v.partymastid === selectedVendorId)?.partyid || 'Select Vendor'}
                </Text>
                {selectedVendorId ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      setSelectedVendorId('');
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

            <View style={styles.searchContainer}>
              <View style={styles.searchIcon}>
                <SearchIcon color="#9CA3AF" width={20} height={20} />
              </View>
              <TextInput placeholder="Search by material, PO number, or vendor..." value={searchQuery} onChangeText={setSearchQuery} style={styles.searchInput} placeholderTextColor="#9CA3AF" autoComplete="off" autoCorrect={false} />
              {searchQuery.trim() ? (
                <TouchableOpacity
                  onPress={() => setSearchQuery('')}
                  style={styles.searchClearButton}
                  activeOpacity={0.7}
                >
                  <XIcon width={16} height={16} color="#9CA3AF" />
                </TouchableOpacity>
              ) : null}
            </View>

            <View style={styles.groupingToggle}>
              <TouchableOpacity onPress={() => setGroupingMode('by-item')} style={[styles.toggleButton, groupingMode === 'by-item' && styles.toggleButtonActive]}>
                <Text style={[styles.toggleText, groupingMode === 'by-item' && styles.toggleTextActive]}>By Item</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setGroupingMode('by-po')} style={[styles.toggleButton, groupingMode === 'by-po' && styles.toggleButtonActive]}>
                <Text style={[styles.toggleText, groupingMode === 'by-po' && styles.toggleTextActive]}>By PO</Text>
              </TouchableOpacity>
            </View>

            {/* {groupingMode === 'by-item' && (
              <View style={styles.filterRow}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                >
                  <View style={styles.filterChipsRow}>
                    <TouchableOpacity onPress={() => setSelectedPOFilter('all')} style={[styles.filterChip, selectedPOFilter === 'all' && styles.filterChipActive]}>
                      <Text style={[styles.filterChipText, selectedPOFilter === 'all' && styles.filterChipTextActive]}>All POs</Text>
                    </TouchableOpacity>
                    {uniquePOs.map(po => (
                      <TouchableOpacity key={po.poNumber} onPress={() => setSelectedPOFilter(po.poNumber)} style={[styles.filterChip, selectedPOFilter === po.poNumber && styles.filterChipActive]}>
                        <Text style={[styles.filterChipText, selectedPOFilter === po.poNumber && styles.filterChipTextActive]}>{po.poNumber}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            )} */}

            {isLoadingItems ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#003366" />
                <Text style={styles.loadingText}>Loading items...</Text>
              </View>
            ) : groupingMode === 'by-item' ? (
              <FlatList
                data={filteredItems}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => {
                  const isSelected = selectedItems.some(si => si.id === item.id);
                  const duplicatePOs = getDuplicatePOsForMaterial(item.materialName);
                  const hasDuplicates = duplicatePOs.length > 1;
                  return (
                    <TouchableOpacity onPress={() => toggleItemSelection(item)} style={[styles.itemCard, isSelected && styles.itemCardSelected]}>
                      <View style={styles.itemContent}>
                        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                          {isSelected && <CheckIcon color="#FFFFFF" width={16} height={16} />}
                        </View>
                        <View style={styles.itemDetails}>
                          <View style={styles.itemNameRow}>
                            <Text style={styles.itemName}>{item.materialName}</Text>
                            {hasDuplicates && <View style={styles.duplicateBadge}><Text style={styles.duplicateBadgeText}>{duplicatePOs.length} POs</Text></View>}
                          </View>
                          <Text style={styles.vendorText}>{item.vendor || ''}</Text>
                          <View style={styles.itemMeta}>
                            <View style={styles.poBadge}>
                              <Text style={styles.poBadgeText}>{item.poNumber}</Text>
                              <Text style={[styles.poBadgeText, { marginLeft: 8 }]}>{formatDate(item.poDate)}</Text>
                            </View>
                          </View>
                          <Text style={styles.balanceText}>Balance: {item.balanceQty} {item.unit}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                }}
                style={styles.itemsList}
                contentContainerStyle={styles.itemsListContent}
                showsVerticalScrollIndicator={true}
                onEndReached={loadMoreItems}
                onEndReachedThreshold={0.5}
                ListEmptyComponent={() => {
                  // Show loading when fetching items (after both project and vendor are selected)
                  if (isLoadingItems) {
                    return (
                      <View style={styles.emptyContainer}>
                        <ActivityIndicator size="large" color="#004080" />
                      </View>
                    );
                  }
                  // Show message when no data or selections missing
                  if (filteredItems.length === 0) {
                    return (
                      <View style={styles.emptyContainer}>
                        {!selectedProjectId ? (
                          <>
                            <AlertCircleIcon color="#004080" width={48} height={48} />
                            <Text style={styles.emptyText}>
                              Please select a project to view available items
                            </Text>
                          </>
                        ) : !selectedVendorId ? (
                          <>
                            <AlertCircleIcon color="#004080" width={48} height={48} />
                            <Text style={styles.emptyText}>
                              Please select a vendor to view available items
                            </Text>
                          </>
                        ) : (
                          <>
                            <PackageIcon color="#004080" width={48} height={48} />
                            <Text style={styles.emptyText}>
                              No items found
                            </Text>
                          </>
                        )}
                      </View>
                    );
                  }
                  return null;
                }}
                ListFooterComponent={() => {
                  if (isLoadingMore) {
                    return (
                      <View style={styles.loadingMoreContainer}>
                        <ActivityIndicator size="small" color="#003366" />
                        <Text style={styles.loadingMoreText}>Loading more items...</Text>
                      </View>
                    );
                  }
                  return null;
                }}
              />
            ) : (
              <FlatList
                data={groupedByPO}
                keyExtractor={(po) => po.poNumber}
                renderItem={({ item: po }) => (
                  <Card style={styles.poGroupCard}>
                    <View style={styles.poHeader}>
                      <Text style={styles.poNumber}>{po.poNumber}</Text>
                      <Text style={styles.poVendor}>{po.vendor || ''}</Text>
                    </View>
                    {po.items.map(item => {
                      const isSelected = selectedItems.some(si => si.id === item.id);
                      return (
                        <TouchableOpacity key={item.id} onPress={() => toggleItemSelection(item)} style={[styles.poItemCard, isSelected && styles.poItemCardSelected]}>
                          <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                            {isSelected && <CheckIcon color="#FFFFFF" width={14} height={14} />}
                          </View>
                          <View style={styles.poItemDetails}>
                            <Text style={styles.poItemName}>{item.materialName}</Text>
                            <Text style={styles.poItemBalance}>Balance: {item.balanceQty} {item.unit}</Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </Card>
                )}
                style={styles.itemsList}
                contentContainerStyle={styles.itemsListContent}
                showsVerticalScrollIndicator={true}
                onEndReached={loadMoreItems}
                onEndReachedThreshold={0.5}
                ListEmptyComponent={() => {
                  // Show loading when fetching items (after both project and vendor are selected)
                  if (isLoadingItems) {
                    return (
                      <View style={styles.emptyContainer}>
                        <ActivityIndicator size="large" color="#004080" />
                      </View>
                    );
                  }
                  // Show message when no data or selections missing
                  if (groupedByPO.length === 0) {
                    return (
                      <View style={styles.emptyContainer}>
                        {!selectedProjectId ? (
                          <>
                            <AlertCircleIcon color="#004080" width={48} height={48} />
                            <Text style={styles.emptyText}>
                              Please select a project to view available items
                            </Text>
                          </>
                        ) : !selectedVendorId ? (
                          <>
                            <AlertCircleIcon color="#004080" width={48} height={48} />
                            <Text style={styles.emptyText}>
                              Please select a vendor to view available items
                            </Text>
                          </>
                        ) : (
                          <>
                            <PackageIcon color="#004080" width={48} height={48} />
                            <Text style={styles.emptyText}>
                              No items found
                            </Text>
                          </>
                        )}
                      </View>
                    );
                  }
                  return null;
                }}
                ListFooterComponent={() => {
                  if (isLoadingMore) {
                    return (
                      <View style={styles.loadingMoreContainer}>
                        <ActivityIndicator size="small" color="#004080" />
                        <Text style={styles.loadingMoreText}>Loading more items...</Text>
                      </View>
                    );
                  }
                  return null;
                }}
              />
            )}

            {selectedItems.length > 0 && (
              <Card style={styles.selectionSummary}>
                <View style={styles.selectionContent}>
                  <CheckCircle2Icon color="#047857" width={20} height={20} />
                  <Text style={styles.selectionText}>{selectedItems.length} item(s) selected from {Object.keys(selectedItemsByPO).length} PO(s)</Text>
                </View>
              </Card>
            )}

            <Button onPress={handleItemSelectionNext} disabled={selectedItems.length === 0} variant="default" style={[styles.nextButton, { width: '100%' }]}>
              <View style={styles.buttonContent}><Text style={styles.buttonText}>Next: Material Details ({selectedItems.length} items)</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
            </Button>
          </View>
        </View>
      ) : (
        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
          {/* Receipt Mode Selection */}
          {currentStep === 'receipt-mode-selection' && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Select Receipt Mode</Text>
              <Text style={styles.stepSubtitle}>Choose how the material is being received</Text>

              {/* Commercial Vehicle */}
              {/* <TouchableOpacity style={[styles.receiptModeCard, { borderColor: '#2563EB' }]} onPress={() => {
                setReceiptMode('VEHICLE');
                setCurrentStep('vehicle-verification');
              }}>
                <View style={styles.receiptModeIcon}>
                  <TruckIcon color="#2563EB" width={32} height={32} />
                </View>
                <View style={styles.receiptModeContent}>
                  <View style={styles.receiptModeTitleRow}>
                    <Text style={styles.receiptModeTitle}>Commercial Vehicle</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.receiptModeDescription}>
                    For materials received via truck, tempo, or any commercial vehicle. Can handle items from multiple POs in one delivery.
                  </Text>
                  <View style={styles.receiptModeTags}>
                    <View style={styles.tag}><Text style={styles.tagText}>VAHAN Verification</Text></View>
                    <View style={styles.tag}><Text style={styles.tagText}>Weighbridge</Text></View>
                    <View style={styles.tag}><Text style={styles.tagText}>Multi-PO Support</Text></View>
                  </View>
                </View>
              </TouchableOpacity> */}

              {/* Courier Service */}
              <TouchableOpacity style={[styles.receiptModeCard, { borderColor: '#7C3AED' }]} onPress={() => {
                setReceiptMode('COURIER');
                // E-way bill (QR scan) comes FIRST, then PO selection.
                 router.push({
                    pathname: '/(inventory)/(grn)/EwayBillEntry',
                    params: {
                      receiptMode: 'COURIER',
                    },
                  });
              }}>
                <View style={[styles.receiptModeIcon, { backgroundColor: '#F3E8FF' }]}>
                  <MailIcon color="#7C3AED" width={32} height={32} />
                </View>
                <View style={styles.receiptModeContent}>
                  <View style={styles.receiptModeTitleRow}>
                    <Text style={styles.receiptModeTitle}>Courier Service</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.receiptModeDescription}>
                    For small consignments received through courier services like BlueDart, DTDC, FedEx, DHL, or India Post.
                  </Text>
                  <View style={styles.receiptModeTags}>
                    <View style={[styles.tag, { backgroundColor: '#F3E8FF' }]}><Text style={[styles.tagText, { color: '#7C3AED' }]}>Tracking Number</Text></View>
                    <View style={[styles.tag, { backgroundColor: '#F3E8FF' }]}><Text style={[styles.tagText, { color: '#7C3AED' }]}>AWB Number</Text></View>
                    <View style={[styles.tag, { backgroundColor: '#F3E8FF' }]}><Text style={[styles.tagText, { color: '#7C3AED' }]}>Photo Proof</Text></View>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Bike / Two-Wheeler */}
              {/* <TouchableOpacity style={[styles.receiptModeCard, { borderColor: '#C2410C' }]} onPress={() => {
                setReceiptMode('BIKE');
                setCurrentStep('vehicle-verification');
                // router.push('/(inventory)/(grn)/(bikepickup)/BikePickUpDetails');
                // router.push('/(inventory)/(vehicles_reached-site)/CreateGRN');
                // router.push({
                //   pathname: '/(inventory)/(vehicles_reached-site)/CreateGRN',
                //   params: {
                //     receiptMode: 'BIKE',
                //   },
                // });
              }}>
                <View style={[styles.receiptModeIcon, { backgroundColor: '#FFEDD5' }]}>
                  <TruckIcon color="#C2410C" width={32} height={32} />
                </View>
                <View style={styles.receiptModeContent}>
                  <View style={styles.receiptModeTitleRow}>
                    <Text style={styles.receiptModeTitle}>Bike / Two-Wheeler</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.receiptModeDescription}>
                    For materials picked up by staff from courier offices or vendors using bike, scooter, or two-wheeler.
                  </Text>
                  <View style={styles.receiptModeTags}>
                    <View style={[styles.tag, { backgroundColor: '#FFEDD5' }]}><Text style={[styles.tagText, { color: '#C2410C' }]}>Staff Details</Text></View>
                    <View style={[styles.tag, { backgroundColor: '#FFEDD5' }]}><Text style={[styles.tagText, { color: '#C2410C' }]}>Bike Number</Text></View>
                    <View style={[styles.tag, { backgroundColor: '#FFEDD5' }]}><Text style={[styles.tagText, { color: '#C2410C' }]}>Location Photo</Text></View>
                  </View>
                </View>
              </TouchableOpacity> */}

              {/* Walk-in / Hand Delivery */}
              <TouchableOpacity style={[styles.receiptModeCard, { borderColor: '#0F766E' }]}  onPress={() => {
                  setReceiptMode('WALKIN');

                  // E-way bill (QR scan) comes FIRST, then PO selection.
                  router.push({
                    pathname: '/(inventory)/(grn)/EwayBillEntry',
                    params: {
                      receiptMode: 'WALKIN',
                    },
                  });
                }}>
                <View style={[styles.receiptModeIcon, { backgroundColor: '#CCFBF1' }]}>
                  <UserIcon color="#0F766E" width={32} height={32} />
                </View>
                <View style={styles.receiptModeContent}>
                  <View style={styles.receiptModeTitleRow}>
                    <Text style={styles.receiptModeTitle}>Walk-in / Hand Delivery</Text>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  <Text style={styles.receiptModeDescription}>
                    For materials hand-delivered or walk-in by vendor representative, bicycle, auto-rickshaw, or any non-commercial mode.
                  </Text>
                  <View style={styles.receiptModeTags}>
                    <View style={[styles.tag, { backgroundColor: '#CCFBF1' }]}><Text style={[styles.tagText, { color: '#0F766E' }]}>Person Details</Text></View>
                    <View style={[styles.tag, { backgroundColor: '#CCFBF1' }]}><Text style={[styles.tagText, { color: '#0F766E' }]}>ID Proof</Text></View>
                    <View style={[styles.tag, { backgroundColor: '#CCFBF1' }]}><Text style={[styles.tagText, { color: '#0F766E' }]}>Photo Verification</Text></View>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Help Card */}
              <Card style={styles.helpCard}>
                <Text style={styles.helpTitle}>💡 Multi-PO Support</Text>
                <Text style={styles.helpText}>• One vehicle can carry items from multiple Purchase Orders</Text>
                <Text style={styles.helpText}>• After vehicle verification, you can select items from any PO</Text>
                <Text style={styles.helpText}>• Each item shows its PO reference for easy mapping</Text>
                <Text style={styles.helpText}>• Perfect for partial deliveries split across multiple vehicles</Text>
              </Card>
            </View>
          )}

          {/* Vehicle Verification */}
          {currentStep === 'vehicle-verification' && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.container}
                style={{ flex: 1, marginBottom: 62 }}
              >
                <Card style={styles.infoCard}>
                  <View style={styles.infoRow}>
                    <AlertCircleIcon color="#2563EB" width={20} height={20} />
                    <Text style={styles.infoText}>This vehicle may contain materials from multiple POs. You'll select specific items after completing the vehicle and document process.</Text>
                  </View>
                </Card>

                <Card style={styles.formCard}>
                  <Text style={styles.formTitle}>
                    Vehicle Registration Number <Text style={styles.requiredAsterisk}>*</Text>
                  </Text>
                  <View style={styles.inputRow}>
                    <TextInput value={vehicleNumber} onChangeText={(v) => setVehicleNumber(v.toUpperCase())} placeholder="e.g., TN01AB1234" style={[styles.input, styles.inputFlex]} editable={!vahanVerified} autoComplete="off" autoCorrect={false} />
                    <Button onPress={handleVahanVerification} disabled={isVerifying || vahanVerified} variant="default" style={styles.verifyButton}>
                      {isVerifying ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.buttonText}>{vahanVerified ? 'Verified' : 'Verify'}</Text>}
                    </Button>
                  </View>
                </Card>

                {vehicleInfo && vehicleInfo.status === 'verified' && (
                  <Card style={styles.verifiedCard}>
                    <View style={styles.verifiedHeader}>
                      <View style={styles.verifiedIconContainer}><CheckCircle2Icon color="#FFFFFF" width={24} height={24} /></View>
                      <View><Text style={styles.verifiedTitle}>Vehicle Verified</Text><Text style={styles.verifiedSubtitle}>Details fetched from VAHAN Portal</Text></View>
                    </View>
                    <View style={styles.verifiedDetails}>
                      <View style={styles.detailRow}><Text style={styles.detailLabel}>Registration No:</Text><Text style={styles.detailValue}>{vehicleInfo.registrationNumber}</Text></View>
                      <View style={styles.detailRow}><Text style={styles.detailLabel}>Owner Name:</Text><Text style={styles.detailValue}>{vehicleInfo.ownerName}</Text></View>
                      <View style={styles.detailRow}><Text style={styles.detailLabel}>Vehicle Class:</Text><Text style={styles.detailValue}>{vehicleInfo.vehicleClass}</Text></View>
                      <View style={styles.detailRow}><Text style={styles.detailLabel}>Maker/Model:</Text><Text style={styles.detailValue}>{vehicleInfo.makerModel}</Text></View>
                    </View>
                  </Card>
                )}

                <Card style={styles.formCard}>
                  <View style={styles.formGroup}>
                    <Text style={styles.label}>
                      Driver Name <Text style={styles.requiredAsterisk}>*</Text>
                    </Text>
                    <TextInput value={driverName} onChangeText={setDriverName} placeholder="Enter driver name" style={styles.input} autoComplete="off" autoCorrect={false} />
                  </View>
                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Driver Phone Number</Text>
                    <TextInput value={driverPhone} keyboardType="numeric" onChangeText={(text) => setDriverPhone(text.replace(/[^0-9]/g, ""))} placeholder="Enter the 10 Digits Mobile Number" maxLength={10} style={styles.input} autoComplete="off" autoCorrect={false} />
                  </View>
                </Card>

                <Button onPress={handleVehicleVerificationNext} variant="default" style={[styles.nextButton, { width: '100%', backgroundColor: '#004080' }]}>
                  <View style={styles.buttonContent}><Text style={styles.buttonText}>{receiptMode === "BIKE" ? "Next: Po Selection" : "Next: Loaded Vehicle Weighbridge"}</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                </Button>
              </KeyboardAwareScrollView>
              {/* <KeyboardToolbar /> */}
            </>
          )}

          {/* Loaded Weighbridge */}
          {currentStep === 'loaded-weighbridge' && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>

                  <View style={styles.stepTitleContainer}>
                    <Text style={styles.stepTitle}>Loaded Vehicle Weighbridge</Text>
                    <Text style={styles.stepSubtitle}>Upload weighbridge bill and enter weight details</Text>
                  </View>

                  <Card style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                      <TruckIcon color="#004080" width={20} height={20} />
                      <View><Text style={styles.summaryTitle}>{vehicleNumber}</Text><Text style={styles.summarySubtitle}>{driverName}</Text></View>
                    </View>
                  </Card>

                  <Card style={styles.weighbridgeCard}>
                    <View style={styles.weighbridgeIcon}><UploadIcon color="#64748B" width={64} height={64} /></View>
                    <Text style={styles.weighbridgeText}>Please upload the weighbridge slip/bill for loaded vehicle</Text>
                  </Card>

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>
                        Loaded Vehicle Weight (in KG)
                      </Text>
                      <TextInput value={loadedWeight} onChangeText={setLoadedWeight} placeholder="e.g., 15000" keyboardType="numeric" style={[styles.input, styles.inputLarge]} autoComplete="off" autoCorrect={false} />
                    </View>
                  </Card>

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Weighbridge Bill Photo/Document</Text>
                      {weighbridgeBillUri ? (
                        <View style={styles.attachmentContainer}>
                          <View style={styles.attachmentInfo}>
                            <UploadIcon color="#004080" width={20} height={20} />
                            <Text style={styles.attachmentName} numberOfLines={1}>{weighbridgeBillName || 'Weighbridge Bill'}</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setWeighbridgeBillUri(null);
                              setWeighbridgeBillName('');
                            }}
                            style={styles.removeAttachmentButton}
                          >
                            <Text style={styles.removeAttachmentText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.attachmentButton}
                          onPress={() => setShowWeighbridgePicker(true)}
                        >
                          <UploadIcon color="#004080" width={20} height={20} />
                          <Text style={styles.attachmentButtonText}>Upload Weighbridge Bill</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>

                  <Button onPress={handleLoadedWeighbridgeNext} variant="default" style={[styles.nextButton, { width: '100%' }]}>
                    <View style={styles.buttonContent}><Text style={styles.buttonText}>Next: Unloading Process</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
          )}

          {/* Unloading Process */}
          {currentStep === 'unloading-process' && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>
                  <View style={styles.stepTitleContainer}>
                    <Text style={styles.stepTitle}>Unloading Process</Text>
                    <Text style={styles.stepSubtitle}>Record unloading details and timing</Text>
                  </View>

                  <Card style={styles.weighbridgeCard}>
                    <View style={styles.weighbridgeIcon}><RefreshCwIcon color="#2563EB" width={64} height={64} /></View>
                    <Text style={styles.weighbridgeText}>Material unloading in progress</Text>
                  </Card>

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Unloading Start Time <Text style={styles.requiredAsterisk}>*</Text>
                      </Text>
                      <TouchableOpacity
                        style={styles.timePickerInput}
                        onPress={() => setShowStartTimePicker(true)}
                      >
                        <Text style={unloadingStartTime ? styles.inputText : styles.inputPlaceholder}>
                          {unloadingStartTime || 'Select start time'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Unloading End Time <Text style={styles.requiredAsterisk}>*</Text></Text>
                      <TouchableOpacity
                        style={styles.timePickerInput}
                        onPress={() => setShowEndTimePicker(true)}
                      >
                        <Text style={unloadingEndTime ? styles.inputText : styles.inputPlaceholder}>
                          {unloadingEndTime || 'Select end time'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </Card>

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Unloading Photos</Text>
                      {unloadingPhotosUri ? (
                        <View style={styles.attachmentContainer}>
                          <View style={styles.attachmentInfo}>
                            <UploadIcon color="#004080" width={20} height={20} />
                            <Text style={styles.attachmentName} numberOfLines={1}>{unloadingPhotosName || 'Unloading Photo'}</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setUnloadingPhotosUri(null);
                              setUnloadingPhotosName('');
                            }}
                            style={styles.removeAttachmentButton}
                          >
                            <Text style={styles.removeAttachmentText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.attachmentButton}
                          onPress={() => setShowUnloadingPhotosPicker(true)}
                        >
                          <UploadIcon color="#004080" width={20} height={20} />
                          <Text style={styles.attachmentButtonText}>Upload Unloading Photos</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>

                  <Button onPress={handleUnloadingProcessNext} variant="default" style={[styles.nextButton, { width: '100%' }]}>
                    <View style={styles.buttonContent}><Text style={styles.buttonText}>Next: Documents Check</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
          )}

          {/* Documents Check */}
          {currentStep === 'documents-check' && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>
                  <Card style={styles.docCard}>
                    <View style={styles.docHeader}><FileTextIcon color="#F97316" width={20} height={20} /><Text style={styles.docTitle}>E-way Bill</Text></View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>E-way Bill Number</Text>
                      <TextInput value={ewayBillNumber} onChangeText={setEwayBillNumber} placeholder="Enter E-way Bill number" maxLength={20} style={styles.input} autoComplete="off" autoCorrect={false} />
                    </View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Validity Date</Text>
                      <View style={styles.inputRow}>
                        <TouchableOpacity
                          style={[styles.timePickerInput, styles.inputFlex]}
                          onPress={() => setShowEwayBillDatePicker(true)}
                        >
                          <Text style={ewayBillValidity ? styles.inputText : styles.inputPlaceholder}>
                            {ewayBillValidity || 'Select Validity Date'}
                          </Text>
                        </TouchableOpacity>
                        {ewayBillValidity && (
                          <TouchableOpacity
                            onPress={() => setEwayBillValidity('')}
                            style={styles.clearButton}
                          >
                            <XIcon color="#FFFFFF" width={20} height={20} />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Upload E-way Bill Document</Text>
                      {ewayBillDocUri ? (
                        <View style={styles.attachmentContainer}>
                          <View style={styles.attachmentInfo}>
                            <UploadIcon color="#003366" width={20} height={20} />
                            <Text style={styles.attachmentName} numberOfLines={1}>{ewayBillDocName || 'E-way Bill Document'}</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setEwayBillDocUri(null);
                              setEwayBillDocName('');
                            }}
                            style={styles.removeAttachmentButton}
                          >
                            <Text style={styles.removeAttachmentText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.attachmentButton}
                          onPress={() => setShowEwayBillDocPicker(true)}
                        >
                          <UploadIcon color="#004080" width={20} height={20} />
                          <Text style={styles.attachmentButtonText}>Upload E-way Bill Document</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>

                  <Card style={styles.docCard}>
                    <View style={styles.docHeader}><ClipboardCheckIcon color="#2563EB" width={20} height={20} /><Text style={styles.docTitle}>Supplier DC/Invoice</Text></View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Supplier DC/Inv No. <Text style={styles.required}>*</Text></Text>
                      <TextInput value={deliveryBillNumber} onChangeText={setDeliveryBillNumber} placeholder="Enter Supplier DC/Invoice No." maxLength={20} style={styles.input} autoComplete="off" autoCorrect={false} />
                    </View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Supplier DC/Inv Date <Text style={styles.required}>*</Text></Text>
                      <View style={styles.inputRow}>
                        <TouchableOpacity
                          style={[styles.timePickerInput, styles.inputFlex]}
                          onPress={() => setShowSupplierDCDatePicker(true)}
                        >
                          <Text style={dcNumber ? styles.inputText : styles.inputPlaceholder}>
                            {dcNumber || 'Select Supplier DC/Invoice Date'}
                          </Text>
                        </TouchableOpacity>
                        {dcNumber && (
                          <TouchableOpacity
                            onPress={() => setDcNumber('')}
                            style={styles.clearButton}
                          >
                            <XIcon color="#FFFFFF" width={20} height={20} />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Upload Supplier DC/Invoice<Text style={styles.required}>*</Text></Text>
                      {/* <Text style={styles.label}>Upload Supplier DC/Invoice *</Text> */}
                      {supplierDCUri ? (
                        <View style={styles.attachmentContainer}>
                          <View style={styles.attachmentInfo}>
                            <UploadIcon color="#004080" width={20} height={20} />
                            <Text style={styles.attachmentName} numberOfLines={1}>{supplierDCName || 'Supplier DC/Invoice Document'}</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setSupplierDCUri(null);
                              setSupplierDCName('');
                            }}
                            style={styles.removeAttachmentButton}
                          >
                            <Text style={styles.removeAttachmentText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.attachmentButton}
                          onPress={() => setShowSupplierDCDocPicker(true)}
                        >
                          <UploadIcon color="#004080" width={20} height={20} />
                          <Text style={styles.attachmentButtonText}>Upload Supplier DC/Invoice</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>

                  <Button onPress={handleDocumentsCheckNext} variant="default" style={[styles.nextButton, { width: '100%', backgroundColor: '#004080' }]}>
                    <View style={styles.buttonContent}><Text style={styles.buttonText}>Next: Empty Vehicle Weighbridge</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
          )}

          {/* Empty Weighbridge */}
          {currentStep === 'empty-weighbridge' && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>
                  <View style={styles.stepTitleContainer}>
                    <Text style={styles.stepTitle}>Empty Vehicle Weighbridge</Text>
                    <Text style={styles.stepSubtitle}>Upload weighbridge bill and enter weight details</Text>
                  </View>

                  <Card style={styles.summaryCard}>
                    <View style={styles.summaryRow}>
                      <View><Text style={styles.summaryTitle}>Loaded Weight</Text><Text style={styles.summaryValue}>{loadedWeight} KG</Text></View>
                      <PackageIcon color="#2563EB" width={20} height={20} />
                    </View>
                  </Card>

                  <Card style={styles.weighbridgeCard}>
                    <View style={styles.weighbridgeIcon}><PackageIcon color="#004080" width={64} height={64} /></View>
                    <Text style={styles.weighbridgeText}>Position empty vehicle on weighbridge</Text>
                  </Card>

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Empty Vehicle Weight (in KG)</Text>
                      <TextInput value={emptyWeight} onChangeText={setEmptyWeight} placeholder="e.g., 8000" keyboardType="numeric" style={[styles.input, styles.inputLarge]} autoComplete="off" autoCorrect={false} />
                    </View>
                  </Card>

                  {emptyWeight && loadedWeight && (
                    <Card style={styles.netWeightCard}>
                      <Text style={styles.netWeightLabel}>Calculated Net Weight</Text>
                      <Text style={styles.netWeightValue}>{(parseFloat(loadedWeight) - parseFloat(emptyWeight)).toFixed(2)} KG</Text>
                      <Text style={styles.netWeightSubtext}>Loaded ({loadedWeight} KG) - Empty ({emptyWeight} KG)</Text>
                    </Card>
                  )}

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Upload Weighbridge Bill Photo/Document</Text>
                      {emptyWeighbridgeBillUri ? (
                        <View style={styles.attachmentContainer}>
                          <View style={styles.attachmentInfo}>
                            <UploadIcon color="#004080" width={20} height={20} />
                            <Text style={styles.attachmentName} numberOfLines={1}>{emptyWeighbridgeBillName || 'Empty Weighbridge Bill'}</Text>
                          </View>
                          <TouchableOpacity
                            onPress={() => {
                              setEmptyWeighbridgeBillUri(null);
                              setEmptyWeighbridgeBillName('');
                            }}
                            style={styles.removeAttachmentButton}
                          >
                            <Text style={styles.removeAttachmentText}>Remove</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity
                          style={styles.attachmentButton}
                          onPress={() => setShowEmptyWeighbridgePicker(true)}
                        >
                          <UploadIcon color="#004080" width={20} height={20} />
                          <Text style={styles.attachmentButtonText}>Upload Weighbridge Bill Photo/Document</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  </Card>

                  <Button onPress={handleEmptyWeighbridgeNext} variant="default" style={[styles.nextButton, { width: '100%', backgroundColor: '#004080' }]}>
                    <View style={styles.buttonContent}><Text style={styles.buttonText}>Next: Select Materials from POs</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
          )}


          {/* Material Details */}
          {currentStep === 'material-details' && currentItem && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>
                  {/* Receiving Location Field - Fixed for all items */}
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

                  <Card style={styles.currentItemCard}>
                    <View style={styles.currentItemHeader}>
                      {/* {currentItem.poReferencePhoto && <Image source={{ uri: currentItem.poReferencePhoto }} style={styles.currentItemImage} />} */}
                      <View style={styles.currentItemInfo}>
                        <Text style={styles.currentItemName}>{currentItem.materialName}</Text>
                        <Text style={styles.vendorText}>{currentItem.vendor}</Text>
                        <View style={styles.currentItemMeta}>
                          <View style={styles.poBadge}><Text style={styles.poBadgeText}>{currentItem.poNumber}</Text></View>
                          {/* <Text style={styles.vendorText}>{currentItem.vendor}</Text> */}
                        </View>
                        <Text style={styles.balanceInfo}>Balance: {currentItem.balanceQty} {currentItem.unit}</Text>
                      </View>
                    </View>
                  </Card>

                  {netWeight && (
                    <Card style={styles.summaryCard}>
                      <View style={styles.summaryRow}>
                        <View style={{ flex: 1 }}><Text style={styles.summaryTitle}>Total Net Weight</Text><Text style={styles.summaryValue}>{netWeight} KG</Text></View>
                        <PackageIcon color="#004080" width={26} height={26} />
                      </View>
                    </Card>
                  )}

                  <Card style={styles.formCard}>
                    <View style={styles.formGroup}>
                      <Text style={styles.label}>Received Quantity <Text style={styles.required}>*</Text></Text>
                      <View style={styles.quantityRow}>
                        <TextInput value={currentItem.receivingQty || ''} onChangeText={updateItemQuantity} placeholder="Enter quantity" keyboardType="numeric" style={[styles.input, styles.inputFlex]} autoComplete="off" autoCorrect={false} />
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

                  <View style={styles.progressDots}>
                    {selectedItems.map((_, idx) => (
                      <View key={idx} style={[styles.dot, idx === currentItemIndex ? styles.dotActive : idx < currentItemIndex ? styles.dotComplete : styles.dotInactive]} />
                    ))}
                  </View>

                  <Button onPress={handleMaterialDetailsNext} variant="default" style={[styles.nextButton, { width: '100%', backgroundColor: '#004080' }]}>
                    <View style={styles.buttonContent}><Text style={styles.buttonText}>Next: Quality Check</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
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
                      <View style={styles.poBadge}><Text style={styles.poBadgeText}>{currentItem.poNumber} {formatDate(currentItem.poDate)}</Text></View>
                    </View>
                    <Text style={styles.vendorText}>{currentItem.vendor}</Text>
                    <Text style={styles.currentItemName}>{currentItem.materialName}</Text>
                    <Text style={styles.balanceInfo}>Balance: {currentItem.balanceQty} {currentItem.unit}</Text>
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

                  {/* <View style={styles.qualityButtons}>
              <TouchableOpacity onPress={() => updateItemQuality('approved', currentItem.qualityRemarks || '')} style={[styles.qualityButton, currentItem.qualityStatus === 'approved' && styles.qualityButtonApproved]}>
                <View style={[styles.qualityIconContainer, currentItem.qualityStatus === 'approved' && styles.qualityIconContainerActive]}>
                  <CheckCircle2Icon color={currentItem.qualityStatus === 'approved' ? '#FFFFFF' : '#047857'} width={24} height={24} />
                </View>
                <View>
                  <Text style={[styles.qualityButtonTitle, currentItem.qualityStatus === 'approved' && styles.qualityButtonTitleActive]}>Approved</Text>
                  <Text style={[styles.qualityButtonSubtitle, currentItem.qualityStatus === 'approved' && styles.qualityButtonSubtitleActive]}>Material meets quality standards</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => updateItemQuality('rejected', currentItem.qualityRemarks || '')} style={[styles.qualityButton, currentItem.qualityStatus === 'rejected' && styles.qualityButtonRejected]}>
                <View style={[styles.qualityIconContainer, currentItem.qualityStatus === 'rejected' && styles.qualityIconContainerActive]}>
                  <AlertCircleIcon color={currentItem.qualityStatus === 'rejected' ? '#FFFFFF' : '#DC2626'} width={24} height={24} />
                </View>
                <View>
                  <Text style={[styles.qualityButtonTitle, currentItem.qualityStatus === 'rejected' && styles.qualityButtonTitleActive]}>Rejected</Text>
                  <Text style={[styles.qualityButtonSubtitle, currentItem.qualityStatus === 'rejected' && styles.qualityButtonSubtitleActive]}>Material does not meet standards</Text>
                </View>
              </TouchableOpacity>
            </View> */}

                  {/* <Card style={styles.formCard}>
              <View style={styles.formGroup}>
                <Text style={styles.label}>Quality Remarks {currentItem.qualityStatus === 'rejected' && '*'}</Text>
                <TextInput value={currentItem.qualityRemarks || ''} onChangeText={(v: string) => updateItemQuality(currentItem.qualityStatus || 'approved', v)} placeholder="Enter quality inspection notes..." multiline numberOfLines={4} style={[styles.input, styles.textArea]} autoComplete="off" autoCorrect={false} />
              </View>
            </Card> */}

                  <View style={styles.progressDots}>
                    {selectedItems.map((_, idx) => (
                      <View key={idx} style={[styles.dot, idx === currentItemIndex ? styles.dotActive : idx < currentItemIndex ? styles.dotComplete : styles.dotInactive]} />
                    ))}
                  </View>

                  <Button onPress={handleQualityCheckNext} variant="default" style={[styles.nextButton, { width: '100%', backgroundColor: '#004080' }]}>
                    <View style={styles.buttonContent}><Text style={styles.buttonText}>{currentItemIndex < selectedItems.length - 1 ? 'Next Item: Material Details' : 'Next: Review & Submit'}</Text><ChevronRightIcon color="#FFFFFF" width={20} height={20} /></View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
          )}

          {/* Review & Submit */}
          {currentStep === 'review' && (
            <>
              <KeyboardAwareScrollView
                bottomOffset={62}
                contentContainerStyle={styles.keyboardcontainer}
                style={styles.keyboardcontentContainer}
              >
                <View style={styles.stepContainer}>
                  <Card style={styles.reviewCard}>
                    <Text style={styles.reviewTitle}>GRN Summary</Text>

                    {/* PO Information Section - Supplier, GRN Date, Supplier Date once only */}
                    {/* <View style={styles.reviewSection}>
                
              </View> */}

                    <View style={styles.reviewSection}>
                      <Text style={styles.reviewSectionTitle}>{[...new Set(Object.values(selectedItemsByPO).map(p => p.vendor))].filter(Boolean).join(', ') || '—'}</Text>
                      <Text style={styles.reviewSectionTitle}>Vehicle Details</Text>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Vehicle:</Text><Text style={styles.reviewValue}>{vehicleNumber}</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Driver Name:</Text><Text style={styles.reviewValue}>{driverName}</Text></View>
                      {driverPhone && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Driver Mobile:</Text><Text style={styles.reviewValue}>{driverPhone}</Text></View>}
                    </View>

                    <View style={styles.reviewSection}>
                      <Text style={styles.reviewSectionTitle}>Weighbridge Details</Text>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Loaded Weight:</Text><Text style={styles.reviewValue}>{loadedWeight} KG</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Empty Weight:</Text><Text style={styles.reviewValue}>{emptyWeight} KG</Text></View>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Net Weight:</Text><Text style={styles.reviewValueHighlight}>{netWeight} KG</Text></View>
                    </View>

                    <View style={styles.reviewSection}>
                      <Text style={styles.reviewSectionTitle}>Documents</Text>
                      <View style={styles.reviewRow}><Text style={styles.reviewLabel}>E-way Bill:</Text><Text style={styles.reviewValue}>{ewayBillNumber}</Text></View>
                      {deliveryBillNumber && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Supplier DC/Invoice No.:</Text><Text style={styles.reviewValue}>{deliveryBillNumber}</Text></View>}
                      {dcNumber && <View style={styles.reviewRow}><Text style={styles.reviewLabel}>Supplier DC/Invoice Date:</Text><Text style={styles.reviewValue}>{dcNumber}</Text></View>}
                    </View>

                    <View style={styles.reviewSection}>
                      <Text style={styles.reviewSectionTitle}>Material Items</Text>
                      <Accordion>
                        {Object.values(selectedItemsByPO).map((poGroup, poIdx) => (
                          <AccordionItem
                            key={poGroup.poNumber}
                            title={`${poGroup.poNumber}  |  ${formatDate(poGroup.poDate)}`}
                            defaultOpen={poIdx === 0}
                          >
                            {poGroup.items.map((item, itemIdx) => (
                              <View key={item.id} style={[styles.reviewItemDetails, { marginBottom: 12 }]}>
                                <Text style={[styles.reviewValue, { fontWeight: '600', marginBottom: 6 }]}>{itemIdx + 1}. {item.materialName}</Text>
                                <View style={styles.reviewRow}>
                                  <Text style={styles.reviewLabel}>Balance Qty:</Text>
                                  <Text style={styles.reviewValue}>{item.balanceQty} {item.unit}</Text>
                                </View>
                                <View style={styles.reviewRow}>
                                  <Text style={styles.reviewLabel}>Received Qty:</Text>
                                  <Text style={styles.reviewValue}>{item.receivingQty || '0'} {item.unit}</Text>
                                </View>
                                <View style={styles.reviewRow}>
                                  <Text style={styles.reviewLabel}>Rejected Qty:</Text>
                                  <Text style={styles.reviewValue}>{item.rejectedQty || '0'} {item.unit}</Text>
                                </View>
                                {item.qualityStatus && (
                                  <View style={[styles.qualityStatusBadge, item.qualityStatus === 'approved' ? styles.qualityStatusBadgeApproved : styles.qualityStatusBadgeRejected]}>
                                    <Text style={styles.qualityStatusText}>{item.qualityStatus}</Text>
                                  </View>
                                )}
                                {item.qualityRemarks ? <Text style={styles.reviewItemRemarks}>{item.qualityRemarks}</Text> : null}
                              </View>
                            ))}
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </View>
                  </Card>

                  <Button
                    onPress={handleSubmit}
                    variant="default"
                    style={[
                      styles.submitButton,
                      { width: '100%' },
                      isSubmitting && { opacity: 0.6 }
                    ]}
                    disabled={isSubmitting}
                  >
                    <View style={styles.buttonContent}>
                      {isSubmitting ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color="#FFFFFF"
                            style={{ marginRight: 8 }}
                          />
                          <Text style={styles.buttonText}>Submitting...</Text>
                        </>
                      ) : (
                        <>
                          <CheckIcon
                            color="#FFFFFF"
                            width={20}
                            height={20}
                          />
                          <Text style={styles.buttonText}>
                            Submit GRN for {selectedItems.length} Item(s) from{' '}
                            {Object.keys(selectedItemsByPO).length} PO(s)
                          </Text>
                        </>
                      )}
                    </View>
                  </Button>
                </View>
              </KeyboardAwareScrollView>
            </>
          )}
        </ScrollView>
      )}

      {/* Weighbridge Bill Picker Modal */}
      <Modal
        visible={showWeighbridgePicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowWeighbridgePicker(false)}
      >
        <TouchableOpacity
          style={styles.documentPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowWeighbridgePicker(false)}
        >
          <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select Weighbridge Bill</Text>
              <TouchableOpacity
                onPress={() => setShowWeighbridgePicker(false)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>Choose how you want to add your document</Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.cameraButton]}
                onPress={handleWeighbridgeCameraSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <CameraIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleWeighbridgePdfSelect}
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
                onPress={handleWeighbridgeGallerySelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Select from Gallery</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Choose existing photo</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Empty Weighbridge Bill Picker Modal */}
      <Modal
        visible={showEmptyWeighbridgePicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowEmptyWeighbridgePicker(false)}
      >
        <TouchableOpacity
          style={styles.documentPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowEmptyWeighbridgePicker(false)}
        >
          <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select Empty Weighbridge Bill</Text>
              <TouchableOpacity
                onPress={() => setShowEmptyWeighbridgePicker(false)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>Choose how you want to add your document</Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.cameraButton]}
                onPress={handleEmptyWeighbridgeCameraSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <CameraIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleEmptyWeighbridgePdfSelect}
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
                onPress={handleEmptyWeighbridgeGallerySelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Select from Gallery</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Choose existing photo</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Time Picker Modals */}
      <DropdownModal
        visible={showStartTimePicker}
        onClose={() => setShowStartTimePicker(false)}
        items={timeOptions}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setUnloadingStartTime(item);
          }
          setShowStartTimePicker(false);
        }}
        selectedValue={unloadingStartTime}
        title="Select Start Time"
      />

      <DropdownModal
        visible={showEndTimePicker}
        onClose={() => setShowEndTimePicker(false)}
        items={timeOptions}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setUnloadingEndTime(item);
          }
          setShowEndTimePicker(false);
        }}
        selectedValue={unloadingEndTime}
        title="Select End Time"
      />

      {/* Receiving Location Picker Modal */}
      {(currentStep === 'material-details' || currentStep === 'quality-check') && distinctProjId && showReceivingLocationPicker && (
        <DropdownModal
          visible={showReceivingLocationPicker}
          onClose={() => setShowReceivingLocationPicker(false)}
          items={(() => {
            console.log('Receiving Location Picker Opened - distinctProjId:', distinctProjId);
            const receivingLocationOptions: ReceivingLocation[] = selectByKey('select_receiving_location_list', [distinctProjId]) || [];
            console.log('Receiving Location Options:', receivingLocationOptions);
            // Map to DropdownItem format: use id as id, locationId as label
            return receivingLocationOptions.map(loc => ({
              id: loc.id,
              label: loc.locationId
            }));
          })()}
          onSelect={(item) => {
            if (item && typeof item === 'object' && 'id' in item) {
              setReceivingLocation(item.id); // Store id for API
              setReceivingLocationLabel(item.label); // Store label for display
              console.log('Receiving Location Selected - id:', item.id, 'label:', item.label);
            } else if (item && typeof item === 'string') {
              setReceivingLocation(item);
              // Try to find label from options
              const receivingLocationOptions: ReceivingLocation[] = selectByKey('select_receiving_location_list', [distinctProjId]) || [];
              const foundLocation = receivingLocationOptions.find(loc => loc.id === item);
              if (foundLocation) {
                setReceivingLocationLabel(foundLocation.locationId);
              }
              console.log('Receiving Location Selected (id):', item);
            }
            setShowReceivingLocationPicker(false);
          }}
          selectedValue={receivingLocation}
          title="Select Receiving Location"
        />
      )}

      {/* QC Location Picker Modal */}
      {currentStep === 'quality-check' && currentItem && showQCLocationPicker && (
        <DropdownModal
          visible={showQCLocationPicker}
          onClose={() => setShowQCLocationPicker(false)}
          items={(() => {
            console.log('QC Location Picker Opened - currentItem.projId:', currentItem.projId);
            const qcLocationOptions: QCLocation[] = selectByKey('select_qc_location_list', [currentItem.projId]) || [];
            console.log('QC Location Options:', qcLocationOptions);
            return qcLocationOptions.map(loc => ({
              id: loc.id,
              label: loc.locationId
            }));
          })()}
          onSelect={(item) => {
            if (item && typeof item === 'object' && 'id' in item) {
              updateItemQCLocation(item);
            } else if (item && typeof item === 'string') {
              updateItemQCLocation({ id: item, label: item });
            }
            setShowQCLocationPicker(false);
          }}
          selectedValue={currentItem?.qcLocation || ''}
          title="Select QC Location"
        />
      )}

      {/* Unloading Photos Picker Modal */}
      <Modal
        visible={showUnloadingPhotosPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowUnloadingPhotosPicker(false)}
      >
        <TouchableOpacity
          style={styles.documentPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowUnloadingPhotosPicker(false)}
        >
          <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select Unloading Photo</Text>
              <TouchableOpacity
                onPress={() => setShowUnloadingPhotosPicker(false)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>Choose how you want to add your photo</Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.cameraButton]}
                onPress={handleUnloadingPhotosCameraSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <CameraIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleUnloadingPhotosGallerySelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Select from Gallery</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Choose existing photo</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleUnloadingPhotosPdfSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Upload PDF</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Select PDF document</Text>
                </View>
              </TouchableOpacity>
            </View>


          </View>

        </TouchableOpacity>

      </Modal>

      {/* E-way Bill Date Picker Modal */}
      <DatePickerModal
        visible={showEwayBillDatePicker}
        onClose={() => setShowEwayBillDatePicker(false)}
        onSelect={(date) => {
          const [year, month, day] = date.split("-");
          setEwayBillValidity(`${day}/${month}/${year}`);
          setShowEwayBillDatePicker(false);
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
        title="Select E-way Bill Validity Date"
      />

      {/* Supplier DC/Invoice Date Picker Modal */}
      <DatePickerModal
        visible={showSupplierDCDatePicker}
        onClose={() => setShowSupplierDCDatePicker(false)}
        onSelect={(date) => {
          const [year, month, day] = date.split("-");
          setDcNumber(`${day}/${month}/${year}`);
          setShowSupplierDCDatePicker(false);
        }}
        selectedDate={
          dcNumber
            ? (() => {
              try {
                const [day, month, year] = dcNumber.split("/");
                if (day && month && year) {
                  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                }
              } catch (e) {
              }
              return undefined;
            })()
            : undefined
        }
        maximumDate={new Date()}
        title="Select Supplier DC/Invoice Date"
      />

      {/* E-way Bill Document Picker Modal */}
      <Modal
        visible={showEwayBillDocPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowEwayBillDocPicker(false)}
      >
        <TouchableOpacity
          style={styles.documentPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowEwayBillDocPicker(false)}
        >
          <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select E-way Bill Document</Text>
              <TouchableOpacity
                onPress={() => setShowEwayBillDocPicker(false)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>Choose how you want to add your document</Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.cameraButton]}
                onPress={handleEwayBillDocCameraSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <CameraIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleEwayBillDocGallerySelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Select from Gallery</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Choose existing photo</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleEwayBillPdfSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Upload PDF</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Select PDF document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Supplier DC/Invoice Document Picker Modal */}
      <Modal
        visible={showSupplierDCDocPicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowSupplierDCDocPicker(false)}
      >
        <TouchableOpacity
          style={styles.documentPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowSupplierDCDocPicker(false)}
        >
          <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select Supplier DC/Invoice Document</Text>
              <TouchableOpacity
                onPress={() => setShowSupplierDCDocPicker(false)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>Choose how you want to add your document</Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.cameraButton]}
                onPress={handleSupplierDCCameraSelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <CameraIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={handleSupplierDCPdfSelect}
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
                onPress={handleSupplierDCGallerySelect}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Select from Gallery</Text>
                  <Text style={styles.documentPickerButtonSubtext}>Choose existing photo</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Project Picker Modal */}
      {currentStep === 'item-selection' && (
        <DropdownModal
          visible={showProjectPicker}
          onClose={() => setShowProjectPicker(false)}
          items={projects.map(proj => ({
            id: proj.id,
            label: proj.projectName
          }))}
          onSelect={(item) => {
            if (typeof item === 'string') {
              setSelectedProjectId(item);
            } else if (item && typeof item === 'object' && 'id' in item) {
              setSelectedProjectId(item.id);
            }
            setShowProjectPicker(false);
          }}
          selectedValue={selectedProjectId}
          title="Select Project"
        />
      )}

      {/* Vendor Picker Modal */}
      {currentStep === 'item-selection' && (
        <DropdownModal
          visible={showVendorPicker}
          onClose={() => setShowVendorPicker(false)}
          items={vendors.map(v => ({
            id: v.partymastid,
            label: v.partyid
          }))}
          onSelect={(item) => {
            if (typeof item === 'string') {
              setSelectedVendorId(item);
            } else if (item && typeof item === 'object' && 'id' in item) {
              setSelectedVendorId(item.id);
            }
            setShowVendorPicker(false);
          }}
          selectedValue={selectedVendorId}
          title="Select Vendor"
        />
      )}

      {/* Toast Container */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* GRN Result Modal */}
      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            // Navigate to SiteInventory on success
            router.push('/(inventory)/(dashboard)/SiteInventory');
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 8 },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  progressBarContainer: { width: '100%', height: 8, backgroundColor: 'rgba(255, 255, 255, 0.2)', borderRadius: 4, overflow: 'hidden' },
  progressBar: { height: '100%', backgroundColor: '#FFC107', borderRadius: 4 },
  content: { flex: 1, padding: 8 },
  stepContainer: { gap: 8 },
  stepTitleContainer: { marginBottom: 8 },
  stepTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937' },
  stepSubtitle: { fontSize: 14, color: '#6B7280', marginTop: 4 },
  receiptModeCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 12, padding: 8, borderWidth: 1, borderColor: '#BFDBFE', gap: 8 },
  receiptModeIcon: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#DBEAFE', justifyContent: 'center', alignItems: 'center' },
  receiptModeContent: { flex: 1 },
  receiptModeTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  receiptModeTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  receiptModeDescription: { fontSize: 14, color: '#6B7280', marginBottom: 8 },
  receiptModeTags: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  tag: { backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  tagText: { fontSize: 12, color: '#1D4ED8' },
  helpCard: { padding: 8, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 8 },
  helpTitle: { fontSize: 14, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  helpText: { fontSize: 12, color: '#1E40AF', marginBottom: 4 },
  infoCard: { padding: 8, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 8, marginBottom: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  infoText: { fontSize: 12, color: '#1E40AF', flex: 1 },
  formCard: { padding: 8, backgroundColor: '#FFFFFF', borderRadius: 8, marginBottom: 8 },
  formTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  formGroup: { marginBottom: 0 },
  label: { fontSize: 14, color: '#374151', marginBottom: 4 },
  required: { color: '#DC2626' },
  requiredAsterisk: { color: '#DC2626' },
  qcButtonsRow: { flexDirection: 'row', gap: 8 },
  qcButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  qcButtonActive: {
    backgroundColor: '#004080',
    borderColor: '#004080'
  },
  qcButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280'
  },
  qcButtonTextActive: {
    color: '#FFFFFF'
  },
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
  qcLocationButtonArrow: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  // input: { height: 44, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingHorizontal: 12, fontSize: 14, backgroundColor: '#FFFFFF', color: '#1F2937' },
  input: {
    width: "auto",
    flexGrow: 1,
    flexShrink: 1,
    height: 45,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: "#d8d8d8",
    backgroundColor: "#fff",
    padding: 8,
    marginBottom: 8,
  },
  timePickerInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  inputText: { fontSize: 14, color: '#1F2937', textAlign: 'left' },
  inputPlaceholder: { fontSize: 14, color: '#9CA3AF', textAlign: 'left' },
  inputRow: { flexDirection: 'row', gap: 4 },
  inputFlex: { flex: 1 },
  inputLarge: { fontSize: 18, fontWeight: '600' },
  verifyButton: { paddingHorizontal: 16, height: 44 },
  clearButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 4,
    backgroundColor: '#004080',
    borderRadius: 8,
  },
  buttonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifiedCard: { padding: 8, backgroundColor: '#D1FAE5', borderWidth: 2, borderColor: '#10B981', borderRadius: 8, marginBottom: 8 },
  verifiedHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  verifiedIconContainer: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#047857', justifyContent: 'center', alignItems: 'center' },
  verifiedTitle: { fontSize: 16, fontWeight: '600', color: '#047857' },
  verifiedSubtitle: { fontSize: 14, color: '#059669' },
  verifiedDetails: { gap: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 14, color: '#6B7280' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  nextButton: { height: 48 },
  summaryCard: { padding: 8, backgroundColor: '#F3F4F6', borderRadius: 8 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summaryTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  summarySubtitle: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  summaryValue: { fontSize: 20, fontWeight: 'bold', color: '#1F2937', marginTop: 4 },
  weighbridgeCard: { padding: 24, backgroundColor: '#F1F5F9', borderRadius: 12, alignItems: 'center' },
  weighbridgeIcon: { marginBottom: 12 },
  weighbridgeText: { fontSize: 14, fontWeight: '500', color: '#64748B', textAlign: 'center' },
  netWeightCard: { padding: 8, backgroundColor: '#D1FAE5', borderWidth: 2, borderColor: '#10B981', borderRadius: 8, alignItems: 'center' },
  netWeightLabel: { fontSize: 12, color: '#059669', marginBottom: 4 },
  netWeightValue: { fontSize: 32, fontWeight: 'bold', color: '#047857' },
  netWeightSubtext: { fontSize: 12, color: '#059669', marginTop: 4 },
  docCard: { padding: 8, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  docHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  docTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  searchContainer: { position: 'relative' },
  searchIcon: { position: 'absolute', left: 12, top: 12, zIndex: 1 },
  searchInput: { height: 44, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingLeft: 40, paddingRight: 40, fontSize: 14, backgroundColor: '#FFFFFF', color: '#1F2937' },
  searchClearButton: { position: 'absolute', right: 12, top: 12, zIndex: 1, padding: 4 },
  groupingToggle: { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 8, padding: 4 },
  toggleButton: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  toggleButtonActive: { backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  toggleText: { fontSize: 14, fontWeight: '500', color: '#6B7280' },
  toggleTextActive: { color: '#004080' },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    minWidth: 0,
  },
  filterButtonText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  filterClearButton: {
    padding: 2,
    marginLeft: 8,
  },
  filterChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipActive: { backgroundColor: '#004080' },
  filterChipText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    lineHeight: 16,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  itemSelectionContainer: {
    flex: 1,
    padding: 8,
  },
  itemSelectionContent: {
    flex: 1,
    gap: 8,
  },
  itemsList: {
    flex: 1,
    marginTop: -8,
  },
  itemsListContent: {
    paddingBottom: 8,
  },
  selectionSummary: {
    padding: 12,
    backgroundColor: '#D1FAE5',
    borderWidth: 2,
    borderColor: '#10B981',
    borderRadius: 8,
  },
  selectionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#047857',
  },
  itemCard: { padding: 12, backgroundColor: '#FFFFFF', borderRadius: 8, marginBottom: 8, borderWidth: 2, borderColor: '#E5E7EB' },
  itemCardSelected: { borderColor: '#004080', backgroundColor: '#EFF6FF' },
  itemContent: { flexDirection: 'row', gap: 12 },
  checkbox: { width: 24, height: 24, borderRadius: 4, borderWidth: 2, borderColor: '#D1D5DB', justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  checkboxSelected: { backgroundColor: '#004080', borderColor: '#004080' },
  itemImage: { width: 64, height: 64, borderRadius: 8, backgroundColor: '#F3F4F6' },
  itemDetails: { flex: 1 },
  itemNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#1F2937', flex: 1 },
  duplicateBadge: { backgroundColor: '#FED7AA', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  duplicateBadgeText: { fontSize: 10, fontWeight: '600', color: '#C2410C' },
  itemDescription: { fontSize: 13, color: '#6B7280', marginBottom: 6 },
  itemMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  poBadge: { backgroundColor: '#004080', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, marginTop: 4, flexDirection: 'row', alignItems: 'center' },
  poBadgeText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF' },
  vendorText: { fontSize: 12, color: '#6B7280' },
  balanceText: { fontSize: 12, fontWeight: '600', color: '#F97316' },
  poGroupCard: { marginBottom: 8, overflow: 'hidden', borderRadius: 8 },
  poHeader: { backgroundColor: '#004080', padding: 12 },
  poNumber: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', marginBottom: 4 },
  poVendor: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' },
  poItemCard: { padding: 12, backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', flexDirection: 'row', gap: 12 },
  poItemCardSelected: { backgroundColor: '#EFF6FF' },
  poItemDetails: { flex: 1 },
  poItemName: { fontSize: 14, fontWeight: '600', color: '#1F2937', marginBottom: 4 },
  poItemBalance: { fontSize: 12, color: '#F97316' },
  currentItemCard: { padding: 8, backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: '#004080', borderRadius: 8 },
  currentItemHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  currentItemImage: { width: 80, height: 80, borderRadius: 8, backgroundColor: '#FFFFFF' },
  currentItemInfo: { flex: 1 },
  currentItemName: { fontSize: 16, fontWeight: '600', color: '#004080', marginBottom: 4 },
  currentItemDescription: { fontSize: 14, color: '#6B7280', marginBottom: 8 },
  currentItemMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  balanceInfo: { fontSize: 12, fontWeight: '600', color: '#F97316' },
  receivingInfo: { fontSize: 14, color: '#6B7280' },
  quantityRow: { flexDirection: 'row', gap: 8 },
  unitBadge: { width: 80, height: 44, backgroundColor: '#F3F4F6', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  unitText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  progressDots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 32, backgroundColor: '#004080' },
  dotComplete: { backgroundColor: '#10B981' },
  dotInactive: { backgroundColor: '#D1D5DB' },
  qualityButtons: { gap: 8 },
  qualityButton: { padding: 16, borderRadius: 12, borderWidth: 2, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 8 },
  qualityButtonApproved: { backgroundColor: '#047857', borderColor: '#047857' },
  qualityButtonRejected: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  qualityIconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  qualityIconContainerActive: { backgroundColor: 'rgba(255, 255, 255, 0.2)' },
  qualityButtonTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  qualityButtonTitleActive: { color: '#FFFFFF' },
  qualityButtonSubtitle: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  qualityButtonSubtitleActive: { color: 'rgba(255, 255, 255, 0.8)' },
  textArea: { height: 100, textAlignVertical: 'top', paddingTop: 12 },
  reviewCard: { padding: 8, backgroundColor: '#FFFFFF', borderRadius: 8, marginBottom: 8 },
  reviewTitle: { fontSize: 20, fontWeight: 'bold', color: '#1F2937' },
  reviewSection: { marginBottom: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  reviewSectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  reviewLabel: { fontSize: 14, color: '#6B7280' },
  reviewValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  reviewValueHighlight: { fontSize: 16, fontWeight: 'bold', color: '#047857' },
  poReviewGroup: { marginBottom: 12, backgroundColor: '#F9FAFB', padding: 12, borderRadius: 8 },
  poReviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  reviewItemCard: { padding: 12, backgroundColor: '#FFFFFF', borderRadius: 8, marginBottom: 8 },
  reviewItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  reviewItemName: { fontSize: 14, fontWeight: '600', color: '#1F2937', flex: 1, marginBottom: 8 },
  reviewItemDetails: { gap: 6, marginBottom: 8 },
  qualityStatusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  qualityStatusBadgeApproved: { backgroundColor: '#D1FAE5' },
  qualityStatusBadgeRejected: { backgroundColor: '#FEE2E2' },
  qualityStatusText: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },
  reviewItemQty: { fontSize: 13, color: '#6B7280', marginBottom: 4 },
  reviewItemRemarks: { fontSize: 12, color: '#6B7280', fontStyle: 'italic' },
  submitButton: { height: 56, backgroundColor: '#047857' },
  attachmentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderStyle: 'dashed',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  attachmentButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#004080',
  },
  attachmentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  attachmentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  attachmentName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
  },
  removeAttachmentButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  removeAttachmentText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#DC2626',
  },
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
  keyboardcontainer: {
    gap: 0,
    padding: 0,
  },
  keyboardcontentContainer: {
    flex: 1,
    marginBottom: 62
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  loadingMoreContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMoreText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 16,
    textAlign: 'center',
  },
});