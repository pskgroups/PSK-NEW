import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView } from 'react-native-safe-area-context';
import AlertCircleIcon from '../../../../components/svg/AlertCircleIcon';
import CalendarIcon from '../../../../components/svg/CalendarIcon';
import ChevronDownIcon from '../../../../components/svg/ChevronDownIcon';
import FileTextIcon from '../../../../components/svg/FileTextIcon';
import UploadIcon from '../../../../components/svg/UploadIcon';
import XIcon, { default as CameraIcon } from '../../../../components/svg/XIcon';
import { Button } from '../../../../components/ui/button';
import { DatePickerModal } from '../../../../components/ui/date-picker-modal';
import { DropdownModal } from '../../../../components/ui/dropdown-modal';
import { ToastContainer, useToast } from '../../../../components/ui/toast';
import { docuploadAPI, hindranceTaskAPI, updateHindranceTaskAPI } from '../../../../services/api/postAPI';
import { insertByKey, selectByKey } from '../../../../services/sqlitedb/db';
import { Bill, DelayCategory } from '../../../../types';
import { ensureLocationEnabled } from '../../../../utils/location';


interface DelayReasonsDialogProps {
  open: boolean;
  onClose: () => void;
  billId: string;
  billName: string;
}

export default function DelayReasonsDialog({ open, onClose, billId, billName: _billName }: DelayReasonsDialogProps) {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();

  // Get user data from context
  const { user } = useUserContext();

  // Get current date in DD/MM/YYYY format
  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const [category, setCategory] = useState<DelayCategory | ''>('');
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [responsibleDept, setResponsibleDept] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [jobDetails, setJobDetails] = useState('');
  const [owner, setOwner] = useState('');
  const [expectedDate, setExpectedDate] = useState(getCurrentDate());
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showReasonDropdown, setShowReasonDropdown] = useState(false);
  const [showOwnerDropdown, setShowOwnerDropdown] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});


  const [showDocumentPicker, setShowDocumentPicker] = useState<string | null>(null);
  const [documents, setDocuments] = useState<{ id: string; name: string; uri?: string; fileId?: string; fileName?: string }[]>([
    { id: '1', name: '' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reasonDisplayCount, setReasonDisplayCount] = useState(20);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const { toasts, showToast, removeToast } = useToast();

  // Fetch data from database
  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]);
  const bill = bills.find(b => b.id === billId);


  console.log(bill?.hindrancebasicid);

  // console.log(bill?.hindrancesequence);
  // console.log(bill?.hindrancedetailrow);
  // Fetch delay basic data (categories and reasons) from database
  const delayBasicData = useMemo(() => {
    return selectByKey('select_task_delay_basic', []) || [];
  }, []);
  

  // Get unique categories from database
  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(delayBasicData.map((item: any) => item.delayCat).filter(Boolean))
    );
    return uniqueCategories.map((cat: string) => ({
      id: cat.toLowerCase().replace(/\s+/g, '-'),
      label: cat,
      value: cat.toLowerCase().replace(/\s+/g, '-'),
    }));
  }, [delayBasicData]);

  // Get reasons filtered by selected category
  const formattedReasons = useMemo(() => {
    if (!category) {
      return [];
    }
    const selectedCategoryLabel = categories.find(
      (cat) => cat.value === category || cat.id === category
    )?.label;

    return delayBasicData
      .filter((item: any) => item.delayCat === selectedCategoryLabel)
      .map((item: any) => ({
        id: item.id,
        label: item.taskDelReason || item.id,
        value: item.id,
        taskDelReason: item.taskDelReason,
      }));
  }, [delayBasicData, category, categories]);

  // Fetch user details for Action Owner dropdown
  const userDetails = useMemo(() => {
    return selectByKey('select_user_details', []) || [];
  }, []);
  

  // Format user details for DropdownModal
  const ownerItems = useMemo(() => {
    return userDetails.map((user: any) => {
      // Match the format used in the old code: firstName - mobileNumber
      const displayName = user.mobileNumber
        ? `${user.firstName || ''} - ${user.mobileNumber}`
        : user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.id;
      // Include mobile number in label for searchability (not displayed due to custom renderItem)
      const searchableLabel = user.mobileNumber
        ? `${user.fullName || user.firstName || ''} ${user.mobileNumber}`
        : user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.id;
      return {
        id: user.id,
        label: searchableLabel,
        value: displayName,
        user: user, // Keep user object for custom rendering
      };
    });
  }, [userDetails]);

  // Paginated reasons for dropdown
  const paginatedReasons = useMemo(() => {
    return formattedReasons.slice(0, reasonDisplayCount);
  }, [formattedReasons, reasonDisplayCount]);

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

  const [datePart] = created_on_iso.split(' ');
  const timePart = ist.split(', ')[1] || '';

  const [year, month, day] = datePart.split('-');

  const created_on = `${day}/${month}/${year} ${timePart}`;

  const docdate = `${day}/${month}/${year}`;

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setCategory('');
      setSelectedReason('');
      setCustomReason('');
      setResponsibleDept('');
      setNextAction('');
      setJobDetails('');
      setOwner('');
      setExpectedDate(getCurrentDate());
      setErrors({});
      setReasonDisplayCount(20);
      setDocuments([{ id: '1', name: '' }]);
      setLatitude(null);
      setLongitude(null);
    }
  }, [open]);

  // Get current location when dialog opens
  // useEffect(() => {
  //   const getCurrentLocation = async () => {
  //     if (!open) return;
  //
  //     try {
  //       // Check if location permissions are granted
  //       const { status } = await Location.getForegroundPermissionsAsync();
  //
  //       if (status !== 'granted') {
  //         // Request location permission
  //         const { status: requestStatus } = await Location.requestForegroundPermissionsAsync();
  //         if (requestStatus !== 'granted') {
  //           console.warn('Location permission denied');
  //           return;
  //         }
  //       }
  //
  //       // Get current location
  //       const location = await Location.getCurrentPositionAsync({
  //         accuracy: Location.Accuracy.Balanced,
  //       });
  //
  //       setLatitude(location.coords.latitude);
  //       setLongitude(location.coords.longitude);
  //     } catch (error) {
  //       console.error('Error getting location:', error);
  //       // Location will be fetched when needed in handleSubmit
  //     }
  //   };
  //
  //   getCurrentLocation();
  // }, [open]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!category) {
      newErrors.category = 'Delay Category is required';
    }

    if (category && !selectedReason) {
      newErrors.selectedReason = 'Specific Reason is required';
    }

    // if (selectedReason === 'custom' && !customReason.trim()) {
    //   newErrors.customReason = 'Custom Reason is required';
    // }

    if (!nextAction.trim()) {
      newErrors.nextAction = 'Next Action Required is required';
    }

    if (!jobDetails.trim()) {
      newErrors.jobDetails = 'Job Details is required';
    }

    if (!owner.trim()) {
      newErrors.owner = 'Action Owner is required';
    }

    if (!expectedDate.trim()) {
      newErrors.expectedDate = 'Expected Resolution Date is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };



  const handleCameraSelect = async (docId: string) => {
    setShowDocumentPicker(null);
    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    if (cameraStatus.status !== 'granted') {
      showToast('Please grant camera permissions to take photos.', 'error');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      //   allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      const fileName = `Doc_${docId}_${Date.now()}.jpg`;
      const asset = result.assets[0];

      // Update document with file info (upload will happen on submit)
      setDocuments(docs =>
        docs.map(doc =>
          doc.id === docId ? { ...doc, name: fileName, uri: asset.uri } : doc
        )
      );
    }
  };


  const handleDocumentSelect = (docId: string) => {
    setShowDocumentPicker(docId);
  };

  const handleDocumentRemove = (docId: string) => {
    setDocuments(docs =>
      docs.map(doc =>
        doc.id === docId ? { ...doc, name: '', uri: undefined, fileId: undefined, fileName: undefined } : doc
      )
    );
  };

  const handleGallerySelect = async (docId: string) => {
    setShowDocumentPicker(null);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('Please grant camera roll permissions to select files.', 'error');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      //   allowsEditing: true,
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const fileName = asset.fileName || `Doc_${docId}_${Date.now()}.${asset.type === 'video' ? 'mp4' : 'jpg'}`;

      // Update document with file info (upload will happen on submit)
      setDocuments(docs =>
        docs.map(doc =>
          doc.id === docId ? { ...doc, name: fileName, uri: asset.uri } : doc
        )
      );
    }
  };

  const resetForm = () => {
    setCategory('');
    setSelectedReason('');
    setCustomReason('');
    setResponsibleDept('');
    setNextAction('');
    setJobDetails('');
    setOwner('');
    setExpectedDate(getCurrentDate());
    setErrors({});
    setReasonDisplayCount(20);
    setDocuments([{ id: '1', name: '' }]);
    setLatitude(null);
    setLongitude(null);
  };



  const handleSubmit = async () => {
    if (!validateForm()) return;

    // console.log('Location permission called');
    // const locationEnabled = await ensureLocationEnabled();
    // if (!locationEnabled) {
    //   showToast('Location is required to submit the form.', 'error');
    //   return;
    // }
    setIsSubmitting(true);
    // Declare variables outside try block for catch block access
    let currentLatitude = latitude;
    let currentLongitude = longitude;
    let reasonText = '';
    let formattedDueDate = '';
    let ownerDetails = {
      fullname: '',
      mobilenumber: '',
      allocatedto: '',
    };

    try {
      /* =====================
         USER VALIDATION
      ===================== */
      if (!user?.id) {
        showToast('User information not found. Please login again.', 'error');
        return;
      }

      /* =====================
         LOCATION
      ===================== */
      // if (currentLatitude == null || currentLongitude == null) {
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
      //   } catch (err) {
      //     console.warn('Location fetch failed:', err);
      //   }
      // }

      /* =====================
         REASON
      ===================== */
      const selectedReasonData = formattedReasons.find(
        (r: any) => r.id === selectedReason || r.value === selectedReason
      );

      reasonText =
        selectedReason === 'custom'
          ? customReason
          : selectedReasonData?.taskDelReason ||
          selectedReasonData?.label ||
          selectedReason;

      /* =====================
         OWNER
      ===================== */
      const selectedOwnerData = userDetails.find(
        (u: any) => {
          const displayName = u.mobileNumber
            ? `${u.firstName || ''} - ${u.mobileNumber}`
            : u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.id;
          return u.id === owner || u.fullName === owner || displayName === owner;
        }
      );

      ownerDetails = {
        fullname: selectedOwnerData?.fullName || owner,
        mobilenumber: selectedOwnerData?.mobileNumber || owner,
        allocatedto: selectedOwnerData?.firstName || owner,
      };

      /* =====================
         DATE FORMAT
      ===================== */
      const [day, month, year] = expectedDate.split('/');
      formattedDueDate = `${day.padStart(2, '0')}/${month.padStart(
        2,
        '0'
      )}/${year}`;

      /* =====================
         DOCUMENT UPLOAD
      ===================== */
      let uploadResult: { fileId: string; fileName: string } | null = null;

      // Only upload if document is selected - allow saving even if upload fails
      if (documents.length > 0 && documents[0].uri && documents[0].name) {
        try {
          uploadResult = await docuploadAPI(
            documents[0].uri,
            documents[0].name,
            user.mailid || user?.firstname || '',
            'task_allocation'
          );
        } catch (uploadError) {
          console.warn('Document upload failed, but will save locally:', uploadError);
          // Continue with save even if upload fails
          uploadResult = null;
        }
      }

      /* =====================
         DETAILS OBJECT
      ===================== */
      const detailsPayload = {
        docdate,
        taskdelcat: categoryConfig[category]?.label || category,
        taskdelspcat: reasonText,
        taskdescription: jobDetails,
        remarks: nextAction,
        duedate: formattedDueDate,
        ...ownerDetails,
        cusname: responsibleDept,
        tsequence: bill?.hindrancesequence || 0,
        talltodetailrow: bill?.hindrancedetailrow || 0
      };


      const updateDetailsPayload = {
        docdate,
        taskdelcat: categoryConfig[category]?.label || category,
        taskdelspcat: reasonText,
        taskdescription: jobDetails,
        remarks: nextAction,
        duedate: formattedDueDate,
        ...ownerDetails,
        cusname: responsibleDept,
        tallbasicid: bill?.hindrancebasicid || 0,
        tsequence: bill?.hindrancesequence || 0,
        talltodetailrow: bill?.hindrancedetailrow || 0,
      };

      /* =====================
         REQUEST BODY
      ===================== */
      const baseRequestBody = bill?.hindrancebasicid === 0 || bill?.hindrancebasicid === null || bill?.hindrancebasicid === undefined
        ? {
          docdate,
          created_by: user.mailid || '',
          created_on,
          jobdetails: jobDetails || '',
          latitude: currentLatitude,
          longitude: currentLongitude,
          projid: bill?.projectmastid || '',
          billno: bill?.billNumber || '',
          details: [detailsPayload],
        }
        : updateDetailsPayload;

      // Add document data if upload was successful
      const requestBody = uploadResult
        ? {
          ...baseRequestBody,
          docupload1: uploadResult.fileId,
          docupload1filename: uploadResult.fileName,
        }
        : baseRequestBody;

      /* =====================
      
         API CALL
      ===================== */
      console.log('requestBody', requestBody);
      const response =
        bill?.hindrancebasicid === null || bill?.hindrancebasicid === 0 || bill?.hindrancebasicid === undefined
          ? await hindranceTaskAPI(requestBody)
          : await updateHindranceTaskAPI(requestBody);

      // const isSuccess = response && response.success !== false;

      if (response) {
        showToast('Hindrance task saved successfully!', 'success');
        resetForm();
        setTimeout(onClose, 100);
      } else {
        // Save to local database for later sync (including document info)
        const documentUri = documents.length > 0 && documents[0].uri ? documents[0].uri : null;
        const documentFileName = documents.length > 0 && documents[0].name ? documents[0].name : null;

        const localTransId = `hindrance_task_${Date.now()}`;

        if(bill?.hindrancebasicid === null || bill?.hindrancebasicid === 0 || bill?.hindrancebasicid === undefined) {
          const result = insertByKey('insert_hindrance_task_create_post', [
            localTransId,
            docdate,
            user.mailid || '',
            created_on,
            jobDetails || '',
            latitude,
            longitude,
            bill?.projectmastid || '',
            bill?.billNumber || '',
            categoryConfig[category]?.label || category,
            reasonText,
            reasonText,
            nextAction,
            formattedDueDate,
            responsibleDept,
            bill?.hindrancesequence || 0,
            bill?.hindrancedetailrow || 0,
            selectedOwnerData?.fullName || owner,
            selectedOwnerData?.mobileNumber || owner,
            selectedOwnerData?.firstName || owner,
          ]);
          if (documentUri) {
            const documentResult = insertByKey('insert_hindrance_task_create_document_post', [
              localTransId,
              documentUri,
              documentFileName,
              reasonText,
            ]);
            console.log('Hindrance task document inserted locally:', documentResult);
          }
          console.log('Hindrance task inserted locally:', result);
          showToast('Hindrance task Saved locally. Will sync when online.', 'success');
          resetForm();
          setTimeout(onClose, 100);
        } else {
          const result = insertByKey('insert_hindrance_task_update_post', [
            localTransId,
            docdate,
            categoryConfig[category]?.label || category,
            reasonText,
            reasonText,
            nextAction,
            formattedDueDate,
            responsibleDept,
            bill?.hindrancebasicid || 0,
            bill?.hindrancesequence || 0,
            bill?.hindrancedetailrow || 0,
            selectedOwnerData?.fullName || owner,
            selectedOwnerData?.mobileNumber || owner,
            selectedOwnerData?.firstName || owner,
          ]);
          console.log('Hindrance update task inserted locally:', result);
          showToast('Hindrance update task Saved locally. Will sync when online.', 'success');
          resetForm();
          setTimeout(onClose, 100);
        }
      
        // const result = insertByKey('insert_tallbasic_post',
        //   [
        //     docdate,
        //     user.mailid || '',
        //     created_on,
        //     jobDetails || '',
        //     currentLatitude,
        //     currentLongitude,
        //     bill?.projectmastid || '',
        //     bill?.billNumber || '',
        //     categoryConfig[category]?.label || category,
        //     reasonText,
        //     reasonText,
        //     nextAction,
        //     formattedDueDate,
        //     responsibleDept,
        //     bill?.hindrancebasicid || 0,
        //     documentUri,
        //     documentFileName,
        //   ]
        // );
        // console.log('Hindrance task inserted locally:', result);
        // showToast('Hindrance task Saved locally. Will sync when online.', 'success');
        resetForm();
        setTimeout(onClose, 100);
      }
    } catch (error) {
      // Save to local database even if API call fails (including document info)
      // if (user && reasonText && formattedDueDate) {
      //   try {
      //     const documentUri = documents.length > 0 && documents[0].uri ? documents[0].uri : null;
      //     const documentFileName = documents.length > 0 && documents[0].name ? documents[0].name : null;

      //     const result = insertByKey('insert_tallbasic_post',
      //       [
      //         docdate,
      //         user.mailid || '',
      //         created_on,
      //         jobDetails || '',
      //         currentLatitude,
      //         currentLongitude,
      //         bill?.projectmastid || '',
      //         bill?.billNumber || '',
      //         categoryConfig[category]?.label || category,
      //         reasonText,
      //         reasonText,
      //         nextAction,
      //         formattedDueDate,
      //         responsibleDept,
      //         bill?.hindrancebasicid || 0,
      //         documentUri,
      //         documentFileName,
      //       ]
      //     );
      //     console.log('Hindrance task inserted locally:', result);
      //     showToast('Hindrance task Saved locally. Will sync when online.', 'success');
      //     resetForm();
      //     setTimeout(onClose, 100);
      //   } catch (insertError) {
      //     console.error('Error inserting to local database:', insertError);
      //     showToast('Failed to save the hindrance task detail', 'error');
      //   }
      // } else {
      //   console.error('Error saving hindrance task detail:', error);
      //   showToast('Failed to save the hindrance task detail', 'error');
      // }
      console.error('Error saving hindrance task detail:', error);
      showToast('Failed to save the hindrance task detail', 'error');
      resetForm();
      setTimeout(onClose, 100);

    } finally {
      setIsSubmitting(false);
    }
  };


  // Category config from database - dynamically generated from categories
  const categoryConfig: Record<string, { label: string }> = useMemo(() => {
    const config: Record<string, { label: string }> = {};
    categories.forEach((cat) => {
      config[cat.value] = { label: cat.label };
    });
    return config;
  }, [categories]);

  return (
    <>
      {/* Toast Container - rendered outside modal to persist after modal closes */}
      {!open && toasts.length > 0 && (
        <ToastContainer toasts={toasts} onRemove={removeToast} />
      )}
      <Modal
        visible={open}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          {/* Toast Container - positioned above modal content */}
          {open && <ToastContainer toasts={toasts} onRemove={removeToast} />}

          <SafeAreaView style={styles.dialogContainer} edges={['bottom']}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTitle}>
                <AlertCircleIcon width={20} height={20} color="#004080" />
                <Text style={styles.title}>Create Hindrance Task</Text>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <KeyboardAwareScrollView
              style={styles.content}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.contentContainer}
              extraScrollHeight={100}
              enableOnAndroid
              keyboardShouldPersistTaps="handled"
            >
              {/* Category Selection */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Delay Category <Text style={styles.asterisk}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowCategoryDropdown(true)}
                  style={[styles.dropdownTrigger, errors.category && styles.inputError]}
                >
                  <Text style={[
                    styles.dropdownText,
                    !category && styles.dropdownPlaceholder,
                    category && { color: '#1F2937', fontWeight: '500' },
                  ]}>
                    {category ? categoryConfig[category]?.label : 'Select Category'}
                  </Text>
                  <ChevronDownIcon width={16} height={16} color="#6B7280" />
                </TouchableOpacity>
                {errors.category && <Text style={styles.errorText}>{errors.category}</Text>}
              </View>

              {/* Reason Selection */}
              {category && (
                <View style={styles.field}>
                  <Text style={styles.label}>
                    Specific Reason <Text style={styles.asterisk}>*</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowReasonDropdown(true)}
                    style={[styles.dropdownTrigger, errors.selectedReason && styles.inputError]}
                  >
                    <Text style={[
                      styles.dropdownText,
                      !selectedReason && styles.dropdownPlaceholder,
                      selectedReason && { color: '#1F2937', fontWeight: '500' },
                    ]}>
                      {selectedReason === 'custom'
                        ? 'Other (Custom Reason)'
                        : selectedReason
                          ? formattedReasons.find((r: any) => r.id === selectedReason || r.value === selectedReason)?.label || selectedReason
                          : 'Select Reason'}
                    </Text>
                    <ChevronDownIcon width={16} height={16} color="#6B7280" />
                  </TouchableOpacity>
                  {errors.selectedReason && <Text style={styles.errorText}>{errors.selectedReason}</Text>}
                </View>
              )}

              {/* Custom Reason */}
              {/* {selectedReason === 'custom' && (
              <View style={styles.field}>
                <Text style={styles.label}>
                  Custom Reason <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  placeholder="Enter custom delay reason..."
                  placeholderTextColor="#9CA3AF"
                  value={customReason}
                  onChangeText={setCustomReason}
                  multiline
                  style={[styles.textArea, errors.customReason && styles.inputError]}
                />
                {errors.customReason && <Text style={styles.errorText}>{errors.customReason}</Text>}
              </View>
            )} */}


              {/* Responsible Department */}
              <View style={styles.field}>
                <Text style={styles.label}>Responsible Department Person</Text>
                <TextInput
                  placeholder="e.g., PWD Accounts Section"
                  placeholderTextColor="#9CA3AF"
                  value={responsibleDept}
                  onChangeText={setResponsibleDept}
                  style={styles.input}
                />
              </View>

              {/* Next Action */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Next Action Required <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  placeholder="e.g., Follow up with Executive Engineer for signature"
                  placeholderTextColor="#9CA3AF"
                  value={nextAction}
                  onChangeText={setNextAction}
                  multiline
                  style={[styles.textArea, errors.nextAction && styles.inputError]}
                />
                {errors.nextAction && <Text style={styles.errorText}>{errors.nextAction}</Text>}
              </View>

              {/* Job Details */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Job Details <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  placeholder="Enter job details..."
                  placeholderTextColor="#9CA3AF"
                  value={jobDetails}
                  onChangeText={setJobDetails}
                  multiline
                  style={[styles.textArea, errors.jobDetails && styles.inputError]}
                />
                {errors.jobDetails && <Text style={styles.errorText}>{errors.jobDetails}</Text>}
              </View>

              {/* Action Owner */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Action Owner <Text style={styles.asterisk}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowOwnerDropdown(true)}
                  style={[styles.dropdownTrigger, errors.owner && styles.inputError]}
                >
                  <Text style={[styles.dropdownText, !owner && styles.dropdownPlaceholder]}>
                    {owner || 'Select Action Owner'}
                  </Text>
                  <ChevronDownIcon width={16} height={16} color="#6B7280" />
                </TouchableOpacity>
                {errors.owner && <Text style={styles.errorText}>{errors.owner}</Text>}
              </View>

              {/* Expected Resolution Date */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Expected Resolution Date <Text style={styles.asterisk}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(true)}
                  style={[styles.dateInput, errors.expectedDate && styles.inputError]}
                >
                  <Text style={[styles.dateText, !expectedDate && styles.datePlaceholder]}>
                    {expectedDate || 'DD/MM/YYYY'}
                  </Text>
                  <CalendarIcon width={18} height={18} color="#6B7280" />
                </TouchableOpacity>
                {errors.expectedDate && <Text style={styles.errorText}>{errors.expectedDate}</Text>}
              </View>



              {/* Document Upload */}
              {bill?.hindrancebasicid === 0 || bill?.hindrancebasicid === null || bill?.hindrancebasicid === undefined && (
                <View style={styles.formGroup}>
                  <Text style={styles.label}>Document Upload</Text>
                  {documents.map((doc, index) => (
                    <View key={doc.id} style={styles.documentPreviewContainer}>
                      {doc.uri ? (
                        <>
                          <View style={styles.documentAvatarContainer}>
                            <TouchableOpacity
                              style={styles.documentAvatar}
                              onPress={() => handleGallerySelect(doc.id)}
                              activeOpacity={0.7}
                            >
                              {doc.uri.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                <Image source={{ uri: doc.uri }} style={styles.documentAvatarImage} resizeMode="cover" />
                              ) : (
                                <FileTextIcon width={32} height={32} color="#004080" />
                              )}
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.removeAvatarButton}
                              onPress={() => handleDocumentRemove(doc.id)}
                            >
                              <XIcon width={12} height={12} color="#FFFFFF" />
                            </TouchableOpacity>
                          </View>

                          <Text style={styles.documentName} numberOfLines={1} ellipsizeMode="tail">
                            {doc.name || `Doc File`}
                          </Text>
                        </>
                      ) : (
                        <TouchableOpacity
                          style={styles.documentAvatar}
                          onPress={() => handleDocumentSelect(doc.id)}
                          activeOpacity={0.7}
                        >
                          <UploadIcon width={32} height={32} color="#004080" />
                        </TouchableOpacity>
                      )}

                    </View>
                  ))}
                  <Text style={styles.documentLabel}>Upload Document</Text>
                </View>
              )}
              {/* Actions */}
              <View style={styles.actionsContainer}>
                <View style={styles.actions}>
                  <Button variant="outline" onPress={onClose} style={styles.actionButton}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Button>
                  <Button
                    onPress={handleSubmit}
                    style={[styles.actionButton, styles.submitButton]}
                    disabled={isSubmitting}
                  >
                    <Text style={styles.submitButtonText}>
                      {isSubmitting ? 'Saving...' : 'Create Hindrance'}
                    </Text>
                  </Button>
                </View>
              </View>
            </KeyboardAwareScrollView>
          </SafeAreaView>

          {/* Category Dropdown */}
          <DropdownModal
            visible={showCategoryDropdown}
            onClose={() => setShowCategoryDropdown(false)}
            items={categories}
            onSelect={(item) => {
              if (item && typeof item !== 'string') {
                setCategory(item.value as DelayCategory);
                setSelectedReason('');
              }
            }}
            selectedValue={category}
            title="Select Delay Category"
            maxHeight="60%"
          />

          {/* Reason Dropdown */}
          {category && (
            <DropdownModal
              visible={showReasonDropdown}
              onClose={() => setShowReasonDropdown(false)}
              items={[
                ...formattedReasons,
                { id: 'custom', label: 'Other (Custom Reason)', value: 'custom' },
              ]}
              onSelect={(item) => {
                if (item) {
                  const value = typeof item === 'string' ? item : item.value || item.id;
                  setSelectedReason(value);
                }
              }}
              selectedValue={selectedReason}
              title="Select Specific Reason"
              maxHeight="60%"
              renderItem={(item, isSelected) => {
                const label = typeof item === 'string'
                  ? (item === 'custom' ? 'Other (Custom Reason)' : item)
                  : item.label || (item as any).taskDescription || item.id;
                return (
                  <View style={[
                    styles.dropdownItem,
                    isSelected && styles.dropdownItemSelected,
                  ]}>
                    <Text style={[
                      styles.dropdownItemText,
                      isSelected && styles.dropdownItemTextSelected,
                    ]}>
                      {label}
                    </Text>
                  </View>
                );
              }}
            />
          )}


          {/* Date Picker Modal */}
          <DatePickerModal
            visible={showDatePicker}
            onClose={() => setShowDatePicker(false)}
            onSelect={(date) => {
              // Convert YYYY-MM-DD to DD/MM/YYYY
              const [year, month, day] = date.split('-');
              setExpectedDate(`${day}/${month}/${year}`);
              setShowDatePicker(false);
            }}
            selectedDate={expectedDate ? (() => {
              try {
                // Convert DD/MM/YYYY to YYYY-MM-DD
                const [day, month, year] = expectedDate.split('/');
                if (day && month && year) {
                  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
                }
              } catch (e) {
                // Invalid date format, ignore
              }
              return undefined;
            })() : undefined}
            minimumDate={new Date()}
          />

          {/* Action Owner Dropdown Modal */}
          <DropdownModal
            visible={showOwnerDropdown}
            onClose={() => setShowOwnerDropdown(false)}
            items={ownerItems}
            selectedValue={owner}
            onSelect={(item) => {
              if (item && typeof item !== 'string') {
                const selectedItem = item as any;
                const displayName = selectedItem.value || selectedItem.label || selectedItem.id;
                setOwner(displayName);
                if (errors.owner) {
                  setErrors(prev => ({ ...prev, owner: '' }));
                }
              } else if (item === null) {
                setOwner('');
              }
              setShowOwnerDropdown(false);
            }}
            title="Select Action Owner"
            renderItem={(item, isSelected) => {
              const dropdownItem = item as any;
              const user = dropdownItem.user;
              const displayName = user.mobileNumber
                ? `${user.firstName || ''} - ${user.mobileNumber}`
                : user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.id;
              return (
                <View style={[styles.userItem, isSelected && styles.userItemSelected]}>
                  <View style={styles.userItemContent}>
                    <View style={styles.userAvatar}>
                      <Text style={styles.userAvatarText}>
                        {user.firstName?.[0]?.toUpperCase() || user.lastName?.[0]?.toUpperCase() || 'U'}
                      </Text>
                    </View>
                    <View style={styles.userInfo}>
                      <Text style={styles.userName}>{displayName}</Text>
                      {user.roleName && (
                        <Text style={styles.userMobile}>{user.roleName}</Text>
                      )}
                    </View>
                  </View>
                  {isSelected && (
                    <View style={styles.selectedIndicator}>
                      <Text style={styles.selectedIndicatorText}>✓</Text>
                    </View>
                  )}
                </View>
              );
            }}
          />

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
                <Text style={styles.documentPickerSubtitle}>Choose how you want to add your document</Text>

                <View style={styles.documentPickerButtons}>
                  <TouchableOpacity
                    style={[styles.documentPickerButton, styles.cameraButton]}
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
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  dialogContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    flexShrink: 0,
  },
  headerTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    minHeight: 0,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  field: {
    marginTop: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  asterisk: {
    color: '#EF4444',
  },
  dropdownTrigger: {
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
  dropdownText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  dropdownPlaceholder: {
    color: '#9CA3AF',
  },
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
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  dropdownItemSelected: {
    backgroundColor: '#EFF6FF',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#374151',
  },
  dropdownItemTextSelected: {
    color: '#003366',
    fontWeight: '500',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  textArea: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
    textAlignVertical: 'top',
  },
  aiSuggestion: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  aiSuggestionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  aiSuggestionText: {
    fontSize: 12,
    color: '#1D4ED8',
    lineHeight: 18,
  },
  actionsContainer: {
    paddingVertical: 16,
    marginTop: 8,
    backgroundColor: '#FFFFFF',
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    height: 48,
  },
  submitButton: {
    backgroundColor: '#004080',
  },
  cancelButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  ownerInputContainer: {
    position: 'relative',
    zIndex: 1,
  },
  ownerInputWrapper: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  inputFocused: {
    borderColor: '#004080',
    borderWidth: 2,
  },
  ownerTextInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    padding: 0,
  },
  inlineDropdown: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    height: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
    overflow: 'hidden',
  },
  inlineDropdownList: {
    flex: 1,
  },
  inlineDropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    backgroundColor: '#FFFFFF',
  },
  inlineDropdownItemSelected: {
    backgroundColor: '#EFF6FF',
    borderLeftWidth: 3,
    borderLeftColor: '#004080',
  },
  inlineDropdownItemText: {
    fontSize: 14,
    color: '#374151',
  },
  inlineDropdownItemTextSelected: {
    color: '#004080',
    fontWeight: '600',
  },
  inlineDropdownEmpty: {
    padding: 20,
    alignItems: 'center',
  },
  inlineDropdownEmptyText: {
    fontSize: 14,
    color: '#9CA3AF',
  },

  formGroup: {
    marginBottom: 4,
    marginTop: 6,
  },
  documentPreviewContainer: {
    width: '100%',
    gap: 8,
    alignItems: 'center',
  },
  documentAvatarContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#004080',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  removeAvatarButton: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  documentName: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    display: 'none',
  },
  documentLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
  },
  documentAvatarImage: {
    width: '100%',
    height: '100%',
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
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
  },
  userItemSelected: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  userItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#004080',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  userMobile: {
    fontSize: 12,
    color: '#6B7280',
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedIndicatorText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
