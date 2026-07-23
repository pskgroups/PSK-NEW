import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { docuploadAPI, escalationAPI, followupAPI } from '@/services/api/postAPI';
import { formatDate, isOverdue, parseDate } from '@/utils/date';
import { initcap } from '@/utils/string';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Image, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import AlertTriangleIcon from '../../../components/svg/AlertTriangleIcon';
import ArrowLeftIcon from '../../../components/svg/ArrowLeftIcon';
import CalendarIcon from '../../../components/svg/CalendarIcon';
import CheckCircle2Icon from '../../../components/svg/CheckCircle2Icon';
import ChevronDownIcon from '../../../components/svg/ChevronDownIcon';
import FileTextIcon from '../../../components/svg/FileTextIcon';
import MessageSquareIcon from '../../../components/svg/MessageSquareIcon';
import UploadIcon from '../../../components/svg/UploadIcon';
import XIcon, { default as CameraIcon } from '../../../components/svg/XIcon';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { DropdownModal } from '../../../components/ui/dropdown-modal';
import { ToastContainer, useToast } from '../../../components/ui/toast';
import { escalationReasons } from '../../../data/mockData';
import { insertByKey, selectByKey } from '../../../services/sqlitedb/db';
import { Bill, Task, TaskDetailComment } from '../../../types';
import { ensureLocationEnabled } from '../../../utils/location';
import { useRouter, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GRNResultModal } from '@/components/ui/grn-result-modal';


export default function TaskDetail() {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  const { taskId, type, moduleType } = useLocalSearchParams();
  console.log('moduleType', moduleType);
  console.log('type', type);
  console.log('taskId', taskId);
  const [comment, setComment] = useState('');
  const [showEscalationForm, setShowEscalationForm] = useState(false);
  const [escalationReason, setEscalationReason] = useState('');
  const [escalationDetails, setEscalationDetails] = useState('');
  const [showReasonDropdown, setShowReasonDropdown] = useState(false);
  const [escalationError, setEscalationError] = useState('');
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const { toasts, showToast, removeToast } = useToast();

  const [showResultModal, setShowResultModal] = useState(false);
  const [resultModalType, setResultModalType] = useState<'success' | 'error'>('success');
  const [resultModalTitle, setResultModalTitle] = useState('');
  const [resultModalMessage, setResultModalMessage] = useState('');

  // Get user data from context
  const { user } = useUserContext();

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isSubmittingFollowup, setIsSubmittingFollowup] = useState(false);
  const [isSubmittingComplete, setIsSubmittingComplete] = useState(false);
  const [isSubmittingEscalation, setIsSubmittingEscalation] = useState(false);
  const [showDocumentPicker, setShowDocumentPicker] = useState<string | null>(null);
  const [documents, setDocuments] = useState<{ id: string; name: string; uri?: string; fileId?: string; fileName?: string }[]>([
    { id: '1', name: '' },
  ]);
  const [openedFromNotification, setOpenedFromNotification] = useState(false);

  // Memoize database queries to prevent re-running on every render
  // Only refresh when sync completes (syncCounter changes)
  // const tasks = useMemo(() =>
  //   selectByKey('select_tasklist', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as Task[],
  //   [user?.mailid, user?.rolename, user?.rolename, user?.mailid, syncCounter]
  // );

  const tasks: Task[] = selectByKey('select_tasklist', [
    user?.mailid, user?.rolename, user?.rolename, user?.mailid,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid]);

  // const bills = useMemo(() =>
  //   selectByKey('select_bills', [user?.mobilenumber, user?.mobilenumber, user?.mobilenumber, user?.mobilenumber, user?.mobilenumber, user?.mailid, user?.rolename, user?.rolename, user?.mailid]),
  //   [user?.mailid, user?.rolename, user?.rolename, user?.mailid, syncCounter]
  // );

  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid])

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

  useEffect(() => {
    const checkNotificationOpen = async () => {
      try {
        const routeRaw = await AsyncStorage.getItem("NOTIFICATION_ROUTE");

        if (routeRaw) {
          const route = JSON.parse(routeRaw);

          // Check current task matches notification task
          if (
            route?.params?.taskId &&
            String(route.params.taskId) === String(taskId)
          ) {
            setOpenedFromNotification(true);

            // ✅ Clear immediately after entering
            await AsyncStorage.removeItem("NOTIFICATION_ROUTE");
          }
        }
      } catch (e) {
        console.log("Notification route check failed:", e);
      }
    };

    checkNotificationOpen();

    const handleBack = () => {
      safeBack();
      return true;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBack
    );

    return () => backHandler.remove();
  }, [taskId]);

  // Memoize task lookup
  const task = useMemo(
    () => tasks.find(t => String(t.id) === String(taskId)),
    [tasks, taskId]
  );
  // console.log(tasks, "FIRST TASK");
  // console.log("taskId:", taskId, typeof taskId);
  // console.log("tasks ids:", tasks.map(t => [t.id, typeof t.id]));
  // console.log('task', task);

  // Memoize related bill lookup
  const relatedBill = useMemo(() =>
    task ? bills.find(b => b.id === task.billId) : null,
    [task, bills]
  );

  // Memoize task detail comments query
  // const taskdetailcomments = useMemo(() =>
  //   task ? (selectByKey('select_taskdetailcomments', [task.id, user?.rolename, user?.rolename, user?.mobilenumber, user?.mailid]) as TaskDetailComment[]) : [],
  //   [task, user?.rolename, user?.mobilenumber, user?.mailid, syncCounter]
  // );

  const taskdetailcomments: TaskDetailComment[] = selectByKey('select_taskdetailcomments', [
    task?.id, user?.rolename, user?.rolename, user?.mobilenumber,
    task?.id, user?.rolename, user?.rolename, user?.mobilenumber])
  console.log('taskdetailcomments', taskdetailcomments);

  // console.log('taskdetailcomments', taskId);
  const safeBack = () => {
    try {
      // ✅ If opened from notification
      if (openedFromNotification) {
        router.replace("/(modules)/modules");
        return;
      }

      // ✅ Normal app navigation
      if (router.canGoBack()) {
        router.back();
        return;
      }

      // ✅ Final fallback
      router.replace("/(modules)/modules");
    } catch (e) {
      console.log("Navigation error:", e);

      router.replace("/(modules)/modules");
    }
  };
  if (!task) {
    return (
      <View style={styles.notFoundContainer}>
        <FileTextIcon width={64} height={64} color="#D1D5DB" />
        <Text style={styles.notFoundText}>No data found</Text>
        <Text style={styles.notFoundSubtext}>The task you're looking for doesn't exist</Text>
        <Button onPress={safeBack} style={styles.notFoundButton}>Go Backkkkkkkk</Button>
      </View>
    );
  }

  // console.log(taskdetailcomments,[task.id]);


  const priorityConfig: Record<string, { bgColor: string; textColor: string }> = {
    // Legal: { bgColor: '#F3F4F6', textColor: '#374151' },  // Legal
    // Regular: { bgColor: '#DBEAFE', textColor: '#1E40AF' },  // Regular
    // Priority: { bgColor: '#FED7AA', textColor: '#9A3412' },  // Priority
    Priority: { bgColor: '#FEE2E2', textColor: '#991B1B' }, // Light red
    Regular: { bgColor: '#DBEAFE', textColor: '#1E40AF' }, // Light blue
    Legal: { bgColor: '#E0E7FF', textColor: '#4338CA' }, // Light indigo
  };

  const statusConfig: Record<string, { bgColor: string; textColor: string }> = {
    PENDING: { bgColor: '#FEF3C7', textColor: '#92400E' },
    'IN-PROGRESS': { bgColor: '#DBEAFE', textColor: '#1E40AF' },
    COMPLETED: { bgColor: '#D1FAE5', textColor: '#065F46' },
  };
  const defaultStatus = { bgColor: '#F3F4F6', textColor: '#6B7280' };
  const defaultPriority = { bgColor: '#F3F4F6', textColor: '#6B7280' };

  const dueDate = parseDate(task.dueDate);
  const today = new Date();
  const taskIsOverdue = dueDate ? isOverdue(task.dueDate) && task.status !== 'COMPLETED' : false;
  const daysUntilDue = dueDate ? Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) : 0;

  const handleEscalateClick = () => {
    setShowEscalationForm(!showEscalationForm);
    setEscalationError('');
    setEscalationReason('');
  };

  const handleReasonSelect = (reason: string) => {
    setEscalationReason(reason);
    setShowReasonDropdown(false);
    setEscalationError('');
    if (reason !== 'Other') {
      setEscalationDetails('');
    }
  };


  const validateAndSubmitEscalation = async () => {
    if (!escalationReason) {
      setEscalationError('Please select an escalation reason');
      return;
    }
    if (escalationReason === 'Other' && !escalationDetails.trim()) {
      setEscalationError('Please provide details for the escalation');
      return;
    }

    console.log('Location permission called');
    const locationEnabled = await ensureLocationEnabled();
    if (!locationEnabled) {
      showToast('Location is required to submit the Escalation.', 'error');
      return;
    }

    setIsSubmittingEscalation(true);

    // Get current location before submitting
    let currentLatitude = latitude;
    let currentLongitude = longitude;

    try {
      // Get current location before submitting
      if (currentLatitude === null || currentLongitude === null) {
        try {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === 'granted') {
            const location = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            currentLatitude = location.coords.latitude;
            currentLongitude = location.coords.longitude;
            setLatitude(currentLatitude);
            setLongitude(currentLongitude);
          }
        } catch (locationError) {
          console.warn('Could not get location:', locationError);
        }
      }

      // Prepare escalation data
      const escalationData = {
        project_id: task.projectmastid,
        bill_id: task.billno,
        created_by: user?.mailid,
        created_on: created_on,
        remarks: escalationReason === 'Other' ? escalationDetails : '',
        reason: escalationReason,
        type: 'TASK',
        latitude: currentLatitude,
        longitude: currentLongitude,
        taskid: task.title,
      };

      const response = await escalationAPI(escalationData);

      if (response) {
        showToast('Escalation submitted successfully.', 'success');
        // Reset form
        setShowEscalationForm(false);
        setEscalationReason('');
        setEscalationDetails('');
        setEscalationError('');
      } else {
        const result = insertByKey('insert_escalatemd_post',
          [
            task.projectmastid,
            task.billno,
            user?.mailid,
            created_on,
            escalationReason === 'Other' ? escalationDetails : '',
            escalationReason,
            'TASK',
            currentLatitude,
            currentLongitude,
            task.title,
            0,
            created_on,
          ]
        );
        console.log('Escalation inserted:', result);
        showToast('Escalation Saved locally. Will sync when online.', 'success');
      }
    } catch (error) {
      // console.error('Error submitting escalation:', error);
      const result = insertByKey('insert_escalatemd_post',
        [
          task.projectmastid,
          task.billno,
          user?.mailid,
          created_on,
          escalationReason === 'Other' ? escalationDetails : '',
          escalationReason,
          'TASK',
          currentLatitude,
          currentLongitude,
          task.title,
          0,
          created_on,
        ]
      );
      console.log('Escalation inserted:', result);
      console.error('Error submitting escalation:', error);
      showToast('Escalation Saved locally. Will sync when online.', 'success');
    } finally {
      setIsSubmittingEscalation(false);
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
      return coords;
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  // Document handlers
  const handleCameraSelect = async (docId: string) => {
    setShowDocumentPicker(null);
    try {
      const cameraLocation = await captureLocationForCamera();
      if (!cameraLocation) {
        const locationEnabled = await ensureLocationEnabled();
        if (!locationEnabled) return;
        showToast(
          'Could not get your location. Please enable location and try again.',
          'error',
        );
        return;
      }

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        showToast('Please grant camera permissions to take photos.', 'error');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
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
    } catch (error) {
      console.error('Error capturing photo:', error);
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

  const handleFollowupUpdate = async () => {
    if (!comment.trim()) {
      showToast('Please enter a comment before updating.', 'error');
      return;
    }

    setIsSubmittingFollowup(true);
    // Get current location before submitting
    let currentLatitude = latitude;
    let currentLongitude = longitude;

    try {
      // Get current location before submitting
      if (currentLatitude === null || currentLongitude === null) {
        try {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === 'granted') {
            const location = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            currentLatitude = location.coords.latitude;
            currentLongitude = location.coords.longitude;
            setLatitude(currentLatitude);
            setLongitude(currentLongitude);
          }
        } catch (locationError) {
          console.warn('Could not get location:', locationError);
        }
      }

      /* =====================
         DOCUMENT UPLOAD
      ===================== */
      let uploadResult: { fileId: string; fileName: string } | null = null;

      // Only upload if document is selected
      if (documents.length > 0 && documents[0].uri && documents[0].name) {
        try {
          uploadResult = await docuploadAPI(
            documents[0].uri,
            documents[0].name,
            user?.mailid || '',
            'task_followup_entry'
          );
        } catch (error) {
          console.error('Error uploading document:', error);
          // Continue without document if upload fails
          uploadResult = null;
        }
      }

      const response = await followupAPI({
        created_on: created_on,
        status: 'IN-PROGRESS',
        taskcomment: comment,
        docdate: docdate,
        created_by: user?.mailid,
        id: task.id,
        latitude: currentLatitude,
        longitude: currentLongitude,
        ...(uploadResult ? {
          uploaddoc2: uploadResult.fileId,
          uploaddoc2filename: uploadResult.fileName,
        } : {}),
      });
      console.log('Follow-up update response:', response);
      if (response) {
        // showToast('Follow-up update submitted successfully.', 'success');
        setResultModalType('success');
        setResultModalTitle('Follow-up Update Submitted Successfully!');
        setResultModalMessage('Your Follow-up Update has been submitted successfully.');
        setShowResultModal(true);
        setComment(''); // Clear the comment after successful update
        setDocuments([{ id: '1', name: '' }]); // Reset documents
        // router.back();
      } else {
        const result = insertByKey('insert_tfubasic_post',
          [
            task.id,
            created_on,
            'IN-PROGRESS',
            comment,
            docdate,
            user?.mailid,
            currentLatitude,
            currentLongitude,
            null, null,
            0,
            created_on,
          ]
        );
        console.log('Follow-up update inserted:', result);
        // showToast('Follow-up updated locally. Will sync when online.', 'success');
        setResultModalType('success');
        setResultModalTitle('Follow-up Update Saved Locally!');
        setResultModalMessage('Your Follow-up Update has been saved locally. It will sync when you are back online.');
        setShowResultModal(true);
        // router.back();
      }
    } catch (error) {
      const result = insertByKey('insert_tfubasic_post',
        [
          task.id,
          created_on,
          'IN-PROGRESS',
          comment,
          docdate,
          user?.mailid,
          currentLatitude,
          currentLongitude,
          null, null,
          0,
          created_on,
        ]
      );
      console.log('Follow-up update inserted:', result);
      console.error('Error updating follow-up:', error);
      // showToast('Follow-up update Saved locally. Will sync when online.', 'success');
      setResultModalType('success');
      setResultModalTitle('Follow-up Update Saved Locally!');
      setResultModalMessage('Your Follow-up Update has been saved locally. It will sync when you are back online.');
      setShowResultModal(true);
      // router.back();
    } finally {
      setIsSubmittingFollowup(false);
    }
  };

  const handleCompleteClick = () => {
    if (!comment.trim()) {
      showToast('Please enter a comment before completing the task.', 'error');
      return;
    }
    setShowCompleteModal(true);
  };

  const handleTaskComplete = async () => {
    setShowCompleteModal(false);
    setIsSubmittingComplete(true);
    // Get current location before submitting
    let currentLatitude = latitude;
    let currentLongitude = longitude;
    try {
      // Get current location before submitting
      if (currentLatitude === null || currentLongitude === null) {
        try {
          const { status } = await Location.getForegroundPermissionsAsync();
          if (status === 'granted') {
            const location = await Location.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            });
            currentLatitude = location.coords.latitude;
            currentLongitude = location.coords.longitude;
            setLatitude(currentLatitude);
            setLongitude(currentLongitude);
          }
        } catch (locationError) {
          console.warn('Could not get location:', locationError);
        }
      }

      /* =====================
         DOCUMENT UPLOAD
      ===================== */
      let uploadResult: { fileId: string; fileName: string } | null = null;

      // Only upload if document is selected
      if (documents.length > 0 && documents[0].uri && documents[0].name) {
        try {
          uploadResult = await docuploadAPI(
            documents[0].uri,
            documents[0].name,
            user?.mailid || '',
            'task_followup_entry'
          );
        } catch (error) {
          console.error('Error uploading document:', error);
          // Continue without document if upload fails
          uploadResult = null;
        }
      }

      const response = await followupAPI({
        created_on: created_on,
        status: 'COMPLETED',
        taskcomment: comment,
        docdate: docdate,
        created_by: user?.mailid || '',
        id: task.id,
        latitude: currentLatitude,
        longitude: currentLongitude,
        ...(uploadResult ? {
          uploaddoc2: uploadResult.fileId,
          uploaddoc2filename: uploadResult.fileName,
        } : {}),
      });

      if (response) {
        // showToast('Task completed successfully.', 'success');
        setResultModalType('success');
        setResultModalTitle('Task Completed Successfully!');
        setResultModalMessage('Your Task has been completed successfully.');
        setShowResultModal(true);
        setComment(''); // Clear the comment after successful update
        setDocuments([{ id: '1', name: '' }]); // Reset documents
      } else {
        const result = insertByKey('insert_tfubasic_post',
          [
            task.id,
            created_on,
            'COMPLETED',
            comment,
            docdate,
            user?.mailid,
            currentLatitude,
            currentLongitude,
            uploadResult?.fileId,
            uploadResult?.fileName,
            null,
            0,
            created_on,
          ]
        );
        console.log('Task completion inserted:', result);
        showToast('Task completion Saved locally. Will sync when online.', 'success');
        setResultModalType('success');
        setResultModalTitle('Task Completed Saved Locally!');
        setResultModalMessage('Your Task has been completed saved locally. It will sync when you are back online.');
        setShowResultModal(true);
      }
    } catch (error) {
      const result = insertByKey('insert_tfubasic_post',
        [
          task.id,
          created_on,
          'COMPLETED',
          comment,
          docdate,
          user?.mailid,
          currentLatitude,
          currentLongitude,
          null, null,
          null,
          0,
          created_on,
        ]
      );
      console.log('Task completion inserted:', result);
      console.error('Error completing task:', error);
      // showToast('Task completion Saved locally. Will sync when online.', 'success');
      setResultModalType('success');
      setResultModalTitle('Task Completed Saved Locally!');
      setResultModalMessage('Your Task has been completed saved locally. It will sync when you are back online.');
      setShowResultModal(true);
    } finally {
      setIsSubmittingComplete(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header - Fixed */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={safeBack} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>
              {task.title || (relatedBill ? `${relatedBill.projectName} - ${relatedBill.billNumber}` : task.billno ? `${task.billno}` : 'Task')}
            </Text>
            <View style={styles.badgeRow}>
              <Badge
                variant="secondary"
                style={{ backgroundColor: (statusConfig[task.status] ?? defaultStatus).bgColor }}
              >
                <Text style={{ color: (statusConfig[task.status] ?? defaultStatus).textColor }}>
                  {initcap(task.status)}
                </Text>
              </Badge>
              {task.priority && (
                <Badge
                variant="secondary"
                style={{ backgroundColor: (priorityConfig[task.priority] ?? defaultPriority).bgColor }}
                >
                  <Text style={{ color: (priorityConfig[task.priority] ?? defaultPriority).textColor }}>
                    {task.priority}
                  </Text>
                </Badge>
              )}
              
            </View>
          </View>
        </View>
      </View>

      {/* Content - Scrollable */}
      <KeyboardAwareScrollView
        enableOnAndroid
        keyboardShouldPersistTaps="handled"
        extraScrollHeight={100}
        showsVerticalScrollIndicator={false}
        style={styles.scrollContent}
        contentContainerStyle={styles.content}
      >
        {/* Due Date Alert */}
        {taskIsOverdue && (
          <Card style={styles.overdueCard}>
            <View style={styles.alertRow}>
              <AlertTriangleIcon width={20} height={20} color="#DC2626" />
              <Text style={styles.overdueText}>
                This task is <Text style={styles.boldText}>overdue</Text> by {Math.abs(daysUntilDue)} day{Math.abs(daysUntilDue) !== 1 ? 's' : ''}
              </Text>
            </View>
          </Card>
        )}

        {!taskIsOverdue && daysUntilDue <= 3 && task.status !== 'COMPLETED' && (
          <Card style={styles.warningCard}>
            <View style={styles.alertRow}>
              <CalendarIcon width={20} height={20} color="#EA580C" />
              <Text style={styles.warningText}>
                Due in <Text style={styles.boldText}>{daysUntilDue} day{daysUntilDue !== 1 ? 's' : ''}</Text>
              </Text>
            </View>
          </Card>
        )}

        {/* Task Information */}
        <Card style={styles.card}>
          <Text style={styles.sectionTitle}>Task Details</Text>

          <View style={styles.infoList}>
            {moduleType === 'BILL' && (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Bill No.</Text>
                  <Text style={styles.infoValue}>
                    {relatedBill ? `${relatedBill.projectName} - ${relatedBill.billNumber}` : task.billno ? `${task.billno}` : 'N/A'}
                  </Text>
              </View>
              <View style={styles.separator} />
            </>
            )}           

            {task.title && (
              <>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Task Title</Text>
                  <Text style={styles.infoValue}>{task.title}</Text>
                </View>
                <View style={styles.separator} />
              </>
            )}

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Description</Text>
              <Text style={[styles.infoValue, styles.descriptionText]}>{task.description}</Text>
            </View>
            <View style={styles.separator} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Assigned To</Text>
              <Text style={styles.infoValue}>{task.assignedTo}</Text>
            </View>
            <View style={styles.separator} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Assigned By</Text>
              <Text style={styles.infoValue}>{task.assignedBy}</Text>
            </View>
            <View style={styles.separator} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Created Date</Text>
              <Text style={styles.infoValue}>{formatDate(task.createdDate)}</Text>
            </View>
            <View style={styles.separator} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Due Date</Text>
              <Text style={[styles.infoValue, taskIsOverdue && styles.overdueValue]}>
                {formatDate(task.dueDate)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Related Bill */}
        {relatedBill && (
          <Card style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <FileTextIcon width={20} height={20} color="#003366" />
              <Text style={styles.sectionTitleWithIcon}>Related Bill</Text>
            </View>

            <View style={styles.relatedBillCard}>
              <View style={styles.billHeader}>
                <View style={styles.flex1}>
                  <Text style={styles.billName}>{relatedBill.projectName}</Text>
                  <Text style={styles.billNumber}>{relatedBill.billNumber}</Text>
                </View>
                <Badge variant="secondary">{relatedBill.status}</Badge>
              </View>

              <View style={styles.billMeta}>
                <Text style={styles.billMetaText}>{relatedBill.department}</Text>
                <Text style={styles.billMetaText}>₹{(relatedBill.amount / 100000).toFixed(2)}L</Text>
              </View>

              <Button
                size="sm"
                variant="outline"
                style={styles.viewBillButton}
                onPress={() => router.push({
                  pathname: '/(billtrack)/(bills)/BillDetail',
                  params: { billId: relatedBill.id }
                })}
              >
                <Text style={styles.viewBillText}>View Bill Details</Text>
              </Button>
            </View>
          </Card>
        )}

        {/* Comments Section */}
        <Card style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <MessageSquareIcon width={20} height={20} color="#003366" />
            <Text style={styles.sectionTitleWithIcon}> Comments & Updates</Text>
          </View>

          <ScrollView
            style={styles.commentsList}
            contentContainerStyle={styles.commentsListContent}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
          >
            {taskdetailcomments.length > 0 ? (
              taskdetailcomments.map((comment) => (
                <View key={comment.id} style={styles.commentItem}>
                  <View style={styles.commentAvatar}>
                    <Text style={styles.avatarText}>{comment.assignedTo.split(' ')[0][0]}</Text>
                  </View>
                  <View style={styles.flex1}>
                    <View style={styles.commentHeader}>
                      <Text style={styles.commentAuthor}>{comment.assignedTo}</Text>
                      <Text style={styles.commentDate}>
                        {(comment.createdDate)}
                      </Text>
                    </View>
                    <Text style={styles.commentText}>
                      {comment.taskComment ? comment.taskComment : 'Not Available'}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.noCommentsContainer}>
                <MessageSquareIcon width={48} height={48} color="#D1D5DB" />
                <Text style={styles.noCommentsText}>No data found</Text>
              </View>
            )}
          </ScrollView>




          {task.status !== 'COMPLETED' && (
            <>
              {/* Add Comment */}
              <View style={styles.addCommentSection}>

                <KeyboardAvoidingView
                  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                  <TextInput
                    placeholder="Add a comment or update..."
                    placeholderTextColor="#9CA3AF"
                    value={comment}
                    onChangeText={setComment}
                    multiline
                    style={styles.commentInput}
                  />

                  {/* Document Upload */}
                  {moduleType === 'BILL' && (                  
                    <View style={styles.documentUploadRow}>
                      <Text style={styles.documentLabel}>Document Upload</Text>
                      {documents.map((doc) => (
                        <View key={doc.id} style={styles.documentRowContainer}>
                          {doc.uri ? (
                            <View style={styles.documentRowWithFile}>
                              <TouchableOpacity
                                style={styles.documentImageContainer}
                                onPress={() => handleGallerySelect(doc.id)}
                                activeOpacity={0.7}
                              >
                                {doc.uri.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                  <Image source={{ uri: doc.uri }} style={styles.documentRowImage} resizeMode="cover" />
                                ) : (
                                  <FileTextIcon width={20} height={20} color="#004080" />
                                )}
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.documentRowRemove}
                                onPress={() => handleDocumentRemove(doc.id)}
                              >
                                <XIcon width={14} height={14} color="#FFFFFF" />
                              </TouchableOpacity>
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.documentRowUpload}
                              onPress={() => handleDocumentSelect(doc.id)}
                              activeOpacity={0.7}
                            >
                              <UploadIcon width={20} height={20} color="#004080" />
                            </TouchableOpacity>
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  <Button
                    size="sm"
                    style={styles.addCommentButton}
                    onPress={handleFollowupUpdate}
                    disabled={isSubmittingFollowup}
                  >
                    <MessageSquareIcon width={16} height={16} color="#FFFFFF" />
                    <Text style={styles.addCommentButtonText}>
                      {isSubmittingFollowup ? 'Saving...' : 'Followup Update'}
                    </Text>
                  </Button>
                </KeyboardAvoidingView>
              </View>
            </>
          )}
        </Card>

        {task.status !== 'COMPLETED' && (
          <>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              {/* {task.status === 'pending' && (
            <Button style={styles.startButton}>
              <Text style={styles.buttonText}>Start Task</Text>
            </Button>
          )} */}

              {/* {task.status === 'ongoing' && ( */}
              <Button
                onPress={handleCompleteClick}
                style={styles.completeButton}
                disabled={isSubmittingComplete}
              >
                <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
                <Text style={styles.buttonText}>
                  {isSubmittingComplete ? 'Saving...' : 'Mark as Complete'}
                </Text>
              </Button>
              {/* )}   */}
              {/* <Button variant="outline" style={styles.attachButton}>
                <Text style={styles.attachButtonText}>Attach Document</Text>
              </Button> */}
              <Button
                variant="destructive"
                style={styles.escalateButton}
                onPress={handleEscalateClick}
              >
                <Text style={styles.buttonText}>Escalate Task</Text>
              </Button>
            </View>
          </>
        )}
      </KeyboardAwareScrollView>

      {/* Escalation to Management Form Modal */}
      <Modal
        visible={showEscalationForm}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowEscalationForm(false)}
      >
        <View style={styles.escalationModalOverlay}>
          {/* Toast Container - positioned above modal content */}
          {showEscalationForm && <ToastContainer toasts={toasts} onRemove={removeToast} />}
          <View style={styles.escalationModalContent}>
            <View style={styles.escalationModalHeader}>
              <View style={styles.escalationHeader}>
                <AlertTriangleIcon width={20} height={20} color="#DC2626" />
                <Text style={styles.escalationTitle}>Escalation</Text>
              </View>
              <TouchableOpacity onPress={() => {
                setShowEscalationForm(false);
                setEscalationReason('');
                setEscalationDetails('');
                setEscalationError('');
              }} style={styles.closeButton}>
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.escalationModalBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.escalationForm}>
                {/* Escalation Reason Dropdown */}
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>
                    Escalation Reason <Text style={styles.required}>*</Text>
                  </Text>
                  <TouchableOpacity
                    style={[styles.dropdown, escalationError && !escalationReason ? styles.dropdownError : null]}
                    onPress={() => setShowReasonDropdown(!showReasonDropdown)}
                  >
                    <Text
                      style={escalationReason ? styles.dropdownText : styles.dropdownPlaceholder}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {escalationReason || 'Select a reason'}
                    </Text>
                    <View style={styles.dropdownIcon}><ChevronDownIcon width={20} height={20} color="#6B7280" /></View>
                  </TouchableOpacity>

                  {/* Dropdown Modal */}
                  <DropdownModal
                    visible={showReasonDropdown}
                    onClose={() => setShowReasonDropdown(false)}
                    items={escalationReasons}
                    onSelect={(item) => handleReasonSelect(item as string)}
                    selectedValue={escalationReason}
                    width="90%"
                    maxHeight={300}
                  />
                </View>

                {/* Other Details TextArea - Only shown when "Other" is selected */}
                {escalationReason === 'Other' && (
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>
                      Please specify details <Text style={styles.required}>*</Text>
                    </Text>
                    <TextInput
                      style={[styles.textArea, escalationError && !escalationDetails.trim() ? styles.textAreaError : null]}
                      multiline
                      numberOfLines={4}
                      placeholder="Enter escalation details..."
                      placeholderTextColor="#9CA3AF"
                      value={escalationDetails}
                      onChangeText={(text) => {
                        setEscalationDetails(text);
                        setEscalationError('');
                      }}
                      textAlignVertical="top"
                    />
                  </View>
                )}

                {/* Error Message */}
                {escalationError && (
                  <View style={styles.errorContainer}>
                    <AlertTriangleIcon width={16} height={16} color="#DC2626" />
                    <Text style={styles.errorText}>{escalationError}</Text>
                  </View>
                )}

                {/* Action Buttons */}
                <View style={styles.escalationActions}>
                  <Button
                    variant="outline"
                    style={styles.cancelButton}
                    onPress={() => {
                      setShowEscalationForm(false);
                      setEscalationReason('');
                      setEscalationDetails('');
                      setEscalationError('');
                    }}
                  >
                    <XIcon width={16} height={16} color="#374151" />
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </Button>
                  <Button
                    variant="destructive"
                    style={styles.submitEscalationButton}
                    onPress={validateAndSubmitEscalation}
                    disabled={isSubmittingEscalation}
                  >
                    <CheckCircle2Icon width={16} height={16} color="#FFFFFF" />
                    <Text style={styles.submitEscalationText}>
                      {isSubmittingEscalation ? 'Saving...' : 'Submit'}
                    </Text>
                  </Button>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Task Completion Confirmation Modal */}
      <Modal
        visible={showCompleteModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowCompleteModal(false)}
      >
        <View style={styles.completeModalOverlay}>
          {/* Toast Container - positioned above modal content */}
          {showCompleteModal && <ToastContainer toasts={toasts} onRemove={removeToast} />}
          <View style={styles.completeModalContent}>
            <View style={styles.completeModalHeader}>
              <CheckCircle2Icon width={24} height={24} color="#16A34A" />
              <Text style={styles.completeModalTitle}>Complete Task</Text>
            </View>

            <Text style={styles.completeModalMessage}>
              Do you want to complete this task?
            </Text>

            <View style={styles.completeModalActions}>
              <Button
                variant="outline"
                style={styles.completeModalCloseButton}
                onPress={() => setShowCompleteModal(false)}
              >
                <Text style={styles.completeModalCloseText}>Close</Text>
              </Button>
              <Button
                style={styles.completeModalConfirmButton}
                onPress={handleTaskComplete}
              >
                <Text style={styles.completeModalConfirmText}>Complete</Text>
              </Button>
            </View>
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

      <GRNResultModal
        visible={showResultModal}
        type={resultModalType}
        title={resultModalTitle}
        message={resultModalMessage}
        onOk={() => {
          setShowResultModal(false);
          if (resultModalType === 'success') {            
              router.back();
          }
          // On error, just close the modal and stay on the page
        }}
      />

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  notFoundContainer: {
    flex: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    gap: 16,
  },
  notFoundText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
  },
  notFoundSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 8,
  },
  notFoundButton: {
    marginTop: 8,
    minWidth: 120,
  },
  header: {
    padding: 12,
    backgroundColor: '#004080',
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  flex1: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scrollContent: {
    flex: 1,
  },
  content: {
    padding: 8,
    paddingBottom: 10,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
    backgroundColor: '#FEF2F2',
    padding: 16,
    marginBottom: 8,
  },
  warningCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F97316',
    backgroundColor: '#FFF7ED',
    padding: 16,
    marginBottom: 8,
  },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  overdueText: {
    fontSize: 14,
    color: '#991B1B',
    flex: 1,
  },
  warningText: {
    fontSize: 14,
    color: '#9A3412',
    flex: 1,
  },
  boldText: {
    fontWeight: '600',
  },
  card: {
    padding: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitleWithIcon: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 0,
    lineHeight: 20,
  },
  infoList: {
    gap: 0,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'right',
    flex: 1,
  },
  descriptionText: {
    maxWidth: '60%',
  },
  overdueValue: {
    color: '#DC2626',
  },
  separator: {
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  relatedBillCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  billName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 4,
  },
  billNumber: {
    fontSize: 12,
    color: '#6B7280',
  },
  billMeta: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  billMetaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  viewBillButton: {
    marginTop: 12,
    height: 32,
  },
  viewBillText: {
    fontSize: 12,
    color: '#374151',
  },
  commentsList: {
    // marginBottom: 16,
    maxHeight: '80%',
  },
  commentsListContent: {
    gap: 5,
    // paddingBottom: 8,
  },
  commentItem: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#003366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  commentDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  commentText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  noCommentsContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  noCommentsText: {
    fontSize: 14,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  addCommentSection: {
    gap: 8,
  },
  commentInput: {
    minHeight: 80,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
    textAlignVertical: 'top',
    marginBottom: 8,
  },
  addCommentButton: {
    backgroundColor: '#003366',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addCommentButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  actionButtons: {
    gap: 8,
  },
  startButton: {
    height: 48,
    backgroundColor: '#2563EB',
  },
  completeButton: {
    height: 48,
    backgroundColor: '#16A34A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  attachButton: {
    height: 48,
  },
  escalateButton: {
    height: 48,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  attachButtonText: {
    fontSize: 16,
    color: '#374151',
  },
  escalationModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
  },
  escalationModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  escalationModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  escalationModalBody: {
    paddingHorizontal: 16,
  },
  escalationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  escalationTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  escalationForm: {
    gap: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
  formGroup: {
    gap: 6,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  required: {
    color: '#DC2626',
  },
  dropdown: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 48,
  },
  dropdownError: {
    borderColor: '#DC2626',
    borderWidth: 2,
  },
  dropdownText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  dropdownPlaceholder: {
    fontSize: 14,
    color: '#9CA3AF',
    flex: 1,
  },
  dropdownIcon: {
    marginLeft: 8,
  },
  textArea: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: '#1F2937',
    minHeight: 100,
  },
  textAreaError: {
    borderColor: '#DC2626',
    borderWidth: 2,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#DC2626',
  },
  errorText: {
    fontSize: 14,
    color: '#991B1B',
    flex: 1,
  },
  escalationActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  cancelButton: {
    flex: 1,
    height: 48,
    borderColor: '#D1D5DB',
    backgroundColor: '#F3F4F6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cancelButtonText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  submitEscalationButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitEscalationText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  completeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  completeModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '100%',
    maxWidth: 400,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  completeModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  completeModalTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  completeModalMessage: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 24,
    lineHeight: 24,
  },
  completeModalActions: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  completeModalCloseButton: {
    flex: 1,
    height: 44,
    borderColor: '#D1D5DB',
    backgroundColor: '#F3F4F6',
  },
  completeModalCloseText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  completeModalConfirmButton: {
    flex: 1,
    height: 44,
    backgroundColor: '#16A34A',
  },
  completeModalConfirmText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  documentUploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 12,
  },
  documentLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  documentRowContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  documentRowUpload: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#004080',
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentRowWithFile: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  documentImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#004080',
    backgroundColor: '#F3F4F6',
  },
  documentRowImage: {
    width: 40,
    height: 40,
  },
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
});
