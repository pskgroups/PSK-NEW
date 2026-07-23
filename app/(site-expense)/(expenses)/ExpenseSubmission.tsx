import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  Modal,
  Alert,
  InteractionManager,
  BackHandler,
} from "react-native";
import { useUserContext } from "@/context/UserContext";
import { insertSiteExpenseByKey, selectSiteExpenseByKey } from "@/services/sqlitedb/db";
import { ensureLocationEnabled } from "../../../utils/location";
import { parseDate } from "@/utils/date";
import { GRNResultModal } from "@/components/ui/grn-result-modal";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import * as Location from "expo-location";
import NetInfo from "@react-native-community/netinfo";

import { docuploadAPI, SiteExpenseAPI } from "@/services/api/postAPI";

import { useRouter, useLocalSearchParams } from "expo-router";
import {
  CameraIcon,
  UploadIcon,
  PlusIcon,
  XIcon,
  CheckCircle2Icon,
  AlertCircleIcon,
  WalletIcon,
  Building2Icon,
  ReceiptIcon,
  TrendingUpIcon,
  ChevronLeftIcon,
  TestTubeDiagonalIcon,
  CheckBoxIcon,
  AlertTriangleIcon,
  CheckCircleIcon,
  BankNoteIcon,
  CreditCardIcon,
  ChevronDownIcon,
  CalendarIcon,
} from "@/components/svg";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { DropdownModal } from "@/components/ui/dropdown-modal";
import { DatePickerModal } from "@/components/ui/date-picker-modal";
import { ToastContainer, useToast } from "../../../components/ui/toast";

type PaymentMode = "" | "cash" | "happayCard" | "rtgs";

interface ApprovedBudget {
  category: string;
  subCategory: string;
  project: string;
  approvedAmount: number;
  spentAmount: number;
  approvedBy: string;
  approvedDate: string;
  budgetId: string;
  validUntil: string;
}

interface PhotoFile {
  id: string;
  preview: string;
  name: string;
  mimeType?: string;
}

const approvedBudgets: ApprovedBudget[] = [
  {
    category: "MACHINERY EXP",
    subCategory: "DIESEL",
    project: "Tower A Construction",
    approvedAmount: 50000,
    spentAmount: 32000,
    approvedBy: "Project Manager",
    approvedDate: "15 Jan 2026",
    budgetId: "BDG-2024-001",
    validUntil: "31 Mar 2026",
  },
  {
    category: "MACHINERY EXP",
    subCategory: "SERVICE EXPENSES",
    project: "Tower A Construction",
    approvedAmount: 35000,
    spentAmount: 15000,
    approvedBy: "Technical GM",
    approvedDate: "10 Jan 2026",
    budgetId: "BDG-2024-002",
    validUntil: "28 Feb 2026",
  },
  {
    category: "ESTABLISHMENT EXP",
    subCategory: "FOOD EXP",
    project: "Tower A Construction",
    approvedAmount: 40000,
    spentAmount: 28000,
    approvedBy: "Project Manager",
    approvedDate: "12 Jan 2026",
    budgetId: "BDG-2024-003",
    validUntil: "31 Mar 2026",
  },
  {
    category: "ESTABLISHMENT EXP",
    subCategory: "STATIONERY",
    project: "Parking Complex",
    approvedAmount: 15000,
    spentAmount: 6500,
    approvedBy: "AGM",
    approvedDate: "18 Jan 2026",
    budgetId: "BDG-2024-004",
    validUntil: "30 Apr 2026",
  },
  {
    category: "OFFICERS EXPENSES",
    subCategory: "FOOD FOR CLIENTS",
    project: "Tower A Construction",
    approvedAmount: 25000,
    spentAmount: 18000,
    approvedBy: "Project GM",
    approvedDate: "08 Jan 2026",
    budgetId: "BDG-2024-005",
    validUntil: "31 Mar 2026",
  },
  {
    category: "CONSTRUCTION EXPENSES",
    subCategory: "ELECTRICAL MATERIAL PURCHASE",
    project: "Parking Complex",
    approvedAmount: 80000,
    spentAmount: 45000,
    approvedBy: "Technical GM",
    approvedDate: "05 Jan 2026",
    budgetId: "BDG-2024-006",
    validUntil: "31 May 2026",
  },
];

export default function ExpenseSubmissionScreen() {
  const router = useRouter();
  const { selectedProjectName } = useLocalSearchParams<{
    selectedProjectName?: string;
  }>();

  const initialProject =
    typeof selectedProjectName === "string" ? selectedProjectName : "";

  const [formData, setFormData] = useState({
    category: "",
    subCategory: "",
    actualAmount: "",
    project: initialProject,
    unit: "",
    quantity: "",
    rate: "",
    purpose: "",
    description: "",
    expenseDate: new Date().toISOString().split("T")[0],
    paymentMode: "" as PaymentMode,
    vendorName: "",
    billNumber: "",
    gstinMentioned: "",
    supplierType: "",
  });

  const [expenseItems, setExpenseItems] = useState([
    {
      id: Date.now().toString(),
      itemId: "",
      itemName: "",
      itemRemarks: "",
      unit: "",
      quantity: "",
      rate: "",
    },
  ]);

  const [utilizeItems, setUtilizeItems] = useState<any[]>([
    { id: Date.now().toString(), requestNo: "", utilizeAmount: "", maxAmount: 0 },
  ]);

  const totalUtilizeAmount = useMemo(() => {
    return utilizeItems.reduce((sum, item) => {
      const val = parseFloat(String(item.utilizeAmount).replace(/[^0-9.]/g, "")) || 0;
      return sum + val;
    }, 0);
  }, [utilizeItems]);

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const [billImage, setBillImage] = useState<string | null>(null);
  const [billFileName, setBillFileName] = useState<string | null>(null);
  const [billMimeType, setBillMimeType] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showSubCategoryDropdown, setShowSubCategoryDropdown] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showUnitDropdown, setShowUnitDropdown] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGstinDropdown, setShowGstinDropdown] = useState(false);
  const [showSupplierTypeDropdown, setShowSupplierTypeDropdown] =
    useState(false);
  const [showItemIdDropdown, setShowItemIdDropdown] = useState(false);
  const [showRequestNoDropdown, setShowRequestNoDropdown] = useState(false);
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);
  const [activeItemIndex, setActiveItemIndex] = useState<number | null>(null);
  const [newitemlist, setNewitemlist] = useState<any[]>([]);

  const [projectId, setProjectId] = useState<string | null>(null);
  const [branchId, setBranchId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [subCategoryId, setSubCategoryId] = useState<string | null>(null);
  const [weekLimit, setWeekLimit] = useState<string | null>(null);

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);


  const [vendorsList, setVendorsList] = useState<any[]>([]);
  const [itemIdsList, setItemIdsList] = useState<any[]>([]);
  const [unitsList, setUnitsList] = useState<any[]>([]);
  const [requestNosList, setRequestNosList] = useState<any[]>([]);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [subCategoriesList, setSubCategoriesList] = useState<any[]>([]);
  const [projectFilterList, setProjectFilterList] = useState<any[]>([]);
  const [activeUtilizeIndex, setActiveUtilizeIndex] = useState<number | null>(
    null,
  );
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [SupplierDropdownDisabled, setSupplierDropdownDisabled] =
    useState(false);

  const [billPhotos, setBillPhotos] = useState<PhotoFile[]>([]);
  const [documents, setDocuments] = useState<
    {
      id: string;
      name: string;
      uri?: string;
      fileId?: string;
      fileName?: string;
    }[]
  >([{ id: "1", name: "" }]);

  const [resultModalType, setResultModalType] = useState<"success" | "error">(
    "success",
  );
  const [resultModalTitle, setResultModalTitle] = useState("");
  const [resultModalMessage, setResultModalMessage] = useState("");
  const [showResultModal, setShowResultModal] = useState(false);

  const [showDocumentPicker, setShowDocumentPicker] = useState<string | null>(
    null,
  );

  const { user } = useUserContext();

  const { toasts, showToast, removeToast } = useToast();



  // const getCurrentLocation = async () => {
  //   try {
  //     // Check if location permissions are granted
  //     const { status } = await Location.getForegroundPermissionsAsync();

  //     if (status !== "granted") {
  //       // Request location permission
  //       const { status: requestStatus } =
  //         await Location.requestForegroundPermissionsAsync();
  //       if (requestStatus !== "granted") {
  //         console.warn("Location permission denied");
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
  //     console.error("Error getting location:", error);
  //   }
  // };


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
      backAction,
    );
    return () => backHandler.remove();
  }, []);

  // No heavy DB calls in useMemo to prevent blocking the UI thread

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      // Delay heavy DB operations until after the transition finishes
      InteractionManager.runAfterInteractions(async () => {
        setIsLoadingData(true);
        try {
          // Fetch Categories
          const catResults = selectSiteExpenseByKey(
            "select_executive_expense_category",
            [],
          ) as any[];
          const categoryMap = new Map();
          catResults.forEach((item, index) => {
            const id = item.BUDGETCATID || item.budgetcatid;
            const strId = id ? String(id) : `cat_${index}`;
            if (!categoryMap.has(strId)) {
              const label = item.BCATEGORY || item.bcategory;
              categoryMap.set(strId, {
                id: strId,
                label: label || "Unnamed Category",
                value: strId,
              });
            }
          });
          setCategoriesList(Array.from(categoryMap.values()));

          // Fetch Project Filter
          const projResults =
            selectSiteExpenseByKey("select_executive_prjct", [
              user?.mailid,
              user?.rolename,
              user?.rolename,
              user?.mailid,
            ]) || [];

          const mappedProjects = (projResults as any[]).map(
            (project, index) => {
              const id = project.PROJECTMASTID || project.projectmastid;
              const label = project.PROJID || project.projid;
              const bId =
                project.branchId || project.BRANCHID || project.branchid;
              return {
                id: id ? String(id) : `proj_${index}`,
                label: label || "Unnamed Project",
                value: id ? String(id) : `proj_${index}`,
                branchId: bId ? String(bId) : null,
              };
            },
          );
          setProjectFilterList(mappedProjects);

          // Give JS thread a breather between heavy batches
          await new Promise((resolve) => setTimeout(resolve, 0));

          // Fetch Vendors
          const vendorResults = selectSiteExpenseByKey(
            "select_executive_expense_vendor",
            [],
          ) as any[];
          const vendorMap = new Map();
          vendorResults.forEach((item, index) => {
            const id =
              item.partymastid || item.PARTYMASTID || `vendor_${index}`;
            const strId = String(id);
            const partyId = item.partyid || item.PARTYID;
            if (!vendorMap.has(strId) && partyId && String(partyId).trim() !== "") {
              vendorMap.set(strId, {
                id: strId,
                label: String(partyId).trim(),
                value: String(partyId).trim(),
              });
            }
          });
          setVendorsList(Array.from(vendorMap.values()));

          // // Fetch Item IDs
          // const itemResults = selectSiteExpenseByKey(
          //   "select_executive_expense_itemId",
          //   [],
          // ) as any[];
          // const itemMap = new Map();
          // itemResults.forEach((item, index) => {
          //   const id =
          //     item.itemmasterid || item.ITEMMASTERID || `item_${index}`;
          //   const strId = String(id);
          //   if (!itemMap.has(strId)) {
          //     itemMap.set(strId, {
          //       id: strId,
          //       label: item.itemid || item.ITEMID || "Unnamed Item",
          //       value: item.itemid || item.ITEMID || "Unnamed Item",
          //       description:
          //         item.description ||
          //         item.DESCRIPTION ||
          //         item.itemdesc ||
          //         item.ITEMDESC ||
          //         "",
          //     });
          //   }
          // });
          // setItemIdsList(Array.from(itemMap.values()));

          // Fetch Units
          const unitResults = selectSiteExpenseByKey(
            "select_executive_expense_unit",
            [],
          ) as any[];
          const unitMap = new Map();
          unitResults.forEach((item, index) => {
            const id = item.unitmastid || item.UNITMASTID || `unit_${index}`;
            const strId = String(id);
            if (!unitMap.has(strId)) {
              unitMap.set(strId, {
                id: strId,
                label: item.unitid || item.UNITID || "Unnamed Unit",
                value: item.unitid || item.UNITID || "Unnamed Unit",
              });
            }
          });
          setUnitsList(Array.from(unitMap.values()));
        } catch (err) {
          console.error("Error fetching dynamic data:", err);
        } finally {
          setIsLoadingData(false);
        }
      });
    };

    // getCurrentLocation();


    fetchData();
  }, [user]);

  // Fetch Sub-Categories when Category changes
  useEffect(() => {
    if (!user || !categoryId) {
      setSubCategoriesList([]);
      return;
    }

    InteractionManager.runAfterInteractions(() => {
      try {
        const results = selectSiteExpenseByKey(
          "select_executive_expense_subcategory",
          [categoryId],
        ) as any[];
        const subCatMap = new Map();
        results.forEach((item, index) => {
          const id = item.BUDGETSUBCATID || item.budgetsubcatid;
          const strId = id ? String(id) : `subcat_${index}`;
          if (!subCatMap.has(strId)) {
            const label = item.SUBCATEGORY || item.subcategory;
            const weekLimit = item.WEEKLIMIT || item.weeklimit;
            subCatMap.set(strId, {
              id: strId,
              label: label || "Unnamed Sub-category",
              value: strId,
              weekLimit: weekLimit,
            });
          }
        });
        setSubCategoriesList(Array.from(subCatMap.values()));
      } catch (err) {
        console.error("Error fetching subcategories:", err);
        setSubCategoriesList([]);
      }
    });
  }, [user, categoryId]);

  // Fetch Request Nos when Project changes
  useEffect(() => {
    if (!user || !projectId) {
      setRequestNosList([]);
      return;
    }

    InteractionManager.runAfterInteractions(() => {
      try {
        const results = selectSiteExpenseByKey(
          "select_executive_expense_requestNo",
          [projectId],
        ) as any[];

        const reqMap = new Map();
        results.forEach((row, index) => {
          const docid = row.docid || row.DOCID;
          // Only add to map if docid is present and not empty
          if (!docid || String(docid).trim() === "") return;

          const id =
            row.unplanexpbasicid || row.UNPLANEXPBASICID || `req_${index}`;
          const unplanexpdetailid = row.unplanexpdetailid || row.UNPLANEXPDETAILID || `req_${index}`;
          const strId = String(id);
          const amount = row.amount || row.AMOUNT || 0;
          const paymode = row.paymode || row.PAYMODE || "";
          if (!reqMap.has(strId)) {
            reqMap.set(strId, {
              id: strId,
              label: docid,
              value: docid,
              amount: amount,
              paymode: paymode,
              unplanexpdetailid: unplanexpdetailid,
            });
          }
        });
        setRequestNosList(Array.from(reqMap.values()));
      } catch (err) {
        console.error("Error fetching request NOs:", err);
        setRequestNosList([]);
      }
    });
  }, [user, projectId]);

  // Resolve initialProject name to IDs
  useEffect(() => {
    if (initialProject && projectFilterList.length > 0 && !projectId) {
      const found = projectFilterList.find(
        (p: any) => p.label === initialProject,
      );
      if (found) {
        setProjectId(String(found.id || ""));
        setBranchId(found.branchId ? String(found.branchId) : null);
      }
    }
  }, [initialProject, projectFilterList, projectId]);

  const handleProjectSelect = (item: any) => {
    if (item && typeof item !== "string") {
      setProjectId(String(item.id || ""));
      setBranchId(String(item.branchId || item.branchid || ""));
      setFormData((p) => ({ ...p, project: item.label || item.value || "" }));
    } else if (typeof item === "string") {
      setProjectId(item);
      setBranchId(item);
      setFormData((p) => ({ ...p, project: item }));
    } else {
      setProjectId(null);
      setBranchId(null);
      setFormData((p) => ({ ...p, project: "" }));
    }
    setShowProjectDropdown(false);
  };

  const handleClearProject = (e: any) => {
    e.stopPropagation();
    setProjectId(null);
    setBranchId(null);
    setFormData((p) => ({ ...p, project: "" }));
  };

  const getApprovedBudget = useMemo(() => {
    if (!formData.category || !formData.subCategory || !formData.project)
      return null;

    return approvedBudgets.find(
      (budget) =>
        budget.category === formData.category &&
        budget.subCategory === formData.subCategory &&
        budget.project === formData.project,
    );
  }, [formData.category, formData.subCategory, formData.project]);

  const approvedBudget = getApprovedBudget;

  const handleBillUpload = () => {
    const mockBill =
      "https://images.unsplash.com/photo-1554224311-beee460201e8?w=400&h=300&fit=crop";
    setBillImage(mockBill);
    setBillFileName("mock_bill.jpg");
    setBillMimeType("image/jpeg");
  };

  const captureLocationForCamera = async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();

      if (status !== "granted") {
        const { status: requestStatus } =
          await Location.requestForegroundPermissionsAsync();
        if (requestStatus !== "granted") {
          console.warn("Location permission denied");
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
      console.error("Error getting location:", error);
      return null;
    }
  };

  const handleCameraSelect = async (docId: string) => {
    setShowDocumentPicker(null);
    try {
      const networkState = await NetInfo.fetch();
      const isOnline = networkState.isConnected ?? false;

      if (isOnline) {
        const cameraLocation = await captureLocationForCamera();
        if (!cameraLocation) {
          const locationEnabled = await ensureLocationEnabled();
          if (!locationEnabled) return;
          showToast(
            "Could not get your location. Please enable location and try again.",
            "error",
          );
          return;
        }
      }

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== "granted") {
        showToast("Please grant camera permissions to take photos.", "error");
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
            "File Too Large",
            `Captured file is ${sizeMB} MB.\nMaximum allowed size is 5MB.`,
          );
          return;
        }

        const timestamp = Date.now();
        const fileName = `Doc_${docId}_${timestamp}.jpg`;

        if (
          docId === "inspection" ||
          docId === "defect" ||
          docId === "selfie"
        ) {
          const newItem: PhotoFile = {
            id: `${docId}_${timestamp}`,
            preview: asset.uri,
            name: fileName,
            mimeType: "image/jpeg",
          };

          setBillPhotos([newItem]);
        } else if (docId === "bill") {
          setBillImage(asset.uri);
          setBillFileName(fileName);
          setBillMimeType("image/jpeg");
        } else {
          setDocuments((docs) =>
            docs.map((doc) =>
              doc.id === docId
                ? { ...doc, name: fileName, uri: asset.uri }
                : doc,
            ),
          );
        }
      }
    } catch (err) {
      console.error("Camera capture error:", err);
      showToast("Failed to capture photo", "error");
    }
  };

  const handleGallerySelect = async (docId: string) => {
    setShowDocumentPicker(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        // type: '*/*',
        type: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];

        // ✅ FILE SIZE CHECK
        if (asset.size && asset.size > MAX_FILE_SIZE) {
          const sizeMB = (asset.size / (1024 * 1024)).toFixed(2);

          Alert.alert(
            "File Too Large",
            `Selected file is ${sizeMB} MB.\nMaximum allowed size is 5MB.`,
          );
          return;
        }

        const timestamp = Date.now();
        const extension = asset.name?.split('.').pop() || asset.uri.split('.').pop() || 'jpg';
        const fileName = asset.name || `Doc_${docId}_${timestamp}.${extension}`;

        // Check if the file is an image for preview purposes
        const isImage = asset.mimeType?.startsWith("image/");

        if (
          docId === "inspection" ||
          docId === "defect" ||
          docId === "selfie"
        ) {
          const newItem: PhotoFile = {
            id: `${docId}_${timestamp}`,
            preview: asset.uri,
            name: fileName,
            mimeType: asset.mimeType,
          };

          setBillPhotos((prev) => [...prev, newItem]);
        } else if (docId === "bill") {
          setBillImage(asset.uri);
          setBillFileName(fileName);
          setBillMimeType(asset.mimeType || "application/pdf");
        } else {
          setDocuments((docs) =>
            docs.map((doc) =>
              doc.id === docId
                ? { ...doc, name: fileName, uri: asset.uri }
                : doc,
            ),
          );
        }
      }
    } catch (err) {
      console.error("Document picker error:", err);
      showToast("Failed to select file", "error");
    }
  };

  const handleAddExpenseItem = () => {
    setExpenseItems([
      ...expenseItems,
      {
        id: Date.now().toString(),
        itemId: "",
        itemName: "",
        itemRemarks: "",
        unit: "",
        quantity: "",
        rate: "",
      },
    ]);
  };

  const handleRemoveExpenseItem = (id: string) => {
    if (expenseItems.length > 1) {
      const expenseItemsList = expenseItems.filter((item) => item.id !== id);
      setExpenseItems(expenseItemsList);
      actualAmountCalculation(expenseItemsList);
    }
  };

  const actualAmountCalculation = (expenseItemsList: any) => {
    let totalAmount = 0;
    for (let i = 0; i < expenseItemsList.length; i++) {
      const gstamount = gstamountCalculation(expenseItemsList[i].quantity, expenseItemsList[i].rate, expenseItemsList[i].id);
      const amount = (parseFloat(expenseItemsList[i].quantity) || 0) * (parseFloat(expenseItemsList[i].rate) || 0) + gstamount;
      totalAmount += amount;
    }
    setFormData((p) => ({ ...p, actualAmount: totalAmount.toString() }));
  }

  const handleExpenseItemChange = (
    id: string,
    field: string,
    value: string,
  ) => {
    setExpenseItems(
      expenseItems.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const handleAddUtilizeItem = () => {
    setUtilizeItems([
      ...utilizeItems,
      { id: Date.now().toString(), requestNo: "", utilizeAmount: "", maxAmount: 0 },
    ]);
  };

  const handleRemoveUtilizeItem = (id: string) => {
    if (utilizeItems.length > 1) {
      setUtilizeItems(utilizeItems.filter((item) => item.id !== id));
    }
  };

  const handleUtilizeItemChange = (
    id: string,
    field: string,
    value: string,
  ) => {
    setUtilizeItems(
      utilizeItems.map((item: any) => {
        if (item.id === id) {
          if (field === "utilizeAmount" && item.maxAmount > 0) {
            const numValue = Number(value.replace(/[^0-9.]/g, ''));
            if (numValue > item.maxAmount) {
              Alert.alert("Limit Exceeded", `The utilize amount cannot exceed the request amount of ₹${item.maxAmount}.`);
              return { ...item, [field]: String(item.maxAmount) };
            }
          }
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  const saveExpenseSubmissionLocally = (
    data: Record<string, any>,
    billImageUri: string | null,
    billFileNameVal: string | null,
  ) => {
    // EXPENSESUBMISSIONID / EXPENSESUBMISSIONDETAILSID / EXPENSESUBMISSIONDOCUMENTSID
    // are INTEGER PRIMARY KEY columns. Pass null so SQLite generates the ROWID;
    // passing a string was silently dropped by INSERT OR IGNORE (datatype mismatch),
    // which is why nothing was being saved offline.
    const expenseSubmissionId = insertSiteExpenseByKey("insert_expensesubmission_post", [
      null as any,
      "petty_bill_entry",
      data.projid ?? "",
      data.branchid ?? "",
      data.docdate ?? "",
      data.ogstnom ?? "",
      data.partyid ?? "",
      data.psuppliername ?? "",
      data.refdt ?? "",
      data.refno ?? "",
      data.budgetcat ?? "",
      data.expcat ?? "",
      String(data.gross ?? ""),
      String(data.net ?? ""),
      String(data.netamt ?? ""),
      data.created_by ?? "",
      data.created_on ?? "",
      data.partycat ?? "",
      data.typesofpay ?? "",
      data.latitude != null ? String(data.latitude) : "",
      data.longitute != null ? String(data.longitute) : "",
      JSON.stringify(data.budgetreqs ?? []),
    ]);

    const fkExpenseSubmissionId = String(expenseSubmissionId);

    (data.details ?? []).forEach((detail: any) => {
      insertSiteExpenseByKey("insert_expensesubmission_details_post", [
        null as any,
        fkExpenseSubmissionId,
        detail.itemid ?? "",
        detail.eitemid ?? "",
        detail.itemremark ?? "",
        detail.unit ?? "",
        String(detail.qty ?? ""),
        String(detail.rate ?? ""),
        String(detail.amount ?? ""),
        String(detail.totalamount ?? ""),
      ]);
    });

    const localBillUri =
      billImageUri && !billImageUri.startsWith("http") ? billImageUri : "";
    if (localBillUri) {
      insertSiteExpenseByKey("insert_expensesubmission_documents_post", [
        null as any,
        fkExpenseSubmissionId,
        localBillUri,
        billFileNameVal || `Bill_${Date.now()}.jpg`,
      ]);
    } else if (data.docupload) {
      insertSiteExpenseByKey("insert_expensesubmission_documents_post", [
        null as any,
        fkExpenseSubmissionId,
        data.docupload,
        data.docuploadfilename || `Bill_${Date.now()}.jpg`,
      ]);
    }

    return expenseSubmissionId;
  };

  const handleSubmit = async () => {
    // setIsSubmitting(true);

    // setTimeout(() => {
    //   setIsSubmitting(false);
    //   setShowSuccess(true);

    //   setTimeout(() => {
    //     router.back();
    //   }, 2000);
    // }, 1500);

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

    // const year_yy = year.slice(-2);
    const created_on = `${day}/${month}/${year}  ${timePart}`;
    const docdate = `${day}-${month}-${year}`;

    let formattedGrnDate = formData.expenseDate;
    if (formattedGrnDate) {
      const gDate = parseDate(formattedGrnDate);
      if (gDate) {
        const gDay = String(gDate.getDate()).padStart(2, "0");
        const gMonth = String(gDate.getMonth() + 1).padStart(2, "0");
        const gYear = String(gDate.getFullYear()).slice(-2);
        formattedGrnDate = `${gDay}-${gMonth}-${gYear}`;
      }
    }

    // let currentLatitude = latitude;
    // let currentLongitude = longitude;

    setIsSubmitting(true);
    try {
      // // Get current location before submitting
      // if (currentLatitude === null || currentLongitude === null) {
      //   try {
      //     const { status } = await Location.getForegroundPermissionsAsync();
      //     if (status === "granted") {
      //       const location = await Location.getCurrentPositionAsync({
      //         accuracy: Location.Accuracy.Balanced,
      //       });
      //       currentLatitude = location.coords.latitude;
      //       currentLongitude = location.coords.longitude;
      //       setLatitude(currentLatitude);
      //       setLongitude(currentLongitude);
      //     }
      //   } catch (locationError) {
      //     console.warn("Could not get location:", locationError);
      //   }
      // }

      // Photo Uploads integration
      let uploadedDocuments: {
        filename: string;
        objectid: string;
        docdesc: string;
      }[] = [];

      try {
        // 1. Bill Photos
        if (billImage && !billImage.startsWith("http")) {
          const fileName = billFileName || `Bill_${Date.now()}.jpg`;
          const res = await docuploadAPI(
            billImage,
            fileName,
            user?.mailid || "",
            "petty_bill_entry",
          );
          if (res) {
            uploadedDocuments.push({
              filename: res.fileName,
              objectid: res.fileId,
              docdesc: "BILL PHOTO",
            });
          }
        }
      } catch (uploadError) {
        console.error("Error uploading petty bill photo:", uploadError);
      }

      console.log("uploadedDocuments", uploadedDocuments);

      // Map partyid from vendorsList using formData.vendorName
      const selectedVendor = vendorsList.find(
        (v) => v.value === formData.vendorName,
      );
      const partyid = selectedVendor
        ? selectedVendor.id
        : formData.supplierType === "REGULAR PARTY"
          ? null
          : null;

      // Map unitmastid
      const selectedUnit = unitsList.find((u) => u.value === formData.unit);
      const unitmastid = selectedUnit ? selectedUnit.id : null;

      const qty = parseFloat(formData.quantity) || 0;
      const rate = parseFloat(formData.rate) || 0;
      const grossAmount = expenseItems.reduce((sum, item) => {
        const qty = parseFloat(item.quantity || "0");
        const rate = parseFloat(item.rate || "0");
        return sum + (qty * rate);
      }, 0);
      const amount = qty * rate;
      const totalAmount = amount;
      const actualAmount = parseFloat(formData.actualAmount || "0");

      const pettyBillData = {
        transid: "petty_bill_entry",
        projid: projectId,
        branchid: branchId,
        docdate: docdate,
        ogstnom: formData.gstinMentioned === "yes" ? "YES" : "NO",
        partyid: partyid,
        psuppliername:
          formData.supplierType === "FIRST TIME PARTY"
            ? formData.vendorName
            : null,
        refdt: formattedGrnDate,
        refno: formData.billNumber,
        budgetcat: categoryId,
        expcat: subCategoryId,
        gross: grossAmount,
        net: actualAmount,
        netamt: actualAmount,
        created_by: user?.mailid,
        created_on: created_on,
        partycat: formData.supplierType,
        typesofpay: formData.paymentMode?.toUpperCase(),
        latitude: latitude,
        longitute: longitude,
        budgetreqs: utilizeItems
          .filter((item) => item.requestNo)
          .map((item) => {
            const selectedReq = requestNosList.find(
              (r) => r.label === item.requestNo,
            );
            return {
              requestno: selectedReq ? selectedReq.id : null,
              utilizeamount: item.utilizeAmount || null,
              unplanexpbasicid: selectedReq ? selectedReq.unplanexpdetailid : null,
            };
          }),
        details: expenseItems.map((item) => {
          const selectedItem = itemIdsList.find((i) => i.label === item.itemId);
          const qty = parseFloat(item.quantity || "0");
          const rate = parseFloat(item.rate || "0");
          const amount = qty * rate;
          return {
            itemid: selectedItem ? selectedItem.id : null,
            eitemid: item.itemName, // Always use manually entered item name
            itemremark: item.itemRemarks,
            unit: formData.unit,
            qty: qty,
            rate: rate,
            amount: amount,
            totalamount: totalAmount,
          };
        }),
        documents: [],
        docupload: uploadedDocuments.length > 0 ? uploadedDocuments[0].objectid : "",
        docuploadfilename: uploadedDocuments.length > 0 ? uploadedDocuments[0].filename : "",
      };



      console.log("pettyBillData with documents:", pettyBillData);
      const response = await SiteExpenseAPI(pettyBillData);
      console.log("response", response);

      if (response) {
        setResultModalType("success");
        setResultModalTitle("Expense Submitted Successfully");
        setResultModalMessage("Your expense has been submitted successfully.");
        setShowResultModal(true);
      } else {
        saveExpenseSubmissionLocally(
          pettyBillData,
          billImage,
          billFileName,
        );
        setResultModalType("success");
        setResultModalTitle("Expense Submission Saved Locally");
        setResultModalMessage(
          "Expense Submission Saved locally. Will sync when online.",
        );
        setShowResultModal(true);
      }
    } catch (error) {
      console.error("Submission Error:", error);
      try {
        const partyid = vendorsList.find((v) => v.value === formData.vendorName)?.id ?? null;
        const grossAmount = expenseItems.reduce((sum, item) => {
          const qty = parseFloat(item.quantity || "0");
          const rate = parseFloat(item.rate || "0");
          return sum + qty * rate;
        }, 0);
        const actualAmount = parseFloat(formData.actualAmount || "0");
        const qty = parseFloat(formData.quantity) || 0;
        const rate = parseFloat(formData.rate) || 0;
        const amount = qty * rate;
        const fallbackData = {
          transid: "petty_bill_entry",
          projid: projectId,
          branchid: branchId,
          docdate,
          ogstnom: formData.gstinMentioned === "yes" ? "YES" : "NO",
          partyid,
          psuppliername:
            formData.supplierType === "FIRST TIME PARTY" ? formData.vendorName : null,
          refdt: formattedGrnDate,
          refno: formData.billNumber,
          budgetcat: categoryId,
          expcat: subCategoryId,
          gross: grossAmount,
          net: actualAmount,
          netamt: actualAmount,
          created_by: user?.mailid,
          created_on,
          partycat: formData.supplierType,
          typesofpay: formData.paymentMode?.toUpperCase(),
          latitude: null, // currentLatitude,
          longitute: null, // currentLongitude,
          budgetreqs: utilizeItems
            .filter((item) => item.requestNo)
            .map((item) => {
              const selectedReq = requestNosList.find((r) => r.label === item.requestNo);
              return {
                requestno: selectedReq ? selectedReq.id : null,
                utilizeamount: item.utilizeAmount || null,
                unplanexpbasicid: selectedReq ? selectedReq.unplanexpdetailid : null,
              };
            }),
          details: expenseItems.map((item) => {
            const selectedItem = itemIdsList.find((i) => i.label === item.itemId);
            const itemQty = parseFloat(item.quantity || "0");
            const itemRate = parseFloat(item.rate || "0");
            const itemAmount = itemQty * itemRate;
            return {
              itemid: selectedItem ? selectedItem.id : null,
              eitemid: item.itemName,
              itemremark: item.itemRemarks,
              unit: formData.unit,
              qty: itemQty,
              rate: itemRate,
              amount: itemAmount,
              totalamount: amount,
            };
          }),
          docupload: "",
          docuploadfilename: "",
        };
        saveExpenseSubmissionLocally(
          fallbackData,
          billImage,
          billFileName,
        );
        setResultModalType("success");
        setResultModalTitle("Expense Submission Saved Locally");
        setResultModalMessage(
          "Expense Submission Saved locally. Will sync when online.",
        );
        setShowResultModal(true);
      } catch (saveError) {
        console.error("Expense Submission Save Error:", saveError);
        setResultModalType("error");
        setResultModalTitle("Expense Submission Save Error");
        setResultModalMessage(
          "Failed to save the expense submission. Please try again or check your connection.",
        );
        setShowResultModal(true);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const ongstinMentionedChange = (item: any) => {
    const val = typeof item === "string" ? item : item?.value || "";
    setFormData((p) => ({ ...p, gstinMentioned: val as any }));

    const DataVal = val === "yes" ? "YES" : "NO";

    // Fetch Item IDs
    const itemResults = selectSiteExpenseByKey(
      "select_executive_expense_itemId",
      [DataVal, DataVal],
    ) as any[];

    const itemMap = new Map();
    itemResults.forEach((item, index) => {
      const id =
        item.itemmasterid || item.ITEMMASTERID || `item_${index}`;
      const strId = String(id);
      if (!itemMap.has(strId)) {
        itemMap.set(strId, {
          id: strId,
          label: item.itemid || item.ITEMID || "Unnamed Item",
          value: item.itemid || item.ITEMID || "Unnamed Item",
          description:
            item.description ||
            item.DESCRIPTION ||
            item.itemdesc ||
            item.ITEMDESC ||
            "",
        });
      }
    });
    setItemIdsList(Array.from(itemMap.values()));

    if (item?.value === "yes") {
      setFormData((p) => ({ ...p, supplierType: "REGULAR PARTY" }));
      setSupplierDropdownDisabled(true);
    } else {
      setFormData((p) => ({ ...p, supplierType: "" }));
      setSupplierDropdownDisabled(false);


      setFormData((p) => ({ ...p, actualAmount: '' }));
      const expenseItemsList = [
        {
          id: Date.now().toString(),
          itemId: "",
          itemName: "",
          itemRemarks: "",
          unit: "",
          quantity: "",
          rate: "",
        }
      ];
      setExpenseItems(expenseItemsList);
    }
  };

  const isFormValid =
    !!formData.category &&
    !!formData.subCategory &&
    !!formData.actualAmount &&
    !!formData.project &&
    !!formData.gstinMentioned &&
    !!formData.supplierType &&
    !!formData.vendorName &&
    !!(parseFloat(formData.actualAmount || "0") || 0) <= (totalUtilizeAmount || 0) &&
    expenseItems.every(
      (item) =>
        (formData.gstinMentioned === "yes" ? !!item.itemId : true) &&
        !!item.itemName &&
        !!item.itemRemarks,
    ) &&
    utilizeItems.every((item) => !!item.requestNo && !!item.utilizeAmount) &&
    !!formData.unit &&
    !!formData.quantity &&
    !!formData.rate &&
    !!formData.billNumber &&
    !!formData.expenseDate &&
    !!formData.paymentMode &&
    !!billImage;

  if (showSuccess) {
    return (
      <View style={styles.overlay}>
        <View style={styles.successCard}>
          <View style={styles.successIconCircle}>
            <CheckCircle2Icon width={40} height={40} color="#16a34a" />
          </View>
          <Text style={styles.successTitle}>Expense Submitted!</Text>
          <Text style={styles.successMessage}>
            Your expense has been submitted for approval. Track status in your
            dashboard.
          </Text>
        </View>
      </View>
    );
  }

  if (showReview) {
    const getPaymentModeDisplay = () => {
      if (formData.paymentMode === "cash")
        return {
          icon: WalletIcon,
          label: "Cash from Happay ATM",
          color: "#16a34a",
        };
      if (formData.paymentMode === "happayCard")
        return {
          icon: WalletIcon,
          label: "Happay Card Swipe",
          color: "#2563eb",
        };
      if (formData.paymentMode === "rtgs")
        return {
          icon: Building2Icon,
          label: "RTGS/Bank Transfer",
          color: "#7c3aed",
        };
      return {
        icon: AlertCircleIcon,
        label: "Not Selected",
        color: "#9ca3af",
      };
    };

    const paymentMode = getPaymentModeDisplay();
    const PaymentIcon = paymentMode.icon;

    return (
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <LinearGradient
            colors={["#16a34a", "#22c55e"]}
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
                <Text style={styles.reviewTitle}>Review Expense</Text>
                <Text style={styles.reviewSubtitle}>
                  Verify all details before submitting
                </Text>
              </View>
            </View>
          </LinearGradient>

          <ScrollView
            style={styles.reviewScroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Amount overview */}
            <View style={styles.reviewAmountCard}>
              <View style={styles.reviewAmountRow}>
                <View style={styles.reviewAmountIconCircle}>
                  <ReceiptIcon width={28} height={28} color="#16a34a" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reviewAmountLabel}>Expense Amount</Text>
                  <Text style={styles.reviewAmountValue}>
                    ₹
                    {formData.actualAmount
                      ? parseInt(formData.actualAmount, 10).toLocaleString(
                        "en-IN",
                      )
                      : "0"}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setShowReview(false)}
                  style={styles.editBtn}
                  activeOpacity={0.8}
                >
                  <TrendingUpIcon width={14} height={14} color="#16a34a" />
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
                  <Text style={styles.reviewSmallLabel}>Date</Text>
                  <Text style={styles.reviewSmallValue}>
                    {new Date(formData.expenseDate).toLocaleDateString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                      },
                    )}
                  </Text>
                </View>
              </View>
            </View>

            {/* Bill */}
            {billImage && (
              <View style={styles.reviewBillCard}>
                <Text style={styles.sectionLabel}>Bill / Receipt</Text>
                <View style={styles.reviewBillImageWrapper}>
                  {billMimeType && !billMimeType.startsWith("image/") ? (
                    <View
                      style={[
                        styles.reviewBillImage,
                        {
                          justifyContent: "center",
                          alignItems: "center",
                          backgroundColor: "#f3f4f6",
                        },
                      ]}
                    >
                      <Text
                        style={{
                          textAlign: "center",
                          padding: 10,
                          fontSize: 12,
                          color: "#374151",
                        }}
                        numberOfLines={2}
                      >
                        {billFileName || "Document Selected"}
                      </Text>
                    </View>
                  ) : (
                    <Image
                      source={{ uri: billImage }}
                      style={styles.reviewBillImage}
                      resizeMode="cover"
                    />
                  )}
                </View>
              </View>
            )}

            {/* Approved budget info */}
            {approvedBudget && (
              <View style={styles.approvedBudgetCard}>
                <View style={styles.approvedBudgetHeader}>
                  <CheckCircle2Icon width={16} height={16} color="#15803d" />
                  <Text style={styles.approvedBudgetTitle}>
                    Spending from Approved Budget
                  </Text>
                </View>
                <View style={styles.approvedBudgetBody}>
                  <View style={styles.approvedBudgetRow}>
                    <Text style={styles.approvedBudgetLabel}>Budget ID:</Text>
                    <Text style={styles.approvedBudgetValue}>
                      {approvedBudget.budgetId}
                    </Text>
                  </View>
                  <View style={styles.approvedBudgetRow}>
                    <Text style={styles.approvedBudgetLabel}>
                      Available Balance:
                    </Text>
                    <Text
                      style={[styles.approvedBudgetValue, { color: "#15803d" }]}
                    >
                      ₹
                      {(
                        approvedBudget.approvedAmount -
                        approvedBudget.spentAmount
                      ).toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* Payment mode summary */}
            <View style={styles.paymentModeSummary}>
              <Text style={styles.sectionLabel}>Payment Mode</Text>
              <View style={styles.paymentModeRow}>
                <View
                  style={[
                    styles.paymentModeIconCircle,
                    { backgroundColor: "#ecfdf5" },
                  ]}
                >
                  <PaymentIcon
                    width={20}
                    height={20}
                    color={paymentMode.color}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.paymentModeText,
                      { color: paymentMode.color },
                    ]}
                  >
                    {paymentMode.label}
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>

          {/* Confirm buttons */}
          <View style={styles.reviewActions}>
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={[
                styles.reviewPrimaryBtn,
                !isSubmitting
                  ? styles.reviewPrimaryBtnActive
                  : styles.reviewPrimaryBtnDisabled,
              ]}
              activeOpacity={0.85}
            >
              <Text style={styles.reviewPrimaryText}>
                {isSubmitting ? "Submitting..." : "Confirm & Submit Expense"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowReview(false)}
              style={styles.reviewSecondaryBtn}
              activeOpacity={0.8}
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
            if (
              resultModalType === "success" ||
              resultModalTitle === "Sync Error"
            ) {
              router.back();
            }
          }}
        />
      </View>
    );
  }

  const onChangeItemRate = (index: number, v: any, item: any, quantity: any) => {
    const rate = v;
    const qty = item.quantity || "";
    const numRate = parseFloat(rate) || 0;

    if (numRate > totalUtilizeAmount) {
      Alert.alert("Limit Exceeded", `Rate cannot exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
      return;
    }

    const amount =
      (parseFloat(qty) || 0) * numRate;

    if (amount > totalUtilizeAmount) {
      Alert.alert("Limit Exceeded", `Total amount (₹${amount}) would exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
      return;
    }

    setFormData((p) => ({
      ...p,
      rate: rate,
      actualAmount: amount > 0 ? amount.toString() : "",
    }));
    handleExpenseItemChange(item.id, "rate", rate);

    const gstamount = gstamountCalculation(qty, rate, item.id);
    // Keep as array (not object). Using object spread turns it into `{0: ..., 1: ...}` and breaks `.reduce()`.
    const newItemlistarr = [...newitemlist];
    const qtyNum = parseFloat(String(item.quantity ?? "0")) || 0;
    const rateNum = parseFloat(String(v ?? "0")) || 0;
    newItemlistarr[index] = {
      ...item,
      rate: v,
      quantity: item.quantity,
      id: item.id,
      itemtotal: qtyNum * rateNum + gstamount,
    };
    setNewitemlist(newItemlistarr);
    actualAmountCalculation(newItemlistarr);
  }

  const handleReviewPress = () => {
    if (formData.actualAmount > totalUtilizeAmount) {
      Alert.alert("Limit Exceeded", `Actual Amount cannot exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
      return;
    }
    setShowReview(true);
  }

  const onChangeItemQuantity = (index: number, v: string, item: any, rateval: string) => {
    const qty = v;
    const rate = rateval || "";
    const amount =
      (parseFloat(qty) || 0) * (parseFloat(rate) || 0);

    if (amount > totalUtilizeAmount) {
      Alert.alert("Limit Exceeded", `Total amount (₹${amount}) would exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
      return;
    }

    setFormData((p) => ({
      ...p,
      quantity: qty,
      actualAmount: amount > 0 ? amount.toString() : "",
    }));
    handleExpenseItemChange(item.id, "quantity", qty);

    const gstamount = gstamountCalculation(qty, rate, item.id);

    const newItemlistarr = [...newitemlist];
    const qtyNum = parseFloat(String(qty ?? "0")) || 0;
    const rateNum = parseFloat(String(rate ?? "0")) || 0;
    newItemlistarr[index] = {
      ...item,
      rate: rate,
      quantity: qty,
      id: item.id,
      itemtotal: qtyNum * rateNum + gstamount,
    };
    setNewitemlist(newItemlistarr);
    actualAmountCalculation(newItemlistarr);
  }

  const gstamountCalculation = (qty: any, rate: any, itemid: any) => {
    let gstamount = 0;
    if (formData.gstinMentioned === "yes" && qty != '' && rate != '') {
      const data = [
        qty,
        rate,
        formData.expenseDate,
        itemid
      ];
      const results = selectSiteExpenseByKey("Select_Gst_Amount", data) as any[];
      gstamount = results?.length > 0 ? results[0].amount : 0;
    }
    return gstamount;
  }


  // Main form
  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        {/* Header */}
        <LinearGradient
          colors={["#16a34a", "#22c55e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Submit Expense</Text>
              <Text style={styles.headerSub}>
                Submit expense for reimbursement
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

        <ScrollView
          // enableOnAndroid={true}
          // extraScrollHeight={20}
          keyboardShouldPersistTaps="always"
          style={styles.formScroll}
          contentContainerStyle={styles.formContent}
          showsVerticalScrollIndicator={false}
        // enableAutomaticScroll={false}
        >
          {/* Info banner */}
          <View style={styles.infoBanner}>
            <View style={styles.infoBannerRow}>
              <ReceiptIcon width={18} height={18} color="#16a34a" />
              <View style={{ flex: 1 }}>
                <Text style={styles.infoBannerTitle}>
                  Submit Actual Expenses
                </Text>
                <Text style={styles.infoBannerText}>
                  Upload bills/receipts for expenses you've already made. This
                  will go through approval for reimbursement.
                </Text>
              </View>
            </View>
          </View>

          {/* Quick test buttons */}
          {/* <View style={styles.quickTestCard}>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
            >
              <TestTubeDiagonalIcon width={18} height={18} color="#16a34a" />
              <Text style={styles.quickTestHeading}>
                {" "}
                Quick Test: Try Sample Expenses
              </Text>
            </View>
            <View style={styles.quickTestGrid}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.quickTestButtonGreen}
                onPress={() => {
                  setFormData((prev) => ({
                    ...prev,
                    category: "MACHINERY EXP",
                    subCategory: "DIESEL",
                  }));
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <CheckBoxIcon width={18} height={18} color="#16a34a" />
                  <Text style={styles.quickTestTitle}> With Budget</Text>
                </View>
                <Text style={styles.quickTestSubtitle}>Diesel - ₹8,000</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.quickTestButtonGreen}
                onPress={() => {
                  setFormData((prev) => ({
                    ...prev,
                    category: "ESTABLISHMENT EXP",
                    subCategory: "FOOD EXP",
                  }));
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <CheckBoxIcon width={18} height={18} color="#16a34a" />
                  <Text style={styles.quickTestTitle}> With Budget</Text>
                </View>
                <Text style={styles.quickTestSubtitle}>Food - ₹6,500</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.quickTestButtonGreen}
                onPress={() => {
                  setFormData((prev) => ({
                    ...prev,
                    category: "CONSTRUCTION EXPENSES",
                    subCategory: "ELECTRICAL MATERIAL PURCHASE",
                  }));
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <CheckBoxIcon width={18} height={18} color="#16a34a" />
                  <Text style={styles.quickTestTitle}> With Budget</Text>
                </View>
                <Text style={styles.quickTestSubtitle}>
                  Electrical - ₹15,000
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.quickTestButtonAmber}
                onPress={() => {
                  setFormData((prev) => ({
                    ...prev,
                    category: "LABOUR EXPENSES",
                    subCategory: "LABOUR MEDICAL EXPENSES",
                  }));
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                >
                  <AlertTriangleIcon width={18} height={18} color="#92400e" />
                  <Text style={styles.quickTestTitleAmber}> No Budget</Text>
                </View>
                <Text style={styles.quickTestSubtitleAmber}>
                  Medical - ₹3,500
                </Text>
              </TouchableOpacity>
            </View>
            <View style={styles.quickTestHintRow}>
              <AlertTriangleIcon width={12} height={12} color="#5b21b6" />
              <Text style={styles.quickTestHintText}>
                Click any button to auto-fill form with sample data
              </Text>
            </View>
          </View> */}

          {/* Project */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Project <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowProjectDropdown(true)}
              style={styles.input}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={
                    formData.project
                      ? styles.inputValueText
                      : styles.inputPlaceholder
                  }
                  numberOfLines={1}
                >
                  {projectId
                    ? (projectFilterList as any[]).find(
                      (p: any) => String(p.projectmastid) === projectId,
                    )?.projid || formData.project
                    : formData.project || "Select project"}
                </Text>
                {projectId ? (
                  <TouchableOpacity
                    onPress={handleClearProject}
                    activeOpacity={0.7}
                  >
                    <XIcon width={16} height={16} color="#6b7280" />
                  </TouchableOpacity>
                ) : (
                  <ChevronDownIcon width={16} height={16} color="#9ca3af" />
                )}
              </View>
            </TouchableOpacity>
            <Text style={styles.helpText}>
              Select the project this expense belongs to
            </Text>
          </View>

          {/* Category */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Category <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowCategoryDropdown(true)}
              style={styles.input}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={
                    formData.category
                      ? styles.inputValueText
                      : styles.inputPlaceholder
                  }
                >
                  {formData.category || "Select category"}
                </Text>
                <ChevronDownIcon width={16} height={16} color="#9ca3af" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Sub-category */}
          {formData.category ? (
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>
                Sub-Category <Text style={styles.requiredMark}>*</Text>
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowSubCategoryDropdown(true)}
                style={styles.input}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={
                      formData.subCategory
                        ? styles.inputValueText
                        : styles.inputPlaceholder
                    }
                  >
                    {formData.subCategory || "Select sub-category"}
                  </Text>
                  <ChevronDownIcon width={16} height={16} color="#9ca3af" />
                </View>
              </TouchableOpacity>
              <Text style={styles.helpText}>
                Valid options:{" "}
                {subCategoriesList.map((s: any) => s.label).join(", ")}
                {weekLimit
                  ? ` (Weekly Limit: ₹${parseInt(weekLimit).toLocaleString("en-IN")})`
                  : ""}
              </Text>
            </View>
          ) : null}


          {/* Utilize Section - Always Visible */}
          <View style={{ marginBottom: 16 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>
                Utilize Section
              </Text>
              {/* <TouchableOpacity
                onPress={handleAddUtilizeItem}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#ecfdf5",
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: "#bbf7d0",
                }}
              >
                <PlusIcon width={14} height={14} color="#16a34a" />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: "#16a34a",
                    marginLeft: 4,
                  }}
                >
                  Add Item
                </Text>
              </TouchableOpacity> */}
            </View>

            {utilizeItems.map((item, index) => (
              <View
                key={item.id}
                style={{
                  backgroundColor: "#f9fafb",
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#e5e7eb",
                  marginBottom: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: "#374151",
                    }}
                  >
                    Utilize #{index + 1}
                  </Text>
                  {utilizeItems.length > 1 && (
                    <TouchableOpacity
                      onPress={() => handleRemoveUtilizeItem(item.id)}
                    >
                      <XIcon width={16} height={16} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>
                    Request NO<Text style={styles.requiredMark}>*</Text>
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => {
                      setActiveUtilizeIndex(index);
                      setShowRequestNoDropdown(true);
                    }}
                    style={styles.input}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Text
                        style={
                          item.requestNo
                            ? styles.inputValueText
                            : styles.inputPlaceholder
                        }
                      >
                        {item.requestNo || "Select Request NO"}
                      </Text>
                      <ChevronDownIcon width={16} height={16} color="#9ca3af" />
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={[styles.fieldBlock, { marginBottom: 0 }]}>
                  <Text style={styles.fieldLabel}>
                    Utilize Amount <Text style={styles.requiredMark}>*</Text>
                  </Text>
                  <TextInput
                    value={item.utilizeAmount}
                    onChangeText={(v) =>
                      handleUtilizeItemChange(item.id, "utilizeAmount", v)
                    }
                    placeholder="Enter utilize amount"
                    keyboardType="numeric"
                    style={styles.input}
                  />
                </View>
              </View>
            ))}
          </View>



          {/* Our GSTIN No. Mentioned? */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Our GSTIN No. Mentioned?{" "}
              <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowGstinDropdown(true)}
              style={styles.input}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={
                    formData.gstinMentioned
                      ? styles.inputValueText
                      : styles.inputPlaceholder
                  }
                >
                  {formData.gstinMentioned === "yes"
                    ? "Yes"
                    : formData.gstinMentioned === "no"
                      ? "No"
                      : "Select"}
                </Text>
                <ChevronDownIcon width={16} height={16} color="#9ca3af" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Supplier Type */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Supplier type <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowSupplierTypeDropdown(true)}
              style={styles.input}
              disabled={SupplierDropdownDisabled}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text
                  style={
                    formData.supplierType
                      ? styles.inputValueText
                      : styles.inputPlaceholder
                  }
                >
                  {formData.supplierType || "Select supplier type"}
                </Text>
                <ChevronDownIcon width={16} height={16} color="#9ca3af" />
              </View>
            </TouchableOpacity>
          </View>

          {/* Vendor & bill number */}
          <View style={styles.doubleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>
                Vendor Name<Text style={styles.requiredMark}>*</Text>
              </Text>
              {formData.supplierType === "REGULAR PARTY" ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setShowVendorDropdown(true)}
                  style={styles.input}
                >
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text
                      style={
                        formData.vendorName
                          ? styles.inputValueText
                          : styles.inputPlaceholder
                      }
                      numberOfLines={1}
                    >
                      {formData.vendorName || "Select Vendor"}
                    </Text>
                    <ChevronDownIcon width={16} height={16} color="#9ca3af" />
                  </View>
                </TouchableOpacity>
              ) : (
                <TextInput
                  value={formData.vendorName}
                  onChangeText={(v) =>
                    setFormData((p) => ({ ...p, vendorName: v }))
                  }
                  placeholder="Vendor name"
                  style={styles.input}
                />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>
                Bill Number<Text style={styles.requiredMark}>*</Text>
              </Text>
              <TextInput
                value={formData.billNumber}
                onChangeText={(v) =>
                  setFormData((p) => ({ ...p, billNumber: v }))
                }
                placeholder="Bill #"
                style={styles.input}
              />
            </View>
          </View>

          {/* Item Details Section - Always Visible */}
          <View style={{ marginBottom: 16 }}>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>
                Item Details
              </Text>
              <TouchableOpacity
                onPress={handleAddExpenseItem}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#ecfdf5",
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: "#bbf7d0",
                }}
              >
                <PlusIcon width={14} height={14} color="#16a34a" />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: "#16a34a",
                    marginLeft: 4,
                  }}
                >
                  Add Item
                </Text>
              </TouchableOpacity>
            </View>

            {expenseItems.map((item, index) => (
              <View
                key={item.id}
                style={{
                  backgroundColor: "#f9fafb",
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: "#e5e7eb",
                  marginBottom: 10,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: "#374151",
                    }}
                  >
                    Item #{index + 1}
                  </Text>
                  {expenseItems.length > 1 && (
                    <TouchableOpacity
                      onPress={() => handleRemoveExpenseItem(item.id)}
                    >
                      <XIcon width={16} height={16} color="#ef4444" />
                    </TouchableOpacity>
                  )}
                </View>

                {formData.gstinMentioned === "yes" && (
                  <View style={styles.fieldBlock}>
                    <Text style={styles.fieldLabel}>
                      Item ID <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setActiveItemIndex(index);
                        setShowItemIdDropdown(true);
                      }}
                      style={styles.input}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Text
                          style={
                            item.itemId
                              ? styles.inputValueText
                              : styles.inputPlaceholder
                          }
                        >
                          {item.itemId || "Select Item ID"}
                        </Text>
                        <ChevronDownIcon
                          width={16}
                          height={16}
                          color="#9ca3af"
                        />
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>
                    Item Name <Text style={styles.requiredMark}>*</Text>
                  </Text>
                  <TextInput
                    value={item.itemName}
                    onChangeText={(v) =>
                      handleExpenseItemChange(item.id, "itemName", v)
                    }
                    placeholder="Enter item name"
                    style={styles.input}
                  />
                </View>

                <View style={[styles.fieldBlock, { marginBottom: 0 }]}>
                  <Text style={styles.fieldLabel}>
                    Item Remarks <Text style={styles.requiredMark}>*</Text>
                  </Text>
                  <TextInput
                    value={item.itemRemarks}
                    onChangeText={(v) =>
                      handleExpenseItemChange(item.id, "itemRemarks", v)
                    }
                    placeholder="Enter remarks"
                    style={[styles.input, styles.multiline]}
                    multiline
                  />
                </View>

                {/* Unit, Quantity, Rate */}
                <View style={styles.doubleRow}>
                  <View style={{ flex: 1.5 }}>
                    <Text style={styles.fieldLabel}>
                      Unit <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setActiveItemIndex(index);
                        setShowUnitDropdown(true);
                      }}
                      style={styles.input}
                    >
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                        }}
                      >
                        <Text
                          style={
                            item.unit
                              ? styles.inputValueText
                              : styles.inputPlaceholder
                          }
                        >
                          {item.unit || "Select unit"}
                        </Text>
                        <ChevronDownIcon
                          width={16}
                          height={16}
                          color="#9ca3af"
                        />
                      </View>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLabel}>
                      Quantity <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    <TextInput
                      value={item.quantity || ""}
                      // onChangeText={(v) => {
                      //   const qty = v;
                      //   const rate = item.rate || "";
                      //   const amount =
                      //     (parseFloat(qty) || 0) * (parseFloat(rate) || 0);

                      //   if (amount > totalUtilizeAmount) {
                      //     Alert.alert("Limit Exceeded", `Total amount (₹${amount}) would exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
                      //     return;
                      //   }

                      //   setFormData((p) => ({
                      //     ...p,
                      //     quantity: qty,
                      //     actualAmount: amount > 0 ? amount.toString() : "",
                      //   }));
                      //   handleExpenseItemChange(item.id, "quantity", qty);
                      // }}
                      onChangeText={(v) => onChangeItemQuantity(index, v, item, item.rate)}
                      keyboardType="numeric"
                      placeholder="Qty"
                      style={styles.input}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.fieldLabel}>
                      Rate <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    <TextInput
                      value={item.rate || ""}
                      onChangeText={(v) => {
                        onChangeItemRate(index, v, item, item.quantity);
                        // const rate = v;
                        // const qty = item.quantity || "";
                        // const numRate = parseFloat(rate) || 0;

                        // if (numRate > totalUtilizeAmount) {
                        //   Alert.alert("Limit Exceeded", `Rate cannot exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
                        //   return;
                        // }

                        // const amount =
                        //   (parseFloat(qty) || 0) * numRate;

                        // if (amount > totalUtilizeAmount) {
                        //   Alert.alert("Limit Exceeded", `Total amount (₹${amount}) would exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
                        //   return;
                        // }

                        // setFormData((p) => ({
                        //   ...p,
                        //   rate: rate,
                        //   actualAmount: amount > 0 ? amount.toString() : "",
                        // }));
                        // handleExpenseItemChange(item.id, "rate", rate);
                        // calculateTotalAmount();
                      }}
                      keyboardType="numeric"
                      placeholder="Rate"
                      style={styles.input}
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Approved budget card */}
          {approvedBudget && (
            <View style={styles.budgetCard}>
              <View style={styles.budgetHeaderRow}>
                <View style={styles.budgetHeaderIcon}>
                  <CheckCircleIcon width={22} height={22} color="#ffffff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.budgetTitle}>
                    ✅ Approved Budget Found!
                  </Text>
                  <Text style={styles.budgetSub}>
                    You're spending from an approved budget. Make sure your
                    expense is within the available balance.
                  </Text>
                </View>
              </View>

              <View style={styles.budgetInnerCard}>
                <View style={styles.budgetRowGrid}>
                  <View style={styles.budgetSmallCardGreen}>
                    <Text style={styles.budgetSmallLabel}>Approved Budget</Text>
                    <Text style={styles.budgetSmallValueGreen}>
                      ₹{approvedBudget.approvedAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={styles.budgetSmallCardAmber}>
                    <Text style={styles.budgetSmallLabel}>Already Spent</Text>
                    <Text style={styles.budgetSmallValueAmber}>
                      ₹{approvedBudget.spentAmount.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>

                <LinearGradient
                  colors={["#3b82f6", "#2563eb"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.budgetBalanceCard}
                >
                  <Text style={styles.budgetBalanceLabel}>
                    Available Balance
                  </Text>
                  <Text style={styles.budgetBalanceValue}>
                    ₹
                    {(
                      approvedBudget.approvedAmount - approvedBudget.spentAmount
                    ).toLocaleString("en-IN")}
                  </Text>
                  <Text style={styles.budgetBalancePct}>
                    {Math.round(
                      ((approvedBudget.approvedAmount -
                        approvedBudget.spentAmount) /
                        approvedBudget.approvedAmount) *
                      100,
                    )}
                    % remaining
                  </Text>
                </LinearGradient>

                <View style={styles.budgetFooter}>
                  <View style={styles.budgetFooterRow}>
                    <Text style={styles.budgetFooterLabel}>Budget ID:</Text>
                    <Text style={styles.budgetFooterValue}>
                      {approvedBudget.budgetId}
                    </Text>
                  </View>
                  <View style={styles.budgetFooterRow}>
                    <Text style={styles.budgetFooterLabel}>Approved By:</Text>
                    <Text style={styles.budgetFooterValue}>
                      {approvedBudget.approvedBy}
                    </Text>
                  </View>
                  <View style={styles.budgetFooterRow}>
                    <Text style={styles.budgetFooterLabel}>Valid Until:</Text>
                    <Text
                      style={[styles.budgetFooterValue, { color: "#2563eb" }]}
                    >
                      {approvedBudget.validUntil}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* No budget warning */}
          {formData.category &&
            formData.subCategory &&
            formData.project &&
            !approvedBudget && (
              <View style={styles.noBudgetCard}>
                <AlertCircleIcon width={18} height={18} color="#b45309" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.noBudgetTitle}>No Approved Budget</Text>
                  <Text style={styles.noBudgetText}>
                    This expense doesn't have a pre-approved budget. It will
                    need approval before reimbursement.
                  </Text>
                </View>
              </View>
            )}

          {/* Amount */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Actual Amount Spent (₹) <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TextInput
              value={formData.actualAmount}
              // onChangeText={(v) => {
              //   const amount = parseFloat(v) || 0;
              //   if (amount > totalUtilizeAmount) {
              //     Alert.alert("Limit Exceeded", `Actual Amount cannot exceed total Utilize Amount of ₹${totalUtilizeAmount}.`);
              //     return;
              //   }
              //   setFormData((p) => ({ ...p, actualAmount: v }))
              // }}
              keyboardType="numeric"
              placeholder="Enter actual amount spent"
              style={styles.input}
            />
            {formData.actualAmount &&
              parseFloat(formData.actualAmount || "0") > totalUtilizeAmount && (
                <Text style={styles.errorText}>
                  ⚠️ Amount exceeds total utilize amount (₹{totalUtilizeAmount})
                </Text>
              )}
            {approvedBudget &&
              formData.actualAmount &&
              parseInt(formData.actualAmount || "0", 10) >
              approvedBudget.approvedAmount - approvedBudget.spentAmount && (
                <Text style={styles.errorText}>
                  ⚠️ Amount exceeds available budget balance
                </Text>
              )}
          </View>

          {/* Bill / receipt */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Bill/Receipt Photo <Text style={styles.requiredMark}>*</Text>
            </Text>
            <Text style={styles.fieldHelp}>
              <Text style={{ color: "#dc2626", fontWeight: "600" }}>
                Mandatory:{" "}
              </Text>
              Upload a clear photo of your bill or receipt
            </Text>
            {!billImage ? (
              <View style={styles.billButtonsRow}>
                <TouchableOpacity
                  onPress={() => handleCameraSelect("bill")}
                  style={styles.billButton}
                  activeOpacity={0.8}
                >
                  <CameraIcon width={28} height={28} color="#9ca3af" />
                  <Text style={styles.billButtonLabel}>Take Photo</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleGallerySelect("bill")}
                  style={styles.billButton}
                  activeOpacity={0.8}
                >
                  <UploadIcon width={28} height={28} color="#9ca3af" />
                  <Text style={styles.billButtonLabel}>Upload File</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.billPreviewWrapper}>
                {billMimeType && !billMimeType.startsWith("image/") ? (
                  <View
                    style={[
                      styles.billImage,
                      {
                        justifyContent: "center",
                        alignItems: "center",
                        backgroundColor: "#f3f4f6",
                      },
                    ]}
                  >
                    <Text
                      style={{
                        textAlign: "center",
                        padding: 10,
                        fontSize: 12,
                        color: "#374151",
                        paddingHorizontal: 20,
                      }}
                      numberOfLines={3}
                    >
                      {billFileName || "Document Selected"}
                    </Text>
                  </View>
                ) : (
                  <Image
                    source={{ uri: billImage }}
                    style={styles.billImage}
                    resizeMode="cover"
                  />
                )}
                <TouchableOpacity
                  onPress={() => {
                    setBillImage(null);
                    setBillFileName(null);
                    setBillMimeType(null);
                  }}
                  style={styles.billRemoveBtn}
                  activeOpacity={0.8}
                >
                  <XIcon width={14} height={14} color="#ffffff" />
                </TouchableOpacity>
                <View style={styles.billUploadedTag}>
                  <CheckCircle2Icon width={10} height={10} color="#ffffff" />
                  <Text style={styles.billUploadedText}>Uploaded</Text>
                </View>
              </View>
            )}
          </View>



          {/* Expense Date */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Expense Date <Text style={styles.requiredMark}>*</Text>
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setShowDatePicker(true)}
              style={styles.input}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Text style={styles.inputValueText}>
                  {new Date(formData.expenseDate).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "short",
                    day: "2-digit",
                  })}
                </Text>
                <CalendarIcon width={16} height={16} color="#9ca3af" />
              </View>
            </TouchableOpacity>
          </View>

          <DatePickerModal
            visible={showDatePicker}
            onClose={() => setShowDatePicker(false)}
            onSelect={(dateYyyyMmDd) => {
              setFormData((p) => ({ ...p, expenseDate: dateYyyyMmDd }));
              setShowDatePicker(false);
            }}
            maximumDate={new Date()}
            selectedDate={formData.expenseDate}
            title="Expense Date"
          />

          {/* Payment mode */}
          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>
              Payment Mode <Text style={styles.requiredMark}>*</Text>
            </Text>
            <View style={styles.paymentModeRow}>
              <TouchableOpacity
                style={[
                  styles.paymentModeBtn,
                  formData.paymentMode === "cash" &&
                  styles.paymentModeBtnActive,
                ]}
                onPress={() =>
                  setFormData((p) => ({ ...p, paymentMode: "cash" }))
                }
                activeOpacity={0.85}
              >
                <BankNoteIcon
                  width={24}
                  height={24}
                  color={
                    formData.paymentMode === "cash" ? "#16a34a" : "#9ca3af"
                  }
                />
                <Text
                  style={[
                    styles.paymentModeLabel,
                    formData.paymentMode === "cash" && { color: "#16a34a" },
                  ]}
                >
                  Cash
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.paymentModeBtn,
                  formData.paymentMode === "happayCard" &&
                  styles.paymentModeBtnActive,
                ]}
                onPress={() =>
                  setFormData((p) => ({ ...p, paymentMode: "happayCard" }))
                }
                activeOpacity={0.85}
              >
                <CreditCardIcon
                  width={24}
                  height={24}
                  color={
                    formData.paymentMode === "happayCard"
                      ? "#16a34a"
                      : "#9ca3af"
                  }
                />
                <Text
                  style={[
                    styles.paymentModeLabel,
                    formData.paymentMode === "happayCard" && {
                      color: "#16a34a",
                    },
                  ]}
                >
                  Card
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.paymentModeBtn,
                  formData.paymentMode === "rtgs" &&
                  styles.paymentModeBtnActive,
                ]}
                onPress={() =>
                  setFormData((p) => ({ ...p, paymentMode: "rtgs" }))
                }
                activeOpacity={0.85}
              >
                <Building2Icon
                  width={24}
                  height={24}
                  color={
                    formData.paymentMode === "rtgs" ? "#16a34a" : "#9ca3af"
                  }
                />
                <Text
                  style={[
                    styles.paymentModeLabel,
                    formData.paymentMode === "rtgs" && { color: "#16a34a" },
                  ]}
                >
                  RTGS
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Bottom primary button */}
          <View style={styles.bottomBar}>
            <TouchableOpacity
              activeOpacity={0.9}
              disabled={!isFormValid || isSubmitting}
              style={[
                styles.bottomBtn,
                isFormValid && !isSubmitting
                  ? styles.bottomBtnActive
                  : styles.bottomBtnDisabled,
              ]}
              // onPress={() => setShowReview(true)}
              onPress={() => handleReviewPress()}
            >
              <Text style={styles.bottomBtnText}>
                Review Expense Submission
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Category dropdown */}
        <DropdownModal
          visible={showCategoryDropdown}
          onClose={() => setShowCategoryDropdown(false)}
          items={categoriesList}
          selectedValue={formData.category}
          title="Select Category"
          onSelect={(item) => {
            if (!item) {
              setFormData((p) => ({ ...p, category: "", subCategory: "" }));
              setCategoryId(null);
              return;
            }

            if (typeof item === "string") {
              setFormData((p) => ({ ...p, category: item, subCategory: "" }));
              // For robustness, find the id if item is string from label
              const selected = categoriesList.find(
                (c: any) => c.label === item,
              );
              setCategoryId(selected ? selected.id : null);
            } else {
              setFormData((p) => ({
                ...p,
                category: item.label,
                subCategory: "",
              }));
              setCategoryId(item.id);
            }
          }}
        />

        {/* Sub-category dropdown */}
        <DropdownModal
          visible={showSubCategoryDropdown}
          onClose={() => setShowSubCategoryDropdown(false)}
          items={subCategoriesList}
          selectedValue={formData.subCategory}
          title="Select Sub-Category"
          onSelect={(item) => {
            if (!item) {
              setFormData((p) => ({ ...p, subCategory: "" }));
              return;
            }

            if (typeof item === "string") {
              setFormData((p) => ({ ...p, subCategory: item }));
              const selected = subCategoriesList.find(
                (s: any) => s.label === item,
              );
              setSubCategoryId(selected ? selected.id : null);
              setWeekLimit(selected ? selected.weekLimit : null);
            } else {
              setFormData((p) => ({ ...p, subCategory: item.label }));
              setSubCategoryId(item.id);
              setWeekLimit(item.weekLimit || null);
            }
          }}
        />

        {/* Project dropdown */}
        <DropdownModal
          visible={showProjectDropdown}
          onClose={() => setShowProjectDropdown(false)}
          items={projectFilterList}
          selectedValue={projectId || ""}
          onSelect={handleProjectSelect}
          title="Select Project"
        />

        <DropdownModal
          visible={showGstinDropdown}
          onClose={() => setShowGstinDropdown(false)}
          items={[
            { id: "yes", label: "Yes", value: "yes" },
            { id: "no", label: "No", value: "no" },
          ]}
          selectedValue={formData.gstinMentioned}
          // onSelect={(item) => {
          //   const val = typeof item === 'string' ? item : item?.value || '';
          //   setFormData(p => ({ ...p, gstinMentioned: val as any }));
          // }}
          onSelect={(item) => {
            ongstinMentionedChange(item);
          }}
          title="GSTIN No. Mentioned?"
          showSearch={false}
        />

        <DropdownModal
          visible={showSupplierTypeDropdown}
          onClose={() => setShowSupplierTypeDropdown(false)}
          items={[
            {
              id: "FIRST TIME PARTY",
              label: "FIRST TIME PARTY",
              value: "FIRST TIME PARTY",
            },
            {
              id: "REGULAR PARTY",
              label: "REGULAR PARTY",
              value: "REGULAR PARTY",
            },
          ]}
          selectedValue={formData.supplierType}
          onSelect={(item) => {
            const val = typeof item === "string" ? item : item?.value || "";
            setFormData((p) => ({ ...p, supplierType: val, vendorName: "" })); // Clear vendor name when supplier type changes
          }}
          title="Select Supplier Type"
          showSearch={false}
        />

        <DropdownModal
          visible={showVendorDropdown}
          onClose={() => setShowVendorDropdown(false)}
          items={vendorsList}
          selectedValue={formData.vendorName}
          onSelect={(item) => {
            if (!item) return;
            const val = typeof item === "string" ? item : item.value || "";
            setFormData((p) => ({ ...p, vendorName: val }));
          }}
          title="Select Vendor"
        />

        <DropdownModal
          visible={showItemIdDropdown}
          onClose={() => setShowItemIdDropdown(false)}
          items={itemIdsList}
          selectedValue={
            activeItemIndex !== null
              ? expenseItems[activeItemIndex]?.itemId
              : ""
          }
          onSelect={(item) => {
            if (activeItemIndex !== null && item) {
              const val = typeof item === "string" ? item : item.label || "";
              const id = typeof item === "string" ? item : item.id || "";
              const newItems = [...expenseItems];
              newItems[activeItemIndex] = {
                ...newItems[activeItemIndex],
                itemId: val,
                itemName: "",
                id: id,
              };
              setExpenseItems(newItems);
            }
            setShowItemIdDropdown(false);
          }}
          title="Select Item ID"
        />

        <DropdownModal
          visible={showRequestNoDropdown}
          onClose={() => setShowRequestNoDropdown(false)}
          items={requestNosList}
          selectedValue={
            activeUtilizeIndex !== null
              ? utilizeItems[activeUtilizeIndex]?.requestNo
              : ""
          }
          renderItem={(item: any, isSelected: boolean) => (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 }}>
              <Text style={{ fontSize: 14, color: isSelected ? '#1D4ED8' : '#374151', fontWeight: isSelected ? '500' : 'normal' }}>
                {typeof item === 'string' ? item : item.label}
              </Text>
              {typeof item !== 'string' && item.amount !== undefined && (
                <Text style={{ fontSize: 14, color: '#059669', fontWeight: 'bold' }}>
                  ₹{Number(item.amount || 0).toFixed(2)}
                </Text>
              )}
            </View>
          )}
          onSelect={(item: any) => {
            if (activeUtilizeIndex !== null && item) {
              const val = typeof item === "string" ? item : item.value || "";
              const maxAmt = typeof item === "string" ? 0 : item.amount || 0;
              const paym = typeof item === "string" ? "" : item.paymode || "";

              const newItems = [...utilizeItems];
              newItems[activeUtilizeIndex] = {
                ...newItems[activeUtilizeIndex],
                requestNo: val,
                maxAmount: maxAmt,
              };
              setUtilizeItems(newItems);

              if (paym) {
                let mappedPayMode: PaymentMode = "";
                const pmUpper = String(paym).toUpperCase();
                if (pmUpper.includes("CASH")) mappedPayMode = "cash";
                else if (pmUpper.includes("CARD")) mappedPayMode = "happayCard";
                else if (pmUpper.includes("RTGS")) mappedPayMode = "rtgs";

                if (mappedPayMode) {
                  setFormData(p => ({ ...p, paymentMode: mappedPayMode }));
                }
              }
            }
            setShowRequestNoDropdown(false);
          }}
          title="Select Request NO"
        />

        {/* Unit dropdown */}
        <DropdownModal
          visible={showUnitDropdown}
          onClose={() => setShowUnitDropdown(false)}
          items={unitsList}
          selectedValue={
            activeItemIndex !== null
              ? (expenseItems[activeItemIndex] as any)?.unit || ""
              : ""
          }
          title="Select Unit"
          onSelect={(item) => {
            const value =
              !item ? "" : typeof item === "string" ? item : item.value || item.label || item.id;

            if (activeItemIndex !== null) {
              const targetItem = expenseItems[activeItemIndex] as any;
              if (targetItem?.id) {
                handleExpenseItemChange(targetItem.id, "unit", value);
              }
            }
            setFormData((p) => ({ ...p, unit: value }));
            setShowUnitDropdown(false);
          }}
        />
      </View>

      {/* Document Picker Modal */}
      <Modal
        visible={showDocumentPicker !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowDocumentPicker(null)}
      >
        <TouchableOpacity
          style={styles.documentPickerOverlay}
          activeOpacity={1}
          onPress={() => setShowDocumentPicker(null)}
        >
          <View
            style={styles.documentPickerContent}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select Document</Text>
              <TouchableOpacity
                onPress={() => setShowDocumentPicker(null)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>
              Choose how you want to add your Image
            </Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={() =>
                  showDocumentPicker && handleCameraSelect(showDocumentPicker)
                }
              >
                <View style={styles.documentPickerButtonIcon}>
                  <CameraIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>
                    Take Photo
                  </Text>
                  <Text style={styles.documentPickerButtonSubtext}>
                    Capture with camera
                  </Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={() => {
                  showDocumentPicker && handleGallerySelect(showDocumentPicker);
                }}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>
                    Upload File
                  </Text>
                  <Text style={styles.documentPickerButtonSubtext}>
                    All file formats
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />

      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (
            resultModalType === "success" ||
            resultModalTitle === "Sync Error"
          ) {
            router.back();
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  sheet: {
    flex: 1,
    backgroundColor: "#ffffff",
    // borderTopLeftRadius: 24,
    // borderTopRightRadius: 24,
    // maxHeight: '92%',
    // overflow: 'hidden',
  },
  header: {
    // borderTopLeftRadius: 24,
    // borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  headerSub: {
    fontSize: 12,
    color: "rgba(255,255,255,0.9)",
    marginTop: 2,
  },
  headerClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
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
    backgroundColor: "#ecfdf5",
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#bbf7d0",
    padding: 10,
    marginBottom: 12,
  },
  infoBannerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  infoBannerTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#15803d",
    marginBottom: 2,
  },
  infoBannerText: {
    fontSize: 11,
    color: "#166534",
  },
  quickTestCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#c4b5fd",
    backgroundColor: "#f5f3ff",
    padding: 10,
    marginBottom: 12,
  },
  quickTestHeading: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4c1d95",
    marginBottom: 6,
  },
  quickTestGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  quickTestButtonGreen: {
    flexBasis: "48%",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#c4b5fd",
    backgroundColor: "#ffffff",
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  quickTestButtonAmber: {
    flexBasis: "48%",
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#fed7aa",
    backgroundColor: "#ffffff",
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  quickTestTitle: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4c1d95",
  },
  quickTestSubtitle: {
    fontSize: 11,
    color: "#5b21b6",
  },
  quickTestTitleAmber: {
    fontSize: 11,
    fontWeight: "600",
    color: "#7c2d12",
  },
  quickTestSubtitleAmber: {
    fontSize: 11,
    color: "#b45309",
  },
  quickTestHintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 4,
  },
  quickTestHintText: {
    fontSize: 11,
    color: "#5b21b6",
  },
  fieldBlock: {
    marginBottom: 15,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 4,
  },
  requiredMark: {
    color: "#dc2626",
  },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: "#111827",
    backgroundColor: "#f9fafb",
  },
  inputPlaceholder: {
    fontSize: 13,
    color: "#9ca3af",
  },
  inputValueText: {
    fontSize: 13,
    color: "#111827",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#f9fafb",
    gap: 8,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  helpText: {
    fontSize: 10,
    color: "#6b7280",
    marginTop: 4,
  },
  errorText: {
    fontSize: 11,
    color: "#dc2626",
    marginTop: 4,
  },
  noBudgetCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#fed7aa",
    backgroundColor: "#fffbeb",
    padding: 10,
    marginBottom: 12,
  },
  noBudgetTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#7c2d12",
    marginBottom: 2,
  },
  noBudgetText: {
    fontSize: 11,
    color: "#92400e",
  },
  budgetCard: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#6ee7b7",
    backgroundColor: "#ecfdf5",
    padding: 10,
    marginBottom: 12,
  },
  budgetHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 8,
  },
  budgetHeaderIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#22c55e",
    alignItems: "center",
    justifyContent: "center",
  },
  budgetTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#166534",
    marginBottom: 2,
  },
  budgetSub: {
    fontSize: 11,
    color: "#166534",
  },
  budgetInnerCard: {
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.8)",
    padding: 8,
  },
  budgetRowGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  budgetSmallCardGreen: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    padding: 8,
  },
  budgetSmallCardAmber: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fed7aa",
    padding: 8,
  },
  budgetSmallLabel: {
    fontSize: 10,
    color: "#6b7280",
    marginBottom: 2,
  },
  budgetSmallValueGreen: {
    fontSize: 15,
    fontWeight: "700",
    color: "#15803d",
  },
  budgetSmallValueAmber: {
    fontSize: 15,
    fontWeight: "700",
    color: "#b45309",
  },
  budgetBalanceCard: {
    borderRadius: 10,
    padding: 8,
    marginTop: 4,
  },
  budgetBalanceLabel: {
    fontSize: 10,
    color: "rgba(255,255,255,0.9)",
    marginBottom: 2,
  },
  budgetBalanceValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ffffff",
  },
  budgetBalancePct: {
    fontSize: 11,
    color: "rgba(255,255,255,0.9)",
    marginTop: 2,
  },
  budgetFooter: {
    borderTopWidth: 1,
    borderTopColor: "#bbf7d0",
    marginTop: 6,
    paddingTop: 4,
  },
  budgetFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  budgetFooterLabel: {
    fontSize: 10,
    color: "#6b7280",
  },
  budgetFooterValue: {
    fontSize: 11,
    color: "#111827",
    fontWeight: "500",
  },
  billButtonsRow: {
    flexDirection: "row",
    gap: 8,
  },
  billButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
  },
  billButtonLabel: {
    fontSize: 12,
    color: "#4b5563",
    marginTop: 6,
  },
  billPreviewWrapper: {
    marginTop: 4,
  },
  billImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: "#e5e7eb",
  },
  billRemoveBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  billUploadedTag: {
    position: "absolute",
    top: 8,
    left: 8,
    borderRadius: 999,
    backgroundColor: "#16a34a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  billUploadedText: {
    fontSize: 10,
    color: "#ffffff",
    fontWeight: "600",
  },
  fieldHelp: {
    fontSize: 11,
    color: "#4b5563",
    marginBottom: 4,
  },
  doubleRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
    marginTop: 12,
  },
  paymentModeRow: {
    flexDirection: "row",
    gap: 8,
  },
  paymentModeBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e5e7eb",
    paddingVertical: 10,
    alignItems: "center",
    gap: 4,
    backgroundColor: "#ffffff",
  },
  paymentModeBtnActive: {
    borderColor: "#16a34a",
    backgroundColor: "#ecfdf5",
  },
  paymentModeLabel: {
    fontSize: 11,
    color: "#4b5563",
    fontWeight: "500",
  },
  bottomBar: {
    marginTop: 8,
    paddingBottom: 8,
  },
  bottomBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBtnActive: {
    backgroundColor: "#16a34a",
  },
  bottomBtnDisabled: {
    backgroundColor: "#d1d5db",
  },
  bottomBtnText: {
    fontSize: 13,
    color: "#ffffff",
    fontWeight: "600",
  },
  successCard: {
    alignSelf: "center",
    marginBottom: 80,
    borderRadius: 16,
    backgroundColor: "#ffffff",
    padding: 20,
    width: "85%",
    alignItems: "center",
  },
  successIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  successMessage: {
    fontSize: 13,
    color: "#4b5563",
    textAlign: "center",
  },
  reviewHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  reviewHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  reviewTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
  },
  reviewSubtitle: {
    fontSize: 11,
    color: "rgba(255,255,255,0.9)",
  },
  reviewScroll: {
    flex: 1,
  },
  reviewAmountCard: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#bbf7d0",
    backgroundColor: "#ecfdf5",
    padding: 10,
    marginHorizontal: 16,
    marginBottom: 8,
  },
  reviewAmountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  reviewAmountIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  reviewAmountLabel: {
    fontSize: 11,
    color: "#4b5563",
  },
  reviewAmountValue: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#dcfce7",
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  editBtnText: {
    fontSize: 12,
    color: "#111827",
    fontWeight: "600",
  },
  reviewRowGrid: {
    flexDirection: "row",
    gap: 8,
  },
  reviewSmallCard: {
    flex: 1,
    borderRadius: 10,
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    padding: 8,
  },
  reviewSmallLabel: {
    fontSize: 10,
    color: "#6b7280",
    marginBottom: 2,
  },
  reviewSmallValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#15803d",
  },
  reviewBillCard: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#bbf7d0",
    backgroundColor: "#ecfdf5",
    padding: 10,
  },
  reviewBillImage: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: "#e5e7eb",
  },
  reviewBillRemoveBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  reviewBillImageWrapper: {
    width: "100%",
    height: 180,
    borderRadius: 12,
    backgroundColor: "#e5e7eb",
  },
  approvedBudgetCard: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#bbf7d0",
    backgroundColor: "#ecfdf5",
    padding: 10,
  },
  approvedBudgetHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  approvedBudgetTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
  },
  approvedBudgetBody: {
    marginBottom: 8,
  },
  approvedBudgetRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 8,
  },
  approvedBudgetLabel: {
    fontSize: 12,
    color: "#6b7280",
  },
  approvedBudgetValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#15803d",
  },
  paymentModeSummary: {
    marginTop: 8,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#bbf7d0",
    backgroundColor: "#ecfdf5",
    padding: 10,
  },
  paymentModeIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#dcfce7",
    alignItems: "center",
    justifyContent: "center",
  },
  paymentModeText: {
    fontSize: 12,
    color: "#4b5563",
    marginTop: 10,
  },
  reviewActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 8,
    marginLeft: 10,
    marginBottom: 10,
  },
  reviewPrimaryBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewPrimaryBtnActive: {
    backgroundColor: "#16a34a",
  },
  reviewPrimaryBtnDisabled: {
    backgroundColor: "#d1d5db",
  },
  reviewPrimaryText: {
    fontSize: 12,
    color: "#ffffff",
    fontWeight: "600",
    paddingLeft: 3,
    paddingRight: 3,
  },
  reviewSecondaryBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  reviewSecondaryText: {
    fontSize: 12,
    color: "#111827",
    fontWeight: "600",
  },
  documentPickerOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  documentPickerContent: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 20,
    width: "85%",
    maxWidth: 400,
  },
  documentPickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  documentPickerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1F2937",
  },
  documentPickerCloseButton: {
    padding: 4,
  },
  documentPickerSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 24,
  },
  documentPickerButtons: {
    gap: 12,
  },
  documentPickerButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  fileButton: {
    backgroundColor: "#004080",
  },
  documentPickerButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  documentPickerButtonTextContainer: {
    flex: 1,
  },
  documentPickerButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
    marginBottom: 2,
  },
  documentPickerButtonSubtext: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.8)",
  },
});
