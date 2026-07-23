import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronRightIcon,
  PackageIcon,
  UploadIcon,
  XCircleIcon,
  XIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { formatDate, parseDate } from '@/utils/date';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { useUserContext } from '@/context/UserContext';
import { inventoryQCNewEntryAPI, docuploadAPI } from "@/services/api/postAPI";
import { insertByKey, selectByKey } from '@/services/sqlitedb/db';
import * as Location from "expo-location";
import NetInfo from '@react-native-community/netinfo';
import * as Camera from 'expo-camera';
import { CameraView, useCameraPermissions } from 'expo-camera';

import {
  ActivityIndicator,
  Image,
  InteractionManager,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  BackHandler,
  Alert
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ensureLocationEnabled } from "../../../utils/location";
import { useRouter, useLocalSearchParams } from 'expo-router';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

interface QualityInspectionEntryListProps {
  onSuccess: () => void;
}

interface ChecklistItem {
  id: string;
  name: string;
  status: 'not-checked' | 'pass' | 'fail';
  remarks: string;
  STARTVALUE: string;
  ENDVALUE: string;
}

interface PhotoFile {
  id: string;
  preview: string;
  name: string;
  type: 'inspection' | 'defect' | 'selfie';
  mimeType?: string;
  latitude?: number;
  longitude?: number;
}

type QCEntryDocument = {
  filename: string;
  objectid: string;
  docdesc: string;
  screendesc: string;
};

const QC_INSPECTION_DOC_SCREEN = 'quality_inspection_entry_txview';

interface GRNList {
  grndetailid: string;
  grnno: string;
  grnno_str?: string;
  grndate: string;
  vendornmae: string;
  item: string;
  qty: string;
  accqty: string;
  unitid: string;
  projid?: string;
  branchid?: string;
  itemid?: string;
  projectid?: string;
  templateid?: string;
  templatedesc?: string;
  grnqty?: string;
  lotyn?: string;
  itemdesc?: string;
  qc_stage?: string;
  locationid?: string;
  srcdocid?: string;
  cgrnno?: string;
}

interface QualInspCheckList {
  id: string;
  name: string;
  STARTVALUE: string;
  ENDVALUE: string;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export default function QualityInspectionEntryList({ onSuccess }: QualityInspectionEntryListProps) {
  const router = useRouter();
  const { selectedProjectId, grndetailId, initialStep } = useLocalSearchParams<{
    selectedProjectId?: string;
    grndetailId?: string;
    initialStep?: string;
  }>();
  const pendingGrndetailId = typeof grndetailId === 'string' ? grndetailId : '';
  const openAtChecklistStep = initialStep === '2' && !!pendingGrndetailId;
  const pendingSelectionApplied = useRef(false);
  const [step, setStep] = useState(openAtChecklistStep ? 2 : 1);
  const [selectedGRN, setSelectedGRN] = useState<GRNList | null>(null);
  const [inspectionPhotos, setInspectionPhotos] = useState<PhotoFile[]>([]);
  const [defectPhotos, setDefectPhotos] = useState<PhotoFile[]>([]);
  const [overallStatus, setOverallStatus] = useState<'pass' | 'fail' | 'hold' | ''>('');
  const [inspectorRemarks, setInspectorRemarks] = useState('');
  const [selfiePhotos, setSelfiePhotos] = useState<PhotoFile[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraType, setCameraType] = useState<'inspection' | 'defect' | 'selfie'>('inspection');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const { user } = useUserContext();
  const [availableGRNs, setAvailableGRNs] = useState<GRNList[]>([]);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [documents, setDocuments] = useState<{ id: string; name: string; uri?: string; fileId?: string; fileName?: string }[]>([
    { id: '1', name: '' },
  ]);
  const [showDocumentPicker, setShowDocumentPicker] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>((selectedProjectId as string) || null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [capturedSelfie, setCapturedSelfie] = useState<string | null>(null);
  const [cameraCapturedUri, setCameraCapturedUri] = useState<string | null>(null);
  const [showFrontCamera, setShowFrontCamera] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<any>(null);
  const lastCameraLocationRef = useRef<{ latitude: number; longitude: number } | null>(null);

  const projectFilter = useMemo(() => {
    if (!user) return [];
    return selectByKey('select_store_management_projid_filter', [
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
    ]) || [];
  }, [user]);

  const { toasts, showToast, removeToast } = useToast();

  const insets = useSafeAreaInsets();

  const handleChecklistUpdate = (id: string, status: 'pass' | 'fail') => {
    setChecklist(prev =>
      prev.map(item =>
        item.id === id ? { ...item, status } : item
      )
    );
  };

  const handleChecklistRemarks = (id: string, remarks: string) => {
    setChecklist(prev =>
      prev.map(item =>
        item.id === id ? { ...item, remarks } : item
      )
    );
  };

  const openCamera = (type: 'inspection' | 'defect' | 'selfie') => {
    setCameraType(type);
    setShowCamera(true);
  };

  const resetInspectionData = () => {
    setChecklist(prev => prev.map(item => ({
      ...item,
      status: 'not-checked',
      remarks: ''
    })));
    setInspectionPhotos([]);
    setDefectPhotos([]);
    setOverallStatus('');
    setInspectorRemarks('');
    setSelfiePhotos([]);
  };

  const handleGRNSelect = (grn: GRNList) => {
    if (selectedGRN?.grndetailid !== grn.grndetailid) {
      // New GRN selected, reset everything
      resetInspectionData();
      setSelectedGRN(grn);
    }
  };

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
    if (!user) {
      console.log('QualityInspectionEntryList: No user context available yet');
      return;
    }

    console.log('Fetching available GRNs with:', {
      mailid: user.mailid,
      rolename: user.rolename
    });

    const checkListContent: QualInspCheckList[] = selectByKey('select_QulInsp_CheckList',
      []) as QualInspCheckList[];
    console.log('checkList:', checkListContent);

    const mappedChecklist: ChecklistItem[] = checkListContent.map(item => ({
      id: item.id,
      name: item.name,
      status: 'not-checked',
      remarks: '',
      STARTVALUE: item.STARTVALUE,
      ENDVALUE: item.ENDVALUE
    }));

    setChecklist(mappedChecklist)

    // Auto-open project dropdown if not selected (skip when opening a pending inspection)
    if (!projectId && !selectedProjectId && !pendingGrndetailId) {
      setTimeout(() => setShowProjectDropdown(true), 500);
    }
  }, [user, projectId, selectedProjectId, pendingGrndetailId]);

  useEffect(() => {
    if (!user) return;

    const availableGRN: GRNList[] = selectByKey('select_QualInspEntry_GRN',
      [user?.mailid, user?.mailid, projectId, user?.rolename, user?.rolename, user?.mailid]) as GRNList[];

    const grns = availableGRN || [];
    console.log('Available GRNs for project:', projectId, grns.length);
    setAvailableGRNs(grns);

    if (pendingGrndetailId && !pendingSelectionApplied.current && projectId) {
      const matchedGRN = grns.find(
        (grn) => String(grn.grndetailid) === String(pendingGrndetailId)
      );

      pendingSelectionApplied.current = true;

      if (matchedGRN) {
        if (selectedGRN?.grndetailid !== matchedGRN.grndetailid) {
          resetInspectionData();
          setSelectedGRN(matchedGRN);
        }
        if (openAtChecklistStep) {
          setStep(2);
        }
      } else {
        showToast('Could not find this GRN for inspection', 'error');
        if (openAtChecklistStep) {
          setStep(1);
        }
      }
    }
  }, [projectId, user, pendingGrndetailId, openAtChecklistStep]);

  const handleProjectSelect = useCallback((item: any) => {
    if (item && typeof item !== 'string') {
      setProjectId(String(item.id || ''));
    } else if (typeof item === 'string') {
      setProjectId(item);
    } else if (item === null) {
      setProjectId(null);
    }
    setShowProjectDropdown(false);
  }, []);

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setProjectId(null);
  }, []);

  const showInspectionResultModal = useCallback(
    (type: 'success' | 'error', title: string, message: string) => {
      InteractionManager.runAfterInteractions(() => {
        setResultModalType(type);
        setResultModalTitle(title);
        setResultModalMessage(message);
        setShowResultModal(true);
      });
    },
    []
  );

  const captureFromFrontCamera = async () => {
    try {
      if (!cameraRef.current) return;
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (!photo?.uri) return;

      setIsCameraReady(false);
      setCapturedSelfie(photo.uri);
      setCameraCapturedUri(photo.uri);
    } catch (err) {
      console.log('Front camera capture error:', err);
      showToast('Failed to capture photo. Please try again.', 'error');
    }
  };

  const handleFrontCameraCancel = () => {
    setShowFrontCamera(false);
    setIsCameraReady(false);
    setCameraCapturedUri(null);
    setCapturedSelfie(null);
    lastCameraLocationRef.current = null;
  };

  const handleFrontCameraRetake = () => {
    setCameraCapturedUri(null);
    setCapturedSelfie(null);
    setIsCameraReady(false);
  };

  const handleFrontCameraConfirm = async () => {
    const selfieUri = cameraCapturedUri || capturedSelfie;
    if (!selfieUri) {
      showToast('Please capture a selfie before confirming.', 'error');
      return;
    }

    const timestamp = Date.now();
    const fileName = `Selfie_${timestamp}.jpg`;
    const cameraLocation = lastCameraLocationRef.current;
    const newItem: PhotoFile = {
      id: timestamp.toString(),
      preview: selfieUri,
      name: fileName,
      type: 'selfie',
      mimeType: 'image/jpeg',
      ...(cameraLocation
        ? { latitude: cameraLocation.latitude, longitude: cameraLocation.longitude }
        : {}),
    };
    lastCameraLocationRef.current = null;

    setSelfiePhotos(prev => [...prev, newItem]);
    setShowFrontCamera(false);
    setCameraCapturedUri(null);
    setCapturedSelfie(null);
    setIsCameraReady(false);
  };

  const handleDocumentSelect = (docId: string) => {
    if (docId === 'selfie') {
      handleCameraSelect('selfie');
    } else {
      setShowDocumentPicker(docId);
    }
  };

  const handleDocumentRemove = (docId: string, type?: 'inspection' | 'defect' | 'selfie') => {
    if (type === 'inspection') {
      setInspectionPhotos(prev => prev.filter(p => p.id !== docId));
    } else if (type === 'defect') {
      setDefectPhotos(prev => prev.filter(p => p.id !== docId));
    } else if (type === 'selfie') {
      setSelfiePhotos(prev => prev.filter(p => p.id !== docId));
    } else {
      setDocuments(docs =>
        docs.map(doc =>
          doc.id === docId ? { ...doc, name: '', uri: undefined, fileId: undefined, fileName: undefined } : doc
        )
      );
    }
  };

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
      lastCameraLocationRef.current = coords;
      return coords;
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  const handleCapture = () => {
    if (cameraType === 'inspection') {
      const timestamp = Date.now();
      const filename = `Inspection_${timestamp}.jpg`;
      const newItem: PhotoFile = {
        id: timestamp.toString(),
        preview: 'https://via.placeholder.com/150',
        name: filename,
        type: 'inspection'
      };
      setInspectionPhotos(prev => [...prev, newItem]);
    } else if (cameraType === 'defect') {
      const timestamp = Date.now();
      const filename = `Defect_${timestamp}.jpg`;
      const newItem: PhotoFile = {
        id: timestamp.toString(),
        preview: 'https://via.placeholder.com/150',
        name: filename,
        type: 'defect'
      };
      setDefectPhotos(prev => [...prev, newItem]);
    } else if (cameraType === 'selfie') {
      const timestamp = Date.now();
      const filename = `Selfie_${timestamp}.jpg`;
      const newItem: PhotoFile = {
        id: timestamp.toString(),
        preview: 'https://via.placeholder.com/150',
        name: filename,
        type: 'selfie'
      };
      setSelfiePhotos(prev => [...prev, newItem]);
    }
    setShowCamera(false);
  };

  const handleNext = () => {
    // if (step === 1) {
    //   if (!selectedGRN) {
    //     showToast('Please select a GRN', 'error');
    //     return;
    //   }
    //   setStep(2);
    // } else 
    if (step === 2) {
      const allChecked = checklist.every(item => item.status !== 'not-checked');
      if (!allChecked) {
        showToast('Please complete all checklist items', 'error');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      if (inspectionPhotos.length === 0) {
        showToast('Please capture at least one inspection photo', 'error');
        return;
      }
      setStep(4);
    } else if (step === 4) {
      if (!overallStatus) {
        showToast('Please select inspection result', 'error');
        return;
      }
      if (selfiePhotos.length === 0) {
        showToast('Please capture inspector selfie', 'error');
        return;
      }
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    console.log("Location permission called");
    const locationEnabled = await ensureLocationEnabled();
    if (!locationEnabled) {
      showToast("Location is required to submit the Task.", "error");
      return;
    }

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

    let formattedGrnDate = selectedGRN?.grndate;
    if (formattedGrnDate) {
      const gDate = parseDate(formattedGrnDate);
      if (gDate) {
        const gDay = String(gDate.getDate()).padStart(2, '0');
        const gMonth = String(gDate.getMonth() + 1).padStart(2, '0');
        const gYear = String(gDate.getFullYear()).slice(-2);
        formattedGrnDate = `${gDay}-${gMonth}-${gYear}`;
      }
    }

    let currentLatitude = latitude;
    let currentLongitude = longitude;

    let uploadedDocuments: { filename: string; objectid: string; docdesc: string }[] = [];
    let uploadedDocumentsOffline: QCEntryDocument[] = [];
    let savedLocally = false;

    const uploadInspectionPhoto = async (photo: PhotoFile, docdesc: string) => {
      if (!photo.preview || !photo.name || photo.preview.startsWith('http')) return;

      try {
        const res = await docuploadAPI(
          photo.preview,
          photo.name,
          user?.mailid || '',
          QC_INSPECTION_DOC_SCREEN
        );
        if (res) {
          uploadedDocuments.push({
            filename: res.fileName,
            objectid: res.fileId,
            docdesc,
          });
        } else {
          uploadedDocumentsOffline.push({
            filename: photo.name,
            objectid: photo.preview,
            docdesc,
            screendesc: QC_INSPECTION_DOC_SCREEN,
          });
        }
      } catch (uploadErr) {
        console.warn(`Photo upload failed (${docdesc}):`, uploadErr);
        uploadedDocumentsOffline.push({
          filename: photo.name,
          objectid: photo.preview,
          docdesc,
          screendesc: QC_INSPECTION_DOC_SCREEN,
        });
      }
    };

    const persistQCEntryLocally = () => {
      if (savedLocally) return;
      if (!selectedGRN) {
        showInspectionResultModal(
          'error',
          'Save Failed',
          'No GRN selected. Please go back and select a material to inspect.'
        );
        return;
      }
      savedLocally = true;

      insertByKey("insert_QCEntry_post", [
        selectedGRN?.projid,
        selectedGRN?.branchid,
        selectedGRN?.templateid,
        selectedGRN?.templatedesc,
        selectedGRN?.grnqty,
        selectedGRN?.lotyn || 'BULK',
        selectedGRN?.unitid,
        selectedGRN?.itemid,
        selectedGRN?.itemdesc,
        selectedGRN?.grnno,
        formattedGrnDate,
        selectedGRN?.qc_stage,
        "",
        selectedGRN?.projectid,
        user?.mailid,
        user?.mailid,
        created_on,
        "F",
        selectedGRN?.locationid,
        selectedGRN?.srcdocid,
        selectedGRN?.cgrnno,
        inspectorRemarks,
        user?.mailid,
        'QC ' + overallStatus + 'ed',
        selectedGRN?.accqty,
        selectedGRN?.grndetailid,
        docdate
      ]);

      for (const item of checklist) {
        insertByKey("insert_QCEntry_details_post", [
          selectedGRN?.grndetailid,
          item.id,
          "MANUAL",
          item.STARTVALUE,
          item.ENDVALUE,
          item.status,
          item.remarks
        ]);
      }

      const documentsToPersist: QCEntryDocument[] = [
        ...uploadedDocumentsOffline,
        ...uploadedDocuments.map((doc) => ({
          filename: doc.filename,
          objectid: doc.objectid,
          docdesc: doc.docdesc,
          screendesc: QC_INSPECTION_DOC_SCREEN,
        })),
      ];

      for (const document of documentsToPersist) {
        insertByKey("insert_QCEntry_documents_post", [
          selectedGRN?.grndetailid,
          document.objectid,
          document.filename,
          document.docdesc,
          document.screendesc
        ]);
      }

      showInspectionResultModal(
        'success',
        'Inspection Saved Successfully',
        'Quality inspection entry has been saved locally for later sync.'
      );
    };

    setIsSubmitting(true);
    let submittedOnline = false;

    try {
      // Get current location before submitting
      if (currentLatitude === null || currentLongitude === null) {
        try {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === "granted") {
            const location = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            currentLatitude = location.coords.latitude;
            currentLongitude = location.coords.longitude;
            setLatitude(currentLatitude);
            setLongitude(currentLongitude);
          }
        } catch (locationError) {
          console.warn("Could not get location:", locationError);
        }
      }

      // Photo uploads — failed uploads are queued for local persistence and later sync
      for (const photo of inspectionPhotos) {
        await uploadInspectionPhoto(photo, 'INSPECTION PHOTO');
      }
      for (const photo of defectPhotos) {
        await uploadInspectionPhoto(photo, 'DEFECT PHOTO');
      }
      for (const photo of selfiePhotos) {
        await uploadInspectionPhoto(photo, 'INSPECTION SIGN-OFF PHOTO');
      }
      console.log("uploadedDocuments", uploadedDocuments);
      console.log("uploadedDocumentsOffline", uploadedDocumentsOffline);

      const qcData = {
        projid: Number(selectedGRN?.projid),
        branchid: Number(selectedGRN?.branchid),
        templateid: Number(selectedGRN?.templateid) || 0,
        templatedesc: selectedGRN?.templatedesc || '',
        grnqty: Number(selectedGRN?.grnqty),
        lotyn: selectedGRN?.lotyn || 'BULK',
        unitid: selectedGRN?.unitid,
        itemid: Number(selectedGRN?.itemid),
        itemdesc: selectedGRN?.itemdesc,
        grnno: Number(selectedGRN?.grnno),
        grndate: formattedGrnDate,
        qc_stage: 0,
        ipadd: '',
        projectid: Number(selectedGRN?.projectid),
        userid: Number(user?.mailid),
        created_by: user?.mailid,
        created_on: created_on,
        is_cancelled: '',
        locationid: Number(selectedGRN?.locationid) || 0,
        srcdocid: Number(selectedGRN?.srcdocid),
        cgrnno: Number(selectedGRN?.cgrnno),
        remarks: inspectorRemarks,
        testedby: user?.mailid,
        testresult: 'QC ' + overallStatus + 'ed',
        accqty: Number(selectedGRN?.accqty),
        grndetailid: Number(selectedGRN?.grndetailid),
        docdate: docdate,
        documents: uploadedDocuments,
        latitude: currentLatitude,
        longitude: currentLongitude,
        details: checklist.map((item: ChecklistItem) => ({
          testdesc: Number(item.id),
          valueormanual: 'MANUAL',
          startvalue: Number(item.STARTVALUE) || 0,
          endvalue: Number(item.ENDVALUE) || 0,
          qctestresult: item.status,
          remarks: item.remarks || '', // Added remarks per parameter
        })),
      };
      console.log("qcData with documents:", qcData);
      const response = await inventoryQCNewEntryAPI(qcData);
      console.log("response", response);
      if (response) {
        submittedOnline = true;
        showInspectionResultModal(
          'success',
          'Inspection Submitted Successfully',
          'Quality inspection entry has been created and submitted successfully.'
        );
      }
    } catch (error) {
      console.error('Quality inspection submit error:', error);
    } finally {
      setIsSubmitting(false);
    }

    if (!submittedOnline) {
      try {
        persistQCEntryLocally();
      } catch (persistError) {
        console.error('Quality inspection local save error:', persistError);
        showInspectionResultModal(
          'error',
          'Save Failed',
          'Could not save the inspection locally. Please try again.'
        );
      }
    }
  };

  const handleGallerySelect = async (docId: string) => {
    setShowDocumentPicker(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        // type: '*/*',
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
        const fileName = asset.name || `Doc_${docId}_${timestamp}`;

        // Check if the file is an image for preview purposes
        const isImage = asset.mimeType?.startsWith('image/');
        const previewUri = isImage ? asset.uri : 'https://cdn-icons-png.flaticon.com/512/337/337946.png';

        if (docId === 'inspection' || docId === 'defect' || docId === 'selfie') {
          const newItem: PhotoFile = {
            id: `${docId}_${timestamp}`,
            preview: asset.uri, // Use actual uri for uploading
            name: fileName,
            type: docId as 'inspection' | 'defect' | 'selfie',
            mimeType: asset.mimeType
          };
          if (docId === 'inspection') {
            setInspectionPhotos(prev => [...prev, newItem]);
          } else if (docId === 'defect') {
            setDefectPhotos(prev => [...prev, newItem]);
          } else {
            setSelfiePhotos(prev => [...prev, newItem]);
          }
        } else {
          setDocuments(docs =>
            docs.map(doc =>
              doc.id === docId ? { ...doc, name: fileName, uri: asset.uri } : doc
            )
          );
        }
      }
    } catch (err) {
      console.error('Document picker error:', err);
      showToast('Failed to select file', 'error');
    }
  };

  const handleCameraSelect = async (docId: string) => {
    setShowDocumentPicker(null);
    try {
      const networkState = await NetInfo.fetch();
      const isOnline = networkState.isConnected ?? false;
      const cameraLocation = isOnline ? await captureLocationForCamera() : null;

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        lastCameraLocationRef.current = null;
        showToast('Please grant camera permissions to take photos.', 'error');
        return;
      }

      if (docId === 'selfie') {
        const { status } = await requestCameraPermission();
        if (status !== 'granted') {
          lastCameraLocationRef.current = null;
          showToast('Please grant camera permissions for selfie verification.', 'error');
          return;
        }

        setShowFrontCamera(true);
        setCameraCapturedUri(null);
        setIsCameraReady(false);
        return;
      }


      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsEditing: false,
      });

      if (result.canceled) {
        lastCameraLocationRef.current = null;
        return;
      }

      if (result.assets && result.assets.length > 0) {
        const asset = result.assets[0];

        // ✅ FILE SIZE CHECK
        const fileSize = (asset as any).fileSize || (asset as any).size;
        if (fileSize && fileSize > MAX_FILE_SIZE) {
          const sizeMB = (fileSize / (1024 * 1024)).toFixed(2);

          Alert.alert(
            'File Too Large',
            `Captured file is ${sizeMB} MB.\nMaximum allowed size is 5MB.`
          );
          lastCameraLocationRef.current = null;
          return;
        }

        const timestamp = Date.now();
        const fileName = `Doc_${docId}_${timestamp}.jpg`;

        if (docId === 'inspection' || docId === 'defect' || docId === 'selfie') {
          const newItem: PhotoFile = {
            id: `${docId}_${timestamp}`,
            preview: asset.uri,
            name: fileName,
            type: docId as 'inspection' | 'defect' | 'selfie',
            mimeType: 'image/jpeg',
            ...(cameraLocation
              ? { latitude: cameraLocation.latitude, longitude: cameraLocation.longitude }
              : {}),
          };
          lastCameraLocationRef.current = null;
          if (docId === 'inspection') {
            setInspectionPhotos(prev => [...prev, newItem]);
          } else if (docId === 'defect') {
            setDefectPhotos(prev => [...prev, newItem]);
          } else {
            setSelfiePhotos([newItem]);
          }
        } else {
          setDocuments(docs =>
            docs.map(doc =>
              doc.id === docId ? { ...doc, name: fileName, uri: asset.uri } : doc
            )
          );
        }
      }
    } catch (err) {
      lastCameraLocationRef.current = null;
      console.error('Camera capture error:', err);
      showToast('Failed to capture photo', 'error');
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          {/* <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity> */}
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>New Quality Inspection</Text>
            <Text style={styles.headerSubtitle}>Step {step} of 4</Text>
          </View>
        </View>

        {/* Project Filter */}
        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowProjectDropdown(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {projectId ? (projectFilter as any[]).find((p: any) => String(p.projectmastid) === projectId)?.projid || 'Project Selected' : 'Select Project'}
            </Text>
            {projectId ? (
              <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          {[1, 2, 3, 4].map((s) => (
            <View
              key={s}
              style={[
                styles.progressBar,
                { backgroundColor: s <= step ? '#FFC107' : 'rgba(255, 255, 255, 0.2)' }
              ]}
            />
          ))}
        </View>
      </View>

      <KeyboardAwareScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom + 80 }} bottomOffset={60}>
        {/* Step 1: Select GRN & Material */}
        {/* {step === 1 && (
          <>

            {projectId && availableGRNs.length > 0 && (
              <View style={styles.stepHeader}>
                <Text style={styles.stepTitle}>Select Material for Inspection</Text>
                <Text style={styles.stepSubtitle}>Choose from received GRNs</Text>
              </View>
            )}

            <View style={styles.listContainer}>
              {!projectId ? (
                <View style={styles.noProjectSelected}>
                  <PackageIcon width={64} height={64} color="#004080" />
                  <Text style={styles.noProjectText}>Please select a project to view available GRNs</Text>
                  <TouchableOpacity
                    style={styles.selectProjectBtn}
                    onPress={() => setShowProjectDropdown(true)}
                  >
                    <Text style={styles.selectProjectBtnText}>Select Project</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                availableGRNs.map((grn) => (
                  <TouchableOpacity
                    key={grn.grndetailid}
                    onPress={() => {
                      handleGRNSelect(grn);
                    }}

                    activeOpacity={0.7}
                  >
                    <Card style={[
                      styles.grnCard,
                      selectedGRN?.grndetailid === grn.grndetailid && styles.grnCardSelected
                    ]}>
                      <View style={styles.grnCardContent}>
                        <View style={styles.grnInfo}>
                          <View style={styles.grnHeader}>
                            <PackageIcon color="#003366" width={20} height={20} />
                            <Text style={styles.grnId}>{grn.grnno_str || grn.grnno}</Text>
                            <Text style={styles.grnDate}>{formatDate(grn.grndate)}</Text>
                          </View>
                          <Text style={styles.grnMaterial}>{grn.item}</Text>
                          <Text style={styles.grnDetail}>Quantity: {grn.accqty}</Text>
                          <Text style={styles.grnDetail}>Vendor: {grn.vendornmae}</Text>
                        </View>
                        {selectedGRN?.grndetailid === grn.grndetailid && (
                          <CheckCircle2Icon color="#10B981" width={24} height={24} />
                        )}
                      </View>
                    </Card>
                  </TouchableOpacity>
                )))}
              {projectId && availableGRNs.length === 0 && (
                <View style={styles.noProjectSelected}>
                  <PackageIcon width={64} height={64} color="#D1D5DB" />
                  <Text style={styles.noProjectText}>No GRNs available for inspection in this project</Text>
                </View>
              )}
            </View>
          </>
        )} */}

        {/* Step 2: Quality Checklist */}
        {step === 2 && (
          <>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Quality Checklist</Text>
              <Text style={styles.stepSubtitle}>Inspect and mark each parameter</Text>
            </View>

            <Card style={styles.selectedItemCard}>
              <Text style={styles.selectedItemMaterial}>{selectedGRN?.item}</Text>
              <Text style={styles.selectedItemGrn}>{selectedGRN?.grnno_str || selectedGRN?.grnno}</Text>
            </Card>

            <View style={styles.listContainer}>
              {checklist.map((item) => (
                <Card key={item.id} style={styles.checklistCard}>
                  <Text style={styles.checklistName}>{item.name}</Text>

                  <View style={styles.checklistButtons}>
                    <TouchableOpacity
                      onPress={() => handleChecklistUpdate(item.id, 'pass')}
                      style={[
                        styles.checklistButton,
                        item.status === 'pass' ? styles.checklistButtonPass : styles.checklistButtonInactive
                      ]}
                    >
                      <CheckCircle2Icon color={item.status === 'pass' ? '#FFFFFF' : '#4B5563'} width={20} height={20} />
                      <Text style={[
                        styles.checklistButtonText,
                        item.status === 'pass' && styles.checklistButtonTextActive
                      ]}>Pass</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleChecklistUpdate(item.id, 'fail')}
                      style={[
                        styles.checklistButton,
                        item.status === 'fail' ? styles.checklistButtonFail : styles.checklistButtonInactive
                      ]}
                    >
                      <XCircleIcon color={item.status === 'fail' ? '#FFFFFF' : '#4B5563'} width={20} height={20} />
                      <Text style={[
                        styles.checklistButtonText,
                        item.status === 'fail' && styles.checklistButtonTextActive
                      ]}>Fail</Text>
                    </TouchableOpacity>
                  </View>

                  {item.status === 'fail' && (
                    <TextInput
                      value={item.remarks}
                      onChangeText={(text) => handleChecklistRemarks(item.id, text)}
                      placeholder="Enter remarks for failure..."
                      style={styles.remarksInput}
                      multiline
                      numberOfLines={2}
                    />
                  )}
                </Card>
              ))}
            </View>
          </>
        )}

        {/* Step 3: Photo Documentation */}
        {step === 3 && (
          <>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Photo Documentation</Text>
              <Text style={styles.stepSubtitle}>Capture inspection evidence</Text>
            </View>

            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <CameraIcon color="#003366" width={20} height={20} />
                <Text style={styles.sectionTitle}>Inspection Photos</Text>
              </View>

              <TouchableOpacity
                onPress={() => handleDocumentSelect('inspection')}
                style={styles.cameraButton}
              >
                <CameraIcon color="#9CA3AF" width={32} height={32} />
                <Text style={styles.cameraButtonText}>Tap to capture/upload photo</Text>
              </TouchableOpacity>

              {inspectionPhotos.length > 0 && (
                <>
                  <View style={styles.successBanner}>
                    <CheckCircle2Icon color="#15803D" width={20} height={20} />
                    <Text style={styles.successBannerText}>{inspectionPhotos.length} photo(s) captured</Text>
                  </View>

                  <View style={styles.photoGrid}>
                    {inspectionPhotos.map((photo) => (
                      <View key={photo.id} style={styles.photoItem}>
                        {photo.mimeType?.startsWith('image/') || photo.name.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                          <Image source={{ uri: photo.preview }} style={styles.photoImage} />
                        ) : (
                          <View style={[styles.photoImage, styles.nonImagePreview]}>
                            <UploadIcon color="#6B7280" width={40} height={40} />
                            <Text style={styles.nonImageText} numberOfLines={1}>{photo.name}</Text>
                          </View>
                        )}
                        <TouchableOpacity
                          onPress={() => handleDocumentRemove(photo.id, 'inspection')}
                          style={styles.removePhotoButton}
                        >
                          <XIcon color="#FFFFFF" width={16} height={16} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </Card>

            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <AlertCircleIcon color="#EA580C" width={20} height={20} />
                <Text style={styles.sectionTitle}>Defect Photos (Optional)</Text>
              </View>

              <TouchableOpacity
                onPress={() => handleDocumentSelect('defect')}
                style={[styles.cameraButton, styles.cameraButtonWarning]}
              >
                <CameraIcon color="#FB923C" width={32} height={32} />
                <Text style={styles.cameraButtonText}>Capture/upload defect photos</Text>
              </TouchableOpacity>

              {defectPhotos.length > 0 && (
                <>
                  <View style={styles.warningBanner}>
                    <CheckCircle2Icon color="#C2410C" width={20} height={20} />
                    <Text style={styles.warningBannerText}>{defectPhotos.length} defect photo(s) captured</Text>
                  </View>

                  <View style={styles.photoGrid}>
                    {defectPhotos.map((photo) => (
                      <View key={photo.id} style={styles.photoItem}>
                        {photo.mimeType?.startsWith('image/') || photo.name.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                          <Image source={{ uri: photo.preview }} style={styles.photoImage} />
                        ) : (
                          <View style={[styles.photoImage, styles.nonImagePreview]}>
                            <UploadIcon color="#6B7280" width={40} height={40} />
                            <Text style={styles.nonImageText} numberOfLines={1}>{photo.name}</Text>
                          </View>
                        )}
                        <TouchableOpacity
                          onPress={() => handleDocumentRemove(photo.id, 'defect')}
                          style={styles.removePhotoButton}
                        >
                          <XIcon color="#FFFFFF" width={16} height={16} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </>
              )}
            </Card>
          </>
        )}

        {/* Step 4: Final Decision */}
        {step === 4 && (
          <>
            <View style={styles.stepHeader}>
              <Text style={styles.stepTitle}>Inspection Result</Text>
              <Text style={styles.stepSubtitle}>Final decision and sign-off</Text>
            </View>

            <Card style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Overall Inspection Result</Text>

              <View style={styles.resultOptions}>
                <TouchableOpacity
                  onPress={() => setOverallStatus('pass')}
                  style={[
                    styles.resultOption,
                    overallStatus === 'pass' && styles.resultOptionPass
                  ]}
                >
                  <View style={styles.resultOptionContent}>
                    <View style={[styles.resultIconBg, overallStatus === 'pass' ? styles.bgPass : styles.bgGray]}>
                      <CheckCircle2Icon color={overallStatus === 'pass' ? '#FFFFFF' : '#9CA3AF'} width={24} height={24} />
                    </View>
                    <View>
                      <Text style={styles.resultOptionTitle}>PASS</Text>
                      <Text style={styles.resultOptionSub}>Material accepted</Text>
                    </View>
                  </View>
                  {overallStatus === 'pass' && <CheckCircle2Icon color="#16A34A" width={24} height={24} />}
                </TouchableOpacity>
                {/* 
                <TouchableOpacity
                  onPress={() => setOverallStatus('hold')}
                  style={[
                    styles.resultOption,
                    overallStatus === 'hold' && styles.resultOptionHold
                  ]}
                >
                  <View style={styles.resultOptionContent}>
                    <View style={[styles.resultIconBg, overallStatus === 'hold' ? styles.bgHold : styles.bgGray]}>
                      <AlertCircleIcon color={overallStatus === 'hold' ? '#FFFFFF' : '#9CA3AF'} width={24} height={24} />
                    </View>
                    <View>
                      <Text style={styles.resultOptionTitle}>HOLD</Text>
                      <Text style={styles.resultOptionSub}>Requires review</Text>
                    </View>
                  </View>
                  {overallStatus === 'hold' && <CheckCircle2Icon color="#EA580C" width={24} height={24} />}
                </TouchableOpacity> */}

                <TouchableOpacity
                  onPress={() => setOverallStatus('fail')}
                  style={[
                    styles.resultOption,
                    overallStatus === 'fail' && styles.resultOptionFail
                  ]}
                >
                  <View style={styles.resultOptionContent}>
                    <View style={[styles.resultIconBg, overallStatus === 'fail' ? styles.bgFail : styles.bgGray]}>
                      <XCircleIcon color={overallStatus === 'fail' ? '#FFFFFF' : '#9CA3AF'} width={24} height={24} />
                    </View>
                    <View>
                      <Text style={styles.resultOptionTitle}>FAIL</Text>
                      <Text style={styles.resultOptionSub}>Material rejected</Text>
                    </View>
                  </View>
                  {overallStatus === 'fail' && <CheckCircle2Icon color="#DC2626" width={24} height={24} />}
                </TouchableOpacity>
              </View>
            </Card>

            <Card style={[styles.sectionCard, styles.mb4]}>
              <Text style={styles.sectionTitle}>Inspector Remarks</Text>
              <TextInput
                value={inspectorRemarks}
                onChangeText={setInspectorRemarks}
                placeholder="Enter any additional remarks..."
                style={styles.remarksInput}
                multiline
                numberOfLines={4}
              />
            </Card>

            <Card style={[
              styles.sectionCard,
              selfiePhotos.length > 0 ? styles.verificationCardSuccess : styles.verificationCard
            ]}>
              <View style={styles.verificationHeader}>
                <View style={[styles.resultIconBg, selfiePhotos.length > 0 ? styles.bgPass : styles.bgPrimary]}>
                  <CameraIcon color={selfiePhotos.length > 0 ? "#FFFFFF" : "#003366"} width={24} height={24} />
                </View>
                <View>
                  <Text style={[styles.verificationTitle, selfiePhotos.length > 0 ? styles.textPass : styles.textPrimary]}>
                    {selfiePhotos.length > 0 ? 'Inspector Verified' : 'Inspector Sign-off'}
                  </Text>
                  <Text style={[styles.verificationSub, selfiePhotos.length > 0 ? styles.textPassDim : styles.textPrimaryDim]}>
                    {selfiePhotos.length > 0 ? `${selfiePhotos.length} selfie(s) captured` : 'Capture selfie to sign-off'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={async () => {
                  const { status } = await requestCameraPermission();
                  if (status === 'granted') {
                    setShowFrontCamera(true);
                    setCameraCapturedUri(null);
                    setIsCameraReady(false);
                  } else {
                    showToast('Camera permission is required for selfie sign-off', 'error');
                  }
                }}
                style={styles.cameraButton}
              >


                <CameraIcon color="#9CA3AF" width={32} height={32} />
                <Text style={styles.cameraButtonText}>Tap to capture inspector selfie</Text>
              </TouchableOpacity>


              {selfiePhotos.length > 0 && (
                <View style={styles.photoGrid}>
                  {selfiePhotos.map((photo) => (
                    <View key={photo.id} style={styles.photoItem}>
                      {photo.mimeType?.startsWith('image/') || photo.name.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                        <Image source={{ uri: photo.preview }} style={styles.photoImage} />
                      ) : (
                        <View style={[styles.photoImage, styles.nonImagePreview]}>
                          <UploadIcon color="#6B7280" width={40} height={40} />
                          <Text style={styles.nonImageText} numberOfLines={1}>{photo.name}</Text>
                        </View>
                      )}
                      <TouchableOpacity
                        onPress={() => handleDocumentRemove(photo.id, 'selfie')}
                        style={styles.removePhotoButton}
                      >
                        <XIcon color="#FFFFFF" width={16} height={16} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </Card>
          </>
        )}
      </KeyboardAwareScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <View style={styles.bottomButtonsRow}>
          {step > 1 && (
            <Button
              onPress={() => {
                if (step === 2 && openAtChecklistStep) {
                  router.back();
                  return;
                }
                setStep(step - 1);
              }}
              variant="outline"
              style={styles.flexButton}
            >
              <Text style={styles.outlineButtonText}>Back</Text>
            </Button>
          )}

          {projectId && availableGRNs.length > 0 && (
            <Button
              onPress={handleNext}
              style={[styles.flexButton, styles.primaryButton]}
              disabled={isSubmitting}
            >
              <View style={styles.btnContent}>
                {isSubmitting ? (
                  <>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.primaryButtonText}>Submitting...</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>{step === 4 ? 'Submit' : 'Next'}</Text>
                    {step < 4 && <ChevronRightIcon color="#FFFFFF" width={20} height={20} />}
                  </>
                )}
              </View>
            </Button>
          )}


        </View>
      </View>

      <Modal visible={showCamera} animationType="slide" transparent={false}>
        <View style={styles.cameraModal}>
          <View style={styles.cameraHeader}>
            <Text style={styles.cameraTitle}>Capture Photo</Text>
            <TouchableOpacity onPress={() => setShowCamera(false)} style={styles.cameraClose}><XIcon color="#FFFFFF" width={24} height={24} /></TouchableOpacity>
          </View>
          <View style={styles.cameraPreview}><View style={styles.cameraPlaceholder}><CameraIcon color="#6B7280" width={64} height={64} /><Text style={styles.cameraPlaceholderText}>Camera Preview</Text></View></View>
          <View style={styles.cameraFooter}>
            <Button onPress={handleCapture} variant="default" style={[styles.captureButton, { width: '100%' }]}><View style={styles.captureButtonContent}><CameraIcon color="#FFFFFF" width={24} height={24} /><Text style={styles.captureButtonText}>Capture Photo</Text></View></Button>
          </View>
        </View>
      </Modal>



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
          <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
            <View style={styles.documentPickerHeader}>
              <Text style={styles.documentPickerTitle}>Select Document</Text>
              <TouchableOpacity
                onPress={() => setShowDocumentPicker(null)}
                style={styles.documentPickerCloseButton}
              >
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.documentPickerSubtitle}>Choose how you want to add your Image</Text>

            <View style={styles.documentPickerButtons}>
              <TouchableOpacity
                style={[styles.documentPickerButton, styles.fileButton]}
                onPress={() => showDocumentPicker && handleCameraSelect(showDocumentPicker)}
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
                onPress={() => {
                  showDocumentPicker && handleGallerySelect(showDocumentPicker);
                }}
              >
                <View style={styles.documentPickerButtonIcon}>
                  <UploadIcon width={24} height={24} color="#FFFFFF" />
                </View>
                <View style={styles.documentPickerButtonTextContainer}>
                  <Text style={styles.documentPickerButtonText}>Upload File</Text>
                  <Text style={styles.documentPickerButtonSubtext}>All file formats</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>




      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={(projectFilter as any[]).map((project: any) => ({
          id: String(project.projectmastid),
          label: project.projid,
          value: String(project.projectmastid),
        }))}
        selectedValue={projectId || ''}
        onSelect={handleProjectSelect}
        title="Select Project"
      />

      <Modal
        visible={showFrontCamera}
        transparent={false}
        animationType="slide"
        onRequestClose={handleFrontCameraCancel}
      >
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          {cameraCapturedUri ? (
            <Image source={{ uri: cameraCapturedUri }} style={{ flex: 1 }} resizeMode="cover" />
          ) : (
            <CameraView
              ref={cameraRef}
              style={{ flex: 1 }}
              facing="front"
              onCameraReady={() => setIsCameraReady(true)}
            />
          )}

          {!isCameraReady && !cameraCapturedUri && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000', zIndex: 10 }}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={{ color: '#fff', marginTop: 10 }}>Starting Camera...</Text>
            </View>
          )}

          <View style={styles.frontCameraControls}>
            <TouchableOpacity
              style={styles.frontCameraCancelBtn}
              onPress={handleFrontCameraCancel}
            >
              <Text style={styles.frontCameraCancelText}>Cancel</Text>
            </TouchableOpacity>
            {cameraCapturedUri ? (
              <>
                <TouchableOpacity
                  style={styles.frontCameraRetakeBtn}
                  onPress={handleFrontCameraRetake}
                >
                  <Text style={styles.frontCameraCaptureText}>Retake</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.frontCameraCaptureBtn}
                  onPress={handleFrontCameraConfirm}
                >
                  <Text style={styles.frontCameraCaptureText}>Confirm Selfie</Text>
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity
                style={[styles.frontCameraCaptureBtn, !isCameraReady && { opacity: 0.6 }]}
                disabled={!isCameraReady}
                onPress={captureFromFrontCamera}
              >
                <Text style={styles.frontCameraCaptureText}>Capture</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      <ToastContainer toasts={toasts} onRemove={removeToast} />


      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success' || resultModalTitle === 'Sync Error') {
            router.back();
          }
        }}
      />

    </View >
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#003366', padding: 16, paddingTop: 16 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  progressContainer: { flexDirection: 'row', gap: 4, marginTop: 16 },
  progressBar: { flex: 1, height: 4, borderRadius: 2 },
  content: { flex: 1, padding: 16 },
  stepHeader: { marginBottom: 20, alignItems: 'center' },
  stepTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', marginBottom: 4 },
  stepSubtitle: { fontSize: 14, color: '#6B7280' },
  listContainer: { gap: 12 },
  grnCard: { padding: 16, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 12 },
  grnCardSelected: { borderColor: '#003366', backgroundColor: '#EFF6FF' },
  grnCardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  grnInfo: { flex: 1 },
  grnHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  grnId: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  grnDate: { fontSize: 12, color: '#6B7280' },
  grnMaterial: { fontSize: 14, fontWeight: '500', color: '#003366', marginBottom: 4 },
  grnDetail: { fontSize: 14, color: '#4B5563' },

  selectedItemCard: { padding: 16, backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', borderWidth: 1, marginBottom: 16 },
  selectedItemMaterial: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 4 },
  selectedItemGrn: { fontSize: 14, color: '#4B5563' },

  checklistCard: { padding: 16 },
  checklistName: { fontSize: 16, fontWeight: '500', color: '#1F2937', marginBottom: 12 },
  checklistButtons: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  checklistButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 8, borderWidth: 1 },
  checklistButtonInactive: { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' },
  checklistButtonPass: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  checklistButtonFail: { backgroundColor: '#DC2626', borderColor: '#DC2626' },
  checklistButtonText: { fontSize: 14, fontWeight: '500', color: '#4B5563' },
  checklistButtonTextActive: { color: '#FFFFFF' },
  remarksInput: { padding: 12, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, fontSize: 14, textAlignVertical: 'top', minHeight: 60, backgroundColor: '#FFFFFF' },

  sectionCard: { padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  cameraButton: { height: 128, borderWidth: 2, borderStyle: 'dashed', borderColor: '#D1D5DB', borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FAFB', marginBottom: 16 },
  cameraButtonWarning: { borderColor: '#FDBA74', backgroundColor: '#FFF7ED' },
  cameraButtonText: { marginTop: 8, fontSize: 14, color: '#6B7280' },
  successBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F0FDF4', padding: 12, borderRadius: 8, marginBottom: 12 },
  successBannerText: { fontSize: 14, fontWeight: '500', color: '#15803D' },
  warningBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFF7ED', padding: 12, borderRadius: 8, marginBottom: 12 },
  warningBannerText: { fontSize: 14, fontWeight: '500', color: '#C2410C' },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  photoItem: { width: '48%', aspectRatio: 1, borderRadius: 8, overflow: 'hidden', position: 'relative' },
  photoImage: { width: '100%', height: '100%', borderRadius: 8 },
  removePhotoButton: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, backgroundColor: '#EF4444', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

  resultOptions: { gap: 12, marginTop: 12 },
  resultOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB', backgroundColor: '#FFFFFF' },
  resultOptionPass: { borderColor: '#16A34A', backgroundColor: '#F0FDF4' },
  resultOptionHold: { borderColor: '#EA580C', backgroundColor: '#FFF7ED' },
  resultOptionFail: { borderColor: '#DC2626', backgroundColor: '#FEF2F2' },
  resultOptionContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  resultIconBg: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  bgGray: { backgroundColor: '#F3F4F6' },
  bgPrimary: { backgroundColor: '#EFF6FF' },
  bgPass: { backgroundColor: '#16A34A' },
  bgHold: { backgroundColor: '#EA580C' },
  bgFail: { backgroundColor: '#DC2626' },
  resultOptionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  resultOptionSub: { fontSize: 12, color: '#6B7280' },
  mb4: { marginBottom: 16 },

  verificationCard: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE', borderWidth: 1 },
  verificationCardSuccess: { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', borderWidth: 1 },
  verificationHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  verificationTitle: { fontSize: 16, fontWeight: '600' },
  verificationSub: { fontSize: 14 },
  textPrimary: { color: '#1E40AF' },
  textPrimaryDim: { color: '#1E3A8A' },
  textPass: { color: '#166534' },
  textPassDim: { color: '#14532D' },
  selfieButton: { backgroundColor: '#2563EB', height: 48 },
  selfieButtonText: { color: '#FFFFFF', fontWeight: '500' },
  selfieSuccess: { padding: 12, backgroundColor: '#DCFCE7', borderRadius: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  selfieIconBg: { width: 64, height: 64, backgroundColor: '#E5E7EB', borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  selfieSuccessTitle: { fontSize: 16, fontWeight: '600', color: '#166534' },
  selfieSuccessSub: { fontSize: 14, color: '#15803D' },

  bottomActions: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB', padding: 16 },
  bottomButtonsRow: { flexDirection: 'row', gap: 12 },
  flexButton: { flex: 1, height: 48 },
  outlineButtonText: { color: '#374151', fontWeight: '500' },
  primaryButton: { backgroundColor: '#003366' },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15 },
  btnContent: { flexDirection: 'row', alignItems: 'center', gap: 5 },

  cameraModal: { flex: 1, backgroundColor: '#000000' },
  cameraHeader: { backgroundColor: '#003366', paddingTop: 40, paddingBottom: 16, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cameraTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF' },
  cameraClose: { padding: 8 },
  cameraPreview: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cameraPlaceholder: { alignItems: 'center' },
  cameraPlaceholderText: { fontSize: 16, color: '#9CA3AF', marginTop: 8 },
  cameraFooter: { backgroundColor: '#FFFFFF', padding: 16, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  captureButton: { height: 56, backgroundColor: '#003366' },
  captureButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  captureButtonText: { fontSize: 18, fontWeight: '600', color: '#FFFFFF' },
  documentRowRemove: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  documentPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  documentPickerContent: {
    backgroundColor: '#F9FAFB',
    borderRadius: 16,
    padding: 20,
    width: '85%',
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
    fontWeight: '700',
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
    gap: 12,
  },
  fileButton: {
    backgroundColor: '#004080',
  },

  frontCameraControls: {
    position: 'absolute',
    bottom: 64,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  frontCameraCancelBtn: {
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: '#9ca3af',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
  },
  frontCameraCancelText: {
    color: '#fff',
    fontWeight: '600',
  },
  frontCameraCaptureBtn: {
    backgroundColor: '#16a34a',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  frontCameraRetakeBtn: {
    backgroundColor: '#f59e0b',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  frontCameraCaptureText: {
    color: '#fff',
    fontWeight: '700',
  },
  documentPickerButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentPickerButtonTextContainer: {
    flex: 1,
  },
  documentPickerButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  documentPickerButtonSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  filterContainer: {
    marginTop: 12,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  clearButton: {
    padding: 2,
    marginLeft: 8,
  },
  noProjectSelected: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  noProjectText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  selectProjectBtn: {
    backgroundColor: '#004080',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  selectProjectBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  nonImagePreview: {
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  nonImageText: {
    fontSize: 10,
    color: '#4B5563',
    marginTop: 4,
    textAlign: 'center',
    width: '100%',
  },
});