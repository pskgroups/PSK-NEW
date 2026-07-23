import {
  ArrowLeftIcon,
  CameraIcon,
  CheckCircle2Icon,
  FileTextIcon,
  IndianRupeeIcon,
  PackageIcon,
  PlusIcon,
  UploadIcon,
  UserIcon,
  XIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { Input } from '@/components/ui/input';
import { useUserContext } from '@/context/UserContext';
import { DirectPurchaseNewEntryAPI, docuploadAPI } from '@/services/api/postAPI';
import { insertByKey, selectByKey } from '@/services/sqlitedb/db';
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { ensureLocationEnabled } from '@/utils/location';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, BackHandler, Image, KeyboardAvoidingView, Platform, TextInput as RNTextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View, Switch, Alert } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { GRNResultModal } from '@/components/ui/grn-result-modal';


interface DirectStockEntryProps {
  onBack?: () => void;
  onSuccess?: () => void;
}

interface MaterialFormItem {
  id: string;

  ITEMID: string;
  ITEMMASTERID: string;
  UNITID: string;

  quantity: string;
  rate: string;

  discount: boolean;
  type?: 'Percentage' | 'Amount';
  discountValue: string | number;
}

interface MaterialItem {
  id: string;
  ITEMID: string;
  quantity: string;
  UNITID: string;
  rate: string;
  amount: string;
  ITEMMASTERID: string;
  itemname: any,
  qty: any,

  discount: boolean;
  // discountType: 'Percentage' | 'Amount' | 'N/A';
  type: 'Percentage' | 'Amount';
  discountValue: string | number;
  discountpercentage: number;

  finalamount: number;
  itemtotalamount: string;

  sgstper: number;
  cgstper: number;
  igstper: number;

  sgstamt: number;
  cgstamt: number;
  igstamt: number;

  taxamt: number;
  taxper: number;
  totper: number;

  gstAmount: number;
  finalWithGST: number;
  discountType: string;

  // ⚠️ FIX THIS (do NOT keep as any)
  newMaterial: boolean;
}

interface BillUploadFile {
  uri: string;
  name: string;
  size: number;
}

interface Sites {
  projectmastid: string;
  PROJID: string;
  projectdesc: string;
  BCS_STATE: any;
  PROJECTMASTID: string;
  STATEDETAILID: string;
}

interface Vendor {
  PARTYMASTID: string;
  PARTYID: string;
  PARTYNAME: string;
  BCS_STATE: string;
  STATEDETAILID: string;
}

interface SubSubCategory {
  SUBCATDETAILSID: string;
  SUBSUBCATEGORY: string;
  BUDGETSUBCATID: string;
}

interface SubCategory {
  SUBCATDETAILSID: string;
  SUBCATEGORY: string;
  BUDGETCATID: string;
}

interface ExpenseCategory {
  BUDGETCATID: string;
  EXPENSECATEGORY: string;
}

interface LocationList {
  LOCATIONTYPE: string;
  LOCDETAILSID: string;
  LOCID: string;
}
interface LocalState {
  totalAmount: string;
  vendor: string;
  vendorMobile: string;
  billNumber: string;
  billDate: string;
  billAmount: string;
  materials: MaterialItem[];

  remarks: string;
  projid: string;
  vendorid: string;
  subcatdetailsid: string;
  subsubcategory: string;
  budgetsubcatid: string;
  budgetcatid: string;
  expensecategory: string;
  locid: string;
  locationtype: string;
  locdetailsid: string;
  bcs_state: string;
  bcs_state_id: string;
  expensergroupid: string;
  projectmastid: string;
  partymastid: string;
  capitalpuryn: boolean;
}

interface GoodsList {
  GOODSNAME: string;
  GOODSDETAILID: string
}

interface ItemList {
  ITEMDESC: string;
  ITEMID: string;
  ITEMMASTERID: string;
  UNITID: string;
}

interface BranchList {
  BRANCHMASTID: string;
  BRANCHID: string;
  BCS_STATE: string;
}

export default function DirectStockEntry({ onBack, onSuccess }: DirectStockEntryProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollContentRef = useRef<View>(null);
  const mobileFieldRef = useRef<View>(null);
  const billNumberFieldRef = useRef<View>(null);
  const remarksCardRef = useRef<View>(null);
  const handleBack = () => {
    if (step > 1) {
      setStep(prev => prev - 1);
      return true; // consumed back press
    }

    if (router.canGoBack()) {
      router.back();
      return true;
    }

    return false;
  };
  useEffect(() => {
    const backAction = () => {
      return handleBack();
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => backHandler.remove();
  }, [step]);


  const scrollToFocusedField = (fieldRef: React.RefObject<View | null>, offsetFromTop: number = 180) => {
    setTimeout(() => {
      const contentRef = scrollContentRef.current;
      if (fieldRef.current && contentRef != null && scrollViewRef.current) {
        fieldRef.current.measureLayout(
          contentRef as any,
          (_x: number, y: number) => {
            scrollViewRef.current?.scrollTo({
              y: Math.max(0, y - offsetFromTop),
              animated: true,
            });
          },
          () => { }
        );
      }
    }, 300);
  };
  const [activePickerField, setActivePickerField] = useState<'billDate' | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [billPhotoUri, setBillPhotoUri] = useState<BillUploadFile | null>(null);
  const [billUpload, setBillUpload] = useState<BillUploadFile | null>(null);
  const [materialPhotoUris, setMaterialPhotoUris] = useState<BillUploadFile[]>([]);
  const [selectedSite, setSelectedSite] = useState('');
  const [selectedVendor, setSelectedVendor] = useState('');
  const [siteAutoScroll, setSiteAutoScroll] = useState(true);
  const [vendorAutoScroll, setVendorAutoScroll] = useState(true);
  const [subSubCategoryAutoScroll, setSubSubCategoryAutoScroll] = useState(true);
  const [selectedSubSubCategory, setSelectedSubSubCategory] = useState('');
  const [itemLocationList, setItemLocationList] = useState<LocationList[]>([]);
  const [GoodsList, setGoodsList] = useState<GoodsList[]>([]);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [itemAutoScroll, setItemAutoScroll] = useState(true);
  const { toasts, showToast, removeToast } = useToast();
  const [sites, setSites] = useState<Sites[]>([]);
  // const [vendors, setVendors] = useState<Vendor[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [subSubCategorieslist, setSubSubCategorieslist] = useState<SubSubCategory[]>([]);
  const [itemList, setItemList] = useState<ItemList[]>([]);
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [selectedSiteState, setSelectedSiteState] = useState<any>(null);
  const [selectedStateName, setSelectedStateName] = useState<string>("");
  const [transactionType, setTransactionType] = useState<string>("");
  const [selectedSiteStateName, setSelectedSiteStateName] = useState<string>("");
  const [selectedProject, setSelectedProject] = useState('');





  useEffect(() => {
    if (!selectedSiteState || !selectedStateName) return;

    const normalize = (val: string) =>
      val.replace(/\s/g, "").toUpperCase();

    const type =
      normalize(selectedSiteState) === normalize(selectedStateName)
        ? "intrastateapp"
        : "interstateapp";

    setTransactionType(type);

  }, [selectedSiteState, selectedStateName]);

  const getTodayDateString = (): string => {
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, '0');
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const yyyy = today.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  /** Converts dd-mm-yyyy to yyyy-mm-dd for date picker */
  const billDateToPickerFormat = (): string | undefined => {
    const dateStr = typeof localstate.billDate === 'string' ? localstate.billDate.trim() : '';
    if (!dateStr) return undefined;
    const parts = dateStr.split('-');
    if (parts.length !== 3) return undefined;
    const [dd, mm, yyyy] = parts;
    return `${yyyy}-${mm}-${dd}`;
  };

  const getCurrentDateValue = (): string | undefined => {
    return billDateToPickerFormat() ?? (() => {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    })();
  };

  const getTodayDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // normalize
    return today;
  };

  /** Returns current date and time: date (dd-mm-yyyy), time (HH:mm:ss), and dateTime combined */
  const getCurrentDateTime = (): { date: string; time: string; dateTime: string } => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const date = `${dd}-${mm}-${yyyy}`;
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    return { date, time, dateTime: `${date} ${time}` };
  };

  const InitialState: LocalState = {
    totalAmount: '',
    vendor: '',
    vendorMobile: '',
    billNumber: '',
    billDate: getTodayDateString(),
    billAmount: '',

    materials: [
      {
        id: '1',
        ITEMID: '',
        quantity: '',
        UNITID: '',
        rate: '',
        itemname: '',
        qty: '',
        amount: '0',
        ITEMMASTERID: '',
        discount: false,
        type: 'Percentage',
        discountValue: '',
        discountpercentage: 0,
        finalamount: 0,
        itemtotalamount: '0',
        sgstper: 0,
        cgstper: 0,
        igstper: 0,
        sgstamt: 0,
        cgstamt: 0,
        igstamt: 0,
        taxamt: 0,
        taxper: 0,
        totper: 0,
        gstAmount: 0,
        finalWithGST: 0,
        newMaterial: false,
        discountType: '',
      }
    ],
    // billPhoto: false,
    remarks: '',
    projid: '',
    vendorid: '',
    subcatdetailsid: '',
    subsubcategory: '',
    budgetsubcatid: '',
    budgetcatid: '',
    expensecategory: '',
    locid: '',
    locationtype: '',
    locdetailsid: '',
    bcs_state: '',
    bcs_state_id: '',
    expensergroupid: '',
    projectmastid: '',
    partymastid: '',
    capitalpuryn: false,
  }

  const [localstate, setLocalstate] = useState(InitialState);

  useEffect(() => {
    const sitesList: Sites[] = selectByKey(
      'select_Direct_Purchase_inventory_allsite',
      [user?.mailid]
    );
    setSites(sitesList);

    // ✅ set default site state
    if (sitesList.length > 0) {
      setSelectedSiteState(sitesList[0].BCS_STATE);
    }

    // ✅ Vendor list based on selected project
    let vendorsList: Vendor[] = [];

    if (selectedProject) {

      vendorsList = selectByKey(
        'select_vendor_list_new_entry',
        [selectedProject]
      );

    }

    const subSubCategories: SubSubCategory[] = selectByKey(
      'select_inventory_allsubsubcategory'
    );

    // const itemDetailsList: ItemList[] = selectByKey(
    //   'select_directpurchase_item_list'
    // );

    MaterialList('NO');

    setVendors(vendorsList);
    setSubSubCategorieslist(subSubCategories);
    // setItemList(itemDetailsList);

  }, [selectedProject]);

  const MaterialList = (capitalpuryn: string) => {
    const itemDetailsList: ItemList[] = selectByKey(
      'select_directpurchase_item_list',
      [capitalpuryn]
    );
    setItemList(itemDetailsList);
  };

  const handleAddMaterial = () => {
    const nextId = String(
      Math.max(0, ...localstate.materials.map((m) => parseInt(m.id, 10) || 0)) + 1
    );
    const newMaterial: MaterialItem = {
      id: nextId,
      ITEMID: '',
      quantity: '',
      UNITID: '',
      rate: '',
      amount: '0',
      ITEMMASTERID: '',
      itemname: '',
      qty: '',

      discount: false,
      type: 'Percentage',
      discountValue: 0,
      discountpercentage: 0,
      finalamount: 0,
      itemtotalamount: '0',

      sgstper: 0,
      cgstper: 0,
      igstper: 0,

      sgstamt: 0,
      cgstamt: 0,
      igstamt: 0,

      taxamt: 0,
      // ✅ add missing required fields
      taxper: 0,
      totper: 0,
      gstAmount: 0,
      finalWithGST: 0,
      discountType: '',

      // ⚠️ only if your type really expects it (see note below)
      newMaterial: false,
    };
    // cast to any to satisfy type widening differences between existing materials and the new default
    setLocalstate(prev => ({ ...prev, materials: [...prev.materials, newMaterial as any] }));
    // // Keep the newly added row visible above keyboard/bottom actions.
    // setTimeout(() => {
    //   scrollViewRef.current?.scrollToEnd({ animated: true });
    // }, 120);
  };


  const handleRemoveMaterial = (id: string) => {
    if (localstate.materials.length > 1) {
      setLocalstate(prev => ({ ...prev, materials: prev.materials.filter(m => m.id !== id) }));
    }
  };

  type MaterialStringField = {
    [K in keyof MaterialItem]: MaterialItem[K] extends string ? K : never
  }[keyof MaterialItem];

  const computeMaterialTotals = (material: MaterialItem): MaterialItem => {
    const amountNum = safeNumber(material.amount);
    const discountVal = safeNumber(material.discountValue);
    let finalAmt = amountNum;

    if (material.discount) {
      if (material.type === 'Percentage') {
        const discountPct = Math.min(100, Math.max(0, discountVal));
        finalAmt = amountNum - (amountNum * discountPct / 100);
      } else {
        finalAmt = amountNum - discountVal;
      }
    }

    // ✅ GST Calculation
    // ✅ GST Calculation
    const cgstPer = Number(material.cgstper || 0);
    const sgstPer = Number(material.sgstper || 0);
    const igstPer = Number(material.igstper || 0);

    const cgstAmt = finalAmt * (cgstPer / 100);
    const sgstAmt = finalAmt * (sgstPer / 100);
    const igstAmt = finalAmt * (igstPer / 100);

    const taxPer = cgstPer + sgstPer + igstPer;
    const taxAmt = cgstAmt + sgstAmt + igstAmt;

    const finalWithGST = finalAmt + taxAmt;

    const gstTotal = cgstAmt + sgstAmt + igstAmt;

    return {
      ...material,
      finalamount: finalAmt,

      cgstper: cgstPer,
      sgstper: sgstPer,
      igstper: igstPer,

      cgstamt: cgstAmt,
      sgstamt: sgstAmt,
      igstamt: igstAmt,

      taxper: taxPer,
      taxamt: taxAmt,

      totper: finalWithGST,

      gstAmount: taxAmt,
      finalWithGST,

      itemtotalamount: finalWithGST.toFixed(2),
    };
  };

  const handleMaterialChange = (
    id: string,
    fieldOrPairs: MaterialStringField | (MaterialStringField | any)[],
    value?: any,
    ...rest: (MaterialStringField | any)[]
  ) => {
    const updates: Partial<Record<keyof MaterialItem, any>> = {};
    if (!Array.isArray(fieldOrPairs) && value !== undefined && rest.length === 0) {
      updates[fieldOrPairs] = value;
    } else {
      const pairs = [fieldOrPairs, value, ...rest] as (MaterialStringField | any)[];
      for (let i = 0; i < pairs.length - 1; i += 2) {
        updates[pairs[i] as MaterialStringField] = (pairs[i + 1]);
      }
    }
    setLocalstate(prev => ({
      ...prev, materials: prev.materials.map(m => {
        if (m.id !== id) return m;
        let updated = {
          ...m,
          ...updates,
        } as MaterialItem;
        if ('quantity' in updates || 'rate' in updates) {
          const qty = parseFloat(updated.quantity) || 0;
          const rate = parseFloat(updated.rate) || 0;
          updated.amount = (qty * rate).toFixed(2);
        }
        updated = computeMaterialTotals(updated);
        if (updated.ITEMMASTERID) {
          const gst = fetchGST(updated.ITEMMASTERID);

          if (gst) {
            updated = {
              ...updated,
              sgstper: gst.sgstper,
              cgstper: gst.cgstper,
              igstper: gst.igstper,
            };
          }
        }
        // ensure numeric fields match expected types (state expects numbers for some fields)
        if (updated.hasOwnProperty('discountValue')) {
          // coerce discountValue to number
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (updated as any).discountValue = Number((updated as any).discountValue) || 0;
        }
        // cast to any to satisfy strict state element type compatibility
        return updated as any;
      })
    }));
  };

  const calculateTotalAmount = () => {
    return localstate.materials.reduce((sum, m) => sum + (parseFloat(m.itemtotalamount) || 0), 0).toFixed(2);
  };

  const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
  const MAX_IMAGE_WIDTH = 1200;
  const IMAGE_COMPRESS_QUALITY = 0.7;

  const captureLocationForCamera = async (): Promise<{
    latitude: number;
    longitute: number;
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

    if (!isOnline) return true;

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

  const handleCaptureBillPhoto = async () => {
    const canProceed = await ensureLocationForCameraIfOnline();
    if (!canProceed) return;

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('Camera permission is required to capture bill photo', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      const file = result.assets[0];
      let size = file.fileSize ?? 0;
      let uri = file.uri;
      let name = file.fileName ?? 'Bill_Photo_' + Date.now() + '.jpg';

      if (size > MAX_FILE_SIZE_BYTES) {
        try {
          const compressed = await ImageManipulator.manipulateAsync(
            uri,
            [{ resize: { width: MAX_IMAGE_WIDTH } }],
            { compress: IMAGE_COMPRESS_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
          );
          uri = compressed.uri;
          name = 'Bill_Photo_' + Date.now() + '.jpg';
          // size after compression is not critical for upload; keep original or 0
          size = size || 0;
          showToast('Large bill photo compressed before upload');
        } catch (error) {
          console.error('Error compressing bill photo:', error);
          showToast('Failed to compress bill photo', 'error');
          return;
        }
      }

      setBillPhotoUri({ uri, name, size });
      showToast('Bill photo captured');
    }
  };

  const handlePickBillDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      let size = file.size ?? 0;
      let uri = file.uri;
      let name = file.name ?? 'document';
      const mimeType = file.mimeType ?? '';

      if (size > MAX_FILE_SIZE_BYTES) {
        if (mimeType.startsWith('image/')) {
          try {
            const compressed = await ImageManipulator.manipulateAsync(
              uri,
              [{ resize: { width: MAX_IMAGE_WIDTH } }],
              { compress: IMAGE_COMPRESS_QUALITY, format: ImageManipulator.SaveFormat.JPEG }
            );
            uri = compressed.uri;
            // ensure .jpg extension after compression
            const baseName = name.replace(/\.[^/.]+$/, '');
            name = `${baseName}.jpg`;
            // size after compression is not critical for upload; keep original or 0
            size = size || 0;
            // showToast('Large image compressed before upload');
          } catch (error) {
            console.error('Error compressing bill document image:', error);
            showToast('Failed to compress image', 'error');
            return;
          }
        } else {
          showToast('PDF size must be below 5 MB', 'error');
          return;
        }
      }

      setBillUpload({ uri, name, size });
      showToast('Bill Document Uploaded Successfully');
    } catch (err) {
      showToast('Failed to pick document', 'error');
    }
  };

  const handleCaptureMaterialPhoto = async () => {
    const canProceed = await ensureLocationForCameraIfOnline();
    if (!canProceed) return;

    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      showToast('Camera permission is required to capture material photo', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      const file = result.assets[0];
      const size = file.fileSize ?? 0;
      if (size > MAX_FILE_SIZE_BYTES) {
        showToast('File size must be below 5 MB', 'error');
        return;
      }
      setMaterialPhotoUris(prev => [
        ...prev,
        {
          uri: file.uri,
          name: file.fileName ?? 'Material_Photo_' + Date.now() + '.jpg',
          size,
        },
      ]);
      showToast('Material photo captured');
    }
  };

  const handleRemoveMaterialPhoto = (index: number) => {
    setMaterialPhotoUris(prev => prev.filter((_, i) => i !== index));
  };

  const saveDirectPurchaseLocally = (
    localTransId: string,
    payload: any,
    localDocuments: { uri: string; name: string; docdesc: string }[],
  ) => {
    try {
      console.log("payload", payload);
      insertByKey('insert_directpurchase_post', [
        localTransId,
        payload.transid ?? '',
        payload.projid ?? '',
        payload.partyid ?? '',
        payload.recfromstate != null ? String(payload.recfromstate) : '',
        payload.docdate ?? '',
        payload.refdt ?? '',
        payload.refno ?? '',
        payload.locid ?? '',
        payload.sergroup ?? '',
        payload.servicetype ?? '',
        payload.subsubcat ?? '',
        payload.typeofbill ?? '',
        String(payload.gross ?? ''),
        String(payload.net ?? ''),
        JSON.stringify(payload.budgetreqs ?? []),
        payload.created_by ?? '',
        payload.created_on ?? '',
        payload.remarks ?? '',
        payload.capitalpuryn ?? '',
      ]);

      (payload.details ?? []).forEach((detail: any, index: number) => {
        insertByKey('insert_directpurchase_details_post', [
          `${localTransId}_detail_${index}`,
          localTransId,
          detail.itemid ?? '',
          detail.unit ?? '',
          detail.hsncode ?? '',
          detail.itceligibleyn ?? '',
          detail.itceligibletype ?? '',
          String(detail.qty ?? ''),
          String(detail.rate ?? ''),
          String(detail.amount ?? ''),
          String(detail.gstassvalue ?? ''),
          String(detail.totalamount ?? ''),
          detail.disctype ?? '',
          String(detail.DISCPER ?? ''),
          String(detail.discamount ?? ''),
          String(detail.SGSTPER ?? ''),
          String(detail.SGSTAMT ?? ''),
          String(detail.CGSTPER ?? ''),
          String(detail.CGSTAMT ?? ''),
          String(detail.IGSTPER ?? ''),
          String(detail.IGSTAMT ?? ''),
          String(detail.TAXPER ?? ''),
          String(detail.TAXAMT ?? ''),
          String(detail.TOTPER ?? ''),
        ]);
      });

      localDocuments.forEach((doc, index) => {
        if (!doc?.uri) return;
        insertByKey('insert_directpurchase_documents_post', [
          `${localTransId}_doc_${index}`,
          localTransId,
          doc.uri,
          doc.name || `Doc_${Date.now()}_${index}.jpg`,
          doc.docdesc || 'DC/INVOICE COPY',
        ]);
      });
    } catch (err) {
      console.error('saveDirectPurchaseLocally error', err);
      throw err;
    }
  };

  const handleSubmit = async () => {
    if (!validateStep1() || !validateStep2() || !validateStep3()) return;
    const networkState = await NetInfo.fetch();
    const isOnline = networkState.isConnected ?? false;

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
    try {
      // docdate / refdt from bill date (already dd-mm-yyyy)
      const docdate =
        typeof localstate.billDate === 'string' && localstate.billDate.trim()
          ? localstate.billDate.trim()
          : getTodayDateString();

      // Compute gross / net from materials
      const grossNumber = localstate.materials.reduce(
        (sum, m) => sum + (parseFloat(m.itemtotalamount) || 0),
        0
      );
      const gross = Number(grossNumber.toFixed(2));
      const net = gross;
      const details = localstate.materials.map((m) => {
        const qty = Number(m.quantity || 0);
        const rate = Number(m.rate || 0);
        const amount = qty * rate;

        return {
          itemid: m.ITEMMASTERID,
          unit: m.UNITID?.toUpperCase() || '',
          hsncode: '',
          itceligibleyn: 'YES',
          itceligibletype: 'Inputs',

          qty,
          rate,
          amount,

          gstassvalue: Number(m.finalamount || 0),
          totalamount: Number(m.finalWithGST || 0),

          disctype:
            m.discount && m.type === 'Percentage'
              ? 'Percentage'
              : m.discount && m.type === 'Amount'
                ? 'Amount'
                : 'N/A',

          DISCPER: Number(m.discountValue || 0),

          discamount:
            m.discount && m.type === 'Amount'
              ? Number(m.discountValue || 0)
              : 0,

          SGSTPER: Number(m.sgstper || 0),
          SGSTAMT: Number(m.sgstamt || 0),

          CGSTPER: Number(m.cgstper || 0),
          CGSTAMT: Number(m.cgstamt || 0),

          IGSTPER: Number(m.igstper || 0),
          IGSTAMT: Number(m.igstamt || 0),

          TAXPER: Number(m.taxper || 0),
          TAXAMT: Number(m.taxamt || 0),

          TOTPER: Number(m.taxper || 0),
        };
      });
      let documentuploadResult: { fileId: string; fileName: string } | null = null;
      if (billUpload && billUpload.uri && billUpload.name) {
        try {
          documentuploadResult = await docuploadAPI(
            billUpload.uri,
            billUpload.name,
            user?.mailid || '',
            'direct_purchase_entry_txview'
          );
        } catch (error) {
          console.error('Error uploading document:', error);
          // Continue without document if upload fails
          documentuploadResult = null;
        }
      }

      let photouploadResult: { fileId: string; fileName: string } | null = null;

      if (billPhotoUri && billPhotoUri.uri && billPhotoUri.name) {
        try {
          photouploadResult = await docuploadAPI(
            billPhotoUri.uri,
            billPhotoUri.name,
            user?.mailid || '',
            'direct_purchase_entry_txview'
          );
        } catch (error) {
          console.error('Error Bill Photo :', error);
          photouploadResult = null;
        }
      }

      let materialphotouploadResult: { fileId: string; fileName: string }[] = [];

      if (materialPhotoUris.length > 0) {
        try {
          for (let i = 0; i < materialPhotoUris.length; i++) {
            const result = await docuploadAPI(
              materialPhotoUris[i].uri,
              materialPhotoUris[i].name,
              user?.mailid || '',
              'direct_purchase_entry_txview'
            );
            if (result) {
              materialphotouploadResult.push(result);
            }
          }
        } catch (error) {
          console.error('Error Material Photo :', error);
          materialphotouploadResult = [];
        }
      }

      const documents: { filename: string; objectid: number | string; docdesc: string }[] = [];
      if (documentuploadResult) {
        documents.push({
          filename: documentuploadResult.fileName,
          objectid: documentuploadResult.fileId,
          docdesc: 'DC/INVOICE COPY',
        });
      }
      if (photouploadResult) {
        documents.push({
          filename: photouploadResult.fileName,
          objectid: photouploadResult.fileId,
          docdesc: 'BILL PHOTO',
        });
      }
      materialphotouploadResult.forEach((result) => {
        documents.push({
          filename: result.fileName,
          objectid: result.fileId,
          docdesc: 'MATERIAL PHOTO',
        });
      });
      const { date, dateTime } = getCurrentDateTime();
      // Final payload matching required shape
      const payload = {
        projid: localstate.projectmastid,
        docdate: date,
        // partyid: localstate.partymastid,
        partyid: localstate.partymastid,
        // partyid: localstate.vendorid,
        recfromstate: Number(localstate.bcs_state_id),
        refdt: docdate,
        refno: localstate.billNumber,
        locid: localstate.locdetailsid,
        sergroup: localstate.expensergroupid,
        servicetype: localstate.budgetsubcatid,
        subsubcat: localstate.subcatdetailsid,
        typeofbill: 'NONE',
        gross,
        budgetreqs: [{
          "requestno": "",
          "utilizeamount": "",
          "unplanexpbasicid": ""
        }],
        net,
        created_by: user?.mailid ?? '',
        created_on: dateTime,
        details,
        documents,
        remarks: localstate.remarks,
        transid: 'direct_purchase_entry_txview',
        lattitude: latitude,
        longitute: longitude,
        capitalpuryn: localstate.capitalpuryn ? 'YES' : 'NO',
      };

      console.log('direct-purchase payload', payload);
      // debugger;
      const response = await DirectPurchaseNewEntryAPI(payload);
      console.log('direct-purchase response', response);

      // Collect local document URIs (always keep originals so we can re-upload during offline sync)
      const localDocuments: { uri: string; name: string; docdesc: string }[] = [];
      if (billUpload?.uri) {
        localDocuments.push({
          uri: billUpload.uri,
          name: billUpload.name || `Bill_${Date.now()}.jpg`,
          docdesc: 'DC/INVOICE COPY',
        });
      }
      if (billPhotoUri?.uri) {
        localDocuments.push({
          uri: billPhotoUri.uri,
          name: billPhotoUri.name || `Bill_Photo_${Date.now()}.jpg`,
          docdesc: 'BILL PHOTO',
        });
      }
      materialPhotoUris.forEach((mp, idx) => {
        if (mp?.uri) {
          localDocuments.push({
            uri: mp.uri,
            name: mp.name || `Material_Photo_${Date.now()}_${idx}.jpg`,
            docdesc: 'MATERIAL PHOTO',
          });
        }
      });

      if (response) {
        // Show success modal with confetti
        setResultModalType('success');
        setResultModalTitle('Direct Purchase Created Successfully!');
        setResultModalMessage('Your Direct Purchase has been created and submitted successfully.');
        setShowResultModal(true);
      } else {
        // API returned a falsy response (e.g., network failure inside the API).
        // Save the entry locally so it can be synced later.
        try {
          const localTransId = `direct_purchase_entry_${Date.now()}`;
          saveDirectPurchaseLocally(localTransId, payload, localDocuments);
          setResultModalType('success');
          setResultModalTitle('Direct Purchase Saved Locally');
          setResultModalMessage('Direct Purchase saved locally. It will sync automatically when you are back online.');
          setShowResultModal(true);
        } catch (saveError) {
          console.error('Direct Purchase local save error:', saveError);
          setResultModalType('error');
          setResultModalTitle('Direct Purchase Creation Failed');
          setResultModalMessage('Unable to create Direct Purchase. Please contact the administrator for assistance.');
          setShowResultModal(true);
        }
      }
    } catch (error: any) {
      // console.error('Direct purchase create error', error);
      // showToast('Failed to create direct purchase entry', 'error');

      // Recollect local documents from latest state (payload may not be defined if error was early)
      const localDocuments: { uri: string; name: string; docdesc: string }[] = [];
      if (billUpload?.uri) {
        localDocuments.push({
          uri: billUpload.uri,
          name: billUpload.name || `Bill_${Date.now()}.jpg`,
          docdesc: 'DC/INVOICE COPY',
        });
      }
      if (billPhotoUri?.uri) {
        localDocuments.push({
          uri: billPhotoUri.uri,
          name: billPhotoUri.name || `Bill_Photo_${Date.now()}.jpg`,
          docdesc: 'BILL PHOTO',
        });
      }
      materialPhotoUris.forEach((mp, idx) => {
        if (mp?.uri) {
          localDocuments.push({
            uri: mp.uri,
            name: mp.name || `Material_Photo_${Date.now()}_${idx}.jpg`,
            docdesc: 'MATERIAL PHOTO',
          });
        }
      });

      // Treat session/auth errors as terminal (don't queue offline).
      const errorMsg = error?.message || '';
      const isAuthError =
        errorMsg.includes('Session expired') ||
        errorMsg.includes('login again') ||
        errorMsg.includes('HTTP 401');

      if (isAuthError) {
        setResultModalType('error');
        setResultModalTitle('Direct Purchase Creation Failed');
        setResultModalMessage(
          errorMsg.includes('HTTP 401')
            ? 'Authentication failed. Please login again and try creating the Direct Purchase.'
            : 'Your session has expired. Please login again and try creating the Direct Purchase.'
        );
        setShowResultModal(true);
      } else {
        // For network/server errors, save offline for retry.
        try {
          const localTransId = `direct_purchase_entry_${Date.now()}`;
          const { date, dateTime } = getCurrentDateTime();
          const docdateFallback =
            typeof localstate.billDate === 'string' && localstate.billDate.trim()
              ? localstate.billDate.trim()
              : getTodayDateString();
          const grossFallback = localstate.materials.reduce(
            (sum, m) => sum + (parseFloat(m.itemtotalamount) || 0),
            0
          );
          const fallbackPayload: any = {
            projid: localstate.projectmastid,
            docdate: date,
            partyid: localstate.partymastid,
            recfromstate: Number(localstate.bcs_state_id) || 0,
            refdt: docdateFallback,
            refno: localstate.billNumber,
            locid: localstate.locdetailsid,
            sergroup: localstate.expensergroupid,
            servicetype: localstate.budgetsubcatid,
            subsubcat: localstate.subcatdetailsid,
            typeofbill: 'NONE',
            gross: Number(grossFallback.toFixed(2)),
            net: Number(grossFallback.toFixed(2)),
            budgetreqs: [{ requestno: '', utilizeamount: '', unplanexpbasicid: '' }],
            created_by: user?.mailid ?? '',
            created_on: dateTime,
            remarks: localstate.remarks,
            transid: 'direct_purchase_entry_txview',
            latitude,
            longitute: longitude,
            capitalpuryn: localstate.capitalpuryn ? 'YES' : 'NO',
            details: localstate.materials.map((m) => {
              const qty = Number(m.quantity || 0);
              const rate = Number(m.rate || 0);
              return {
                itemid: m.ITEMMASTERID,
                unit: m.UNITID?.toUpperCase() || '',
                hsncode: '',
                itceligibleyn: 'YES',
                itceligibletype: 'Inputs',
                qty,
                rate,
                amount: qty * rate,
                gstassvalue: Number(m.finalamount || 0),
                totalamount: Number(m.finalWithGST || 0),
                disctype:
                  m.discount && m.type === 'Percentage'
                    ? 'Percentage'
                    : m.discount && m.type === 'Amount'
                      ? 'Amount'
                      : 'N/A',
                DISCPER: Number(m.discountValue || 0),
                discamount:
                  m.discount && m.type === 'Amount' ? Number(m.discountValue || 0) : 0,
                SGSTPER: Number(m.sgstper || 0),
                SGSTAMT: Number(m.sgstamt || 0),
                CGSTPER: Number(m.cgstper || 0),
                CGSTAMT: Number(m.cgstamt || 0),
                IGSTPER: Number(m.igstper || 0),
                IGSTAMT: Number(m.igstamt || 0),
                TAXPER: Number(m.taxper || 0),
                TAXAMT: Number(m.taxamt || 0),
                TOTPER: Number(m.taxper || 0),
              };
            }),
          };
          console.log("fallbackPayload", fallbackPayload);
          saveDirectPurchaseLocally(localTransId, fallbackPayload, localDocuments);
          setResultModalType('success');
          setResultModalTitle('Direct Purchase Saved Locally');
          setResultModalMessage('Direct Purchase saved locally. It will sync automatically when you are back online.');
          setShowResultModal(true);
        } catch (saveError) {
          console.error('Direct Purchase local save error:', saveError);
          setResultModalType('error');
          setResultModalTitle('Direct Purchase Save Error');
          let errorMessage = 'An unexpected error occurred while creating Direct Purchase.';
          if (errorMsg) {
            if (errorMsg.includes('HTTP 400')) {
              errorMessage = 'Invalid data provided. Please check all fields and try again.';
            } else if (errorMsg.includes('HTTP 500') || errorMsg.includes('HTTP 503')) {
              errorMessage = 'Server error occurred. Please contact the administrator for assistance.';
            } else if (errorMsg.includes('network') || errorMsg.includes('fetch')) {
              errorMessage = 'Network error. Please check your internet connection and try again.';
            } else {
              errorMessage = errorMsg.length > 100
                ? 'An error occurred while creating Direct Purchase. Please contact the administrator for assistance.'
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

  const openDatePicker = (field: 'billDate') => {
    setActivePickerField(field);
    setShowDatePicker(true);
  };

  const handleDateSelect = (date: string) => {
    // date from picker is yyyy-mm-dd; store as dd-mm-yyyy
    const [year, month, day] = date.split('-');
    const formattedDate = `${day}-${month}-${year}`;
    setLocalstate(prev => ({ ...prev, billDate: formattedDate }));
    setShowDatePicker(false);
    setActivePickerField(null);
  };

  const validateStep1 = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!localstate.projid.trim()) {
      newErrors.projid = 'Please select a site';
    }
    if (!localstate.vendorid.trim()) {
      newErrors.vendorid = 'Please select a vendor';
    }
    if (!localstate.subsubcategory.trim()) {
      newErrors.subsubcategory = 'Please select a sub sub category';
    }
    // if (!localstate.locid.trim()) {
    //   newErrors.locid = 'Please select a location';
    // }
    if (!selectedState) {
      newErrors.selectedState = 'Please select goods delivery from state';
    }
    if (!localstate.billNumber.trim()) {
      newErrors.billNumber = 'Please enter a bill number';
    }
    const billDateStr = typeof localstate.billDate === 'string' ? localstate.billDate : '';
    if (!billDateStr.trim()) {
      newErrors.billDate = 'Please select a bill date';
    }
    // if(!localstate.vendorMobile.trim()) {
    //   newErrors.vendorMobile = 'Please enter a vendor mobile number';
    // }
    // if (localstate.vendorMobile.trim() && !/^\d{10}$/.test(localstate.vendorMobile.trim())) {
    //   newErrors.vendorMobile = 'Enter a valid 10-digit mobile number';
    // }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      const firstMessage = Object.values(newErrors)[0];
      showToast(firstMessage, 'error');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Validate every material row – no row can be left empty when multiple rows exist
    localstate.materials.forEach((m) => {
      const nameKey = `material_${m.id}_ITEMID`;
      const qtyKey = `material_${m.id}_quantity`;
      const rateKey = `material_${m.id}_rate`;

      if (!m.ITEMID.trim()) {
        newErrors[nameKey] = 'Material name is required';
      } else {
        const alreadySelected = localstate.materials.some(
          (other) => other.id !== m.id && (other.ITEMID || '').trim() === m.ITEMID.trim()
        );
        if (alreadySelected) {
          newErrors[nameKey] = 'Material already selected';
        }
      }

      const qty = parseFloat(m.quantity);
      if (!m.quantity.trim() || isNaN(qty) || qty <= 0) {
        newErrors[qtyKey] = 'Enter a valid quantity';
      }

      if (!m.rate.trim()) {
        newErrors[rateKey] = 'Enter rate';
      } else {
        const rate = parseFloat(m.rate);
        if (isNaN(rate) || rate < 0) {
          newErrors[rateKey] = 'Enter a valid rate';
        }
      }
    });

    // Require at least one fully valid material (name + quantity > 0 + rate >= 0)
    const atLeastOneValid = localstate.materials.some((m) => {
      const qty = parseFloat(m.quantity);
      const rate = parseFloat(m.rate);
      return (
        m.ITEMID.trim() !== '' &&
        !isNaN(qty) && qty > 0 &&
        m.rate.trim() !== '' && !isNaN(rate) && rate >= 0
      );
    });

    if (!atLeastOneValid) {
      setErrors(newErrors);
      showToast('Add at least one material with name, quantity and rate', 'error');
      return false;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstMessage = Object.values(newErrors)[0];
      showToast(firstMessage, 'error');
      return false;
    }

    return true;
  };

  // const validateStep3 = (): boolean => {
  //   if (!billUpload) {
  //     showToast('Upload bill document or capture bill photo', 'error');
  //     return false;
  //   }
  //   return true;
  // };
  const validateStep3 = () => {
    const newErrors: Record<string, string> = {};

    const hasBillUpload =
      billUpload &&
      typeof billUpload.uri === 'string' &&
      billUpload.uri.trim() !== '';

    const hasBillPhoto =
      billPhotoUri &&
      typeof billPhotoUri.uri === 'string' &&
      billPhotoUri.uri.trim() !== '';

    if (!hasBillUpload && !hasBillPhoto) {
      newErrors.billUpload = 'Please upload bill or capture bill';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleContinue = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    if (!transactionType) {
      console.log("Transaction type not ready");
      return;
    }

    const totalAmount = calculateTotalAmount();

    setLocalstate(prev => ({
      ...prev,
      totalAmount,
      transactionType, // ✅ pass here
    }));

    setErrors({});
    setStep(step + 1);
  };


  const fetchGST = (itemmasterid: string) => {
    const gstType =
      transactionType === "intrastateapp"
        ? "INTRASTATE"
        : "INTERSTATE";
    const formatDateForDB = (dateStr: string) => {
      if (!dateStr) return "";

      const parts = dateStr.split("-");
      if (parts.length !== 3) return dateStr; // fallback

      const [dd, mm, yyyy] = parts;
      return `${yyyy}-${mm}-${dd}`; // ✅ yyyy-mm-dd
    };
    const gstData = selectByKey(
      'select_Direct_Purchase_formula_GST',
      [
        gstType,
        gstType,
        gstType,
        formatDateForDB(localstate.billDate), // ✅ CORRECT
        itemmasterid
      ]
    );

    return gstData?.[0];
  };

  const onchangeSite = (item: Sites) => {
    const LocationList: LocationList[] = selectByKey(
      'select_directpurchase_location_list',
      [item.PROJECTMASTID]
    );

    setItemLocationList(LocationList);
    const stateId = item.STATEDETAILID ?? '';
    const stateName = item.BCS_STATE ?? '';

    setSelectedSite(item.PROJID);
    setSelectedProject(item.PROJECTMASTID);

    setSelectedSiteState(stateName);

    // 🔥 force immediate sync values
    setSelectedState(stateId);
    setSelectedStateName(stateName);

    setLocalstate(prev => ({
      ...prev,
      projid: item.PROJID,
      projectmastid: item.PROJECTMASTID
    }));
  };
  const onchangeState = (item: any) => {
    if (item.isEmpty) return;

    setSelectedState(item.STATEDETAILID);
    setSelectedStateName(item.statesname);
     setErrors((prev: any) => ({
    ...prev,
    selectedState: '',
  }));
  };

  // const States = GoodsList && GoodsList.length > 0 ? GoodsList : [];
  // const States = GoodsList ?? [];
  const States = selectedSiteState
    ? [
      {
        statesname: selectedSiteState,
        STATEDETAILID: selectedState || selectedSiteState,
      },
    ]
    : [];
  const onchangeSubSubCategory = (item: any) => {
    //SUBCATDETAILSID   BUDGETSUBCATID
    const SubCategory: SubCategory[] = selectByKey('select_inventory_allsubcategory', [item.BUDGETSUBCATID]);

    const ExpenseCategory: ExpenseCategory[] = selectByKey('select_inventory_allexpensecategory', [SubCategory[0].BUDGETCATID]);

    setLocalstate({ ...localstate, subsubcategory: item.SUBSUBCATEGORY, budgetsubcatid: item.BUDGETSUBCATID, subcatdetailsid: item.SUBCATDETAILSID, budgetcatid: SubCategory[0].BUDGETCATID, expensecategory: ExpenseCategory[0].EXPENSECATEGORY, expensergroupid: ExpenseCategory[0].BUDGETCATID });
    setSelectedSubSubCategory(item.SUBSUBCATEGORY);
  }

  const onchangeLocation = (item: any) => {
    if (item.isEmpty) return;
    if (item.LOCID === selectedLocation) {
      setLocalstate((prev) => ({
        ...prev,
        locid: '',
        locationtype: '',
        locdetailsid: '',
      }));
      setSelectedLocation('');
      return;
    }
    setLocalstate((prev) => ({
      ...prev,
      locid: item.LOCID,
      locationtype: item.LOCATIONTYPE,
      locdetailsid: item.LOCDETAILSID,
    }));
    setSelectedLocation(item.LOCID);
  };

  const locationData =
    itemLocationList && itemLocationList.length > 0
      ? itemLocationList
      : [{ LOCID: "No locations found", isEmpty: true }];

  const handleMaterialDiscountChange = (id: string, value: boolean, type: any) => {
    setLocalstate(prev => ({
      ...prev,
      materials: prev.materials.map(m => {
        if (m.id !== id) return m;
        const updated = { ...m, discount: value, type, discountValue: value ? (typeof m.discountValue === 'number' ? m.discountValue : Number(m.discountValue) || 0) : 0 };
        const result = computeMaterialTotals(updated);
        return { ...result, discountValue: typeof result.discountValue === 'number' ? result.discountValue : Number(result.discountValue) || 0 };
      })
    }));
  };

  const handleMaterialDiscountTypeChange = (id: string, type: 'Percentage' | 'Amount') => {
    setLocalstate(prev => ({
      ...prev,
      materials: prev.materials.map(m => {
        if (m.id !== id) return m;
        return computeMaterialTotals({ ...m, type });
      })
    }));
  };
  const onChangeDiscountValue = (id: string, type: string, value: string) => {
    setLocalstate(prev => ({
      ...prev,
      materials: prev.materials.map(m => {
        if (m.id !== id) return m;

        return computeMaterialTotals({
          ...m,
          type: type === 'Amount' ? 'Amount' : 'Percentage',
          discountValue: value, // 👈 keep string
        });
      })
    }));
  };

  const safeNumber = (val: any) => {
    if (val === '' || val === null || val === undefined) return 0;
    const n = Number(val);
    return isNaN(n) ? 0 : n;
  };
  const validateStep = (targetStep: number) => {
    // Backward navigation always allowed
    if (targetStep < step) {
      setStep(targetStep);
      return;
    }

    // Step 1 -> Step 2
    if (targetStep === 2) {
      if (!validateStep1()) return;
    }

    // Step 2 -> Step 3
    if (targetStep === 3) {
      if (!validateStep1()) return;
      if (!validateStep2()) return;
    }

    setStep(targetStep);
  };

  const getDropdownHeight = (count: number) => {
    const itemHeight = 50; // approx row height
    const padding = 60; // header + padding
    const maxHeight = 350;

    return Math.min(count * itemHeight + padding, maxHeight);
  };
  useEffect(() => {
    if (!selectedSite) return;

    const site = sites.find(s => s.PROJID === selectedSite);

    if (site) {
      setSelectedSiteState(site.BCS_STATE);
      setSelectedState(site.STATEDETAILID);
      setSelectedStateName(site.BCS_STATE);
    }
  }, [selectedSite]);

  const onChangeCapitalPuryn = (value: boolean) => {
    console.log("Capital Yes/No changed to:", value);
    if (value) {
      MaterialList('YES');
    } else {
      MaterialList('NO');
    }
    setLocalstate(prev => ({
      ...prev,
      capitalpuryn: value,
      materials: [{ ...InitialState.materials[0] }],
    }));
  };
  console.log("localstate", localstate);

  return (
    <><View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Direct Purchase Entry</Text>
            <Text style={styles.headerSubtitle}>Quick entry for loose items</Text>
          </View>
        </View>
      </View>

      {/* Progress Steps */}
      <View style={styles.progressContainer}>
        <View style={styles.progressSteps}>

          {/* Step 1 */}
          <TouchableOpacity
            style={styles.stepItem} onPress={() => validateStep(1)}
          >
            <View style={[styles.stepCircle, step >= 1 && styles.stepCircleActive]}>
              <Text style={[styles.stepNumber, step >= 1 && styles.stepNumberActive]}>
                1
              </Text>
            </View>
            <Text style={styles.stepLabel}>Vendor</Text>
          </TouchableOpacity>

          <View style={[styles.stepLine, step >= 2 && styles.stepLineActive]} />

          {/* Step 2 */}
          <TouchableOpacity
            style={styles.stepItem}
            onPress={() => validateStep(2)}
          >
            <View style={[styles.stepCircle, step >= 2 && styles.stepCircleActive]}>
              <Text style={[styles.stepNumber, step >= 2 && styles.stepNumberActive]}>
                2
              </Text>
            </View>
            <Text style={styles.stepLabel}>Materials</Text>
          </TouchableOpacity>

          <View style={[styles.stepLine, step >= 3 && styles.stepLineActive]} />

          {/* Step 3 */}
          <TouchableOpacity
            style={styles.stepItem}
            onPress={() => validateStep(3)}
          >
            <View style={[styles.stepCircle, step >= 3 && styles.stepCircleActive]}>
              <Text style={[styles.stepNumber, step >= 3 && styles.stepNumberActive]}>
                3
              </Text>
            </View>
            <Text style={styles.stepLabel}>Photos</Text>
          </TouchableOpacity>

        </View>
      </View>

      {/* Content */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContentContainer, { paddingBottom: insets.bottom + 50 }]}
          keyboardShouldPersistTaps="always"
          keyboardDismissMode="none"
          showsVerticalScrollIndicator={true}
        >
          <View ref={scrollContentRef} collapsable={false}>
            {/* Step 1: Vendor & Bill Details */}
            {step === 1 && (
              <>
                <View style={styles.step3CardsContainer}>
                  <Card style={styles.card}>
                    <View style={styles.sectionHeader}>
                      <UserIcon width={20} height={20} color="#003366" />
                      <Text style={styles.sectionTitle}>Vendor Information</Text>
                    </View>
                    <View style={styles.formContainer}>
                      <View style={styles.dateRow}>
                        <View style={styles.dateInput}>
                          <Text style={styles.label}>Sites *</Text>
                          <Dropdown
                            key={selectedSite}
                            style={styles.dropdown}
                            containerStyle={styles.dropdownContainer}
                            // containerStyle={{
                            //   width: '90%',
                            //   alignSelf: 'center',
                            //   borderRadius: 12,
                            //   padding: 10,
                            //   maxHeight: 500,
                            // }}
                            selectedTextStyle={styles.selectedText}
                            data={sites.filter((s: any) => s.PROJID !== 'ALL PROJECTS')}
                            autoScroll={siteAutoScroll}
                            labelField="PROJID"
                            valueField="PROJID"
                            value={selectedSite}
                            placeholder="Select Sites"
                            searchField="PROJID"
                            search
                            searchPlaceholder="Search site..."
                            onFocus={() => {
                              setSiteAutoScroll(true);
                            }}
                            onBlur={() => {
                              setSiteAutoScroll(false);
                            }}
                            onChange={(item) => { onchangeSite(item) }}
                            maxHeight={350}
                            renderRightIcon={() => (
                              <Ionicons name="chevron-down" size={18} color="#888" />
                            )}
                            renderItem={(item) => (
                              <View style={styles.itemStyle}>
                                <Text style={styles.dropdownItemLabel}>{item.PROJID}</Text>

                                {item.PROJID === selectedSite ? (
                                  <Ionicons name="checkmark" size={18} color="#000" />
                                ) : null}
                              </View>
                            )} />
                        </View>
                        <View style={styles.dateInput}>
                          <Text style={styles.label}>Vendors *</Text>
                          <Dropdown
                            style={styles.dropdown}
                            containerStyle={[
                              styles.dropdownContainer,
                              {
                                paddingTop: 0,
                                marginTop: 0,
                              },
                            ]}
                            itemContainerStyle={{
                              paddingVertical: 0,
                              marginVertical: 0,
                            }}
                            flatListProps={{
                              contentContainerStyle: {
                                paddingTop: 0,
                                marginTop: 0,
                              },
                              showsVerticalScrollIndicator: false,
                            }}
                            selectedTextStyle={styles.selectedText}
                            data={vendors.filter((v: any) => v.PARTYID !== 'ALL SUPPLIER')}
                            autoScroll={vendorAutoScroll}
                            labelField="PARTYNAME"
                            valueField="PARTYID"
                            value={selectedVendor}
                            placeholder="Select Vendor"
                            searchField="PARTYNAME"
                            search
                            searchPlaceholder="Search vendor..."
                            onFocus={() => {
                              setVendorAutoScroll(true);
                            }}
                            onBlur={() => {
                              setVendorAutoScroll(false);
                            }}
                            onChange={(item) => {
                              setSelectedVendor(item.PARTYID);
                              setLocalstate(prev => ({
                                ...prev,
                                vendorid: item.PARTYID,
                                bcs_state: item.BCS_STATE,
                                bcs_state_id: item.STATEDETAILID || '',
                                partymastid: item.PARTYMASTID || item.partymastid || '',
                              }));
                            }}
                            maxHeight={350}
                            renderRightIcon={() => (
                              <Ionicons name="chevron-down" size={18} color="#888" />
                            )}
                            renderItem={(item) => {

                              return (
                                <View style={styles.itemStyle}>
                                  <Text style={styles.dropdownItemLabel}>
                                    {item.PARTYNAME?.trim()}
                                  </Text>

                                  {item.PARTYID === selectedVendor ? (
                                    <Ionicons name="checkmark" size={18} color="#000" />
                                  ) : null}
                                </View>
                              )
                            }}
                          />
                        </View>
                      </View>

                      <View style={styles.dateRow}>
                        <View style={styles.dateInput}>
                          <Text style={styles.label}>Sub Sub Category *</Text>
                          <Dropdown
                            style={styles.dropdown}
                            containerStyle={styles.dropdownContainer}
                            selectedTextStyle={styles.selectedText}
                            data={subSubCategorieslist}
                            autoScroll={subSubCategoryAutoScroll}
                            labelField="SUBSUBCATEGORY"
                            valueField="SUBSUBCATEGORY"
                            value={selectedSubSubCategory}
                            placeholder="Select Sub Sub Category"
                            searchField="SUBSUBCATEGORY"
                            search
                            searchPlaceholder="Search sub sub category..."
                            onFocus={() => {
                              setSubSubCategoryAutoScroll(true);
                            }}
                            onBlur={() => {
                              setSubSubCategoryAutoScroll(false);
                            }}
                            onChange={(item) => { onchangeSubSubCategory(item) }}
                            maxHeight={350}
                            renderRightIcon={() => (
                              <Ionicons name="chevron-down" size={18} color="#888" />
                            )}
                            renderItem={(item) => (
                              <View style={styles.itemStyle}>
                                <Text style={styles.dropdownItemLabel}>{item.SUBSUBCATEGORY}</Text>

                                {item.SUBSUBCATEGORY === selectedSubSubCategory ? (
                                  <Ionicons name="checkmark" size={18} color="#000" />
                                ) : null}
                              </View>
                            )} />
                        </View>
                        <View style={styles.dateInput}>
                          <Text style={styles.label}>Location</Text>
                          <Dropdown
                            style={styles.dropdown}
                            containerStyle={styles.dropdownContainer}
                            selectedTextStyle={styles.selectedText}
                            data={locationData}
                            labelField="LOCID"
                            valueField="LOCID"
                            value={selectedLocation}
                            placeholder="Select Location"
                            searchField="LOCID"
                            search
                            searchPlaceholder="Search location..."
                            maxHeight={350}
                            onChange={(item) => onchangeLocation(item)}
                            renderRightIcon={() => (
                              <Ionicons name="chevron-down" size={18} color="#888" />
                            )}
                            renderItem={(item) => (
                              <View style={styles.itemStyle}>
                                <Text
                                  style={[
                                    styles.dropdownItemLabel,
                                    item.isEmpty && { color: "#999", fontStyle: "italic" },
                                  ]}
                                >
                                  {item.LOCID}
                                </Text>

                                {!item.isEmpty && item.LOCID === selectedLocation && (
                                  <Ionicons name="checkmark" size={18} color="#000" />
                                )}
                              </View>
                            )}
                          />
                        </View>


                      </View>
                      <View style={styles.dateInput}>
                        <Text style={styles.label}>Goods delivery from state *</Text>
                        <Dropdown
                          style={styles.dropdown}
                          // containerStyle={{ height: 120 }}
                          data={States}
                          labelField="statesname"
                          valueField="STATEDETAILID"
                          value={selectedState}
                          placeholder="Select State"

                          onChange={onchangeState}
                          renderRightIcon={() => (
                            <Ionicons name="chevron-down" size={18} color="#888" />
                          )}
                          renderItem={(item) => (
                            <View style={styles.itemStyle}>
                              <Text
                                style={[
                                  styles.dropdownItemLabel,
                                  item.isEmpty && { color: "#999", fontStyle: "italic" },
                                ]}
                              >
                                {item.statesname || "Unknown"}
                              </Text>

                              {!item.isEmpty && item.STATEDETAILID === selectedState && (
                                <Ionicons name="checkmark" size={18} color="#000" />
                              )}
                            </View>
                          )}
                        />

                      </View>
                      {errors.selectedState && (
                        <Text style={styles.errorText}>
                          {errors.selectedState}
                        </Text>
                      )}
                      {/* <View ref={mobileFieldRef} collapsable={false}>
                    <Text style={styles.label}>Mobile Number</Text>
                    <Input
                      placeholder="Enter mobile number"
                      keyboardType="numeric"
                      value={localstate.vendorMobile}
                      onChangeText={(value) => setLocalstate({ ...localstate, vendorMobile: value })}
                      onFocus={() => scrollToFocusedField(mobileFieldRef)}
                      style={StyleSheet.flatten([styles.input, errors.vendorMobile && styles.inputError])}
                      maxLength={10}
                    />
                    {errors.vendorMobile && <Text style={styles.errorText}>{errors.vendorMobile}</Text>}
                  </View> */}
                    </View>
                  </Card>

                  <Card style={styles.card}>
                    <View style={styles.sectionHeader}>
                      <FileTextIcon width={20} height={20} color="#003366" />
                      <Text style={styles.sectionTitle}>Bill Details</Text>
                    </View>
                    <View style={styles.formContainer}>
                      <View ref={billNumberFieldRef} collapsable={false}>
                        <Text style={styles.label}>
                          Bill Number <Text style={styles.required}>*</Text>
                        </Text>
                        <Input
                          placeholder="Enter bill number"
                          value={localstate.billNumber}
                          maxLength={30}
                          onChangeText={(value) => setLocalstate({ ...localstate, billNumber: value })}
                          onFocus={() => scrollToFocusedField(billNumberFieldRef)}
                          style={StyleSheet.flatten([styles.input, errors.billNumber && styles.inputError])}
                        />
                        {errors.billNumber && <Text style={styles.errorText}>{errors.billNumber}</Text>}
                      </View>


                      <View>
                        <Text style={styles.label}>
                          Bill Date <Text style={styles.required}>*</Text>
                        </Text>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => openDatePicker('billDate')}
                          style={{ position: 'relative' }}
                        >
                          <Input
                            placeholder="DD-MM-YYYY"
                            value={typeof localstate.billDate === 'string' ? localstate.billDate : ''}
                            editable={false}
                            pointerEvents="none"
                            style={StyleSheet.flatten([styles.input, errors.billDate && styles.inputError])}
                            showSoftInputOnFocus={false}
                          />
                        </TouchableOpacity>
                        {errors.billDate && (
                          <Text style={styles.errorText}>{errors.billDate}</Text>
                        )}
                      </View>
                    </View>
                  </Card>
                </View>
              </>
            )}

            {/* Step 2: Materials */}
            {step === 2 && (
              <>
                <View style={styles.step3CardsContainer}>
                  <Card style={styles.card}>
                    <View style={styles.materialHeader}>
                      <View style={[styles.sectionHeader, { marginBottom: 0 }]}>
                        <PackageIcon width={20} height={20} color="#003366" />
                        <Text style={styles.sectionTitle}>Material Items</Text>
                      </View>
                      <View style={styles.sectionHeaderRight}>
                        <Text style={styles.sectionTitle}>Capital Yes/No</Text>
                        <Switch
                          style={styles.materialSwitch}
                          trackColor={{ false: '#767577', true: '#81b0ff' }}
                          thumbColor={localstate.capitalpuryn ? '#f5dd4b' : '#f4f3f4'}
                          ios_backgroundColor="#3e3e3e"
                          onValueChange={(value) => {
                            setLocalstate(prev => ({
                              ...prev,
                              capitalpuryn: value,
                            }));
                            onChangeCapitalPuryn(value);
                          }}
                          value={localstate.capitalpuryn}
                        />
                      </View>
                    </View>

                    <View style={styles.materialsContainer}>
                      {localstate.materials.map((material, index) => (
                        <View key={material.id} style={styles.materialItemContainer}>
                          {localstate.materials.length > 1 && (
                            <TouchableOpacity
                              onPress={() => handleRemoveMaterial(material.id)}
                              style={styles.removeButton}
                            >
                              <XIcon width={16} height={16} color="#FFFFFF" />
                            </TouchableOpacity>
                          )}

                          <Text style={styles.itemLabel}>Item {index + 1}</Text>

                          <View style={styles.materialForm}>
                            <View style={styles.dateInput}>
                              <Text style={styles.label}>Material Name</Text>
                              <Dropdown
                                style={StyleSheet.flatten([
                                  styles.dropdown,
                                  errors[`material_${material.id}_ITEMID`] && styles.inputError,
                                ])}
                                containerStyle={styles.dropdownContainer}
                                selectedTextStyle={styles.selectedText}
                                data={itemList}
                                autoScroll={itemAutoScroll}
                                labelField="ITEMID"
                                valueField="ITEMID"
                                value={material.ITEMID}
                                placeholder="Select Material"
                                searchField="ITEMID"
                                search
                                searchPlaceholder="Search material..."
                                onFocus={() => {
                                  setItemAutoScroll(true);
                                }}
                                onBlur={() => {
                                  setItemAutoScroll(false);
                                }}
                                // onChange={(item) => handleMaterialChange(material.id, 'ITEMID', item.ITEMID, 'ITEMMASTERID', item.ITEMMASTERID, 'UNITID', item.UNITID)}
                                onChange={(item) => {
                                  handleMaterialChange(
                                    material.id,
                                    'ITEMID',
                                    item.ITEMID,
                                    'ITEMMASTERID',
                                    item.ITEMMASTERID,
                                    'UNITID',
                                    item.UNITID
                                  );

                                  const gst = fetchGST(item.ITEMMASTERID);

                                  setLocalstate(prev => ({
                                    ...prev,
                                    materials: prev.materials.map(m => {
                                      if (m.id !== material.id) return m;

                                      const cgst = Number(gst?.cgstper || 0);
                                      const sgst = Number(gst?.sgstper || 0);
                                      const igst = Number(gst?.igstper || 0);

                                      return {
                                        ...m,
                                        cgstper: cgst,
                                        sgstper: sgst,
                                        igstper: igst
                                      };
                                    })
                                  }));
                                }}
                                maxHeight={350}
                                renderRightIcon={() => (
                                  <Ionicons name="chevron-down" size={18} color="#888" />
                                )}
                                renderItem={(item) => (
                                  <View style={styles.itemStyle}>
                                    <Text style={styles.dropdownItemLabel}>{item.ITEMID}</Text>

                                    {item.ITEMID === material.ITEMID ? (
                                      <Ionicons name="checkmark" size={18} color="#000" />
                                    ) : null}
                                  </View>
                                )} />
                              {errors[`material_${material.id}_ITEMID`] && (
                                <Text style={styles.errorText}>
                                  {errors[`material_${material.id}_ITEMID`]}
                                </Text>
                              )}
                            </View>

                            <View style={styles.materialRow}>
                              <View style={styles.materialHalf}>
                                <Text style={styles.materialLabel}>Quantity</Text>
                                <Input
                                  placeholder="0"
                                  value={material.quantity}
                                  onChangeText={(value) => {
                                    const filtered = value.replace(/[^\d.]/g, '');
                                    const parts = filtered.split('.');
                                    const sanitized = parts.length > 1
                                      ? `${parts[0]}.${parts.slice(1).join('').slice(0, 3)}`
                                      : filtered;
                                    if (sanitized.length <= 17) {
                                      handleMaterialChange(material.id, 'quantity', sanitized);
                                    }
                                  }}
                                  keyboardType="numeric"
                                  maxLength={17}
                                  onFocus={() => {
                                    setTimeout(() => {
                                      scrollViewRef.current?.scrollToEnd({ animated: true });
                                    }, 120);
                                  }}
                                // style={StyleSheet.flatten([
                                //   styles.materialInput,
                                //   errors[`material_${material.id}_quantity`] && styles.inputError,
                                // ])}
                                />
                                {errors[`material_${material.id}_quantity`] && (
                                  <Text style={styles.errorText}>
                                    {errors[`material_${material.id}_quantity`]}
                                  </Text>
                                )}
                              </View>
                              <View style={styles.materialHalf}>
                                <Text style={styles.materialLabel}>Unit</Text>
                                <View style={styles.pickerContainer}>
                                  <Text style={styles.pickerText}>{material.UNITID}</Text>
                                </View>
                              </View>
                            </View>

                            <View style={styles.materialRow}>
                              <View style={styles.materialHalf}>
                                <Text style={styles.materialLabel}>Rate (₹)</Text>
                                <Input
                                  placeholder="0.00"
                                  value={material.rate}
                                  onChangeText={(value) => {
                                    const filtered = value.replace(/[^\d.]/g, '');
                                    const parts = filtered.split('.');
                                    const sanitized = parts.length > 1
                                      ? `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`
                                      : filtered;
                                    if (sanitized.length <= 17) {
                                      handleMaterialChange(material.id, 'rate', sanitized);
                                    }
                                  }}
                                  maxLength={17}
                                  keyboardType="numeric"
                                  // onFocus={() => {
                                  //   setTimeout(() => {
                                  //     scrollViewRef.current?.scrollToEnd({ animated: true });
                                  //   }, 120);
                                  // }}
                                // style={StyleSheet.flatten([
                                //   styles.materialInput,
                                //   errors[`material_${material.id}_rate`] && styles.inputError,
                                // ])}
                                />
                                {errors[`material_${material.id}_rate`] && (
                                  <Text style={styles.errorText}>
                                    {errors[`material_${material.id}_rate`]}
                                  </Text>
                                )}
                              </View>
                              <View style={styles.materialHalf}>
                                <Text style={styles.materialLabel}>Amount (₹)</Text>
                                <Input
                                  value={material.amount}
                                  editable={false}
                                  style={styles.amountInput} />
                              </View>
                            </View>
                            {/* Discount Section */}
                            <View style={styles.materialSwitchRow}>
                              <View style={{ flexDirection: 'column' }}>
                                <Text style={styles.materialLabel}>Discount</Text>

                                <Switch
                                  style={styles.materialSwitch}
                                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                                  thumbColor={material.discount ? '#f5dd4b' : '#f4f3f4'}
                                  ios_backgroundColor="#3e3e3e"
                                  onValueChange={(value) =>
                                    handleMaterialDiscountChange(
                                      material.id,
                                      value,
                                      material.type
                                    )
                                  }
                                  value={material.discount}
                                />
                              </View>

                              {material.discount && (
                                <>
                                  {/* Discount Type */}
                                  <View style={styles.discountTypeContainer}>
                                    <Text style={styles.materialLabel}>
                                      Discount Type :
                                    </Text>

                                    <View style={styles.discountTypeGroup}>
                                      <TouchableOpacity
                                        style={[
                                          styles.discountTypeButton,
                                          { height: 40 },
                                          material.type === 'Percentage' &&
                                          styles.discountTypeButtonActive,
                                        ]}
                                        onPress={() =>
                                          handleMaterialDiscountTypeChange(
                                            material.id,
                                            'Percentage'
                                          )
                                        }
                                      >
                                        <Text
                                          style={[
                                            styles.discountTypeButtonText,
                                            { textAlign: 'center', fontSize: 8 },
                                            material.type === 'Percentage' &&
                                            styles.discountTypeButtonTextActive,
                                          ]}
                                        >
                                          Percentage

                                        </Text>
                                      </TouchableOpacity>

                                      <TouchableOpacity
                                        style={[
                                          styles.discountTypeButton,
                                          { height: 40 },
                                          material.type === 'Amount' &&
                                          styles.discountTypeButtonActive,
                                        ]}
                                        onPress={() =>
                                          handleMaterialDiscountTypeChange(
                                            material.id,
                                            'Amount'
                                          )
                                        }
                                      >
                                        <Text
                                          style={[
                                            styles.discountTypeButtonText,
                                            { textAlign: 'center', fontSize: 8 },
                                            material.type === 'Amount' &&
                                            styles.discountTypeButtonTextActive,
                                          ]}
                                        >
                                          Amount
                                        </Text>
                                      </TouchableOpacity>
                                    </View>
                                  </View>

                                  {/* Discount Value */}
                                  <View style={styles.discountValueContainer}>
                                    <Text
                                      style={[
                                        styles.materialLabel,
                                        // styles.centerLabel,
                                      ]}
                                    >
                                      {material.type}
                                    </Text>

                                    {/* <Input
                                      value={String(material.discountValue)}
                                      keyboardType="numeric"
                                      onChangeText={(val) => {
                                        const sanitized = val.replace(/[^0-9.]/g, '');
                                        const parsed = parseFloat(sanitized);

                                        onChangeDiscountValue(
                                          material.id,
                                          material.type,
                                          parsed
                                        );
                                      }}
                                    /> */}
                                    <Input
                                      value={
                                        material.discountValue === 0 || material.discountValue === undefined
                                          ? ''
                                          : String(material.discountValue)
                                      }
                                      keyboardType="decimal-pad"
                                      onChangeText={(val) => {
                                        // allow only numbers and decimal
                                        const sanitized = val.replace(/[^0-9.]/g, '');

                                        // prevent multiple dots
                                        const parts = sanitized.split('.');
                                        let cleaned =
                                          parts.length > 2
                                            ? parts[0] + '.' + parts[1]
                                            : sanitized;

                                        // ✅ restrict only percentage to 100
                                        if (material.type === 'Percentage' && cleaned !== '') {
                                          const numericValue = parseFloat(cleaned);

                                          if (!isNaN(numericValue) && numericValue > 100) {
                                            cleaned = '100';
                                          }
                                        }

                                        onChangeDiscountValue(
                                          material.id,
                                          material.type,
                                          cleaned
                                        );
                                      }}
                                    />
                                  </View>
                                </>
                              )}
                            </View>

                            {/* Final Amount BELOW discount row */}
                            {material.discount && (
                              <View
                                style={{
                                  marginTop: 12,
                                  width: '100%',
                                }}
                              >
                                <Text style={styles.materialLabel}>
                                  Final Amount
                                </Text>

                                <Input
                                  value={String(material.finalamount)}
                                  editable={false}
                                  style={styles.amountInput}
                                />
                              </View>
                            )}

                            {/* ================= Amount Section ================= */}

                            {/* Discount Controls */}
                            {/* {material.discount && (
                              <View style={styles.discountTypeContainer}>
                                discount type + value fields
                              </View>
                            )} */}

                            {/* ================= Amount Section ================= */}

                            <View style={styles.summaryContainer}>
                              {/* Final Amount */}
                              {/* <View style={styles.materialRow}>

                              </View> */}

                              {/* GST */}
                              <View style={styles.materialRow}>

                                {/* CGST */}
                                {(material.cgstper || 0) > 0 && (
                                  <View style={styles.materialHalf}>
                                    <Text style={styles.materialLabel}>
                                      CGST ({material.cgstper || 0}%)
                                    </Text>

                                    <Input
                                      value={(
                                        ((material.finalamount || 0) *
                                          (material.cgstper || 0)) /
                                        100
                                      ).toFixed(2)}
                                      editable={false}
                                      style={styles.amountInput}
                                    />
                                  </View>
                                )}

                                {/* SGST */}
                                {(material.sgstper || 0) > 0 && (
                                  <View style={styles.materialHalf}>
                                    <Text style={styles.materialLabel}>
                                      SGST ({material.sgstper || 0}%)
                                    </Text>

                                    <Input
                                      value={(
                                        ((material.finalamount || 0) *
                                          (material.sgstper || 0)) /
                                        100
                                      ).toFixed(2)}
                                      editable={false}
                                      style={styles.amountInput}
                                    />
                                  </View>
                                )}

                              </View>

                              {/* IGST */}
                              {Number(material.igstper) > 0 && (
                                <View style={styles.materialRow}>
                                  <View style={styles.materialHalf}>
                                    <Text style={styles.materialLabel}>
                                      IGST ({material.igstper}%)
                                    </Text>

                                    <Input
                                      value={(
                                        ((material.finalamount || 0) *
                                          material.igstper) /
                                        100
                                      ).toFixed(2)}
                                      editable={false}
                                      style={styles.amountInput}
                                    />
                                  </View>
                                </View>
                              )}

                              {/* Total */}
                              <View style={styles.materialRow}>
                                <View style={styles.materialFull}>
                                  <Text style={styles.materialLabel}>
                                    Total (Incl GST)
                                  </Text>

                                  <Input
                                    value={String(
                                      Number(material.finalWithGST || 0).toFixed(2)
                                    )}
                                    editable={false}
                                    style={StyleSheet.flatten([
                                      styles.amountInput,
                                      styles.totalAmountInput,
                                    ])}
                                  />
                                </View>
                              </View>

                            </View>

                          </View>
                        </View>
                      ))}
                      <View style={{ paddingVertical: 8 }}>
                        <Button onPress={handleAddMaterial} style={styles.addButton}>
                          <PlusIcon width={16} height={16} color="#FFFFFF" />
                          <Text style={styles.addButtonText}>Add</Text>
                        </Button>
                      </View>
                    </View>
                  </Card>

                  {/* Total Amount */}
                  <Card style={styles.totalCard}>
                    <View style={styles.totalRow}>
                      <View style={styles.totalLabelRow}>
                        <IndianRupeeIcon width={20} height={20} color="#003366" />
                        <Text style={styles.totalLabel}>Total Amount</Text>
                      </View>
                      <Text style={styles.totalAmount}>₹{calculateTotalAmount()}</Text>
                    </View>
                  </Card>
                </View>

              </>
            )}

            {/* Step 3: Photos & Remarks */}
            {step === 3 && (
              <View style={styles.step3CardsContainer}>

                {/* Unified Bill Section */}
                <Card style={styles.card}>
                  <View style={styles.sectionHeader}>
                    <UploadIcon width={20} height={20} color="#003366" />
                    <Text style={styles.sectionTitle}>Bill Document</Text>
                  </View>

                  {!billUpload && !billPhotoUri ? (
                    <View style={styles.billActionContainer}>

                      {/* Upload Option */}
                      <TouchableOpacity
                        style={styles.uploadOption}
                        onPress={handlePickBillDocument}
                        activeOpacity={0.7}
                      >
                        <UploadIcon width={32} height={32} color="#003366" />
                        <Text style={styles.uploadOptionTitle}>Upload</Text>
                        <Text style={styles.uploadOptionSubtext}>
                          Upload Image or PDF
                        </Text>
                      </TouchableOpacity>

                      {/* Capture Option */}
                      <TouchableOpacity
                        style={styles.uploadOption}
                        onPress={handleCaptureBillPhoto}
                        activeOpacity={0.7}
                      >
                        <CameraIcon width={32} height={32} color="#003366" />
                        <Text style={styles.uploadOptionTitle}>Capture</Text>
                        <Text style={styles.uploadOptionSubtext}>
                          Take Bill Photo
                        </Text>
                      </TouchableOpacity>

                    </View>
                  ) : (
                    <View style={styles.uploadedFile}>

                      <TouchableOpacity
                        onPress={() => {
                          setBillUpload(null);
                          setBillPhotoUri(null);
                        }}
                        style={styles.removeFileButton}
                      >
                        <XIcon width={20} height={20} color="#FFFFFF" />
                      </TouchableOpacity>

                      <View style={styles.fileInfo}>

                        <View style={styles.fileIcon}>
                          <FileTextIcon width={24} height={24} color="#059669" />
                        </View>

                        <View style={styles.fileDetails}>
                          <Text style={styles.fileName}>
                            {billUpload?.name || 'Captured Bill Photo'}
                          </Text>

                          {billUpload?.size ? (
                            <Text style={styles.fileSize}>
                              {(billUpload.size / 1024).toFixed(2)} KB
                            </Text>
                          ) : (
                            <Text style={styles.fileSize}>
                              Captured from camera
                            </Text>
                          )}
                        </View>

                        <CheckCircle2Icon
                          width={24}
                          height={24}
                          color="#059669"
                        />
                      </View>

                      {billPhotoUri?.uri ? (
                        <View style={styles.photoPreview}>
                          <Card style={styles.photoCard}>
                            <Image
                              source={{ uri: billPhotoUri.uri }}
                              style={styles.billPhotoImage}
                              resizeMode="cover"
                            />
                          </Card>
                        </View>
                      ) : null}
                    </View>
                  )}
                </Card>

                {/* Material Photos */}
                <Card style={styles.card}>
                  <View style={styles.sectionHeader}>
                    <CameraIcon width={20} height={20} color="#003366" />
                    <Text style={styles.sectionTitle}>
                      Material Photos ({materialPhotoUris.length})
                    </Text>
                  </View>

                  <View style={styles.photoGrid}>
                    {materialPhotoUris.map((file, i) => (
                      <View key={i} style={styles.photoGridItemWrapper}>
                        <Card style={styles.photoGridItem}>
                          <Image
                            source={{ uri: file.uri }}
                            style={styles.materialPhotoImage}
                            resizeMode="cover"
                          />
                        </Card>

                        <TouchableOpacity
                          onPress={() => handleRemoveMaterialPhoto(i)}
                          style={styles.removeMaterialPhotoButton}
                        >
                          <XIcon width={14} height={14} color="#FFFFFF" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>

                  <Button
                    onPress={handleCaptureMaterialPhoto}
                    style={styles.capturePhotoButton}
                  >
                    <CameraIcon width={20} height={20} color="#003366" />
                    <Text style={styles.capturePhotoButtonText}>
                      Capture Material Photo
                    </Text>
                  </Button>
                </Card>

                {/* Remarks */}
                <View ref={remarksCardRef} collapsable={false}>
                  <Card style={styles.card}>
                    <Text style={styles.remarksTitle}>Remarks (Optional)</Text>

                    <RNTextInput
                      placeholder="Add any additional notes or remarks..."
                      value={localstate.remarks}
                      onChangeText={(value) =>
                        setLocalstate({
                          ...localstate,
                          remarks: value
                        })
                      }
                      style={styles.textarea}
                      multiline
                      numberOfLines={4}
                      onFocus={() =>
                        scrollToFocusedField(remarksCardRef, 100)
                      }
                    />
                  </Card>
                </View>

                {/* Summary */}
                <Card style={styles.summaryCard}>
                  <Text style={styles.summaryTitle}>Entry Summary</Text>

                  <View style={styles.summaryContainer}>

                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Vendor</Text>
                      <Text style={styles.summaryValue}>
                        {localstate.vendorid || '-'}
                      </Text>
                    </View>

                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Bill Number</Text>
                      <Text style={styles.summaryValue}>
                        {localstate.billNumber || '-'}
                      </Text>
                    </View>

                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Total Items</Text>
                      <Text style={styles.summaryValue}>
                        {
                          localstate.materials.filter(
                            m => (m.ITEMID || '').trim()
                          ).length
                        }
                      </Text>
                    </View>

                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Bill Attached</Text>
                      <Text style={styles.summaryValue}>
                        {(billUpload || billPhotoUri)
                          ? '✓ Added'
                          : '✗ Not Added'}
                      </Text>
                    </View>

                    <View style={[styles.summaryRow, styles.summaryTotal]}>
                      <Text style={styles.summaryLabel}>Total Amount</Text>

                      <Text style={styles.summaryTotalAmount}>
                        ₹{calculateTotalAmount()}
                      </Text>
                    </View>

                  </View>
                </Card>
              </View>
            )}

            <View style={styles.bottomSpacer} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Fixed Bottom Navigation */}
      <View style={styles.bottomActions}>
        <View style={styles.actionsRow}>
          {step > 1 && (
            <Button
              onPress={() => { setErrors({}); setStep(step - 1); }}
              style={styles.backButton2}
            >
              <Text style={styles.backButtonText}>Back</Text>
            </Button>
          )}
          {step < 3 ? (
            <Button
              onPress={handleContinue}
              style={styles.continueButton}
              disabled={isSubmitting}
            >
              <Text style={styles.continueButtonText}>Continue</Text>
            </Button>
          ) : (
            <Button
              onPress={handleSubmit}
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
                  <Text style={styles.submitButtonText}>Submit Entry</Text>
                </>
              )}
            </Button>
          )}
        </View>
      </View>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
      <DatePickerModal
        visible={showDatePicker}
        onClose={() => {
          setShowDatePicker(false);
          setActivePickerField(null);
        }}
        onSelect={handleDateSelect}
        selectedDate={getCurrentDateValue()}
        maximumDate={getTodayDate()}
      />

      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {
            if (onSuccess) {
              onSuccess();
            } else {
              router.back();
            }
          }
          // On error, just close the modal and stay on the page
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  billActionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },

  uploadOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
    borderRadius: 12,
    paddingVertical: 20,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
  },

  uploadOptionTitle: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },

  uploadOptionSubtext: {
    marginTop: 4,
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },

  uploadedFile: {
    position: 'relative',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },

  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  fileIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  fileDetails: {
    flex: 1,
  },

  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },

  fileSize: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },

  removeFileButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#EF4444',
    borderRadius: 16,
    padding: 4,
    zIndex: 1,
  },

  photoPreview: {
    marginTop: 12,
  },

  billPhotoImage: {
    width: '100%',
    height: 180,
    borderRadius: 10,
  },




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
  headerTextContainer: {
    flex: 1,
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
  progressContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    padding: 8,
  },
  progressSteps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    maxWidth: 448,
    marginHorizontal: 'auto',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#004080',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  stepNumberActive: {
    color: '#FFFFFF',
  },
  stepLabel: {
    fontSize: 12,
    marginTop: 4,
    color: '#6B7280',
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: '#004080',
  },
  scrollView: {
    flex: 1,
  },
  scrollContentContainer: {
    paddingHorizontal: 5,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
  },
  card: {
    padding: 8,
    paddingTop: 10,
  },
  step3CardsContainer: {
    gap: 8,
    marginTop: 8,

  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: '600',
    color: '#1F2937',
  },
  formContainer: {
    gap: 8,
  },
  label: {
    color: '#374151',
    marginBottom: 6,
  },
  required: {
    color: '#EF4444',
  },
  input: {
    height: 48,
  },
  materialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addButton: {
    height: 40,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  materialsContainer: {
    gap: 8,
  },
  materialItemContainer: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    position: 'relative',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  itemLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  materialForm: {
    gap: 12,
  },
  materialLabel: {
    color: '#374151',
    marginBottom: 4,
    fontSize: 14,
  },
  materialInput: {
    height: 30,
  },


  materialSwitchRow: {
    flexDirection: 'row',
    gap: 0,
  },
  materialSwitchContainer: {
    flex: 1,
  },
  pickerContainer: {
    height: 40,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 12,
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  pickerText: {
    fontSize: 14,
    color: '#1F2937',
  },

  totalCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalLabel: {
    fontWeight: '600',
    color: '#1F2937',
  },
  totalAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#003366',
  },
  uploadArea: {
    height: 128,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  uploadSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },

  captureButton: {
    height: 128,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },

  photoCard: {
    aspectRatio: 16 / 9,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },

  removePhotoButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    backgroundColor: '#EF4444',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoCaptured: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  photoCapturedText: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '500',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  photoGridItemWrapper: {
    width: '48%',
    position: 'relative',
  },
  photoGridItem: {
    aspectRatio: 1,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  materialPhotoImage: {
    width: '100%',
    height: '100%',
  },
  removeMaterialPhotoButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  capturePhotoButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#003366',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  capturePhotoButtonText: {
    color: '#003366',
  },
  remarksTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  textarea: {
    height: 96,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  summaryCard: {
    padding: 8,
    backgroundColor: '#004080',
    // backgroundColor: 'linear-gradient(to bottom right, #003366, #004080)',
  },
  summaryTitle: {
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 8,
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  summaryValue: {
    fontWeight: '600',
    color: '#FFFFFF',
  },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    paddingTop: 8,
    marginTop: 8,
  },
  summaryTotalAmount: {
    fontWeight: '700',
    fontSize: 18,
    color: '#FFFFFF',
  },
  bottomSpacer: {
    height: 24,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  backButton2: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
  },
  backButtonText: {
    color: '#374151',
  },
  continueButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#003366',
  },
  continueButtonText: {
    color: '#FFFFFF',
  },
  submitButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
  },

  dateRow: { flexDirection: "row", gap: 8, position: "relative", zIndex: 1000 },
  dateInput: { flex: 1, position: 'relative', overflow: 'visible', zIndex: 1000 },
  dateInputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 12 },
  inputError: {
    borderColor: "#DC2626",
    // borderWidth: 1.5,
  },
  datePlaceholder: {
    color: "#9CA3AF",
  },
  dateText: {
    fontSize: 14,
    color: "#1F2937",
  },
  errorText: {
    fontSize: 12,
    color: "#DC2626",
    marginTop: 4,
  },

  dropdown: {
    borderWidth: 1,
    borderColor: "#d9d9d9",
    borderRadius: 8,
    minHeight: 44,        // not fixed height
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
  },

  dropdownContainer: {
    width: "100%",
    borderRadius: 10,
    // paddingVertical: 6,
    maxHeight: 550,
    left: 0,
    right: 0,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },

  selectedText: {
    fontSize: 14,
    color: "#1F2937",
    flexWrap: "wrap",     // 👈 allow wrapping
    flexShrink: 1,
    lineHeight: 18,
  },

  dropdownItemLabel: {
    fontSize: 14,
    color: "#1F2937",
  },

  itemStyle: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    // flexDirection: "row",
    // justifyContent: "space-between",
    // alignItems: "center",
  },
  materialSwitch: {
    borderRadius: 12,


  },
  discountTypeGroup: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    overflow: 'hidden',
  },
  discountTypeButton: {
    flex: 1,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  discountTypeButtonActive: {
    backgroundColor: '#003366',
  },
  discountTypeButtonText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '500',
  },
  discountTypeButtonTextActive: {
    color: '#FFFFFF',
  },
  discountToggleContainer: {
    width: '18%',
    justifyContent: 'center',
  },

  discountTypeContainer: {
    width: '42%',
    paddingHorizontal: 8,
  },

  discountValueContainer: {
    width: '40%',
    paddingLeft: 8,
  },

  centerLabel: {
    textAlign: 'center',
    marginBottom: 6,
  },

  summaryContainer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },

  materialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  materialHalf: {
    width: '48%',
  },

  materialFull: {
    width: '100%',
  },

  amountInput: {
    backgroundColor: '#F9FAFB',
  },

  totalAmountInput: {
    fontWeight: '700',
    fontSize: 16,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'flex-end',
  },

});