import {
  AlertCircleIcon,
  ArrowLeftIcon,
  FileTextIcon,
  PackageIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
  ChevronDownIcon,
  CheckCircle2Icon,
} from '@/components/svg';
import CalendarIcon from '@/components/svg/CalendarIcon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Dropdown from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, TextInput as RNTextInput, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useUserContext } from '@/context/UserContext';
import { insertByKey, selectByKey } from '@/services/sqlitedb/db';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { StockIssueRequestAPI } from '@/services/api/postAPI';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
// import * as ExpoLocation from 'expo-location';

interface StockIssueRequestProps {
  onBack: () => void;
  onSubmit: () => void;
}

interface RequestItem {
  id: string;
  materialName: string;
  requestedQty: string;
  unit: string;
  availableStock: number;
}

interface Project {
  projectmastid: string;
  projid: string;
  branchid: string;
}

interface Location {
  locdetailsid: string;
  locid: string;
}

interface BoqOption {
  tenderboqdetailid: string;
  boqun: string;
  boqqty: number;
  workdqty: number;
  boqalias: string;
}

const normalizeBoqOption = (row: Record<string, unknown>): BoqOption => ({
  tenderboqdetailid: String(row.tenderboqdetailid ?? row.TENDERBOQDETAILID ?? ''),
  boqun: String(row.boqun ?? row.BOQUN ?? ''),
  boqqty: Number(row.boqqty ?? row.BOQQTY ?? 0),
  workdqty: Number(row.workdqty ?? row.WORKDQTY ?? 0),
  boqalias: String(row.boqalias ?? row.BOQALIAS ?? ''),
});

interface Employee {
  empmastid: string;
  empname: string;
}

interface ItemList {
  itemdesc: string;
  itemid: string;
  itemmasterid: string;
  unitid: string;
}

interface StockItem {
  id: string;
  item: string;
  availablestock: number;
  unit: string;
}

export default function StockIssueRequest({ onBack, onSubmit }: StockIssueRequestProps) {
  const router = useRouter();
  const { user } = useUserContext();
  const insets = useSafeAreaInsets();
  const { toasts, showToast, removeToast } = useToast();

  // Filter states
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [workLocation, setWorkLocation] = useState('');
  const [purpose, setPurpose] = useState('');
  // Required Date: same pattern as Due Date in AssignTaskDialog (DD/MM/YYYY, default today)
  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    return `${day}/${month}/${year}`;
  };
  const [requiredDate, setRequiredDate] = useState(getCurrentDate());
  const [remarks, setRemarks] = useState('');
  const [selectedBoqId, setSelectedBoqId] = useState<string>('');
  const [selectedFromLocationId, setSelectedFromLocationId] = useState<string>('');
  const [selectedToLocationId, setSelectedToLocationId] = useState<string>('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [showBoqPicker, setShowBoqPicker] = useState(false);
  const [showFromLocationPicker, setShowFromLocationPicker] = useState(false);
  const [showToLocationPicker, setShowToLocationPicker] = useState(false);
  const [showEmployeePicker, setShowEmployeePicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');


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

  const [items, setItems] = useState<RequestItem[]>([
    {
      id: '1',
      materialName: '',
      requestedQty: '',
      unit: '',
      availableStock: 0,
    },
  ]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [boqOptions, setBoqOptions] = useState<BoqOption[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [toLocations, setToLocations] = useState<Location[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [materials, setMaterials] = useState<StockItem[]>([]);

  useEffect(() => {
    if (!user?.mailid || !user?.rolename) {
      setProjects([]);
      setEmployees([]);
      return;
    }
    try {
      const rows = selectByKey('select_stock_issue_request_projid_filter', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid
      ]) as Project[];

      setProjects(rows ?? []);
    } catch {
      setProjects([]);
    }
  }, [user?.mailid, user?.rolename]);

  useEffect(() => {
    if (!selectedProjectId) {
      setEmployees([]);
      setSelectedEmployeeId('');
      return;
    }
    try {
      // empmast.projid stores projectmastid, not the display PROJID code
      const rows = selectByKey('select_stock_issue_Employee_request_By_filter', [
        selectedProjectId,
      ]) as Employee[];
      const mapped = (rows ?? []).map((row) => ({
        empmastid: String(row.empmastid ?? ''),
        empname: String(row.empname ?? ''),
      }));
      setEmployees(mapped);
      setSelectedEmployeeId('');
    } catch (err) {
      console.warn('[StockIssueRequest] employees fetch failed:', err);
      setEmployees([]);
      setSelectedEmployeeId('');
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (!selectedProjectId) {
      setBoqOptions([]);
      setSelectedBoqId('');
      return;
    }
    try {
      const rows = selectByKey('select_stock_issue_boq_no', [
        selectedProjectId,
      ]) as Record<string, unknown>[];
      setBoqOptions((rows ?? []).map(normalizeBoqOption).filter(b => b.tenderboqdetailid));
      setSelectedBoqId('');
    } catch {
      setBoqOptions([]);
      setSelectedBoqId('');
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (!selectedProjectId) {
      setLocations([]);
      setToLocations([]);
      setMaterials([]);
      return;
    }
    try {
      const rows = selectByKey('select_stock_issue_request_locid_filter', [
        selectedProjectId
      ]) as Location[];
      setLocations(rows ?? []);
    } catch {
      setLocations([]);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    if (!selectedProjectId || !selectedFromLocationId) {
      setToLocations([]);
      return;
    }

    const fromLocation = locations.find(l => l.locdetailsid === selectedFromLocationId);
    if (!fromLocation) {
      setToLocations([]);
      return;
    }

    try {
      const rows = selectByKey('select_stock_issue_request_to_location_filter', [
        selectedProjectId,
        fromLocation.locid,
      ]) as Location[];
      setToLocations(rows ?? []);
    } catch {
      setToLocations([]);
    }
  }, [selectedProjectId, selectedFromLocationId, locations]);


  useEffect(() => {
    if (!user?.mailid || !user?.rolename || !selectedProjectId || !selectedFromLocationId) {
      setMaterials([]);
      return;
    }
    try {
      const rows = selectByKey('select_stock_issue_request_item_list', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
        selectedProjectId,
        selectedFromLocationId,
        500,
        0,
      ]) as any[];

      const mapped: StockItem[] = (rows ?? []).map((row) => ({
        id: String(row.id),
        item: String(row.item),
        availablestock: Number(row.availablestock) || 0,
        unit: String(row.unit ?? ''),
      }));
      setMaterials(mapped);
    } catch {
      setMaterials([]);
    }
  }, [user?.mailid, user?.rolename, selectedProjectId, selectedFromLocationId]);

  // useEffect(() => {
  //   if (!user?.mailid || !user?.rolename) {
  //     setEmployees([]);
  //     return;
  //   }
  //   try {
  //     const rows = selectByKey('select_stock_issue_Employee_request_By_filter', []) as Employee[];
  //     console.log('select_stock_issue_Employee_request_By_filter', rows);
  //     setEmployees(rows ?? []);
  //   } catch {
  //     setEmployees([]);
  //   }
  // }, [user?.mailid, user?.rolename]);

  // console.log('employees', employees);

  // useEffect(() => {
  //   let cancelled = false;
  //   (async () => {
  //     try {
  //       const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
  //       if (cancelled || status !== 'granted') return;
  //       const location = await ExpoLocation.getCurrentPositionAsync({
  //         accuracy: ExpoLocation.Accuracy.Balanced,
  //       });
  //       if (cancelled) return;
  //       setLatitude(location.coords.latitude);
  //       setLongitude(location.coords.longitude);
  //     } catch (e) {
  //       console.warn('Error getting location:', e);
  //     }
  //   })();
  //   return () => { cancelled = true; };
  // }, []);

  const handleAddItem = () => {
    const newItem: RequestItem = {
      id: Date.now().toString(),
      materialName: '',
      requestedQty: '',
      unit: '',
      availableStock: 0
    };
    setItems([...items, newItem]);
  };

  const handleRemoveItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    } else {
      showToast('At least one item is required', 'error');
    }
  };

  const handleItemChange = (id: string, field: keyof RequestItem, value: string) => {
    setItems(items.map(item => {
      if (item.id === id) {
        if (field === 'materialName') {
          const isDuplicate = items.some(existingItem =>
            existingItem.id !== id && existingItem.materialName === value
          );
          if (isDuplicate) {
            showToast('You are selecting same item', 'error');
            return item;
          }
          const material = materials.find(m => m.item === value);
          if (material) {
            return {
              ...item,
              materialName: value,
              unit: material.unit,
              availableStock: material.availablestock,
            };
          }
        }
        return { ...item, [field]: value };
      }
      return item;
    }));
  };

  const saveStockIssueRequestLocally = (
    localTransId: string,
    payload: any,
  ) => {
    try {
      insertByKey('insert_stockissuerequest_post', [
        localTransId,
        payload.projid != null ? String(payload.projid) : '',
        payload.branchid != null ? String(payload.branchid) : '',
        payload.tlocid != null ? String(payload.tlocid) : '',
        payload.flocid != null ? String(payload.flocid) : '',
        payload.empid != null ? String(payload.empid) : '',
        payload.docdate ?? '',
        payload.prodorddate ?? '',
        payload.remarks ?? '',
        payload.narration ?? '',
        payload.ipadd ?? '0.0.0.0',
        payload.created_by ?? '',
        payload.Created_on ?? '',
        payload.latitude != null ? String(payload.latitude) : '',
        payload.longitude != null ? String(payload.longitude) : '',
        payload.boqun ?? '',
        payload.boqalias ?? '',
      ]);

      (payload.details ?? []).forEach((detail: any, index: number) => {
        insertByKey('insert_stockissuerequest_details_post', [
          `${localTransId}_detail_${index}`,
          localTransId,
          detail.itemid != null ? String(detail.itemid) : '',
          detail.qty != null ? String(detail.qty) : '',
          detail.unit ?? '',
          detail.issuedqty != null ? String(detail.issuedqty) : '0',
          detail.receiptqty != null ? String(detail.receiptqty) : '0',
        ]);
      });
    } catch (err) {
      console.error('saveStockIssueRequestLocally error', err);
      throw err;
    }
  };

  const handleSubmitRequest = async () => {
    // Validation
    if (!selectedProjectId.trim()) {
      showToast('Please select a valid Project Id', 'error');
      return;
    }
    if (!selectedBoqId.trim()) {
      showToast('Please select a valid BOQ No', 'error');
      return;
    }
    if (!selectedFromLocationId.trim()) {
      showToast('Please select a valid From location', 'error');
      return;
    }

    if (!selectedToLocationId.trim()) {
      showToast('Please select a valid To location', 'error');
      return;
    }
    if (!selectedEmployeeId.trim()) {
      showToast('Please select Request By', 'error');
      return;
    }
    if (!purpose.trim()) {
      showToast('Please enter Purpose', 'error');
      return;
    }
    if (!requiredDate) {
      showToast('Please select Required Date', 'error');
      return;
    }

    const hasEmptyItemId = items.some(item => !item.materialName);
    if (hasEmptyItemId) {
      showToast('Please select Item Id', 'error');
      return;
    }

    const hasEmptyRequestedQty = items.some(item => !item.requestedQty);
    if (hasEmptyRequestedQty) {
      showToast('Please enter Requested Qty', 'error');
      return;
    }

    const hasExcessiveQty = items.some(item =>
      parseFloat(item.requestedQty) > item.availableStock
    );
    if (hasExcessiveQty) {
      showToast('Requested qty is more then Available stock', 'error');
      return;
    }
    setIsSubmitting(true);

    try {
      // let currentLat = latitude;
      // let currentLng = longitude;
      // if (currentLat == null || currentLng == null) {
      //   try {
      //     const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      //     if (status === 'granted') {
      //       const location = await ExpoLocation.getCurrentPositionAsync({
      //         accuracy: ExpoLocation.Accuracy.Balanced,
      //       });
      //       currentLat = location.coords.latitude;
      //       currentLng = location.coords.longitude;
      //       setLatitude(currentLat);
      //       setLongitude(currentLng);
      //     }
      //   } catch (e) {
      //     console.warn('Error getting location on submit:', e);
      //   }
      // }
      const currentLat: number | null = null;
      const currentLng: number | null = null;
      const docdate = requiredDate.split('/').join('-');
      const sysdate = (() => {
        const n = new Date();
        const pad = (x: number) => String(x).padStart(2, '0');
        return `${pad(n.getDate())}-${pad(n.getMonth() + 1)}-${n.getFullYear()}`;
      })();
      const details = items
        .filter(item => item.materialName && item.requestedQty)
        .map(item => {
          const material = materials.find(m => m.item === item.materialName);
          const itemid = material ? Number(material.id) : 0;
          return {
            issuedqty: 0,
            receiptqty: 0,
            itemid,
            qty: Number(item.requestedQty) || 0,
            unit: item.unit,
          };
        });

      const payload = {
        projid: Number(selectedProjectId) || 0,
        branchid: Number(selectedBranchId) || 0,
        tlocid: Number(selectedToLocationId) || 0,
        flocid: Number(selectedFromLocationId) || 0,
        empid: Number(selectedEmployeeId) || 0,
        docdate: sysdate,
        prodorddate: docdate,
        remarks,
        narration: purpose,
        ipadd: '0.0.0.0',
        created_by: user?.mailid ?? '',
        latitude: currentLat,
        longitude: currentLng,
        boqun:selectedBoqId,
        boqalias:boqOptions.find(b => b.tenderboqdetailid === selectedBoqId)?.boqalias ?? '',
        details,
        Created_on: (() => {
          const now = new Date();
          const pad = (n: number) => String(n).padStart(2, '0');
          return `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        })(),
      };
      const response = await StockIssueRequestAPI(payload);
      if (response) {
        setResultModalType('success');
        setResultModalTitle('Stock Issue Request Created Successfully!');
        setResultModalMessage('Your Stock Issue Request has been created and submitted successfully.');
        setShowResultModal(true);
      } else {
        // API returned a falsy response (e.g., network failure inside the API).
        // Save the entry locally so it can be synced later.
        try {
          const localTransId = `stock_issue_request_${Date.now()}`;
          saveStockIssueRequestLocally(localTransId, payload);
          setResultModalType('success');
          setResultModalTitle('Stock Issue Request Saved Locally');
          setResultModalMessage('Stock Issue Request saved locally. It will sync automatically when you are back online.');
          setShowResultModal(true);
        } catch (saveError) {
          console.error('Stock Issue Request local save error:', saveError);
          setResultModalType('error');
          setResultModalTitle('Stock Issue Request Creation Failed');
          setResultModalMessage('Unable to create Stock Issue Request. Please contact the administrator for assistance.');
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
        setResultModalType('error');
        setResultModalTitle('Stock Issue Request Creation Failed');
        setResultModalMessage(
          errorMsg.includes('HTTP 401')
            ? 'Authentication failed. Please login again and try creating the Stock Issue Request.'
            : 'Your session has expired. Please login again and try creating the Stock Issue Request.'
        );
        setShowResultModal(true);
      } else {
        // For network/server errors, save offline for retry.
        try {
          const localTransId = `stock_issue_request_${Date.now()}`;
          // let currentLat = latitude;
          // let currentLng = longitude;
          const currentLat: number | null = null;
          const currentLng: number | null = null;
          const docdateFallback = requiredDate.split('/').join('-');
          const sysdateFallback = (() => {
            const n = new Date();
            const pad = (x: number) => String(x).padStart(2, '0');
            return `${pad(n.getDate())}-${pad(n.getMonth() + 1)}-${n.getFullYear()}`;
          })();
          const createdOnFallback = (() => {
            const now = new Date();
            const pad = (n: number) => String(n).padStart(2, '0');
            return `${pad(now.getDate())}-${pad(now.getMonth() + 1)}-${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
          })();
          const fallbackDetails = items
            .filter(item => item.materialName && item.requestedQty)
            .map(item => {
              const material = materials.find(m => m.item === item.materialName);
              const itemid = material ? Number(material.id) : 0;
              return {
                issuedqty: 0,
                receiptqty: 0,
                itemid,
                qty: Number(item.requestedQty) || 0,
                unit: item.unit,
              };
            });
          const fallbackPayload: any = {
            projid: Number(selectedProjectId) || 0,
            branchid: Number(selectedBranchId) || 0,
            tlocid: Number(selectedToLocationId) || 0,
            flocid: Number(selectedFromLocationId) || 0,
            empid: Number(selectedEmployeeId) || 0,
            docdate: sysdateFallback,
            prodorddate: docdateFallback,
            remarks,
            narration: purpose,
            ipadd: '0.0.0.0',
            created_by: user?.mailid ?? '',
            latitude: currentLat,
            longitude: currentLng,
            boqun: selectedBoqId,
            boqalias: boqOptions.find(b => b.tenderboqdetailid === selectedBoqId)?.boqalias ?? '',
            details: fallbackDetails,
            Created_on: createdOnFallback,
          };
          saveStockIssueRequestLocally(localTransId, fallbackPayload);
          setResultModalType('success');
          setResultModalTitle('Stock Issue Request Saved Locally');
          setResultModalMessage('Stock Issue Request saved locally. It will sync automatically when you are back online.');
          setShowResultModal(true);
        } catch (saveError) {
          console.error('Stock Issue Request local save error:', saveError);
          setResultModalType('error');
          setResultModalTitle('Stock Issue Request Save Error');
          let errorMessage = 'An unexpected error occurred while creating Stock Issue Request.';
          if (errorMsg) {
            if (errorMsg.includes('HTTP 400')) {
              errorMessage = 'Invalid data provided. Please check all fields and try again.';
            } else if (errorMsg.includes('HTTP 500') || errorMsg.includes('HTTP 503')) {
              errorMessage = 'Server error occurred. Please contact the administrator for assistance.';
            } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
              errorMessage = 'Network error. Please check your internet connection and try again.';
            } else {
              errorMessage = errorMsg.length > 100
                ? 'An error occurred while creating Stock Issue Request. Please contact the administrator for assistance.'
                : errorMsg;
            }
          }
          setResultModalMessage(errorMessage);
          setShowResultModal(true);
        }
      }
    } finally {
      setIsSubmitting(false);
    }

  };

  const onChangeProject = (item: any) => {
    setSelectedProjectId(item?.id);
    setSelectedBranchId(item?.branchid);
    setSelectedBoqId('');
    setSelectedFromLocationId('');
    setSelectedToLocationId('');
    setSelectedEmployeeId('');
  }
  const onChangeEmployee = (item: any) => {
    if (!item) {
      setSelectedEmployeeId('');
      return;
    }
    const id = typeof item === 'string' ? item : item?.id;
    const employeeId = String(id ?? '');
    setSelectedEmployeeId(employeeId);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Stock Issue Request</Text>
            <Text style={styles.headerSubtitle}>Request materials from store</Text>
          </View>
        </View>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={62}
        style={styles.container}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={true}
      >
        {/* Request Details */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <FileTextIcon width={20} height={20} color="#003366" />
            <Text style={styles.cardTitle}>Request Details</Text>
          </View>
          {/* Project Dropdown */}
          <Text style={styles.label}>
            Project Id <Text style={styles.required}>*</Text>
          </Text>
          <View style={styles.formFields}>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowProjectPicker(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.filterButtonText} numberOfLines={1}>
                {projects.find(p => p.projectmastid === selectedProjectId)?.projid || 'Select Project'}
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

            <View>
              <Text style={styles.label}>
                From Location <Text style={styles.required}>*</Text>
              </Text>
              <TouchableOpacity
                style={[styles.filterButton, !selectedProjectId && styles.filterButtonDisabled]}
                onPress={() => selectedProjectId && setShowFromLocationPicker(true)}
                activeOpacity={0.7}
                disabled={!selectedProjectId}
              >
                <Text style={[styles.filterButtonText, !selectedProjectId && styles.filterButtonTextDisabled]} numberOfLines={1}>
                  {locations.find(l => l.locdetailsid === selectedFromLocationId)?.locid || 'Select Location'}
                </Text>
                {selectedFromLocationId && locations.some(l => l.locdetailsid === selectedFromLocationId) ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      setSelectedFromLocationId('');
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
            <View>
              <Text style={styles.label}>
                To Location <Text style={styles.required}>*</Text>
              </Text>
              <TouchableOpacity
                style={[styles.filterButton, !selectedProjectId && styles.filterButtonDisabled]}
                onPress={() => selectedProjectId && setShowToLocationPicker(true)}
                activeOpacity={0.7}
                disabled={!selectedProjectId}
              >
                <Text style={[styles.filterButtonText, !selectedProjectId && styles.filterButtonTextDisabled]} numberOfLines={1}>
                  {locations.find(l => l.locdetailsid === selectedToLocationId)?.locid || 'Select Location'}
                </Text>
                {selectedToLocationId && locations.some(l => l.locdetailsid === selectedToLocationId) ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      setSelectedToLocationId('');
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

            <View>
              <Text style={styles.label}>
                BOQ No <Text style={styles.required}>*</Text>
              </Text>
              <TouchableOpacity
                style={[styles.filterButton, !selectedProjectId && styles.filterButtonDisabled]}
                onPress={() => selectedProjectId && setShowBoqPicker(true)}
                activeOpacity={0.7}
                disabled={!selectedProjectId}
              >
                <Text style={[styles.filterButtonText, !selectedProjectId && styles.filterButtonTextDisabled]} numberOfLines={1}>
                  {boqOptions.find(b => b.tenderboqdetailid === selectedBoqId)?.boqun || 'Select BOQ No'}
                </Text>
                {selectedBoqId && boqOptions.some(b => b.tenderboqdetailid === selectedBoqId) ? (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation();
                      setSelectedBoqId('');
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

            <View>
              <Text style={styles.label}>
                BOQ Alias <Text style={styles.required}>*</Text>
              </Text>
              <RNTextInput
                value={
                  boqOptions.find(b => b.tenderboqdetailid === selectedBoqId)?.boqalias ?? ''
                }
                editable={false}
                placeholder={selectedBoqId ? 'No BOQ Alias available' : 'Select BOQ No to view BOQ Alias....'}
                style={[styles.textarea, styles.disabledInput]}
                multiline
                numberOfLines={3}
              />
            </View>
            
            <View>
              <Text style={styles.label}>
                Request By <Text style={styles.required}>*</Text>
              </Text>
              {/* <Dropdown
                data={employees.map(emp => ({
                  label: emp.empname,
                  value: String(emp.empmastid),
                }))}
                value={selectedEmployeeId}
                onSelect={(item) => setSelectedEmployeeId(String(item.value))}
                placeholder="Select Employee"
              /> */}
              <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowEmployeePicker(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.filterButtonText} numberOfLines={1}>
                {employees.find(e => e.empmastid === selectedEmployeeId)?.empname || 'Select Employee'}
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

            <View>
              <Text style={styles.label}>
                Purpose <Text style={styles.required}>*</Text>
              </Text>
              <RNTextInput
                value={purpose}
                onChangeText={setPurpose}
                placeholder="Describe the purpose of material requirement..."
                style={styles.textarea}
                multiline
                numberOfLines={3}
              />
            </View>

            <View>
              <Text style={styles.label}>
                Required Date <Text style={styles.required}>*</Text>
              </Text>
              <TouchableOpacity
                onPress={() => setShowDatePicker(true)}
                style={styles.dateInput}
              >
                <Text
                  style={[
                    styles.dateText,
                    !requiredDate && styles.datePlaceholder,
                  ]}
                >
                  {requiredDate || 'DD/MM/YYYY'}
                </Text>
                <CalendarIcon width={18} height={18} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        

        {/* Material Items */}
        <Card style={styles.card}>
          <View style={styles.materialHeader}>
            <View style={styles.cardHeader}>
              <PackageIcon width={20} height={20} color="#003366" />
              <Text style={styles.cardTitle}>Material Items</Text>
            </View>
            <Button onPress={handleAddItem} style={styles.addButton}>
              <PlusIcon width={16} height={16} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Add Item</Text>
            </Button>
          </View>

          <View style={styles.itemsList}>
            {items.map((item, index) => (
              <Card key={item.id} style={styles.itemCard}>
                <View style={styles.itemHeader}>
                  <Text style={styles.itemTitle}>Item {index + 1}</Text>
                  {items.length > 1 && (
                    <TouchableOpacity
                      onPress={() => handleRemoveItem(item.id)}
                      style={styles.removeButton}
                    >
                      <Trash2Icon width={16} height={16} color="#DC2626" />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.itemFields}>
                  <View>
                    <Text style={styles.itemLabel}>Material Name</Text>
                    <Dropdown
                      data={materials.map(m => ({
                        label: m.item,
                        value: m.item,
                      }))}
                      value={item.materialName}
                      onSelect={(selectedItem) => handleItemChange(item.id, 'materialName', selectedItem.value as string)}
                      placeholder="Select material"
                      searchable
                      searchPlaceholder="Search material"
                    />
                  </View>

                  {item.materialName && (
                    <>
                      <View style={styles.qtyRow}>
                        <View style={styles.qtyHalf}>
                          <Text style={styles.itemLabel}>Requested Qty</Text>
                          <Input
                            value={item.requestedQty}
                            onChangeText={(value: string) => handleItemChange(item.id, 'requestedQty', value)}
                            placeholder="0"
                            keyboardType="numeric"
                          />
                        </View>
                        <View style={styles.qtyHalf}>
                          <Text style={styles.itemLabel}>Unit</Text>
                          <Input
                            value={item.unit}
                            editable={false}
                            style={styles.disabledInput}
                          />
                        </View>
                      </View>

                      <View style={styles.stockInfo}>
                        <Text style={styles.stockLabel}>Available Stock:</Text>
                        <Text style={styles.stockValue}>
                          {item.availableStock} {item.unit}
                        </Text>
                      </View>

                      {item.requestedQty && parseFloat(item.requestedQty) > item.availableStock && (
                        <View style={styles.errorBox}>
                          <AlertCircleIcon width={16} height={16} color="#DC2626" />
                          <Text style={styles.errorText}>
                            Requested qty is more then Available stock
                          </Text>
                        </View>
                      )}
                    </>
                  )}
                </View>
              </Card>
            ))}
          </View>
        </Card>

        {/* Additional Remarks */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Additional Remarks</Text>
          <RNTextInput
            value={remarks}
            onChangeText={setRemarks}
            placeholder="Any additional notes or special requirements..."
            style={styles.textarea}
            multiline
            numberOfLines={3}
          />
        </Card>

        {/* Info Box */}
        <Card style={styles.infoCard}>
          <View style={styles.infoContent}>
            <AlertCircleIcon width={20} height={20} color="#2563EB" />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoTitle}>Approval Required</Text>
              <Text style={styles.infoText}>
                This request will be sent to the Store Manager for approval.
                You will be notified once the request is  approved or rejected.
              </Text>
            </View>
          </View>
        </Card>

        {/* Submit Button */}
        <Button
          onPress={handleSubmitRequest}
          style={styles.submitButton}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Submitting...</Text>
            </>
          ) : (
            <>
              <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Submit Request</Text>
            </>
          )}
        </Button>
      </KeyboardAwareScrollView>


      {/* Dropdown Modals */}
      {/* Date Picker Modal - same pattern as AssignTaskDialog Due Date */}
      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={(date) => {
          const [year, month, day] = date.split('-');
          setRequiredDate(`${day}/${month}/${year}`);
          setShowDatePicker(false);
        }}
        selectedDate={
          requiredDate
            ? (() => {
              try {
                const [day, month, year] = requiredDate.split('/');
                if (day && month && year) {
                  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                }
              } catch (e) { }
              return undefined;
            })()
            : undefined
        }
        minimumDate={new Date()}
      />

      <DropdownModal
        visible={showProjectPicker}
        onClose={() => setShowProjectPicker(false)}
        items={projects.map(proj => ({
          id: proj.projectmastid,
          label: proj.projid,
          branchid: proj.branchid
        }))}
        // onSelect={(item) => {
        //   if (typeof item === 'string') {
        //     setSelectedProjectId(item);
        //   } else if (item && typeof item === 'object' && 'id' in item) {
        //     setSelectedProjectId(item.id);
        //   }
        //   setShowProjectPicker(false);
        // }}
        onSelect={(item) => {
          onChangeProject(item); setShowProjectPicker(false);
        }}
        selectedValue={selectedProjectId}
        title="Select Project"
      />

      <DropdownModal
        visible={showBoqPicker}
        onClose={() => setShowBoqPicker(false)}
        items={boqOptions.map(boq => ({
          id: boq.tenderboqdetailid,
          label: boq.boqun,
        }))}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setSelectedBoqId(item);
          } else if (item && typeof item === 'object' && 'id' in item) {
            setSelectedBoqId(item.id);
          }
          setShowBoqPicker(false);
        }}
        selectedValue={selectedBoqId}
        title="Select BOQ No"
      />

      <DropdownModal
        visible={showFromLocationPicker}
        onClose={() => setShowFromLocationPicker(false)}
        items={locations.map(loc => ({
          id: loc.locdetailsid,
          label: loc.locid
        }))}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setSelectedFromLocationId(item);
          } else if (item && typeof item === 'object' && 'id' in item) {
            setSelectedFromLocationId(item.id);
          }
          setSelectedToLocationId('');
          setShowFromLocationPicker(false);
        }}
        selectedValue={selectedFromLocationId}
        title="Select From Location"
      />
      <DropdownModal
        visible={showToLocationPicker}
        onClose={() => setShowToLocationPicker(false)}
        items={toLocations.map(loc => ({
          id: loc.locdetailsid,
          label: loc.locid
        }))}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setSelectedToLocationId(item);
          } else if (item && typeof item === 'object' && 'id' in item) {
            setSelectedToLocationId(item.id);
          }
          setShowToLocationPicker(false);
        }}
        selectedValue={selectedToLocationId}
        title="Select Location"
      />
      <DropdownModal
        visible={showEmployeePicker}
        onClose={() => setShowEmployeePicker(false)}
        items={employees.map(emp => ({
          id: String(emp.empmastid),
          label: emp.empname,
        }))}
        onSelect={(item) => {
          onChangeEmployee(item); setShowEmployeePicker(false);
        }}
        selectedValue={selectedEmployeeId}
        title="Select Employee"
      />
      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            if (onSubmit) {
              onSubmit();
            } else {
              router.back();
            }
          }
          // On error, just close the modal and stay on the page
        }}
      />

      {/* Toast Container for validation messages */}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    padding: 8,
    gap: 8,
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
  },
  card: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  cardTitle: {
    fontWeight: '600',
    color: '#1F2937',
  },
  formFields: {
    gap: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#DC2626',
  },
  textarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  materialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#003366',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  itemsList: {
    gap: 12,
  },
  itemCard: {
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  removeButton: {
    padding: 4,
  },
  itemFields: {
    gap: 12,
  },
  itemLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 4,
  },
  qtyRow: {
    flexDirection: 'row',
    gap: 12,
  },
  qtyHalf: {
    flex: 1,
  },
  disabledInput: {
    backgroundColor: '#F3F4F6',
  },
  stockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  stockLabel: {
    fontSize: 12,
    color: '#1E40AF',
  },
  stockValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#DC2626',
  },
  infoCard: {
    width: '100%',
    alignSelf: 'stretch',
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
  },
  infoContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#1E40AF',
  },
  submitButton: {
    height: 48,
    backgroundColor: '#003366',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  searchContainer: {
    position: 'relative',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  searchIcon: {
    position: 'absolute',
    left: 20,
    top: 12,
    zIndex: 1,
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 40,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  searchClearButton: {
    position: 'absolute',
    right: 20,
    top: 12,
    zIndex: 1,
    padding: 4,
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
  filterButtonDisabled: {
    backgroundColor: '#F3F4F6',
    opacity: 0.6,
  },
  filterButtonText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
    fontWeight: '500',
  },
  filterButtonTextDisabled: {
    color: '#9CA3AF',
  },
  filterClearButton: {
    padding: 2,
    marginLeft: 8,
  },
  // Required Date picker (same as AssignTaskDialog Due Date)
  dateInput: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  dateText: {
    fontSize: 14,
    color: '#1F2937',
  },
  datePlaceholder: {
    color: '#9CA3AF',
  },
});