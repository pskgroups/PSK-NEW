import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, BackHandler, Modal, Image } from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { ArrowLeftIcon, Building2Icon, UploadIcon, FileTextIcon, CameraIcon, XIcon, CalendarIcon, ChevronDownIcon } from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { formatDate } from '@/utils/date';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { useUserContext } from '@/context/UserContext';
import { docuploadAPI, tenderNoticeAPI } from '@/services/api/postAPI';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { croreStringToFullInteger } from '@/utils/currency';
import { insertTenderByKey } from '@/services/sqlitedb/db';
import { ensureLocationEnabled } from '@/utils/location';

const isDevelopment = process.env.EXPO_ENV === 'development';

interface Reference {
    id: number;
    reference: string;
}

interface Category {
    id: number;
    category: string;
}

interface DepartmentOption {
    id: number;
    department: string;
}

const Field = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
    <View style={styles.field}>
        <Text style={styles.label}>{label}{required && <Text style={{ color: Colors.error }}> *</Text>}</Text>
        {children}
    </View>
);

const CIRCULAR_IMAGE_LIMIT = 3;
const MAX_CLIPPING_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

type CircularFile = {
    uri: string;
    name?: string;
    mimeType?: string;
    sizeInBytes?: number;
    isImage?: boolean;
};

type PendingDepartmentTenderPayload = {
    enquirydate: string;
    entrydt: string;
    tendertitle: string;
    cnoticenum: string;
    noticeno: string;
    loc: string;
    tenderdate: string;
    tendervalue: string;
    emd: string;
    howreceive: string;
    receivedate: string;
    tenderinfo: string;
    reffrom: number;
    refdetail: number | null;
    tencategory: number | null;
    sector: number | null;
    deptperson: string;
    created_on: string;
    created_by: string;
    contactno: string;
    latitude: number | null;
    longitude: number | null;
    docupload: string;
    docuploadfilename: string;
    docupload2: string;
    docupload2filename: string;
    docupload3: string;
    docupload3filename: string;
};

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function TenderFromDepartmentScreen() {
    const router = useRouter();
    const { user } = useUserContext();
    const { isConnected: isNetworkConnected } = useNetworkStatus();
    const { toasts, showToast, removeToast } = useToast();
    const [circularImages, setCircularImages] = useState<CircularFile[]>([]);
    const [showClipPicker, setShowClipPicker] = useState(false);
    const [formData, setFormData] = useState({
        sourceType: '',
        department: '',
        circularDate: '',
        tenderTitle: '',
        tenderNo: '',
        referenceNo: '',
        tenderLocation: '',
        category: '',
        earnestMoney: '',
        estimatedValue: '',
        howReceived: '',
        receivedDate: '',
        submissionDeadline: '',
        contactPerson: '',
        contactNumber: '',
        additionalNotes: ''
    });
    const [showCircularDatePicker, setShowCircularDatePicker] = useState(false);
    const [showReceivedDatePicker, setShowReceivedDatePicker] = useState(false);
    const [showSubmissionDatePicker, setShowSubmissionDatePicker] = useState(false);
    const [showHowReceivedDropdown, setShowHowReceivedDropdown] = useState(false);
    const [categoryOptions, setCategoryOptions] = useState<Category[]>([]);
    const [departmentOptions, setDepartmentOptions] = useState<DepartmentOption[]>([]);
    const [sourceTypeOptions, setSourceTypeOptions] = useState<Reference[]>([]);
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
    const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
    const [showSourceTypeDropdown, setShowSourceTypeDropdown] = useState(false);
    const [selectedSourceTypeId, setSelectedSourceTypeId] = useState<number | null>(null);
    const [currentLatitude, setCurrentLatitude] = useState<number | null>(null);
    const [currentLongitude, setCurrentLongitude] = useState<number | null>(null);
    const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
    const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
    const [resultModalVisible, setResultModalVisible] = useState(false);
    const [resultModalType, setResultModalType] = useState<'loading' | 'success' | 'error'>('loading');
    const [resultModalTitle, setResultModalTitle] = useState('');
    const [resultModalMessage, setResultModalMessage] = useState('');
    const [resultModalErrorDetails, setResultModalErrorDetails] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const submitLockRef = useRef(false);

    const howReceivedOptions = [
        { label: 'Email', value: 'email' },
        { label: 'Physical Copy', value: 'physical' },
        { label: 'Notice Board', value: 'notice-board' },
        { label: 'Courier', value: 'courier' },
        { label: 'Hand Delivered', value: 'hand-delivered' },
    ];

    const now = new Date();
    const created_on_iso = now.toISOString().slice(0, 19).replace('T', ' ');
    const ist = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
    const [datePart] = created_on_iso.split(' ');
    const timePart = ist.split(', ')[1] || '';
    const [year, month, day] = datePart.split('-');
    const created_on = `${day}/${month}/${year} ${timePart}`;
    const docdate = `${day}/${month}/${year}`;

    const toPickerFormat = (ddMmYyyy: string): string | undefined => {
        if (!ddMmYyyy?.trim()) return undefined;
        const parts = ddMmYyyy.trim().split('-');
        if (parts.length !== 3) return undefined;
        const [dd, mm, yyyy] = parts;
        return `${yyyy}-${mm}-${dd}`;
    };
    const fromPickerFormat = (yyyyMmDd: string): string => {
        const [y, m, d] = yyyyMmDd.split('-');
        return `${d}-${m}-${y}`;
    };

    const handleEstimatedValueChange = (rawValue: string) => {
        const cleaned = rawValue
            .replace(/,/g, '')
            .replace(/[^\d.]/g, '');

        if (cleaned === '') {
            setFormData({ ...formData, estimatedValue: '' });
            return;
        }

        const parts = cleaned.split('.');
        const normalized = parts.length <= 2 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`;

        // console.log('handleEstimatedValueChange', croreStringToFullInteger(normalized));

        const regex = /^\d*\.?\d*$/;
        if (regex.test(normalized)) {
            setFormData({ ...formData, estimatedValue: normalized });
        }
    };

    const handleEarnestMoneyChange = (rawValue: string) => {
        // Keep only digits and a single decimal point (ignore pasted "Cr"/spaces).
        const cleaned = rawValue
            .replace(/,/g, '')
            .replace(/[^\d.]/g, '');

        if (cleaned === '') {
            setFormData({ ...formData, earnestMoney: '' });
            return;
        }

        const parts = cleaned.split('.');
        const normalized = parts.length <= 2 ? cleaned : `${parts[0]}.${parts.slice(1).join('')}`;

        // console.log('handleEarnestMoneyChange', croreStringToFullInteger(normalized));

        const regex = /^\d*\.?\d*$/;
        if (regex.test(normalized)) {
            setFormData({ ...formData, earnestMoney: normalized });
        }
    };

    const handleContactNumberChange = (value: string) => {
        // Only allow digits, max 10 characters
        const digitsOnly = value.replace(/[^\d]/g, '');
        if (digitsOnly.length <= 10) {
            setFormData({ ...formData, contactNumber: digitsOnly });
        }
    };

    /*
    useEffect(() => {
        const getCurrentLocation = async () => {
            try {
                const { status } = await Location.getForegroundPermissionsAsync();
                if (status !== 'granted') {
                    const { status: requestStatus } = await Location.requestForegroundPermissionsAsync();
                    if (requestStatus !== 'granted') return;
                }
                const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
                setCurrentLatitude(location.coords.latitude);
                setCurrentLongitude(location.coords.longitude);
            } catch (error) {
                console.error('Error getting location:', error);
            }
        };
        getCurrentLocation();
    }, []);
    */

    const openCategoryDropdown = () => {
        try {
            const rows = (selectTenderByKey('select_tender_category', []) as Category[]) || [];
            setCategoryOptions(rows);
        } catch (_) {
            setCategoryOptions([]);
        }
        setShowCategoryDropdown(true);
    };

    const openDepartmentDropdown = () => {
        try {
            const rows = (selectTenderByKey('select_tender_department', []) as DepartmentOption[]) || [];
            setDepartmentOptions(rows);
        } catch (_) {
            setDepartmentOptions([]);
        }
        setShowDepartmentDropdown(true);
    };

    const openSourceTypeDropdown = () => {
        try {
            const rows = (selectTenderByKey('select_tender_create_source', ['DEPARTMENT']) as Reference[]) || [];
            setSourceTypeOptions(rows);
            console.log(rows);
        } catch (_) {
            setSourceTypeOptions([]);
        }
        setShowSourceTypeDropdown(true);
    };

    const openClipPicker = () => {
        if (circularImages.length >= CIRCULAR_IMAGE_LIMIT) {
            showToast(`You can add up to ${CIRCULAR_IMAGE_LIMIT} images only.`, 'error');
            return;
        }
        setShowClipPicker(true);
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
            setCurrentLatitude(coords.latitude);
            setCurrentLongitude(coords.longitude);
            return coords;
        } catch (error) {
            console.error('Error getting location:', error);
            return null;
        }
    };

    const handleClipCamera = async () => {
        setShowClipPicker(false);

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

        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
            showToast('Please grant camera permissions to take photos.', 'error');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: 'images',
            quality: 0.8,
            allowsEditing: true,
        });
        if (!result.canceled && result.assets[0]) {
            const uri = result.assets[0].uri;
            try {
                const info = await FileSystem.getInfoAsync(uri, { size: true } as FileSystem.InfoOptions);
                const sizeInBytes = (info as { size?: number }).size;
                if (sizeInBytes != null && sizeInBytes > MAX_CLIPPING_SIZE_BYTES) {
                    showToast(`Image must be under 5MB. Current size: ${formatFileSize(sizeInBytes)}.`, 'error');
                    return;
                }
                setCircularImages((prev) => {
                    const next = [...prev, { uri, name: `camera_circular_${Date.now()}.jpg`, mimeType: 'image/jpeg', sizeInBytes: sizeInBytes ?? 0, isImage: true }];
                    return next.slice(0, CIRCULAR_IMAGE_LIMIT);
                });
            } catch {
                setCircularImages((prev) => {
                    const next = [...prev, { uri, name: `camera_circular_${Date.now()}.jpg`, mimeType: 'image/jpeg', isImage: true }];
                    return next.slice(0, CIRCULAR_IMAGE_LIMIT);
                });
            }
        }
    };

    const handleClipDocumentPicker = async () => {
        setShowClipPicker(false);
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            showToast('Please grant media library permissions to select images.', 'error');
            return;
        }
        const result = await DocumentPicker.getDocumentAsync({
            type: [
                'image/*', // All images
                'application/pdf', // PDF
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
                'application/vnd.ms-excel', // .xls (optional)
            ],
            copyToCacheDirectory: true,
        });
        if (!result.canceled && result.assets?.[0]) {
            const asset = result.assets[0];
            const uri = asset.uri;
            const mimeType = (asset as { mimeType?: string }).mimeType;
            const assetName = (asset as { name?: string }).name;
            const inferredName = assetName || `circular_${Date.now()}`;
            const isImage = (mimeType?.startsWith('image/') ?? false) || /\.(png|jpe?g|gif|webp|bmp|heic|heif)$/i.test(inferredName);
            let sizeInBytes: number | undefined = (asset as { size?: number }).size;
            if (sizeInBytes == null) {
                try {
                    const info = await FileSystem.getInfoAsync(uri, { size: true } as FileSystem.InfoOptions);
                    sizeInBytes = (info as { size?: number }).size;
                } catch {
                    sizeInBytes = undefined;
                }
            }
            if (sizeInBytes != null && sizeInBytes > MAX_CLIPPING_SIZE_BYTES) {
                showToast(`File must be under 5MB. Current size: ${formatFileSize(sizeInBytes)}.`, 'error');
                return;
            }
            setCircularImages((prev) => {
                const next = [...prev, { uri, name: inferredName, mimeType, sizeInBytes: sizeInBytes ?? 0, isImage }];
                return next.slice(0, CIRCULAR_IMAGE_LIMIT);
            });
        }
    };

    const removeCircularImage = (index: number) => {
        setCircularImages((prev) => prev.filter((_, i) => i !== index));
    };

    const saveDepartmentTenderLocally = (payload: PendingDepartmentTenderPayload) => {
        const now = Date.now();
        const tenderDepartmentId = `TD_${now}_${Math.floor(Math.random() * 100000)}`;
        const tenderDepartmentDocumentId = `TDD_${now}_${Math.floor(Math.random() * 100000)}`;

        insertTenderByKey('insert_tender_department', [
            tenderDepartmentId,
            payload.enquirydate,
            payload.entrydt,
            payload.tendertitle,
            payload.cnoticenum,
            payload.noticeno,
            payload.loc,
            payload.tenderdate,
            payload.tendervalue,
            payload.emd,
            payload.howreceive,
            payload.receivedate,
            payload.tenderinfo,
            payload.reffrom,
            payload.refdetail,
            payload.tencategory,
            payload.sector,
            payload.deptperson,
            payload.created_on,
            payload.created_by,
            payload.contactno,
            payload.latitude ?? 0,
            payload.longitude ?? 0,
        ]);

        insertTenderByKey('insert_tender_department_document', [
            tenderDepartmentDocumentId,
            tenderDepartmentId,
            payload.docupload,
            payload.docuploadfilename,
            payload.docupload2,
            payload.docupload2filename,
            payload.docupload3,
            payload.docupload3filename,
        ]);
    };

    const saveDepartmentTenderFromBody = (body: {
        enquirydate: string;
        entrydt: string;
        tendertitle: string;
        cnoticenum: string;
        noticeno: string;
        loc: string;
        tenderdate: string;
        tendervalue: string;
        emd: string;
        howreceive: string;
        receivedate: string;
        tenderinfo: string;
        reffrom: number;
        refdetail: number | null;
        tencategory: number | null;
        sector: number | null;
        deptperson: string;
        created_on: string;
        created_by?: string;
        contactno: string;
        latitude: number | null;
        longitude: number | null;
        docupload: string;
        docuploadfilename: string;
        docupload2: string;
        docupload2filename: string;
        docupload3: string;
        docupload3filename: string;
    }) => {
        saveDepartmentTenderLocally({
            enquirydate: body.enquirydate,
            entrydt: body.entrydt,
            tendertitle: body.tendertitle,
            cnoticenum: body.cnoticenum,
            noticeno: body.noticeno,
            loc: body.loc,
            tenderdate: body.tenderdate,
            tendervalue: body.tendervalue,
            emd: body.emd,
            howreceive: body.howreceive,
            receivedate: body.receivedate,
            tenderinfo: body.tenderinfo,
            reffrom: body.reffrom,
            refdetail: body.refdetail,
            tencategory: body.tencategory,
            sector: body.sector,
            deptperson: body.deptperson,
            created_on: body.created_on,
            created_by: body.created_by || '',
            contactno: body.contactno,
            latitude: body.latitude,
            longitude: body.longitude,
            docupload: body.docupload,
            docuploadfilename: body.docuploadfilename,
            docupload2: body.docupload2,
            docupload2filename: body.docupload2filename,
            docupload3: body.docupload3,
            docupload3filename: body.docupload3filename,
        });
    };

    const showOfflineSaveSuccess = async (loadingStartTime: number) => {
        const elapsed = Date.now() - loadingStartTime;
        const minLoadingMs = 1000;
        if (elapsed < minLoadingMs) {
            await new Promise((r) => setTimeout(r, minLoadingMs - elapsed));
        }
        setResultModalType('success');
        setResultModalTitle('Saved Offline');
        setResultModalMessage('Department tender saved locally. It will sync automatically when internet is available.');
        setResultModalErrorDetails('');
    };

    const handleSubmit = async () => {
        if (submitLockRef.current) {
            return;
        }

        submitLockRef.current = true;
        setIsSubmitting(true);

        let loadingStartTime = 0;
        // Location is intentionally optional for this module; latitude/longitude are not captured.
        // let lat: number | null = currentLatitude;
        // let lon: number | null = currentLongitude;
        let lat: number | null = null;
        let lon: number | null = null;

        try {
            const networkState = await NetInfo.fetch();
            const isOnline = !!networkState.isConnected;

            if (!formData.sourceType?.trim()) {
                showToast('Please select Source Type', 'error');
                return;
            }
            if (!formData.department?.trim()) {
                showToast('Please select Department Name', 'error');
                return;
            }
            if (!formData.circularDate?.trim()) {
                showToast('Please select Circular Date', 'error');
                return;
            }
            if (circularImages.length === 0) {
                showToast('Please upload circular document (camera or document picker).', 'error');
                return;
            }
            if (!formData.tenderTitle?.trim()) {
                showToast('Please enter Tender Title', 'error');
                return;
            }
            if (!formData.tenderNo?.trim()) {
                showToast('Please enter Circular / Notice Number', 'error');
                return;
            }
            if (isOnline && !formData.tenderLocation?.trim()) {
                showToast('Please enter Project Location', 'error');
                return;
            }
            if (!formData.category?.trim()) {
                showToast('Please select Category', 'error');
                return;
            }
            // if (!formData.estimatedValue?.trim()) {
            //     showToast('Please enter Estimated Value', 'error');
            //     return;
            // }
            if (!formData.submissionDeadline?.trim()) {
                showToast('Please select Submission Deadline', 'error');
                return;
            }
            // if (!formData.additionalNotes?.trim()) {
            //     showToast('Please enter Additional Notes', 'error');
            //     return;
            // }
            if (formData.contactNumber.length > 0 && formData.contactNumber.length < 10) {
                showToast('Contact number must be 10 digits', 'error');
                return;
            }

            /*
            if (isOnline) {
                const isLocationEnabled = await Location.hasServicesEnabledAsync();
                if (!isLocationEnabled) {
                    showToast('Location is turned off. Please enable GPS/location in device settings and try again.', 'error');
                    return;
                }

                const { status } = await Location.getForegroundPermissionsAsync();
                let hasPermission = status === 'granted';
                if (!hasPermission) {
                    const { status: requestStatus } = await Location.requestForegroundPermissionsAsync();
                    hasPermission = requestStatus === 'granted';
                    if (!hasPermission) {
                        showToast('Location permission is required. Please allow location access in app settings to save this tender.', 'error');
                        return;
                    }
                }

                if (lat === null || lon === null) {
                    try {
                        const location = await Location.getCurrentPositionAsync({
                            accuracy: Location.Accuracy.Balanced,
                        });
                        lat = location.coords.latitude;
                        lon = location.coords.longitude;
                        setCurrentLatitude(lat);
                        setCurrentLongitude(lon);
                    } catch (locationError) {
                        const msg = locationError instanceof Error ? locationError.message : String(locationError);
                        if (msg.includes('unsatisfied device settings') || msg.includes('disabled')) {
                            showToast('Location is disabled. Please turn on location in device settings and try again.', 'error');
                        } else {
                            showToast('Could not get your location. Please enable location and try again.', 'error');
                        }
                        return;
                    }
                }

                if (lat === null || lon === null) {
                    showToast('Location is required to save this tender. Please enable location services in your device settings and try again.', 'error');
                    return;
                }
            }
            */

            loadingStartTime = Date.now();
            setResultModalVisible(true);
            setResultModalType('loading');
            setResultModalTitle('Saving...');
            setResultModalMessage('Please, wait a moment Department tender is saving');

        let docupload = '';
        let docuploadfilename = '';
        let docupload2 = '';
        let docupload2filename = '';
        let docupload3 = '';
        let docupload3filename = '';
        let documentUploadError: string | null = null;
        const MAX_WIDTH = 1200;
        const COMPRESS_QUALITY = 0.7;

        if (isOnline) {
            for (let i = 0; i < circularImages.length && i < CIRCULAR_IMAGE_LIMIT; i++) {
                const image = circularImages[i];
                try {
                    let fileUri = image.uri;

                    const isImage =
                        image.isImage ??
                        image.mimeType?.startsWith('image/') ??
                        /\.(jpg|jpeg|png|webp|heic|heif|gif|bmp)$/i.test(image.name || image.uri);

                    let uploadFileName = '';

                    if (isImage) {
                        const compressed = await ImageManipulator.manipulateAsync(
                            image.uri,
                            [{ resize: { width: MAX_WIDTH } }],
                            {
                                compress: COMPRESS_QUALITY,
                                format: ImageManipulator.SaveFormat.JPEG,
                            }
                        );

                        fileUri = compressed.uri;
                        uploadFileName = `department_${i + 1}.jpg`;
                    } else {
                        const originalName = image.name || image.uri.split('/').pop();
                        uploadFileName = originalName || `file_${i + 1}`;
                    }

                    const uploadResult = await docuploadAPI(
                        fileUri,
                        uploadFileName,
                        user?.mailid || '',
                        'tender_enquiry'
                    );

                    if (uploadResult?.fileId && uploadResult?.fileName) {
                        if (i === 0) {
                            docupload = uploadResult.fileId;
                            docuploadfilename = uploadResult.fileName;
                        } else if (i === 1) {
                            docupload2 = uploadResult.fileId;
                            docupload2filename = uploadResult.fileName;
                        } else if (i === 2) {
                            docupload3 = uploadResult.fileId;
                            docupload3filename = uploadResult.fileName;
                        }
                    } else {
                        documentUploadError =
                            (uploadResult as { message?: string })?.message ||
                            'Failed to add tender. Please try again.';
                        break;
                    }
                } catch (error) {
                    console.error(`Error uploading circular ${i + 1}:`, error);
                    documentUploadError = error instanceof Error ? error.message : 'Failed to add tender. Please try again.';
                    break;
                }
            }

            if (documentUploadError) {
                const elapsed = Date.now() - loadingStartTime;
                const minLoadingMs = 3000;
                if (elapsed < minLoadingMs) {
                    await new Promise((r) => setTimeout(r, minLoadingMs - elapsed));
                }
                setResultModalType('error');
                setResultModalTitle('Failed');
                setResultModalMessage('Document upload failed. Tap "Show details" below for the error.');
                setResultModalErrorDetails(documentUploadError);
                setIsSubmitting(false);
                return;
            }
        } else {
            docupload = circularImages[0]?.uri || '';
            docuploadfilename = circularImages[0]?.name || `department_1_${Date.now()}`;
            docupload2 = circularImages[1]?.uri || '';
            docupload2filename = circularImages[1]?.name || `department_2_${Date.now()}`;
            docupload3 = circularImages[2]?.uri || '';
            docupload3filename = circularImages[2]?.name || `department_3_${Date.now()}`;
        }

        const body = {
            enquirydate: formData.circularDate,
            entrydt: docdate,
            tendertitle: formData.tenderTitle?.trim() || '',
            cnoticenum: formData.tenderNo,
            noticeno: formData.referenceNo,
            loc: formData.tenderLocation?.trim() || '',
            tenderdate: formData.submissionDeadline,
            tendervalue: croreStringToFullInteger(formData.estimatedValue),
            emd: croreStringToFullInteger(formData.earnestMoney),
            howreceive: formData.howReceived,
            receivedate: formData.receivedDate,
            tenderinfo: formData.additionalNotes,
            reffrom: 1726025601174,
            refdetail: selectedSourceTypeId,
            tencategory: selectedCategoryId,
            sector: selectedDepartmentId,
            deptperson: formData.contactPerson,
            created_on,
            created_by: user?.mailid,
            contactno: formData.contactNumber,
            // docupload: isDevelopment ? docupload : '',
            // docuploadfilename: isDevelopment ? docuploadfilename : '',
            // docupload2: isDevelopment ? docupload2 : '',
            // docupload2filename: isDevelopment ? docupload2filename : '',
            // docupload3: isDevelopment ? docupload3 : '',
            // docupload3filename: isDevelopment ? docupload3filename : '', 
            docupload: docupload,
            docuploadfilename: docuploadfilename,
            docupload2: docupload2,
            docupload2filename: docupload2filename,
            docupload3: docupload3,
            docupload3filename: docupload3filename,
            latitude: lat,
            longitude: lon,
        };

        if (!isOnline) {
            try {
                saveDepartmentTenderFromBody(body);
                await showOfflineSaveSuccess(loadingStartTime);
            } catch (offlineErr) {
                setResultModalType('error');
                setResultModalTitle('Failed');
                setResultModalMessage('Department tender could not be saved locally.');
                setResultModalErrorDetails(offlineErr instanceof Error ? offlineErr.message : 'Failed to add tender. Please try again.');
            }
            return;
        }

        try {
            const response = await tenderNoticeAPI(body);

            const elapsed = Date.now() - loadingStartTime;
            const minLoadingMs = 1000;
            if (elapsed < minLoadingMs) {
                await new Promise((r) => setTimeout(r, minLoadingMs - elapsed));
            }

            if (response && (response as { success?: boolean }).success !== false) {
                setResultModalType('success');
                setResultModalTitle('Successful');
                setResultModalMessage('Department tender notice created successfully.');
                setResultModalErrorDetails('');
            } else {
                saveDepartmentTenderFromBody(body);
                await showOfflineSaveSuccess(loadingStartTime);
            }
        } catch (err) {
            console.error('Submit error:', err);
            if (loadingStartTime > 0) {
                const elapsed = Date.now() - loadingStartTime;
                const minLoadingMs = 3000;
                if (elapsed < minLoadingMs) {
                    await new Promise((r) => setTimeout(r, minLoadingMs - elapsed));
                }
            }
            try {
                saveDepartmentTenderFromBody(body);
                await showOfflineSaveSuccess(loadingStartTime);
            } catch (offlineErr) {
                setResultModalType('error');
                setResultModalTitle('Failed');
                setResultModalMessage('Department Tender Notice Creation Failed.');
                setResultModalErrorDetails(offlineErr instanceof Error ? offlineErr.message : (err instanceof Error ? err.message : 'Failed to add tender. Please try again.'));
            }
        }
        } finally {
            submitLockRef.current = false;
            setIsSubmitting(false);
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

    return (
        <View style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerTitle}>
                    <Text style={styles.titleText}>Add from Department</Text>
                    <Text style={styles.subtitleText}>Department circular or notice</Text>
                </View>
            </View>

            <KeyboardAwareScrollView bottomOffset={60} style={styles.container} contentContainerStyle={[styles.content]} showsVerticalScrollIndicator={true}>   
                {/* Department Info */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <Building2Icon width={18} height={18} color={Colors.success} />
                        <Text style={styles.cardTitle}>Department Information</Text>
                    </View>
                    <Field label="Source Type" required>
                        <TouchableOpacity style={styles.selectTrigger} onPress={openSourceTypeDropdown}>
                            <Text style={[styles.selectTriggerLabel, !formData.sourceType && { color: Colors.gray400 }]} numberOfLines={1}>
                                {formData.sourceType || 'Select source type'}
                            </Text>
                            <View style={styles.selectTriggerArrow}>
                                <ChevronDownIcon width={18} height={18} color={Colors.gray500} />
                            </View>
                        </TouchableOpacity>
                    </Field>
                    <Field label="Department Name" required>
                        <TouchableOpacity style={styles.selectTrigger} onPress={openDepartmentDropdown}>
                            <Text style={[styles.selectTriggerLabel, !formData.department && { color: Colors.gray400 }]} numberOfLines={1}>
                                {formData.department || 'e.g., Public Works Department'}
                            </Text>
                            <View style={styles.selectTriggerArrow}>
                                <ChevronDownIcon width={18} height={18} color={Colors.gray500} />
                            </View>
                        </TouchableOpacity>
                    </Field>
                    <Field label="Circular / Notice Number" required>
                        <TextInput
                            style={styles.input}
                            value={formData.tenderNo}
                            onChangeText={(v) => setFormData({ ...formData, tenderNo: v })}
                            placeholder="e.g., PWD/CIR/2026/125"
                            placeholderTextColor={Colors.gray400}
                        />
                    </Field>
                    <Field label="Circular Date" required>
                        <TouchableOpacity
                            style={styles.inputRow}
                            onPress={() => setShowCircularDatePicker(true)}
                        >
                            <CalendarIcon width={16} height={16} color={Colors.gray400} />
                            <Text style={[styles.flexInput, !formData.circularDate && { color: Colors.gray400 }]}>
                                {formData.circularDate ? formatDate(formData.circularDate, { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'dd/mm/yyyy'}
                            </Text>
                        </TouchableOpacity>
                    </Field>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                            <Field label="How Received">
                                <TouchableOpacity style={styles.selectTrigger} onPress={() => setShowHowReceivedDropdown(true)}>
                                    <Text style={[styles.selectTriggerLabel, !formData.howReceived && { color: Colors.gray400 }]} numberOfLines={1}>
                                        {howReceivedOptions.find((o) => o.label === formData.howReceived)?.label || 'Select'}
                                    </Text>
                                    <View style={styles.selectTriggerArrow}>
                                        <ChevronDownIcon width={18} height={18} color={Colors.gray500} />
                                    </View>
                                </TouchableOpacity>
                            </Field>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Field label="Received Date">
                                <TouchableOpacity
                                    style={styles.inputRow}
                                    onPress={() => setShowReceivedDatePicker(true)}
                                >
                                    <CalendarIcon width={16} height={16} color={Colors.gray400} />
                                    <Text style={[styles.flexInput, !formData.receivedDate && { color: Colors.gray400 }]}>
                                        {formData.receivedDate ? formatDate(formData.receivedDate, { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'dd/mm/yyyy'}
                                    </Text>
                                </TouchableOpacity>
                            </Field>
                        </View>
                    </View>
                    {/* Upload Circular Copy - same as Newspaper document upload */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Upload Circular Copy <Text style={{ color: Colors.error }}>*</Text></Text>
                        <Text style={[styles.hint, { marginBottom: 8 }]}>Max {CIRCULAR_IMAGE_LIMIT} images, 5MB each. Use camera or select from gallery.</Text>
                        <TouchableOpacity
                            style={[styles.uploadBox, circularImages.length > 0 && styles.uploadBoxWithPreview]}
                            onPress={openClipPicker}
                            activeOpacity={0.85}
                        >
                            {circularImages.length === 0 ? (
                                <>
                                    <CameraIcon width={28} height={28} color={Colors.gray400} />
                                    <Text style={{ color: Colors.gray700, fontWeight: '600', fontSize: 13, marginTop: 6 }}>Upload circular document</Text>
                                    <Text style={{ color: Colors.gray500, fontSize: 11, marginTop: 2 }}>Tap to add up to {CIRCULAR_IMAGE_LIMIT} images</Text>
                                </>
                            ) : (
                                <View style={styles.clippingPreviewRow}>
                                    {circularImages.map((img, index) => (
                                        <View key={index} style={styles.clippingThumbWrapper}>
                                            {(img.isImage ?? img.mimeType?.startsWith('image/') ?? /\.(jpg|jpeg|png|webp|heic|heif|gif|bmp)$/i.test(img.name || img.uri)) ? (
                                                <Image source={{ uri: img.uri }} style={styles.clippingThumb} />
                                            ) : (
                                                <View style={styles.clippingDocPreview}>
                                                    <Text style={styles.clippingExtText}>
                                                        {((img.name || img.uri).split('.').pop() || 'FILE').toUpperCase().slice(0, 5)}
                                                    </Text>
                                                </View>
                                            )}
                                            {img.sizeInBytes != null && img.sizeInBytes > 0 && (
                                                <Text style={styles.clippingFileSize} numberOfLines={1}>
                                                    {formatFileSize(img.sizeInBytes)}
                                                </Text>
                                            )}
                                            <TouchableOpacity style={styles.clippingRemove} onPress={() => removeCircularImage(index)}>
                                                <XIcon width={14} height={14} color={Colors.white} />
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                    {circularImages.length < CIRCULAR_IMAGE_LIMIT && (
                                        <Text style={styles.uploadBoxMoreText}>Tap to add more ({circularImages.length}/{CIRCULAR_IMAGE_LIMIT})</Text>
                                    )}
                                </View>
                            )}
                        </TouchableOpacity>
                    </View>

                    <Modal visible={showClipPicker} transparent animationType="fade" onRequestClose={() => setShowClipPicker(false)}>
                        <TouchableOpacity style={styles.documentPickerOverlay} activeOpacity={1} onPress={() => setShowClipPicker(false)}>
                            <View style={styles.documentPickerContent} onStartShouldSetResponder={() => true}>
                                <View style={styles.documentPickerHeader}>
                                    <Text style={styles.documentPickerTitle}>Select Circular Copy</Text>
                                    <TouchableOpacity onPress={() => setShowClipPicker(false)} style={styles.documentPickerCloseButton}>
                                        <XIcon width={24} height={24} color="#6B7280" />
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.documentPickerSubtitle}>Choose how you want to add your document (max {CIRCULAR_IMAGE_LIMIT} images)</Text>
                                <View style={styles.documentPickerButtons}>
                                    <TouchableOpacity style={[styles.documentPickerButton, styles.cameraButton]} onPress={handleClipCamera}>
                                        <View style={styles.documentPickerButtonIcon}>
                                            <CameraIcon width={24} height={24} color="#FFFFFF" />
                                        </View>
                                        <View style={styles.documentPickerButtonTextContainer}>
                                            <Text style={styles.documentPickerButtonText}>Take Photo</Text>
                                            <Text style={styles.documentPickerButtonSubtext}>Capture with camera</Text>
                                        </View>
                                    </TouchableOpacity>
                                    <TouchableOpacity style={[styles.documentPickerButton, styles.fileButton]} onPress={handleClipDocumentPicker}>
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
                </View>

                {/* Tender Details - same UI as Newspaper */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <FileTextIcon width={18} height={18} color={Colors.success} />
                        <Text style={styles.cardTitle}>Tender Details</Text>
                    </View>
                    <Field label="Tender Title" required>
                        <TextInput style={styles.input} value={formData.tenderTitle} onChangeText={(v) => setFormData({ ...formData, tenderTitle: v })} placeholder="Enter tender title from circular" placeholderTextColor={Colors.gray400} />
                    </Field>
                    <Field label="Reference / Tender No" required>
                        <TextInput
                            style={styles.input}
                            value={formData.referenceNo}
                            onChangeText={(v) => setFormData({ ...formData, referenceNo: v })}
                            placeholder="e.g., TN/PWD/2026/001"
                            placeholderTextColor={Colors.gray400}
                        />
                    </Field>
                    <Field label="Project Location" required={isNetworkConnected}>
                        <TextInput style={styles.input} value={formData.tenderLocation} onChangeText={(v) => setFormData({ ...formData, tenderLocation: v })} placeholder="e.g., Chennai" placeholderTextColor={Colors.gray400} />
                    </Field>
                    <Field label="Category" required>
                        <TouchableOpacity style={styles.selectTrigger} onPress={openCategoryDropdown}>
                            <Text style={[styles.selectTriggerLabel, !formData.category && { color: Colors.gray400 }]} numberOfLines={1}>
                                {formData.category || 'Select category'}
                            </Text>
                            <View style={styles.selectTriggerArrow}>
                                <ChevronDownIcon width={18} height={18} color={Colors.gray500} />
                            </View>
                        </TouchableOpacity>
                    </Field>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                            <Field label="Value Put Tender">
                                <View style={styles.inputSuffixWrapper}>
                                    <TextInput
                                        style={[styles.input, styles.inputWithSuffixPaddingRight]}
                                        value={formData.estimatedValue}
                                        onChangeText={handleEstimatedValueChange}
                                        placeholder="e.g., 85.5 Cr"
                                        placeholderTextColor={Colors.gray400}
                                        keyboardType="decimal-pad"
                                    />
                                    {formData.estimatedValue ? (
                                        <Text style={styles.suffixText}>Cr</Text>
                                    ) : (
                                        <Text style={[styles.suffixText, { opacity: 0 }]}>Cr</Text>
                                    )}
                                </View>
                            </Field>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Field label="Earnest Money">
                                <View style={styles.inputSuffixWrapper}>
                                    <TextInput
                                        style={[styles.input, styles.inputWithSuffixPaddingRight]}
                                        value={formData.earnestMoney}
                                        onChangeText={handleEarnestMoneyChange}
                                        placeholder="e.g., 1.71 Cr"
                                        placeholderTextColor={Colors.gray400}
                                        keyboardType="decimal-pad"
                                    />
                                    {formData.earnestMoney ? (
                                        <Text style={styles.suffixText}>Cr</Text>
                                    ) : (
                                        <Text style={[styles.suffixText, { opacity: 0 }]}>Cr</Text>
                                    )}
                                </View>
                            </Field>
                        </View>
                    </View>
                    <Field label="Submission Deadline" required>
                        <TouchableOpacity
                            style={styles.inputRow}
                            onPress={() => setShowSubmissionDatePicker(true)}
                        >
                            <CalendarIcon width={16} height={16} color={Colors.gray400} />
                            <Text style={[styles.flexInput, !formData.submissionDeadline && { color: Colors.gray400 }]}>
                                {formData.submissionDeadline ? formatDate(formData.submissionDeadline, { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'dd/mm/yyyy'}
                            </Text>
                        </TouchableOpacity>
                    </Field>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                            <Field label="Contact Person">
                                <TextInput style={styles.input} value={formData.contactPerson} onChangeText={(v) => setFormData({ ...formData, contactPerson: v })} placeholder="Name" placeholderTextColor={Colors.gray400} />
                            </Field>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Field label="Contact Number">
                                <TextInput style={styles.input} value={formData.contactNumber} onChangeText={handleContactNumberChange} placeholder="Phone" placeholderTextColor={Colors.gray400} keyboardType="phone-pad" maxLength={10} />
                            </Field>
                        </View>
                    </View>
                    <Field label="Additional Notes">
                        <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]} value={formData.additionalNotes} onChangeText={(v) => setFormData({ ...formData, additionalNotes: v.slice(0, 250) })} placeholder="Any special instructions or notes from circular..." placeholderTextColor={Colors.gray400} multiline maxLength={250} />
                        <Text style={styles.charCount}>{formData.additionalNotes.length}/250</Text>
                    </Field>
                </View>
            </KeyboardAwareScrollView>

            <View style={styles.actionsRow}>
                <TouchableOpacity style={styles.cancelBtn} onPress={() => router.back()} activeOpacity={0.85}>
                    <XIcon width={20} height={20} color={Colors.gray600} />
                    <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.submitBtn, isSubmitting && styles.submitBtnDisabled]}
                    onPress={handleSubmit}
                    activeOpacity={0.85}
                    disabled={isSubmitting}
                >
                    <UploadIcon width={20} height={20} color={Colors.white} />
                    <Text style={styles.submitText}>{isSubmitting ? 'Submitting...' : 'Add Tender Source'}</Text>
                </TouchableOpacity>
            </View>

            <DatePickerModal
                visible={showCircularDatePicker}
                onClose={() => setShowCircularDatePicker(false)}
                onSelect={(dateYyyyMmDd) => {
                    setFormData((prev) => ({ ...prev, circularDate: fromPickerFormat(dateYyyyMmDd) }));
                    setShowCircularDatePicker(false);
                }}
                selectedDate={toPickerFormat(formData.circularDate)}
                title="Circular Date"
                maximumDate={new Date()}
            />
            <DatePickerModal
                visible={showReceivedDatePicker}
                onClose={() => setShowReceivedDatePicker(false)}
                onSelect={(dateYyyyMmDd) => {
                    setFormData((prev) => ({ ...prev, receivedDate: fromPickerFormat(dateYyyyMmDd) }));
                    setShowReceivedDatePicker(false);
                }}
                selectedDate={toPickerFormat(formData.receivedDate)}
                title="Received Date"
                maximumDate={new Date()}
            />
            <DatePickerModal
                visible={showSubmissionDatePicker}
                onClose={() => setShowSubmissionDatePicker(false)}
                onSelect={(dateYyyyMmDd) => {
                    setFormData((prev) => ({ ...prev, submissionDeadline: fromPickerFormat(dateYyyyMmDd) }));
                    setShowSubmissionDatePicker(false);
                }}
                selectedDate={toPickerFormat(formData.submissionDeadline)}
                title="Submission Deadline"
                minimumDate={new Date()}
            />
            <DropdownModal
                visible={showHowReceivedDropdown}
                onClose={() => setShowHowReceivedDropdown(false)}
                // Save the human-readable label (e.g. "Notice Board") instead of the internal key
                // (e.g. "notice-board").
                items={howReceivedOptions.map((o) => ({ id: o.value, label: o.label, value: o.label }))}
                selectedValue={formData.howReceived}
                onSelect={(item) => {
                    if (item && typeof item !== 'string') {
                        setFormData((prev) => ({ ...prev, howReceived: (item as any).value ?? (item as any).label ?? '' }));
                    } else if (typeof item === 'string') {
                        setFormData((prev) => ({ ...prev, howReceived: item }));
                    } else {
                        setFormData((prev) => ({ ...prev, howReceived: '' }));
                    }
                    setShowHowReceivedDropdown(false);
                }}
                title="How received"
                allowUnselect={false}
            />

            <DropdownModal
                visible={showSourceTypeDropdown}
                onClose={() => setShowSourceTypeDropdown(false)}
                items={sourceTypeOptions.map((r) => ({ id: String(r.id), label: r.reference, value: r.reference }))}
                selectedValue={formData.sourceType}
                onSelect={(item) => {
                    if (item && typeof item !== 'string') {
                        setFormData((prev) => ({ ...prev, sourceType: item.value ?? item.label }));
                        setSelectedSourceTypeId(item.id != null ? Number(item.id) : null);
                    } else if (typeof item === 'string') {
                        setFormData((prev) => ({ ...prev, sourceType: item }));
                        setSelectedSourceTypeId(null);
                    } else {
                        setFormData((prev) => ({ ...prev, sourceType: '' }));
                        setSelectedSourceTypeId(null);
                    }
                    setShowSourceTypeDropdown(false);
                }}
                title="Select Source Type"
            />
            <DropdownModal
                visible={showCategoryDropdown}
                onClose={() => setShowCategoryDropdown(false)}
                items={categoryOptions.map((c) => ({ id: String(c.id), label: c.category, value: c.category }))}
                selectedValue={formData.category}
                onSelect={(item) => {
                    if (item && typeof item !== 'string') {
                        setFormData((prev) => ({ ...prev, category: item.value ?? item.label }));
                        setSelectedCategoryId(item.id != null ? Number(item.id) : null);
                    } else if (typeof item === 'string') {
                        setFormData((prev) => ({ ...prev, category: item }));
                        setSelectedCategoryId(null);
                    } else {
                        setFormData((prev) => ({ ...prev, category: '' }));
                        setSelectedCategoryId(null);
                    }
                    setShowCategoryDropdown(false);
                }}
                title="Select Category"
            />
            <DropdownModal
                visible={showDepartmentDropdown}
                onClose={() => setShowDepartmentDropdown(false)}
                items={departmentOptions.map((d) => ({ id: String(d.id), label: d.department, value: d.department }))}
                selectedValue={formData.department}
                onSelect={(item) => {
                    if (item && typeof item !== 'string') {
                        setFormData((prev) => ({ ...prev, department: item.value ?? item.label }));
                        setSelectedDepartmentId(item.id != null ? Number(item.id) : null);
                    } else if (typeof item === 'string') {
                        setFormData((prev) => ({ ...prev, department: item }));
                        setSelectedDepartmentId(null);
                    } else {
                        setFormData((prev) => ({ ...prev, department: '' }));
                        setSelectedDepartmentId(null);
                    }
                    setShowDepartmentDropdown(false);
                }}
                title="Select Department"
            />
            <ToastContainer toasts={toasts} onRemove={removeToast} />
            <GRNResultModal
                visible={resultModalVisible}
                type={resultModalType}
                title={resultModalTitle}
                message={resultModalMessage}
                errorDetails={resultModalErrorDetails || undefined}
                onOk={() => {
                    setResultModalVisible(false);
                    if (resultModalType === 'success') {
                        setFormData({
                            sourceType: '', department: '', circularDate: '', tenderTitle: '', tenderNo: '', referenceNo: '', tenderLocation: '', category: '',
                            earnestMoney: '',
                            estimatedValue: '',
                            howReceived: '',
                            receivedDate: '',
                            submissionDeadline: '',
                            contactPerson: '', contactNumber: '', additionalNotes: ''
                        });
                        setCircularImages([]);
                        setSelectedSourceTypeId(null);
                        setSelectedCategoryId(null);
                        setSelectedDepartmentId(null);
                    }
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 18, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8,flexGrow: 1 },
    card: { backgroundColor: Colors.white, borderRadius: 14, padding: 8, borderWidth: 1, borderColor: Colors.gray200, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800 },
    field: { marginBottom: 12 },
    label: { fontSize: 13, fontWeight: '600', color: Colors.gray700, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, color: Colors.gray800, backgroundColor: Colors.white },
    charCount: { fontSize: 11, color: Colors.gray500, marginTop: 4, textAlign: 'right' },
    selectTrigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, backgroundColor: Colors.white },
    selectTriggerLabel: { flex: 1, fontSize: 14, color: Colors.gray800 },
    selectTriggerArrow: { marginLeft: 8 },
    inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, backgroundColor: Colors.white },
    flexInput: { flex: 1, fontSize: 14, color: Colors.gray800 },
    hint: { fontSize: 12, color: Colors.gray500 },
    uploadBoxWithPreview: { paddingVertical: 12, paddingHorizontal: 12 },
    clippingPreviewRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'center' },
    clippingThumbWrapper: { position: 'relative', width: 72, alignItems: 'center' },
    clippingThumb: { width: 72, height: 72, borderRadius: 8 },
    clippingDocPreview: { width: 72, height: 72, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.gray100, borderWidth: 1, borderColor: Colors.gray300 },
    clippingExtText: { fontSize: 12, fontWeight: '700', color: Colors.gray700 },
    clippingFileSize: { fontSize: 10, color: Colors.gray500, marginTop: 4, maxWidth: 72 },
    clippingRemove: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: Colors.error, alignItems: 'center', justifyContent: 'center' },
    uploadBoxMoreText: { fontSize: 12, color: Colors.gray500, marginLeft: 4 },
    uploadBox: { borderWidth: 2, borderColor: Colors.gray300, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 28, alignItems: 'center', backgroundColor: Colors.gray50 },
    documentPickerOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center', padding: 16 },
    documentPickerContent: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, width: '100%', maxWidth: 400 },
    documentPickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 12 },
    documentPickerTitle: { flex: 1, fontSize: 20, fontWeight: '600', color: '#1F2937' },
    documentPickerCloseButton: { padding: 4, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    documentPickerSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 24 },
    documentPickerButtons: { gap: 12 },
    documentPickerButton: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 12, gap: 16 },
    cameraButton: { backgroundColor: '#004080' },
    fileButton: { backgroundColor: '#004080' },
    documentPickerButtonIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center' },
    documentPickerButtonTextContainer: { flex: 1 },
    documentPickerButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF', marginBottom: 4 },
    documentPickerButtonSubtext: { fontSize: 12, color: 'rgba(255, 255, 255, 0.8)' },
    actionsRow: { flexDirection: 'row', gap: 5, padding: 8, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.gray200 },
    cancelBtn: { flex: 1, height: 52, borderRadius: 12, backgroundColor: Colors.gray100, borderWidth: 1, borderColor: Colors.gray300, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    cancelText: { fontSize: 15, fontWeight: '600', color: Colors.gray600 },
    submitBtn: { flex: 1, height: 52, backgroundColor: Colors.primary, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    submitBtnDisabled: { opacity: 0.7 },
    submitText: { fontSize: 15, fontWeight: '700', color: Colors.white },
    inputSuffixWrapper: { position: 'relative', height: 44 },
    inputWithSuffixPaddingRight: { paddingRight: 56 },
    suffixText: { position: 'absolute', right: 14, top: 0, height: 44, lineHeight: 44, fontSize: 14, fontWeight: '600', color: Colors.gray500 },
});
