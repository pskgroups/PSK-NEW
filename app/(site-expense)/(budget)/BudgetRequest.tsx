import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  InteractionManager,
  Modal,
  BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { useUserContext } from '@/context/UserContext';
import { insertSiteExpenseByKey, selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { ensureLocationEnabled } from "../../../utils/location";
import { ToastContainer, useToast } from '@/components/ui/toast';
import { formatDate, parseDate } from '@/utils/date';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';



import { docuploadAPI, SiteExpenseBudgetRequestAPI } from "@/services/api/postAPI";
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Alert } from 'react-native';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';



import {
  UploadIcon,
  CameraIcon,
  XIcon,
  CheckCircle2Icon,
  AlertCircleIcon,
  WalletIcon,
  Building2Icon,
  IndianRupeeIcon,
  CalendarIcon,
  TrendingUpIcon,
  ChevronLeftIcon,
  EditIcon,
  ChevronDownIcon,
  BankNoteIcon,
  CreditCardIcon,
} from '@/components/svg';

type PaymentMode = '' | 'cash' | 'happayCard' | 'rtgs';

interface Quotation {
  vendorName: string;
  quotationNo: string;
  amount: string;
  file: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  newVendorName: string;
}

// Static data removed in favor of dynamic DB fetching




export default function BudgetRequestScreen() {
  const router = useRouter();
  const { selectedProjectName } =
    useLocalSearchParams<{ selectedProjectName?: string }>();

  const initialProject =
    typeof selectedProjectName === 'string' ? selectedProjectName : '';

  const [formData, setFormData] = useState({
    category: '',
    subCategory: '',
    estimatedAmount: '',
    project: initialProject,
    purpose: '',
    justification: '',
    startDate: new Date().toISOString().split('T')[0],
    duration: '1',
    paymentMode: '' as PaymentMode,
    itemname: '',
    newitemname: '',
  });

  const [quotations, setQuotations] = useState<Quotation[]>([
    { vendorName: '', quotationNo: '', amount: '', file: null, fileName: null, mimeType: null, newVendorName: '' },
    { vendorName: '', quotationNo: '', amount: '', file: null, fileName: null, mimeType: null, newVendorName: '' },
    { vendorName: '', quotationNo: '', amount: '', file: null, fileName: null, mimeType: null, newVendorName: '' },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showSubCategoryDropdown, setShowSubCategoryDropdown] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const [projectId, setProjectId] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [subCategoryId, setSubCategoryId] = useState<string | null>(null);

  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [subCategoriesList, setSubCategoriesList] = useState<any[]>([]);
  const [projectFilterList, setProjectFilterList] = useState<any[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [vendorList, setVendorList] = useState<any[]>([]);
  const [activeQuotationVendorIndex, setActiveQuotationVendorIndex] = useState<number | null>(null);
  const [activeQuotationVendorOthersIndex, setActiveQuotationVendorOthersIndex] = useState<number | null>(null);
  const quotationVendorBlurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [itemList, setItemList] = useState<any[]>([]);
  const [isItemDropdownOpen, setIsItemDropdownOpen] = useState(false);
  const itemBlurTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { toasts, showToast, removeToast } = useToast();


  const { user } = useUserContext();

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

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      InteractionManager.runAfterInteractions(() => {
        setIsLoadingData(true);
        try {
          // Fetch Categories
          const catResults = selectSiteExpenseByKey('select_executive_expense_category', []);
          // console.log("catResults", catResults);
          const mappedCats = (catResults as any[]).map((item, index) => {
            const id = item.BUDGETCATID || item.budgetcatid;
            const label = item.BCATEGORY || item.bcategory;
            return {
              id: id ? String(id) : `cat_${index}`,
              label: label || 'Unnamed Category',
              value: id ? String(id) : `cat_${index}`
            };
          });
          setCategoriesList(mappedCats.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i));

          // Fetch Project Filter
          const projResults = selectSiteExpenseByKey('select_executive_prjct', [
            user?.mailid,
            user?.rolename,
            user?.rolename,
            user?.mailid,
          ]) || [];
          setProjectFilterList(projResults);

          // fetch vendor list
          const vendorResults = selectSiteExpenseByKey("Select_Budget_VendorList", []);
          // console.log("Vendor list:", vendorResults);
          setVendorList(vendorResults);

          const itemlistResults = selectSiteExpenseByKey("select_executive_expense_itemId", []);
          // console.log("Item list:", itemlistResults);
          setItemList(itemlistResults);
        } catch (err) {
          console.error('Error fetching budget dynamic data:', err);
        } finally {
          setIsLoadingData(false);
        }
      });
    };

    // const getCurrentLocation = async () => {
    //   try {
    //     // Check if location permissions are granted
    //     const { status } = await Location.getForegroundPermissionsAsync();

    //     if (status !== 'granted') {
    //       // Request location permission
    //       const { status: requestStatus } = await Location.requestForegroundPermissionsAsync();
    //       if (requestStatus !== 'granted') {
    //         console.warn('Location permission denied');
    //         return;
    //       }
    //     }

    //     // Get current location
    //     const location = await Location.getCurrentPositionAsync({
    //       accuracy: Location.Accuracy.Balanced,
    //     });

    //     setLatitude(location.coords.latitude);
    //     setLongitude(location.coords.longitude);
    //   } catch (error) {
    //     console.error('Error getting location:', error);
    //     // Location will be fetched when needed in handleFollowupUpdate/handleTaskComplete
    //   }
    // };

    // getCurrentLocation();
    fetchData();
  }, [user]);

  const getVendorPartyId = (v: any): string => {
    const partyId = v?.partyid ?? v?.PARTYID ?? v?.partyId ?? v?.partyID ?? null;
    if (partyId === null || partyId === undefined) return '';
    return String(partyId);
  };

  const getFilteredVendorPartyIds = (query: string): string[] => {
    const term = query.trim().toLowerCase();
    if (!term) return [];

    const seen = new Set<string>();
    const result: string[] = [];

    for (const v of vendorList || []) {
      const partyId = getVendorPartyId(v);
      if (!partyId) continue;
      if (!partyId.toLowerCase().includes(term)) continue;
      if (seen.has(partyId)) continue;
      seen.add(partyId);
      result.push(partyId);
      if (result.length >= 8) break;
    }

    return result;
  };

  const getItemId = (it: any): string => {
    const itemId = it?.itemid ?? it?.ITEMID ?? it?.itemId ?? it?.item_id ?? null;
    return itemId === null || itemId === undefined ? '' : String(itemId);
  };

  const getItemDescription = (it: any): string => {
    const desc =
      it?.description ??
      it?.ITEMDESC ??
      it?.itemdesc ??
      it?.itemDesc ??
      it?.name ??
      '';
    return String(desc ?? '');
  };

  const getFilteredItemIds = (query: string): string[] => {
    const term = query.trim().toLowerCase();
    if (!term) return [];

    const seen = new Set<string>();
    const result: string[] = [];

    for (const it of itemList || []) {
      const itemId = getItemId(it);
      if (!itemId) continue;

      const itemDesc = getItemDescription(it);
      const haystack = `${itemId} ${itemDesc}`.toLowerCase();
      if (!haystack.includes(term)) continue;
      if (seen.has(itemId)) continue;

      seen.add(itemId);
      result.push(itemId);
      if (result.length >= 8) break;
    }

    return result;
  };

  const handleQuotationVendorFocus = (idx: number) => {
    if (quotationVendorBlurTimeoutRef.current) {
      clearTimeout(quotationVendorBlurTimeoutRef.current);
      quotationVendorBlurTimeoutRef.current = null;
    }
    setActiveQuotationVendorIndex(idx);
  };

  const handleQuotationVendorBlur = () => {
    quotationVendorBlurTimeoutRef.current = setTimeout(() => {
      setActiveQuotationVendorIndex(null);
    }, 180);
  };

  // Fetch Sub-Categories when Category changes
  useEffect(() => {
    if (!user || !categoryId) {
      setSubCategoriesList([]);
      return;
    }

    try {
      const results = selectSiteExpenseByKey('select_executive_expense_subcategory', [categoryId]);
      const mapped = (results as any[]).map((item, index) => {
        const id = item.BUDGETSUBCATID || item.budgetsubcatid;
        const label = item.SUBCATEGORY || item.subcategory;

        return {
          id: id ? String(id) : `subcat_${index}`,
          label: label || 'Unnamed Sub-category',
          value: id ? String(id) : `subcat_${index}`,
          weekLimit: item.WEEKLIMIT || item.weeklimit,
        };
      });
      setSubCategoriesList(mapped.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i));
    } catch (err) {
      console.error('Error fetching subcategories:', err);
      setSubCategoriesList([]);
    }
  }, [user, categoryId]);

  // Resolve initialProject name to IDs
  useEffect(() => {
    if (initialProject && projectFilterList.length > 0 && !projectId) {
      const found = projectFilterList.find(
        (p: any) => (p.PROJID || p.projid) === initialProject
      );
      if (found) {
        setProjectId(String(found.PROJECTMASTID || found.projectmastid || ''));
        const bId = found.branchId || found.BRANCHID || found.branchid;
        setBranchId(bId ? String(bId) : null);
      }
    }
  }, [initialProject, projectFilterList, projectId]);

  const handleProjectSelect = (item: any) => {
    if (item && typeof item !== 'string') {
      setProjectId(String(item.id || ''));
      setBranchId(String(item.branchId || item.branchid || ''));
      setFormData((p) => ({ ...p, project: item.label || item.value || '' }));
    } else if (typeof item === 'string') {
      setProjectId(item);
      setBranchId(item);
      setFormData((p) => ({ ...p, project: item }));
    } else {
      setProjectId(null);
      setBranchId(null);
      setFormData((p) => ({ ...p, project: '' }));
    }
    setShowProjectDropdown(false);
  };

  const isQuotationRequired = useMemo(() => {
    const foundSubCat = subCategoriesList.find(s => s.label === formData.subCategory);
    if (!foundSubCat) return false;
    const wl = String(foundSubCat.weekLimit || '').trim().toUpperCase();
    return wl === 'YES' || wl === 'TRUE' || wl === '1';
  }, [formData.subCategory, subCategoriesList]);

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

      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
      return coords;
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  const handleCameraSelect = async (index: number) => {
    try {
      const networkState = await NetInfo.fetch();
      const isOnline = networkState.isConnected ?? false;

      if (isOnline) {
        const cameraLocation = await captureLocationForCamera();
        if (!cameraLocation) {
          const locationEnabled = await ensureLocationEnabled();
          if (!locationEnabled) return;
          showToast('Could not get your location. Please enable location and try again.', 'error');
          return;
        }
      }

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        showToast('Please grant camera permissions to take photos.', 'error');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsEditing: false,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];

        // ✅ FILE SIZE CHECK
        const fileSize = (asset as any).fileSize || (asset as any).size;
        if (fileSize && fileSize > MAX_FILE_SIZE) {
          const sizeMB = (fileSize / (1024 * 1024)).toFixed(2);
          Alert.alert(
            'File Too Large',
            `Captured file is ${sizeMB} MB.\nMaximum allowed size is 5MB.`
          );
          return;
        }

        const timestamp = Date.now();
        const fileName = `Quotation_${timestamp}.jpg`;
        setQuotations((prev) =>
          prev.map((q, i) => (i === index ? { ...q, file: asset.uri, fileName, mimeType: 'image/jpeg' } : q)),
        );
      }
    } catch (err) {
      console.error('Camera capture error:', err);
      showToast('Failed to capture photo', 'error');
    }
  };

  const handleGallerySelect = async (index: number) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'image/webp',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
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

        const timestamp = Date.now();
        const fileName = asset.name || `Quotation_${timestamp}`;
        setQuotations((prev) =>
          prev.map((q, i) => (i === index ? { ...q, file: asset.uri, fileName, mimeType: asset.mimeType || 'application/pdf' } : q)),
        );
      }
    } catch (err) {
      console.error('Document picker error:', err);
      showToast('Failed to select file', 'error');
    }
  };

  const saveBudgetRequestLocally = (
    data: Record<string, any>,
    quotationFiles: Quotation[],
  ) => {
    // UNPLANEXPBASIC_POST / UNPLANEXPBASIC_DETAILS_POST / QUOTDOCDETAIL_POST
    // use INTEGER PRIMARY KEY columns. Passing a string id was silently dropped
    // by INSERT OR IGNORE (datatype mismatch), so offline saves never landed.
    // Pass null so SQLite generates the ROWID and use it as the foreign key.
    const unplanexpbasicId = insertSiteExpenseByKey('insert_unplanexpbasic_post', [
      null as any,
      data.projid ?? '',
      data.branchid ?? '',
      data.requestby ?? '',
      data.expdate ?? '',
      data.created_by ?? '',
      data.created_on ?? '',
      data.userid ?? '',
      data.expcategory ?? '',
      data.totreqamt != null ? String(data.totreqamt) : '',
      data.latitude != null ? String(data.latitude) : '',
      data.longitute != null ? String(data.longitute) : '',
    ]);

    const fkUnplanexpbasicId = String(unplanexpbasicId);

    (data.details ?? []).forEach((detail: any) => {
      insertSiteExpenseByKey('insert_unplanexpbasic_details_post', [
        null as any,
        fkUnplanexpbasicId,
        detail.expcategory ?? '',
        detail.expsubcat ?? '',
        detail.exppurpose ?? '',
        detail.cash != null ? String(detail.cash) : '',
        detail.hapcard != null ? String(detail.hapcard) : '',
        detail.reqrtgs != null ? String(detail.reqrtgs) : '',
        detail.reqamount != null ? String(detail.reqamount) : '',
        detail.appcash != null ? String(detail.appcash) : '',
        detail.appcard != null ? String(detail.appcard) : '',
        detail.apprtgs != null ? String(detail.apprtgs) : '',
        detail.appamt != null ? String(detail.appamt) : '',
        detail.remarks ?? '',
        detail.objectid1 ?? '',
        detail.filename1 ?? '',
      ]);
    });

    quotationFiles.forEach((q, index) => {
      const hasContent =
        q.vendorName.trim() !== '' ||
        q.amount.trim() !== '' ||
        (q.file ?? '').trim() !== '';
      if (!hasContent) return;

      const fallbackExt = q.mimeType === 'application/pdf' ? 'pdf' : 'jpg';
      const normalizedName = q.fileName?.trim() || `quotation_${index + 1}.${fallbackExt}`;
      const attachFileName = /\.[a-z0-9]+$/i.test(normalizedName)
        ? normalizedName
        : `${normalizedName}.${fallbackExt}`;
      const attachValue = q.file && !q.file.startsWith('http') ? q.file : (q.file ?? '');

      insertSiteExpenseByKey('insert_quotdocdetail_post', [
        null as any,
        fkUnplanexpbasicId,
        attachFileName,
        attachValue,
        q.quotationNo ?? '',
        q.vendorName === 'Others' ? (q.newVendorName ?? '') : (q.vendorName ?? ''),
        q.amount ?? '',
        '',
      ]);
    });

    return unplanexpbasicId;
  };

  const handleSubmit = async () => {

    // console.log("Location permission called");
    // const locationEnabled = await ensureLocationEnabled();
    // if (!locationEnabled) {
    //   showToast("Location is required to submit the Task.", "error");
    //   return;
    // }

    const now = new Date();

    const created_on_iso = now.toISOString().slice(0, 19).replace("T", " ");
    const ist = now.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour12: false,
    });

    const [datePart] = created_on_iso.split(" ");
    const timePart = ist.split(", ")[1] || "";
    const [year, month, day] = datePart.split("-");

    const created_on = `${day}/${month}/${year}  ${timePart}`;
    const docdate = `${day}-${month}-${year}`;

    let formattedStartDate = formData.startDate;
    if (formattedStartDate) {
      const gDate = parseDate(formattedStartDate);
      if (gDate) {
        const gDay = String(gDate.getDate()).padStart(2, '0');
        const gMonth = String(gDate.getMonth() + 1).padStart(2, '0');
        const gYear = String(gDate.getFullYear()).slice(-2);
        formattedStartDate = `${gDay}-${gMonth}-${gYear}`;
      }
    }

    // let currentLatitude = latitude;
    // let currentLongitude = longitude;

    setIsSubmitting(true);
    try {
      // Photo Uploads integration - Quotations
      let uploadedDocuments: any[] = [];

      // Loop through all 3 quotations
      for (let i = 0; i < quotations.length; i++) {
        const q = quotations[i];

        // Only process if vendor name or amount is provided
        if (q.vendorName.trim() !== '' || q.amount.trim() !== '') {
          let objectid = '';
          let filename = '';

          // 1. Upload Quotation file if it exists and is a local URI
          if (q.file && !q.file.startsWith('http')) {
            const fallbackExt = q.mimeType === 'application/pdf' ? 'pdf' : 'jpg';
            const normalizedName =
              q.fileName?.trim() ||
              `quotation_${i + 1}.${fallbackExt}`;
            const uploadFileName = /\.[a-z0-9]+$/i.test(normalizedName)
              ? normalizedName
              : `${normalizedName}.${fallbackExt}`;
            const res = await docuploadAPI(
              q.file,
              uploadFileName,
              user?.mailid || '',
              'site_expense_budget_request'
            );
            if (res) {
              objectid = res.fileId;
              filename = res.fileName;
            }
          }

          // 2. Add to uploadedDocuments with specified keys
          uploadedDocuments.push({
            attachfilename: filename,
            attach: objectid,
            quotno: q.quotationNo,
            vendor: q.vendorName === 'Others' ? q.newVendorName : q.vendorName,
            amount: q.amount,
            // docdesc: `QUOTATION ${i + 1}`
          });
        }
      }

      console.log("uploadedDocuments", uploadedDocuments);

      const amount = formData.estimatedAmount;
      const budgetData = {
        projid: projectId,
        branchid: branchId,
        // docdate: docdate,
        requestby: user?.firstname,
        expdate: formattedStartDate,
        created_by: user?.mailid,
        created_on: created_on,
        userid: user?.mailid,
        expcategory: categoryId,
        totreqamt: amount,
        latitude: latitude,
        longitute: longitude,
        details: [{
          expcategory: categoryId,
          expsubcat: subCategoryId,
          // exppurpose: formData.purpose,
          exppurpose: formData.itemname === 'Others' ? formData.newitemname : formData.itemname,
          // Payment mode mapping
          cash: formData.paymentMode === 'cash' ? amount : null,
          hapcard: formData.paymentMode === 'happayCard' ? amount : null,
          reqrtgs: formData.paymentMode === 'rtgs' ? amount : null,
          reqamount: amount,
          appcash: formData.paymentMode === 'cash' ? amount : null,
          appcard: formData.paymentMode === 'happayCard' ? amount : null,
          apprtgs: formData.paymentMode === 'rtgs' ? amount : null,
          appamt: amount,
          remarks: formData.purpose,
          // Map uploaded documents to objectid / filename fields
          objectid1: '',
          filename1: '',
          // objectid2: uploadedDocuments[1]?.objectid || '',
          // filename2: uploadedDocuments[1]?.filename || '',
          // objectid3: uploadedDocuments[2]?.objectid || '',
          // filename3: uploadedDocuments[2]?.filename || '',
        }],
        documents: uploadedDocuments
      };

      // console.log("Budget request data:", budgetData);


      const response = await SiteExpenseBudgetRequestAPI(budgetData);
      // console.log("Budget submission response:", response);

      if (response) {
        setResultModalType('success');
        setResultModalTitle('Budget Request Submitted!');
        setResultModalMessage('Your budget request has been submitted for approval workflow. You will be notified once it is approved.');
        setShowResultModal(true);
      } else {
        saveBudgetRequestLocally(budgetData, quotations);
        setResultModalType('success');
        setResultModalTitle('Budget Request Saved Locally');
        setResultModalMessage(
          'Budget Request saved locally. Will sync when online.',
        );
        setShowResultModal(true);
      }
    } catch (error) {
      console.error("Submission Error:", error);
      try {
        const amount = formData.estimatedAmount;
        const fallbackData = {
          projid: projectId,
          branchid: branchId,
          requestby: user?.firstname,
          expdate: formattedStartDate,
          created_by: user?.mailid,
          created_on,
          userid: user?.mailid,
          expcategory: categoryId,
          totreqamt: amount,
          latitude: latitude,
          longitute: longitude,
          details: [
            {
              expcategory: categoryId,
              expsubcat: subCategoryId,
              exppurpose:
                formData.itemname === 'Others'
                  ? formData.newitemname
                  : formData.itemname,
              cash: formData.paymentMode === 'cash' ? amount : null,
              hapcard: formData.paymentMode === 'happayCard' ? amount : null,
              reqrtgs: formData.paymentMode === 'rtgs' ? amount : null,
              reqamount: amount,
              appcash: formData.paymentMode === 'cash' ? amount : null,
              appcard: formData.paymentMode === 'happayCard' ? amount : null,
              apprtgs: formData.paymentMode === 'rtgs' ? amount : null,
              appamt: amount,
              remarks: formData.purpose,
              objectid1: '',
              filename1: '',
            },
          ],
        };
        saveBudgetRequestLocally(fallbackData, quotations);
        setResultModalType('success');
        setResultModalTitle('Budget Request Saved Locally');
        setResultModalMessage(
          'Budget Request saved locally. Will sync when online.',
        );
        setShowResultModal(true);
      } catch (saveError) {
        console.error('Budget Request Save Error:', saveError);
        setResultModalType('error');
        setResultModalTitle('Submission Error');
        setResultModalMessage(
          'Failed to save the budget request. Please try again or check your connection.',
        );
        setShowResultModal(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };



  const hasValidQuotation =
    !isQuotationRequired ||
    quotations.some(
      (q) => q.vendorName.trim() !== '' && q.amount.trim() !== '',
    );

  const handleReviewPress = () => {
    if (!formData.category) {
      showToast('Please select a category.', 'error');
      return;
    }
    if (!formData.subCategory) {
      showToast('Please select a sub-category.', 'error');
      return;
    }
    if (!formData.estimatedAmount) {
      showToast('Please enter estimated budget amount.', 'error');
      return;
    }
    if (!formData.project) {
      showToast('Please select a project.', 'error');
      return;
    }
    if (!formData.purpose) {
      showToast('Please enter purpose.', 'error');
      return;
    }
    if (!formData.startDate) {
      showToast('Please select expected start date.', 'error');
      return;
    }
    if (!formData.paymentMode) {
      showToast('Please select payment mode.', 'error');
      return;
    }

    if (isQuotationRequired) {
      const firstQuotationWithVendorIndex = quotations.findIndex(
        (q) => q.vendorName.trim() !== '',
      );

      if (firstQuotationWithVendorIndex === -1) {
        showToast('Please enter vendor name in at least one quotation.', 'error');
        return;
      }

      const firstQuotationWithVendor =
        quotations[firstQuotationWithVendorIndex];

      if (
        firstQuotationWithVendor.vendorName === 'Others' &&
        firstQuotationWithVendor.newVendorName.trim() === ''
      ) {
        showToast(
          `Please enter other vendor name in Quotation ${firstQuotationWithVendorIndex + 1}.`,
          'error',
        );
        return;
      }

      if (firstQuotationWithVendor.quotationNo.trim() === '') {
        showToast(
          `Please enter quotation number in Quotation ${firstQuotationWithVendorIndex + 1}.`,
          'error',
        );
        return;
      }

      if (firstQuotationWithVendor.amount.trim() === '') {
        showToast(
          `Please enter quoted amount in Quotation ${firstQuotationWithVendorIndex + 1}.`,
          'error',
        );
        return;
      }

      if (!firstQuotationWithVendor.file) {
        showToast(
          `Please upload or take photo for Quotation ${firstQuotationWithVendorIndex + 1}.`,
          'error',
        );
        return;
      }
    }

    for (let i = 0; i < quotations.length; i++) {
      const q = quotations[i];
      const hasVendorName = q.vendorName.trim() !== '';

      if (!hasVendorName) continue;

      if (q.vendorName === 'Others' && q.newVendorName.trim() === '') {
        showToast(
          `Please enter other vendor name in Quotation ${i + 1}.`,
          'error',
        );
        return;
      }

      if (q.quotationNo.trim() === '') {
        showToast(`Please enter quotation number in Quotation ${i + 1}.`, 'error');
        return;
      }

      if (q.amount.trim() === '') {
        showToast(`Please enter quoted amount in Quotation ${i + 1}.`, 'error');
        return;
      }

      if (!q.file) {
        showToast(
          `Please upload or take photo for Quotation ${i + 1}.`,
          'error',
        );
        return;
      }
    }

    setShowReview(true);
  };

  const isFormValid =
    !!formData.category &&
    !!formData.subCategory &&
    !!formData.estimatedAmount &&
    !!formData.project &&
    !!formData.purpose &&
    // !!formData.justification &&
    !!formData.startDate &&
    !!formData.paymentMode &&
    hasValidQuotation;

  if (showReview) {
    const getPaymentModeDisplay = () => {
      if (formData.paymentMode === 'cash') {
        return {
          icon: WalletIcon,
          label: 'Cash from Happay ATM',
          color: '#16a34a',
        };
      }
      if (formData.paymentMode === 'happayCard') {
        return {
          icon: IndianRupeeIcon,
          label: 'Happay Card Swipe',
          color: '#2563eb',
        };
      }
      if (formData.paymentMode === 'rtgs') {
        return {
          icon: Building2Icon,
          label: 'RTGS/Bank Transfer',
          color: '#7c3aed',
        };
      }
      return {
        icon: AlertCircleIcon,
        label: 'Not Selected',
        color: '#9ca3af',
      };
    };

    const paymentMode = getPaymentModeDisplay();
    const PaymentIcon = paymentMode.icon;

    return (
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <LinearGradient
            colors={['#2563eb', '#1d4ed8']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.reviewHeader}
          >
            <View style={styles.reviewHeaderRow}>
              <TouchableOpacity
                onPress={() => setShowReview(false)}
                style={styles.backBtn}
                activeOpacity={0.8}
              >
                <ChevronLeftIcon width={18} height={18} color="#ffffff" />
              </TouchableOpacity>
              <View>
                <Text style={styles.reviewTitle}>Review Budget Request</Text>
                <Text style={styles.reviewSubtitle}>
                  Verify all details before submitting
                </Text>
              </View>
            </View>
          </LinearGradient>

          <ScrollView
            style={styles.reviewScroll}
            contentContainerStyle={styles.reviewContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Budget overview */}
            <View style={styles.reviewAmountCard}>
              <View style={styles.reviewAmountRow}>
                <View style={styles.reviewAmountIconCircle}>
                  <IndianRupeeIcon width={26} height={26} color="#2563eb" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewAmountLabel}>Requested Budget</Text>
                  <Text style={styles.reviewAmountValue}>
                    ₹
                    {formData.estimatedAmount
                      ? parseInt(
                        formData.estimatedAmount,
                        10,
                      ).toLocaleString('en-IN')
                      : '0'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowReview(false)}
                  style={styles.editBtn}
                  activeOpacity={0.8}
                >
                  <EditIcon width={14} height={14} color="#2563eb" />
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.reviewRowGrid}>
                <View style={styles.reviewSmallCard}>
                  <Text style={styles.reviewSmallLabel}>Project</Text>
                  <Text style={styles.reviewSmallValue}>
                    {formData.project}
                  </Text>
                </View>
                <View style={styles.reviewSmallCard}>
                  <Text style={styles.reviewSmallLabel}>Start Date</Text>
                  <Text style={styles.reviewSmallValue}>
                    {new Date(formData.startDate).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                    })}
                  </Text>
                </View>
              </View>
            </View>

            {/* Category details */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Category & Classification</Text>
              <View style={styles.cardRow}>
                <View>
                  <Text style={styles.cardLabel}>Main Category</Text>
                  <Text style={styles.cardValue}>{formData.category}</Text>
                </View>
              </View>
              <View style={styles.cardRow}>
                <View>
                  <Text style={styles.cardLabel}>Sub-Category</Text>
                  <Text style={[styles.cardValue, { color: '#2563eb' }]}>
                    {formData.subCategory}
                  </Text>
                </View>
              </View>
            </View>

            {/* Purpose & justification */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Purpose & Justification</Text>
              <View style={{ marginTop: 8 }}>
                <Text style={styles.cardLabel}>Purpose</Text>
                <Text style={styles.cardBodyText}>{formData.purpose}</Text>
              </View>
              {/* <View style={styles.cardDivider} />
              <View style={{ marginTop: 4 }}>
                <Text style={styles.cardLabel}>Detailed Justification</Text>
                <Text style={styles.cardBodyText}>
                  {formData.justification}
                </Text>
              </View> */}
            </View>

            {/* Timeline */}
            {formData.duration ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Timeline</Text>
                <View style={styles.timelineRow}>
                  <CalendarIcon width={28} height={28} color="#2563eb" />
                  <View style={{ marginLeft: 10 }}>
                    <Text style={styles.cardLabel}>Duration</Text>
                    <Text style={styles.cardValue}>
                      {formData.duration} day(s)
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}

            {/* Payment mode */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Payment Information</Text>
              <View style={styles.paymentSummaryRow}>
                <View
                  style={[
                    styles.paymentSummaryIconCircle,
                    paymentMode.color === '#16a34a'
                      ? { backgroundColor: '#dcfce7' }
                      : paymentMode.color === '#2563eb'
                        ? { backgroundColor: '#dbeafe' }
                        : paymentMode.color === '#7c3aed'
                          ? { backgroundColor: '#ede9fe' }
                          : { backgroundColor: '#e5e7eb' },
                  ]}
                >
                  <PaymentIcon width={20} height={20} color={paymentMode.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardLabel}>Preferred Payment Mode</Text>
                  <Text
                    style={[
                      styles.paymentSummaryText,
                      { color: paymentMode.color },
                    ]}
                  >
                    {paymentMode.label}
                  </Text>
                </View>
              </View>
            </View>

            {/* Quotations (if any) */}
            {quotations.some(
              (q) => q.file || q.vendorName || q.amount,
            ) && (
                <View style={styles.card}>
                  <Text style={styles.cardTitle}>Vendor Quotations</Text>
                  {quotations.map((q, index) => {
                    if (!q.file && !q.vendorName && !q.amount) return null;
                    return (
                      <View key={index} style={styles.quotationReviewCard}>
                        <View style={styles.quotationReviewHeader}>
                          <CheckCircle2Icon
                            width={14}
                            height={14}
                            color="#16a34a"
                          />
                          <Text style={styles.quotationReviewTitle}>
                            Quotation {index + 1}
                          </Text>
                        </View>
                        {(q.vendorName || q.amount) && (
                          <View style={styles.quotationReviewGrid}>
                            {q.vendorName ? (
                              <View style={styles.quotationReviewPill}>
                                <Text style={styles.cardLabel}>Vendor</Text>
                                <Text style={styles.cardValue}>
                                  {q.vendorName === 'Others' ? q.newVendorName : q.vendorName}
                                </Text>
                              </View>
                            ) : null}
                            {q.amount ? (
                              <View style={styles.quotationReviewPill}>
                                <Text style={styles.cardLabel}>Amount</Text>
                                <Text
                                  style={[
                                    styles.cardValue,
                                    { color: '#2563eb' },
                                  ]}
                                >
                                  ₹
                                  {parseInt(q.amount, 10).toLocaleString(
                                    'en-IN',
                                  )}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        )}
                        {q.file ? (
                          <View style={styles.quotationReviewImageWrapper}>
                            {q.mimeType && !q.mimeType.startsWith('image/') ? (
                              <View style={[styles.quotationReviewImage, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }]}>
                                <Text style={{ textAlign: 'center', padding: 10, fontSize: 12, color: '#374151' }} numberOfLines={2}>
                                  {q.fileName || 'Document Selected'}
                                </Text>
                              </View>
                            ) : (
                              <Image
                                source={{ uri: q.file }}
                                style={styles.quotationReviewImage}
                                resizeMode="contain"
                              />
                            )}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              )}

            {/* Important notice */}
            <View style={styles.noticeCard}>
              <View style={styles.noticeRow}>
                <AlertCircleIcon
                  width={18}
                  height={18}
                  color="#2563eb"
                />
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.noticeTitle}>
                    Budget Approval Process
                  </Text>
                  <Text style={styles.noticeText}>
                    • Your request will go through the approval workflow.
                  </Text>
                  <Text style={styles.noticeText}>
                    • Once approved, funds will be allocated to your Happay
                    Card.
                  </Text>
                  <Text style={styles.noticeText}>
                    • You can then spend against this approved budget.
                  </Text>
                  <Text style={styles.noticeText}>
                    • Submit actual bills after spending for reimbursement.
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={styles.reviewActions}>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isSubmitting}
              activeOpacity={0.9}
              style={[
                styles.reviewPrimaryBtn,
                !isSubmitting
                  ? styles.reviewPrimaryBtnActive
                  : styles.reviewPrimaryBtnDisabled,
              ]}
            >
              <Text style={styles.reviewPrimaryText}>
                {isSubmitting ? 'Submitting...' : 'Confirm & Submit Budget'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowReview(false)}
              activeOpacity={0.85}
              style={styles.reviewSecondaryBtn}
            >
              <Text style={styles.reviewSecondaryText}>Go Back to Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        <GRNResultModal
          visible={showResultModal}
          type={resultModalType}
          title={resultModalTitle}
          message={resultModalMessage}
          onOk={() => {
            setShowResultModal(false);
            router.back();
          }}
        />
        <ToastContainer toasts={toasts} onRemove={removeToast} />
      </View>
    );
  }

  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <LinearGradient
          colors={['#2563eb', '#1d4ed8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Request Budget</Text>
              <Text style={styles.headerSub}>
                Submit budget request for approval
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.headerClose}
              activeOpacity={0.8}
            >
              <XIcon width={18} height={18} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </LinearGradient>

        <KeyboardAwareScrollView
          enableOnAndroid={true}
          extraScrollHeight={20}
          keyboardShouldPersistTaps="handled"
          style={styles.formScroll}
          contentContainerStyle={styles.formContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Info banner */}
          <View style={styles.infoBanner}>
            <View style={styles.infoBannerRow}>
              <TrendingUpIcon width={18} height={18} color="#2563eb" />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoBannerTitle}>
                  How Budget Requests Work
                </Text>
                <Text style={styles.infoBannerText}>
                  Request budget before spending. Once approved, funds will be
                  allocated to your Happay Card for the approved amount.
                </Text>
              </View>
            </View>
          </View>

          {/* Project */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Project <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowProjectDropdown(true)}
              style={[styles.input, styles.dropdownTrigger]}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !formData.project && styles.dropdownPlaceholder,
                ]}
                numberOfLines={1}
              >
                {formData.project || 'Select project'}
              </Text>
              <ChevronDownIcon width={16} height={16} color="#6B7280" />
            </TouchableOpacity>
            {/* <Text style={styles.helpText}>
              Valid options: {projects.join(', ')}
            </Text> */}
          </View>

          {/* Category */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Category <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setShowCategoryDropdown(true)}
              style={[styles.input, styles.dropdownTrigger]}
            >
              <Text
                style={[
                  styles.dropdownText,
                  !formData.category && styles.dropdownPlaceholder,
                ]}
                numberOfLines={1}
              >
                {formData.category || 'Select category'}
              </Text>
              <ChevronDownIcon width={16} height={16} color="#6B7280" />
            </TouchableOpacity>
            {/* <Text style={styles.helpText}>
              Valid options: {categories.join(', ')}
            </Text> */}
          </View>

          {/* Sub-category */}
          {formData.category ? (
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>
                Sub-Category <Text style={styles.requiredMark}>*</Text>
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setShowSubCategoryDropdown(true)}
                style={[styles.input, styles.dropdownTrigger]}
              >
                <Text
                  style={[
                    styles.dropdownText,
                    !formData.subCategory && styles.dropdownPlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {formData.subCategory || 'Select sub-category'}
                </Text>
                <ChevronDownIcon width={16} height={16} color="#6B7280" />
              </TouchableOpacity>
              {/* <Text style={styles.helpText}>
                Valid options:{' '}
                {subCategories[formData.category]?.join(', ') || '-'}
              </Text> */}
            </View>
          ) : null}


          {/* Estimated amount */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Estimated Budget Amount (₹){' '}
              <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TextInput
              value={formData.estimatedAmount}
              onChangeText={(v) =>
                setFormData((p) => ({ ...p, estimatedAmount: v }))
              }
              keyboardType="numeric"
              placeholder="Enter estimated amount"
              placeholderTextColor="#999"
              style={styles.input}
            />
          </View>

          {/* Vendor name */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Item name
              <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TextInput
              value={formData.itemname}
              onChangeText={(v) =>
                setFormData((p) => ({
                  ...p,
                  itemname: v,
                  // If user changes away from "Others", clear custom text.
                  newitemname: v === 'Others' ? p.newitemname : '',
                }))
              }
              onFocus={() => {
                if (itemBlurTimeoutRef.current) {
                  clearTimeout(itemBlurTimeoutRef.current);
                  itemBlurTimeoutRef.current = null;
                }
                setIsItemDropdownOpen(true);
              }}
              onBlur={() => {
                itemBlurTimeoutRef.current = setTimeout(() => {
                  setIsItemDropdownOpen(false);
                }, 180);
              }}
              placeholder="Enter item name"
              placeholderTextColor="#999"
              style={styles.input}
            />
            {isItemDropdownOpen &&
              formData.itemname.trim() !== '' &&
              formData.itemname !== 'Others' && (
                <View style={styles.vendorDropdown}>
                  {(() => {
                    const filtered = getFilteredItemIds(formData.itemname);

                    if (filtered.length > 0) {
                      return filtered.map((itemId) => (
                        <TouchableOpacity
                          key={itemId}
                          activeOpacity={0.8}
                          onPress={() => {
                            setFormData((p) => ({
                              ...p,
                              itemname: itemId,
                              newitemname: '',
                            }));
                            setIsItemDropdownOpen(false);
                          }}
                          style={styles.vendorDropdownItem}
                        >
                          <Text style={styles.vendorDropdownItemText}>{itemId}</Text>
                        </TouchableOpacity>
                      ));
                    }

                    return (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => {
                          setFormData((p) => ({
                            ...p,
                            itemname: 'Others',
                            newitemname: '',
                          }));
                          setIsItemDropdownOpen(false);
                        }}
                        style={styles.vendorDropdownItem}
                      >
                        <Text style={styles.vendorDropdownNoResultsText}>Others</Text>
                      </TouchableOpacity>
                    );
                  })()}
                </View>
              )}

            {formData.itemname === 'Others' && (
              <TextInput
                value={formData.newitemname}
                onChangeText={(v) => {
                  setFormData((p) => ({ ...p, newitemname: v }));
                }}
                placeholder="Other item name"
                placeholderTextColor="#999"
                style={styles.itemOthersInput}
              />
            )}
          </View>

          {/* Purpose */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Purpose <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TextInput
              value={formData.purpose}
              onChangeText={(v) =>
                setFormData((p) => ({ ...p, purpose: v }))
              }
              placeholder="Brief purpose of this budget request"
              placeholderTextColor="#999"
              style={styles.input}
            />
          </View>

          {/* Justification */}
          {/* <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Detailed Justification <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TextInput
              value={formData.justification}
              onChangeText={(v) =>
                setFormData((p) => ({ ...p, justification: v }))
              }
              placeholder="Explain why this budget is needed, what it will be used for, and expected outcomes..."
              placeholderTextColor="#999"
              style={[styles.input, styles.multiline]}
              multiline
            />
          </View> */}

          {/* Timeline */}
          <View style={styles.doubleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>
                Expected Start Date <Text style={styles.requiredMark}>*</Text>
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowDatePicker(true)}
                style={styles.input}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={styles.dropdownText}>
                    {new Date(formData.startDate).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: '2-digit',
                    })}
                  </Text>
                  <CalendarIcon width={16} height={16} color="#9ca3af" />
                </View>
              </TouchableOpacity>
              <DatePickerModal
                visible={showDatePicker}
                onClose={() => setShowDatePicker(false)}
                onSelect={(dateYyyyMmDd) => {
                  setFormData((p) => ({ ...p, startDate: dateYyyyMmDd }));
                  setShowDatePicker(false);
                }}
                selectedDate={formData.startDate}
                title="Expected Start Date"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Duration (days)</Text>
              <TextInput
                value={formData.duration}
                onChangeText={(v) =>
                  setFormData((p) => ({ ...p, duration: v }))
                }
                keyboardType="numeric"
                placeholder="No. of days"
                style={styles.input}
              />
            </View>
          </View>

          {/* Quotations */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Vendor Quotations{' '}
              {isQuotationRequired && (
                <Text style={styles.requiredMark}>*</Text>
              )}
            </Text>
            <Text style={styles.helpText}>
              {isQuotationRequired ? (
                <>
                  Required: For this category/sub-category, at least one
                  quotation with vendor name and amount is mandatory.
                </>
              ) : (
                <>
                  Optional: Quotations are not required for this category, but
                  you can add up to 3 for better approval.
                </>
              )}
            </Text>

            <View style={{ marginTop: 4 }}>
              {quotations.map((q, index) => (
                <View
                  key={index}
                  style={[
                    styles.quotationCard,
                    q.file || q.vendorName || q.amount
                      ? styles.quotationCardActive
                      : null,
                  ]}
                >
                  <View style={styles.quotationHeaderRow}>
                    <Text style={styles.quotationTitle}>
                      Quotation {index + 1}
                    </Text>
                    {(q.file || q.vendorName || q.amount) && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() =>
                          setQuotations((prev) =>
                            prev.map((item, i) =>
                              i === index
                                ? { vendorName: '', quotationNo: '', amount: '', file: null, fileName: null, mimeType: null, newVendorName: '' }
                                : item,
                            ),
                          )
                        }
                      >
                        <Text style={styles.quotationClearText}>Clear All</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Vendor name */}
                  <TextInput
                    value={q.vendorName}
                    onChangeText={(v) => {
                      setQuotations((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, vendorName: v } : item,
                        ),
                      );
                      // If user starts typing in the main vendor field,
                      // hide "Other vendor name" input for this row.
                      setActiveQuotationVendorOthersIndex(null);
                      setActiveQuotationVendorIndex(index);
                    }}
                    onFocus={() => handleQuotationVendorFocus(index)}
                    onBlur={handleQuotationVendorBlur}
                    placeholder="Vendor name"
                    placeholderTextColor="#999"
                    style={styles.quotationInput}
                  />
                  {activeQuotationVendorIndex === index &&
                    q.vendorName.trim() !== '' && (
                      <View style={styles.vendorDropdown}>
                        {(() => {
                          const filtered = getFilteredVendorPartyIds(q.vendorName);
                          if (filtered.length > 0) {
                            return filtered.map((partyId) => (
                              <TouchableOpacity
                                key={partyId}
                                activeOpacity={0.8}
                                onPress={() => {
                                  setQuotations((prev) =>
                                    prev.map((item, i) =>
                                      i === index
                                        ? { ...item, vendorName: partyId }
                                        : item,
                                    ),
                                  );
                                  setActiveQuotationVendorOthersIndex(null);
                                  setActiveQuotationVendorIndex(null);
                                }}
                                style={styles.vendorDropdownItem}
                              >
                                <Text style={styles.vendorDropdownItemText}>
                                  {partyId}
                                </Text>
                              </TouchableOpacity>
                            ));
                          }

                          return (
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => {
                                setQuotations((prev) =>
                                  prev.map((item, i) =>
                                    i === index
                                      ? { ...item, vendorName: 'Others' }
                                      : item,
                                  ),
                                );
                                setActiveQuotationVendorOthersIndex(index);
                                setActiveQuotationVendorIndex(null);
                              }}
                              style={styles.vendorDropdownItem}
                            >
                              <Text style={styles.vendorDropdownNoResultsText}>
                                Others
                              </Text>
                            </TouchableOpacity>
                          );
                        })()}
                      </View>
                    )}

                  {quotations[index].vendorName === 'Others' && (
                    <TextInput
                      value={q.newVendorName === 'Others' ? '' : q.newVendorName}
                      onChangeText={(v) => {
                        setQuotations((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, newVendorName: v } : item,
                          ),
                        );
                      }}
                      placeholder="Other vendor name"
                      placeholderTextColor="#999"
                      style={styles.vendorOthersInput}
                    />
                  )}

                  {/* Quotation Number */}
                  <TextInput
                    value={q.quotationNo}
                    onChangeText={(v) =>
                      setQuotations((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, quotationNo: v } : item,
                        ),
                      )
                    }
                    placeholder="Quotation number"
                    placeholderTextColor="#999"
                    style={styles.quotationInput}
                  />

                  {/* Amount */}
                  <View style={styles.quotationAmountWrapper}>
                    <Text style={styles.quotationAmountPrefix}>₹</Text>
                    <TextInput
                      value={q.amount}
                      onChangeText={(v) =>
                        setQuotations((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, amount: v } : item,
                          ),
                        )
                      }
                      placeholder="Quoted amount"
                      placeholderTextColor="#999"
                      keyboardType="numeric"
                      style={styles.quotationAmountInput}
                    />
                  </View>

                  {/* File upload / preview */}
                  {!q.file ? (
                    <View style={styles.quotationButtonsRow}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleCameraSelect(index)}
                        style={styles.quotationUploadBtn}
                      >
                        <CameraIcon
                          width={18}
                          height={18}
                          color="#6b7280"
                        />
                        <Text style={styles.quotationUploadText}>
                          Take Photo
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleGallerySelect(index)}
                        style={styles.quotationUploadBtn}
                      >
                        <UploadIcon
                          width={18}
                          height={18}
                          color="#6b7280"
                        />
                        <Text style={styles.quotationUploadText}>
                          Upload File
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.quotationImageWrapper}>
                      {q.mimeType && !q.mimeType.startsWith('image/') ? (
                        <View style={[styles.quotationImage, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f3f4f6' }]}>
                          <Text style={{ textAlign: 'center', padding: 10, fontSize: 12, color: '#374151', paddingHorizontal: 20 }} numberOfLines={3}>
                            {q.fileName || 'Document Selected'}
                          </Text>
                        </View>
                      ) : (
                        <Image
                          source={{ uri: q.file }}
                          style={styles.quotationImage}
                          resizeMode="contain"
                        />
                      )}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() =>
                          setQuotations((prev) =>
                            prev.map((item, i) =>
                              i === index ? { ...item, file: null, fileName: null, mimeType: null } : item,
                            ),
                          )
                        }
                        style={styles.quotationImageRemoveBtn}
                      >
                        <XIcon width={12} height={12} color="#ffffff" />
                      </TouchableOpacity>
                      <View style={styles.quotationUploadedTag}>
                        <CheckCircle2Icon
                          width={10}
                          height={10}
                          color="#ffffff"
                        />
                        <Text style={styles.quotationUploadedText}>
                          Uploaded
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Quotations validation */}
          {isQuotationRequired && !hasValidQuotation && (
            <View style={styles.quotationWarningCard}>
              <AlertCircleIcon width={16} height={16} color="#b45309" />
              <Text style={styles.quotationWarningText}>
                Required: Please fill at least one quotation with vendor name
                and amount before submitting.
              </Text>
            </View>
          )}

          {/* Preferred payment mode */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Preferred Payment Mode <Text style={styles.requiredMark}>*</Text>
            </Text>
            <View style={styles.paymentModeRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  setFormData((p) => ({ ...p, paymentMode: 'cash' }))
                }
                style={[
                  styles.paymentModeBtn,
                  formData.paymentMode === 'cash' &&
                  styles.paymentModeBtnActive,
                ]}
              >
                <BankNoteIcon
                  width={24}
                  height={24}
                  color={
                    formData.paymentMode === 'cash' ? '#2563eb' : '#9ca3af'
                  }
                />
                <Text
                  style={[
                    styles.paymentModeLabel,
                    formData.paymentMode === 'cash' && {
                      color: '#1d4ed8',
                    },
                  ]}
                >
                  Cash
                </Text>
                {formData.paymentMode === 'cash' && (
                  <View style={styles.paymentModeCheck}>
                    <CheckCircle2Icon
                      width={12}
                      height={12}
                      color="#ffffff"
                    />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  setFormData((p) => ({ ...p, paymentMode: 'happayCard' }))
                }
                style={[
                  styles.paymentModeBtn,
                  formData.paymentMode === 'happayCard' &&
                  styles.paymentModeBtnActive,
                ]}
              >
                <CreditCardIcon
                  width={24}
                  height={24}
                  color={
                    formData.paymentMode === 'happayCard'
                      ? '#2563eb'
                      : '#9ca3af'
                  }
                />
                <Text
                  style={[
                    styles.paymentModeLabel,
                    formData.paymentMode === 'happayCard' && {
                      color: '#1d4ed8',
                    },
                  ]}
                >
                  Card
                </Text>
                {formData.paymentMode === 'happayCard' && (
                  <View style={styles.paymentModeCheck}>
                    <CheckCircle2Icon
                      width={12}
                      height={12}
                      color="#ffffff"
                    />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() =>
                  setFormData((p) => ({ ...p, paymentMode: 'rtgs' }))
                }
                style={[
                  styles.paymentModeBtn,
                  formData.paymentMode === 'rtgs' &&
                  styles.paymentModeBtnActive,
                ]}
              >
                <Building2Icon
                  width={24}
                  height={24}
                  color={
                    formData.paymentMode === 'rtgs' ? '#2563eb' : '#9ca3af'
                  }
                />
                <Text
                  style={[
                    styles.paymentModeLabel,
                    formData.paymentMode === 'rtgs' && {
                      color: '#1d4ed8',
                    },
                  ]}
                >
                  RTGS
                </Text>
                {formData.paymentMode === 'rtgs' && (
                  <View style={styles.paymentModeCheck}>
                    <CheckCircle2Icon
                      width={12}
                      height={12}
                      color="#ffffff"
                    />
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom button */}
          <View style={styles.bottomBar}>
            <TouchableOpacity
              activeOpacity={0.9}
              disabled={isSubmitting}
              onPress={handleReviewPress}
              style={[
                styles.bottomBtn,
                !isSubmitting
                  ? styles.bottomBtnActive
                  : styles.bottomBtnDisabled,
              ]}
            >
              <Text style={styles.bottomBtnText}>Review Budget Request</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAwareScrollView>

        <DropdownModal
          visible={showCategoryDropdown}
          onClose={() => setShowCategoryDropdown(false)}
          items={categoriesList}
          selectedValue={formData.category}
          title="Select Category"
          onSelect={(item) => {
            if (!item) {
              setFormData((p) => ({ ...p, category: '', subCategory: '' }));
              setCategoryId(null);
              return;
            }

            if (typeof item === 'string') {
              setFormData((p) => ({ ...p, category: item, subCategory: '' }));
              const selected = categoriesList.find((c: any) => c.label === item);
              setCategoryId(selected ? selected.id : null);
            } else {
              setFormData((p) => ({ ...p, category: item.label, subCategory: '' }));
              setCategoryId(item.id);
            }
          }}
        />

        <DropdownModal
          visible={showSubCategoryDropdown}
          onClose={() => setShowSubCategoryDropdown(false)}
          items={subCategoriesList}
          selectedValue={formData.subCategory}
          title="Select Sub-Category"
          onSelect={(item) => {
            if (!item) {
              setFormData((p) => ({ ...p, subCategory: '' }));
              return;
            }

            if (typeof item === 'string') {
              setFormData((p) => ({ ...p, subCategory: item }));
              const selected = subCategoriesList.find((s: any) => s.label === item);
              setSubCategoryId(selected ? selected.id : null);
            } else {
              setFormData((p) => ({ ...p, subCategory: item.label }));
              setSubCategoryId(item.id);
            }
          }}
        />

        <DropdownModal
          visible={showProjectDropdown}
          onClose={() => setShowProjectDropdown(false)}
          items={(projectFilterList as any[]).map((project: any, index: number) => {
            const id = project.PROJECTMASTID || project.projectmastid;
            const label = project.PROJID || project.projid;
            const bId = project.branchId || project.BRANCHID || project.branchid;
            return {
              id: id ? String(id) : `proj_${index}`,
              label: label || 'Unnamed Project',
              value: id ? String(id) : `proj_${index}`,
              branchId: bId ? String(bId) : null,
            };
          })}
          selectedValue={projectId || ''}
          onSelect={handleProjectSelect}
          title="Select Project"
        />
        <ToastContainer toasts={toasts} onRemove={removeToast} />

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  headerClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  formScroll: {
    flex: 1,
  },
  formContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingBottom: 24,
  },
  infoBanner: {
    backgroundColor: '#eff6ff',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#bfdbfe',
    padding: 10,
    marginBottom: 12,
  },
  infoBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  infoBannerTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1d4ed8',
    marginBottom: 2,
  },
  infoBannerText: {
    fontSize: 11,
    color: '#1e40af',
  },
  fieldBlock: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  requiredMark: {
    color: '#dc2626',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownText: {
    fontSize: 13,
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  dropdownPlaceholder: {
    color: '#9ca3af',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  helpText: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 4,
  },
  doubleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  noBudgetCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fed7aa',
    backgroundColor: '#fffbeb',
    padding: 10,
    marginBottom: 12,
  },
  noBudgetTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7c2d12',
    marginBottom: 2,
  },
  noBudgetText: {
    fontSize: 11,
    color: '#92400e',
  },
  budgetCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#6ee7b7',
    backgroundColor: '#ecfdf5',
    padding: 10,
    marginBottom: 12,
  },
  budgetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 8,
  },
  budgetHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 2,
  },
  budgetSub: {
    fontSize: 11,
    color: '#166534',
  },
  budgetInnerCard: {
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 8,
    marginTop: 4,
  },
  budgetRowGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  budgetSmallCardGreen: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    padding: 8,
  },
  budgetSmallCardAmber: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fed7aa',
    padding: 8,
  },
  budgetSmallLabel: {
    fontSize: 10,
    color: '#6b7280',
    marginBottom: 2,
  },
  budgetSmallValueGreen: {
    fontSize: 15,
    fontWeight: '700',
    color: '#15803d',
  },
  budgetSmallValueAmber: {
    fontSize: 15,
    fontWeight: '700',
    color: '#b45309',
  },
  budgetBalanceCard: {
    borderRadius: 10,
    padding: 8,
    marginTop: 4,
  },
  budgetBalanceLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 2,
  },
  budgetBalanceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  budgetBalancePct: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  budgetFooter: {
    borderTopWidth: 1,
    borderTopColor: '#bbf7d0',
    marginTop: 6,
    paddingTop: 4,
  },
  budgetFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  budgetFooterLabel: {
    fontSize: 10,
    color: '#6b7280',
  },
  budgetFooterValue: {
    fontSize: 11,
    color: '#111827',
    fontWeight: '500',
  },
  budgetNote: {
    marginTop: 6,
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 8,
  },
  budgetNoteText: {
    fontSize: 11,
    color: '#1e40af',
  },
  quotationCard: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    padding: 8,
    marginBottom: 8,
  },
  quotationCardActive: {
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
  },
  quotationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
    alignItems: 'center',
  },
  quotationTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  quotationClearText: {
    fontSize: 11,
    color: '#dc2626',
    fontWeight: '500',
  },
  quotationInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#ffffff',
    marginBottom: 6,
  },
  vendorDropdown: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  vendorDropdownItem: {
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  vendorDropdownItemText: {
    fontSize: 12,
    color: '#111827',
  },
  vendorDropdownNoResultsText: {
    fontSize: 12,
    color: '#6b7280',
    fontWeight: '500',
  },
  vendorOthersInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#ffffff',
    marginBottom: 6,
  },
  itemOthersInput: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#ffffff',
    marginBottom: 4,

  },
  quotationAmountWrapper: {
    position: 'relative',
    marginBottom: 6,
  },
  quotationAmountPrefix: {
    position: 'absolute',
    left: 10,
    top: 10,
    fontSize: 12,
    color: '#6b7280',
  },
  quotationAmountInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
    fontSize: 12,
    color: '#111827',
    backgroundColor: '#ffffff',
  },
  quotationButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  quotationUploadBtn: {
    flex: 1,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#d1d5db',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    gap: 4,
  },
  quotationUploadText: {
    fontSize: 11,
    color: '#4b5563',
  },
  quotationImageWrapper: {
    marginTop: 6,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#86efac',
    backgroundColor: '#ffffff',
    overflow: 'hidden',
  },
  quotationImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#f3f4f6',
  },
  quotationImageRemoveBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quotationUploadedTag: {
    position: 'absolute',
    top: 6,
    left: 6,
    borderRadius: 999,
    backgroundColor: '#16a34a',
    paddingHorizontal: 8,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quotationUploadedText: {
    fontSize: 10,
    color: '#ffffff',
    fontWeight: '600',
  },
  quotationWarningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#fed7aa',
    backgroundColor: '#fffbeb',
    padding: 8,
    marginBottom: 12,
  },
  quotationWarningText: {
    flex: 1,
    fontSize: 11,
    color: '#92400e',
  },
  paymentModeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  paymentModeBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    gap: 4,
    position: 'relative',
  },
  paymentModeBtnActive: {
    borderColor: '#2563eb',
    backgroundColor: '#eff6ff',
  },
  paymentModeLabel: {
    fontSize: 11,
    color: '#4b5563',
    fontWeight: '500',
  },
  paymentModeCheck: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    marginTop: 8,
    paddingBottom: 8,
  },
  bottomBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBtnActive: {
    backgroundColor: '#2563eb',
  },
  bottomBtnDisabled: {
    backgroundColor: '#d1d5db',
  },
  bottomBtnText: {
    fontSize: 13,
    color: '#ffffff',
    fontWeight: '600',
  },
  // Document Picker Modal Styles
  documentPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  documentPickerContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  documentPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  documentPickerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
  },
  documentPickerSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 24,
  },
  documentPickerCloseButton: {
    padding: 4,
  },
  documentPickerButtons: {
    gap: 12,
  },
  documentPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  fileButton: {
    backgroundColor: '#f9fafb',
  },
  documentPickerButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  documentPickerButtonTextContainer: {
    flex: 1,
  },
  documentPickerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  documentPickerButtonSubtext: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  successCard: {
    borderRadius: 16,
    backgroundColor: '#ffffff',
    padding: 20,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  successMessage: {
    fontSize: 13,
    color: '#4b5563',
    textAlign: 'center',
  },
  reviewHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  reviewSubtitle: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
  },
  reviewScroll: {
    flex: 1,
  },
  reviewContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingBottom: 16,
    gap: 8,
  },
  reviewAmountCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    padding: 10,
    marginBottom: 8,
  },
  reviewAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  reviewAmountIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAmountLabel: {
    fontSize: 11,
    color: '#4b5563',
  },
  reviewAmountValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#dbeafe',
  },
  editBtnText: {
    fontSize: 12,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  reviewRowGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  reviewSmallCard: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: 8,
  },
  reviewSmallLabel: {
    fontSize: 10,
    color: '#6b7280',
    marginBottom: 2,
  },
  reviewSmallValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#ffffff',
    padding: 10,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 6,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  cardLabel: {
    fontSize: 10,
    color: '#6b7280',
    marginBottom: 2,
  },
  cardValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  cardBodyText: {
    fontSize: 12,
    color: '#111827',
  },
  cardDivider: {
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 8,
    marginBottom: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
  },
  paymentSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#eff6ff',
  },
  paymentSummaryIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentSummaryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  quotationReviewCard: {
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    padding: 8,
    marginTop: 6,
  },
  quotationReviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  quotationReviewTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1f2937',
  },
  quotationReviewGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  quotationReviewPill: {
    flex: 1,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 6,
  },
  quotationReviewImageWrapper: {
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  quotationReviewImage: {
    width: '100%',
    height: 120,
    backgroundColor: '#f3f4f6',
  },
  noticeCard: {
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    padding: 10,
    marginBottom: 8,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1d4ed8',
    marginBottom: 4,
  },
  noticeText: {
    fontSize: 11,
    color: '#1e40af',
  },
  reviewActions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  reviewPrimaryBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewPrimaryBtnActive: {
    backgroundColor: '#2563eb',
  },
  reviewPrimaryBtnDisabled: {
    backgroundColor: '#d1d5db',
  },
  reviewPrimaryText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '600',
    paddingLeft: 3,
    paddingRight: 3,
  },
  reviewSecondaryBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f3f4f6',
  },
  reviewSecondaryText: {
    fontSize: 12,
    color: '#111827',
    fontWeight: '600',
  },
});