import { EyeIcon } from '@/components/svg';
import PlusIcon from '@/components/svg/PlusIcon';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { escalationAPI } from '@/services/api/postAPI';
import { insertByKey, selectByKey } from '@/services/sqlitedb/db';
import { formatIndianAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { getCallableNumber } from '@/utils/phone';
// import * as Location from 'expo-location';
import React, { useEffect, useMemo, useState } from 'react';
import { BackHandler, Linking, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import TaskDetail from '../(tasks)/TaskDetail';
import AlertTriangleIcon from '../../../components/svg/AlertTriangleIcon';
import ArrowLeftIcon from '../../../components/svg/ArrowLeftIcon';
import CalendarIcon from '../../../components/svg/CalendarIcon';
import CheckCircle2Icon from '../../../components/svg/CheckCircle2Icon';
import ChevronDownIcon from '../../../components/svg/ChevronDownIcon';
import ChevronRightIcon from '../../../components/svg/ChevronRightIcon';
import ClockIcon from '../../../components/svg/ClockIcon';
import HistoryIcon from '../../../components/svg/HistoryIcon';
import IndianRupeeIcon from '../../../components/svg/IndianRupeeIcon';
import MessageSquareIcon from '../../../components/svg/MessageSquareIcon';
import PaperclipIcon from '../../../components/svg/PaperclipIcon';
import PhoneIcon from '../../../components/svg/PhoneIcon';
import UserIcon from '../../../components/svg/UserIcon';
import UsersIcon from '../../../components/svg/UsersIcon';
import XIcon from '../../../components/svg/XIcon';
import { Badge } from '../../../components/ui/badge';
import { Button } from '../../../components/ui/button';
import { Card } from '../../../components/ui/card';
import { DropdownModal } from '../../../components/ui/dropdown-modal';
import { ToastContainer, useToast } from '../../../components/ui/toast';
import { escalationReasons } from '../../../data/mockData';
import { Bill, BillFollowupUpdate, BillTask, Task } from '../../../types';
// import { ensureLocationEnabled } from '../../../utils/location';
import DelayReasonsDialog from './(dialogue)/DelayReasonsDialog';
import DepartmentContactSheet from './(dialogue)/DepartmentContactSheet';
import { useRouter, useLocalSearchParams } from 'expo-router';


interface BillDetailProps {
  onBack: () => void;
  onNavigateToDocuments?: (projectName: string, billNumber: string) => void;
  onNavigateToHindranceTasks: (billId: string, projectId: string) => void;
  onNavigateToTaskSequence?: (billId: string) => void;
}

export default function BillDetail({ onNavigateToDocuments }: BillDetailProps) {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const [showDelayDialog, setShowDelayDialog] = useState(false);
  const [showContactSheet, setShowContactSheet] = useState(false);
  const [showEscalationForm, setShowEscalationForm] = useState(false);
  const [escalationReason, setEscalationReason] = useState('');
  const [escalationDetails, setEscalationDetails] = useState('');
  const [showReasonDropdown, setShowReasonDropdown] = useState(false);
  const [escalationError, setEscalationError] = useState('');
  const [showUpdateProgress, setShowUpdateProgress] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const { toasts, showToast, removeToast } = useToast();

  // Get user data from context
  const { user } = useUserContext();

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isSubmittingEscalation, setIsSubmittingEscalation] = useState(false);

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

  // Memoize database queries to prevent re-running on every render
  // Only refresh when sync completes (syncCounter changes)
  // const bills = useMemo(() =>
  //   selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as Bill[],
  //   [user?.mailid, user?.rolename, user?.rolename, user?.mailid, syncCounter]
  // );

  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as Bill[];

  // Memoize bill lookup
  const bill = useMemo(() =>
    bills.find(b => b.id === billId),
    [bills, billId]
  );

  // Memoize bill tasks query
  // const billTasks = useMemo(() =>
  //   selectByKey('select_bill_tasklist', [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber]) as BillTask[] || [],
  //   [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber, syncCounter]
  // );

  const billTasks: BillTask[] = selectByKey('select_bill_tasklist', [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber]) as BillTask[];

  const hindranceTasks: Task[] = bill
    ? (selectByKey('select_hindrances_list', [
        user?.mailid, bill.projectName, bill.billNumber, user?.rolename,
        user?.rolename, user?.mobilenumber, user?.mailid,
      ]) as Task[])
    : [];

  // Memoize bill assigned to query - depends on bill data
  // const billAssignedTo = useMemo(() =>
  //   bill?.billNumber && bill?.projectName
  //     ? (selectByKey('select_billassignedto', [user?.mailid, bill.billNumber, bill.projectName, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber]) as { name: string, mobileNumber: string }[] || [])
  //     : [],
  //   [bill?.billNumber, bill?.projectName, user?.mailid, user?.rolename, user?.rolename, user?.mailid, syncCounter]
  // );

  const billAssignedTo: { name: string, mobileNumber: string }[] = selectByKey('select_billassignedto', [
    bill?.billNumber, bill?.projectName,
  ]) as { name: string, mobileNumber: string }[];

  const billFollowupUpdates: BillFollowupUpdate[] = selectByKey('select_billfollowupupdates', [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid]) as BillFollowupUpdate[];

  // Memoize bill followup updates query
  // const billFollowupUpdates = useMemo(() =>
  //   selectByKey('select_billfollowupupdates', [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid]) as BillFollowupUpdate[] || [],
  //   [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid, syncCounter]
  // );

  // Date formatting for escalation
  const now = new Date();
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
  //       // Location will be fetched when needed in validateAndSubmitEscalation
  //     }
  //   };

  //   getCurrentLocation();
  // }, []);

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

    if (!bill) {
      showToast('Bill information not found. Please try again.', 'error');
      return;
    }

    // console.log('Location permission called');
    // const locationEnabled = await ensureLocationEnabled();
    // if (!locationEnabled) {
    //   showToast('Location is required to submit the Escalation.', 'error');
    //   return;
    // }


    setIsSubmittingEscalation(true);

    // Get current location before submitting
    // let currentLatitude = latitude;
    // let currentLongitude = longitude;
    const currentLatitude = null;
    const currentLongitude = null;

    try {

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
      //     console.warn('Could not get location:', locationError);
      //   }
      // }

      // Prepare escalation data for bill
      const escalationData = {
        project_id: bill.projectmastid, // Using projectName as project_id
        bill_id: bill.billNumber,
        created_by: user?.mailid,
        created_on: created_on,
        remarks: escalationReason === 'Other' ? escalationDetails : '',
        reason: escalationReason,
        type: 'BILL',
        latitude: currentLatitude,
        longitude: currentLongitude,
        taskid: ''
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
            bill.projectmastid,
            bill.billNumber,
            user?.mailid,
            created_on,
            escalationReason === 'Other' ? escalationDetails : '',
            escalationReason,
            'BILL',
            currentLatitude,
            currentLongitude,
            null,
            0,
            created_on,
          ]
        );
        showToast('Escalation Saved locally. Will sync when online.', 'success');
      }
    } catch (error) {
      const result = insertByKey('insert_escalatemd_post',
        [
          bill.projectmastid,
          bill.billNumber,
          user?.mailid,
          created_on,
          escalationReason === 'Other' ? escalationDetails : '',
          escalationReason,
          'BILL',
          currentLatitude,
          currentLongitude,
          null,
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

  const handleUpdateProgressClick = () => {
    setShowUpdateProgress(!showUpdateProgress);
  };

  const handleViewTask = (taskId: string) => {
    setSelectedTaskId(taskId);
  };

  const handleBackFromTask = () => {
    setSelectedTaskId(null);
  };

  // Navigate to TaskDetail when a task is selected (in effect to avoid setState during render)
  useEffect(() => {
    if (selectedTaskId) {
      router.push({
        pathname: '/(billtrack)/(tasks)/TaskDetail',
        params: { taskId: selectedTaskId }
      });
      setSelectedTaskId(null);
    }
  }, [selectedTaskId, router]);

  if (!bill) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Bill not found</Text>
        <Button onPress={() => router.back()}>Go Back</Button>
      </View>
    );
  }

  const statusConfig: Record<string, { bgColor: string; textColor: string; borderColor: string; progress: number }> = {
    'BILL PREPARATION': { bgColor: '#FEF3C7', textColor: '#92400E', borderColor: '#FCD34D', progress: 25 },
    'BILL SUBMISSION & PASSING': { bgColor: '#DBEAFE', textColor: '#1E40AF', borderColor: '#93C5FD', progress: 50 },
    'BILL REALISATION': { bgColor: '#EDE9FE', textColor: '#6B21A8', borderColor: '#C4B5FD', progress: 75 },
    'PAYMENT': { bgColor: '#D1FAE5', textColor: '#065F46', borderColor: '#6EE7B7', progress: 100 },
  };

  const updateIcons: Record<string, any> = {
    status: HistoryIcon,
    remark: MessageSquareIcon,
    document: PaperclipIcon,
    assignment: UsersIcon,
  };

  // Task status color mapping
  const getTaskStatusColors = (status: string) => {
    const normalizedStatus = status?.toUpperCase() || '';
    if (normalizedStatus.includes('PENDING')) {
      return { bgColor: '#FEF3C7', textColor: '#92400E' }; // Yellow
    }
    if (normalizedStatus.includes('IN-PROGRESS') || normalizedStatus.includes('IN PROGRESS')) {
      return { bgColor: '#FED7AA', textColor: '#9A3412' }; // Orange
    }
    if (normalizedStatus.includes('COMPLETED')) {
      return { bgColor: '#D1FAE5', textColor: '#065F46' }; // Green
    }
    // Default
    return { bgColor: '#F3F4F6', textColor: '#374151' };
  };

  const config = statusConfig[bill.status] || statusConfig.submitted;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>{bill.projectName}</Text>
            <Text style={styles.headerSubtitle}>{bill.billNumber}</Text>
          </View>
          {bill.isOverdue === 'TRUE' && bill.status !== 'PAYMENT' && (
            <Badge variant="destructive">Overdue {bill.overdueDays} days</Badge>
          )}
          {bill.isOverdue === 'FALSE' && bill.status !== 'INITIATED' && bill.status !== 'PAYMENT' && (
            <Badge variant="green">{bill.dueDate ? Math.ceil((new Date(bill.dueDate).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)) : 0} days to go</Badge>
          )}
        </View>
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Bill Information Card */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Bill Information</Text>

            <View style={styles.infoList}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Bill ID</Text>
                <Text style={styles.infoValue}>{bill.billNumber}</Text>
              </View>
              <View style={styles.separator} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Department</Text>
                <Text style={styles.infoValue}>{bill.department}</Text>
              </View>
              <View style={styles.separator} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Amount</Text>
                <View style={styles.amountRow}>
                  <IndianRupeeIcon width={16} height={16} color="#6B7280" />
                  <Text style={styles.infoValue}>{formatIndianAmount(bill.amount)}</Text>
                </View>
              </View>
              <View style={styles.separator} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Status</Text>
                <TouchableOpacity
                  // onPress={() => setShowContactSheet(true)}
                  // disabled={true}
                  onPress={() => setShowContactSheet(true)}
                  style={[styles.statusPill, { backgroundColor: config.bgColor, borderColor: config.borderColor }]}
                >
                  <Text style={[styles.statusText, { color: config.textColor }]}>
                    {bill.status.charAt(0).toUpperCase() + bill.status.slice(1)}
                  </Text>
                  <Text style={[styles.statusInfo, { color: config.textColor }]}>ⓘ</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.separator} />

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Submitted Date</Text>
                <Text style={styles.infoValue}>
                  {bill.submittedDate ? formatDate(bill.submittedDate) : ''}
                </Text>
              </View>

              {bill.status !== 'PAYMENT' && (
                <>
                  <View style={styles.separator} />

                  <View style={styles.infoRow}>
                    <Text style={styles.infoLabel}>Due Date</Text>
                    <Text style={styles.infoValue}>
                      {bill.dueDate ? formatDate(bill.dueDate) : ''}
                    </Text>
                  </View>
                </>
              )}
              {/* <View style={styles.separator} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Last Updated</Text>
              <Text style={styles.infoValue}>{bill.lastFollowUpDate ? (bill.lastFollowUpDate) : 'N/A'}</Text>
            </View> */}
            </View>
          </Card>



          {/* Last Follow-up */}
          {bill.lastFollowUpDate !== null && (
            <Card style={styles.followUpCard}>
              <View style={styles.followUpContent}>
                <ClockIcon width={16} height={16} color="#1D4ED8" />
                <Text style={styles.followUpText}>
                  Last follow-up: {(bill.lastFollowUpDate)}
                </Text>
              </View>
            </Card>
          )}

          {/* <Accordion>
          <AccordionItem
            title={'Task List'}
            defaultOpen={false}
          >
            <View style={styles.accordionTaskContent}>
              <View style={styles.accordionTaskInfo}>
                {billTasks.length > 0 ? (
                  billTasks.map((task) => {
                    const statusColors = getTaskStatusColors(task.taskStatus);
                    const taskLabel = task.taskId || `Task ${task.taskSequence || 'N/A'}`;
                    const isOpen = openTaskId === task.id;
                    
                    // Format due date if available
                    const formatDate = (dateStr?: string) => {
                      if (!dateStr) return 'N/A';
                      try {
                        const date = new Date(dateStr);
                        return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
                      } catch {
                        return dateStr;
                      }
                    };

                    return (
                      <View key={task.id}>
                        <View style={styles.accordionTaskRow}>
                          <TouchableOpacity
                            onPress={() =>
                              setOpenTaskId(isOpen ? null : task.id)
                            }
                          >
                            <Text style={styles.accordionTaskLabel}>{taskLabel}</Text>
                          </TouchableOpacity>

                          <Text
                            style={[
                              styles.accordionTaskValueWithBg,
                              {
                                backgroundColor: statusColors.bgColor,
                                color: statusColors.textColor,
                              },
                            ]}
                          >
                            {task.taskStatus || 'Pending'}
                          </Text>
                        </View>

                        {isOpen && (
                          <View style={styles.innerAccordion}>
                            {task.dueDate && (
                              <View style={styles.innerRow}>
                                <Text style={styles.innerLabel}>Due Date</Text>
                                <Text style={styles.innerValue}>{formatDate(task.dueDate)}</Text>
                              </View>
                            )}

                            {task.taskFullName && (
                              <View style={styles.innerRow}>
                                <Text style={styles.innerLabel}>Assigned To</Text>
                                <Text style={styles.innerValue}>{task.taskFullName}</Text>
                              </View>
                            )}

                            {task.taskMobileNumber && (
                              <View style={styles.innerRow}>
                                <Text style={styles.innerLabel}>Mobile Number</Text>
                                <Text style={styles.innerValue}>{task.taskMobileNumber}</Text>
                              </View>
                            )}
                          </View>
                        )}
                      </View>
                    );
                  })
                ) : (
                  <View style={styles.noTasksContainer}>
                    <Text style={styles.noTasksText}>No tasks found for this bill</Text>
                  </View>
                )}
              </View>
            </View>
          </AccordionItem>
        </Accordion> */}

          {/* Progress Tracker */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Progress Tracker</Text>

            {/* Stage Indicators with Progress Bar */}
            <View style={styles.stageIndicatorsContainer}>
              {/* Progress Bar - positioned between circles and labels */}
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${config.progress}%`, backgroundColor: '#003366' }]}>
                </View>
              </View>

              {/* Stage Indicators */}
              <View style={styles.stageIndicators}>
                {(['Preparation', 'Submission', 'Realisation', 'Payment'] as const).map((stage, index) => {
                  const stages = ['BILL PREPARATION', 'BILL SUBMISSION & PASSING', 'BILL REALISATION', 'PAYMENT'];
                  const currentIndex = stages.indexOf(bill.status);
                  const isCompleted = index <= currentIndex;

                  return (
                    <View key={stage} style={styles.stageItem}>
                      <View style={[
                        styles.stageCircle,
                        isCompleted ? styles.stageCircleActive : styles.stageCircleInactive
                      ]}>
                        <Text style={[
                          styles.stageCircleText,
                          isCompleted ? styles.stageCircleTextActive : styles.stageCircleTextInactive
                        ]}>
                          {isCompleted ? '✓' : index + 1}
                        </Text>
                      </View>
                      <Text style={[
                        styles.stageLabel,
                        isCompleted ? styles.stageLabelActive : styles.stageLabelInactive
                      ]}>
                        {stage.charAt(0).toUpperCase() + stage.slice(1)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </Card>

          {/* Sequence List Card */}
          <Card style={[styles.card, styles.sequenceCard]}>
            <TouchableOpacity
              onPress={() => {
                router.push({
                  pathname: '/(billtrack)/(bills)/(sequence)/TaskSequence',
                  params: { billId: billId }
                });
                // if (onNavigateToTaskSequence) {
                //   onNavigateToTaskSequence(billId);
                // }
              }}
              style={styles.sequenceCardContent}
              activeOpacity={0.7}
              disabled={billTasks.length == 0}
            >
              <View style={styles.sequenceCardLeft}>
                <EyeIcon width={24} height={24} color="#003366" />
                <Text style={styles.sequenceCardTitle}>Bill Sequence</Text>
              </View>
              <View style={styles.sequenceCardRight}>
                <Text style={styles.sequenceCardCount}>{billTasks.filter((task) => task.taskStatus == 'COMPLETED').length}/{billTasks.length}</Text>
                <ChevronRightIcon width={20} height={20} color="#003366" />
              </View>
            </TouchableOpacity>
          </Card>

          {/* Hindrance Card */}
          <Card style={[styles.card, styles.hindranceCard]}>
            <TouchableOpacity
              onPress={() => router.push({
                pathname: '/(billtrack)/(bills)/(hindrance)/HindranceTaskList',
                params: { projectId: bill.projectName, billId: bill.billNumber }
              })}
              style={styles.hindranceCardContent}
              activeOpacity={0.7}
              disabled={hindranceTasks.length === 0}
            >
              <View style={styles.hindranceCardLeft}>
                <AlertTriangleIcon width={24} height={24} color="#DC2626" />
                <Text style={styles.hindranceCardTitle}>Hindrance</Text>
              </View>
              <View style={styles.hindranceCardRight}>
                <Text style={styles.hindranceCardCount}>{hindranceTasks.filter((task) => task.status === 'COMPLETED').length}/{hindranceTasks.length}</Text>
                <ChevronRightIcon width={20} height={20} color="#DC2626" />
              </View>
            </TouchableOpacity>
          </Card>
          {bill.status !== 'PAYMENT' && (
            <Button variant="outline" onPress={() => setShowDelayDialog(true)} style={styles.updateDelayButton}>
              <View style={styles.updateDelayButtonContent}>
                <PlusIcon width={24} height={24} color="#DC2626" />
                <Text style={styles.updateDelayText}>Create Hindrance Task</Text>
                <ChevronRightIcon width={24} height={24} color="#DC2626" />
              </View>
            </Button>
          )}
          {/* Delay Reason Section */}
          {/* {bill.delayReason && (
          <Card style={[styles.card, styles.delayCard]}>
            <View style={styles.delayHeader}>
              <View style={styles.delayTitleRow}>
                <AlertTriangleIcon width={20} height={20} color="#F5A623" />
                <Text style={styles.delayTitleText}>Delay Reason</Text>
              </View>
              <Badge variant="secondary" style={styles.categoryBadge}>
                {bill.delayReason.category}
              </Badge>
            </View>

            <View style={styles.delayContent}>
              <View style={styles.delayItem}>
                <Text style={styles.delayLabel}>Current Reason</Text>
                <Text style={styles.delayValue}>{bill.delayReason.reason}</Text>
              </View>
              <View style={styles.separator} />

              <View style={styles.delayItem}>
                <Text style={styles.delayLabel}>Responsible Department</Text>
                <Text style={styles.delayValue}>{bill.delayReason.responsibleDept}</Text>
              </View>
              <View style={styles.separator} />

              <View style={styles.delayItem}>
                <Text style={styles.delayLabel}>Next Action</Text>
                <Text style={styles.delayValue}>{bill.delayReason.nextAction}</Text>
              </View>
              <View style={styles.separator} />

              <View style={styles.delayInfoRow}>
                <View style={styles.delayInfoItem}>
                  <Text style={styles.delayLabel}>Action Owner</Text>
                  <View style={styles.ownerRow}>
                    <UserIcon width={12} height={12} color="#6B7280" />
                    <Text style={styles.delayValue}>{bill.delayReason.owner}</Text>
                  </View>
                </View>
                <View style={styles.delayInfoItem}>
                  <Text style={styles.delayLabel}>Expected By</Text>
                  <View style={styles.ownerRow}>
                    <CalendarIcon width={12} height={12} color="#6B7280" />
                    <Text style={styles.delayValue}>
                      {new Date(bill.delayReason.expectedResolutionDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </Text>
                  </View>
                </View>
              </View>

              <Button variant="outline" onPress={() => setShowDelayDialog(true)} style={styles.updateDelayButton}>
                <Text style={styles.updateDelayText}>Update Delay Reason</Text>
              </Button>
            </View>
          </Card>
        )} */}

          {/* Add Delay Reason if none exists */}
          {/* {!bill.delayReason && bill.status !== 'cleared' && (
          <Card style={styles.addDelayCard}>
            <View style={styles.addDelayContent}>
              <AlertTriangleIcon width={32} height={32} color="#9CA3AF" />
              <Text style={styles.addDelayText}>No delay reason recorded</Text>
              <Button variant="outline" onPress={() => setShowDelayDialog(true)} style={styles.addDelayButton}>
                <AlertTriangleIcon width={16} height={16} color="#374151" />
                <Text style={styles.addDelayButtonText}>Add Delay Reason</Text>
              </Button>
            </View>
          </Card>
        )} */}

          {/* Assigned Team */}
          <Card style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <UsersIcon width={20} height={20} color="#003366" />
              <Text style={styles.sectionTitleText}>Assigned Team Members</Text>
            </View>

            <View style={styles.teamList}>
              {billAssignedTo
                .filter(member => member?.name) // Filter out null/undefined names
                .map((member, index) => {
                  const name = member.name || '';
                  const initials = name
                    .split(' ')
                    .map(n => n[0])
                    .join('')
                    .substring(0, 2)
                    .toUpperCase() || 'NA';

                  return (
                    <View key={index} style={styles.teamMember}>
                      <View style={styles.memberAvatar}>
                        <Text style={styles.memberAvatarText}>
                          {initials}
                        </Text>
                      </View>
                      <Text style={styles.memberName}>{name}</Text>
                      {member.mobileNumber && (
                        <TouchableOpacity
                          onPress={() => {
                            const callableNumber = getCallableNumber(member.mobileNumber);
                            if (callableNumber) {
                              Linking.openURL(`tel:${callableNumber}`);
                            }
                          }}
                          style={styles.memberCallButton}
                          activeOpacity={0.7}
                        >
                          <PhoneIcon width={18} height={18} color="#003366" />
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
            </View>
          </Card>

          {/* Quick Actions */}
          <View style={styles.quickActionsRow}>
            <Button variant="outline"
              onPress={() => router.push({
                pathname: '/(billtrack)/(bills)/(documents)/DocumentList',
                params: { projectId: bill.projectmastid, billNumber: bill.billNumber }
              })}
              // disabled={true}
              style={styles.quickActionButton}>
              <PaperclipIcon width={16} height={16} color="#374151" />
              <Text style={styles.quickActionText}>View Documents</Text>
            </Button>
            {/* <Button variant="outline" style={styles.quickActionButton}>
            <MessageSquareIcon width={16} height={16} color="#374151" />
            <Text style={styles.quickActionText}>Add Remark</Text>
          </Button> */}
          </View>

          {/* Follow-up History Timeline */}
          <Card style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <HistoryIcon width={20} height={20} color="#003366" />
              <Text style={styles.sectionTitleText}>Follow-up History</Text>
            </View>

            <ScrollView
              style={styles.timelineContainer}
              contentContainerStyle={styles.timeline}
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={true}
            >
              {billFollowupUpdates.map((update, index) => {
                const Icon = updateIcons[update.taskStatus] || HistoryIcon;
                const isLast = index === billFollowupUpdates.length - 1;

                return (
                  <View key={update.id} style={styles.timelineItem}>
                    <View style={styles.timelineIconCol}>
                      <View style={styles.timelineIcon}>
                        <Icon width={16} height={16} color="#003366" />
                      </View>
                      {!isLast && <View style={styles.timelineLine} />}
                    </View>

                    <View style={styles.timelineContent}>
                      {/* First row: Task status */}
                      {(() => {
                        const statusColors = getTaskStatusColors(update.taskStatus);
                        return (
                          <View style={[styles.timelineStatusRow, { backgroundColor: statusColors.bgColor }]}>
                            <Text style={[styles.timelineStatusText, { color: statusColors.textColor }]}>
                              {update.taskStatus}
                            </Text>
                          </View>
                        );
                      })()}

                      {/* Comment text */}
                      {update.taskId && <Text style={styles.timelineText1}>{update.taskId}</Text>}
                      <Text style={styles.timelineText}>{update.taskComment}</Text>

                      {/* Second row: Created by */}
                      <View style={styles.timelineMetaRow}>
                        <UserIcon width={12} height={12} color="#6B7280" />
                        <Text style={styles.metaText}>{update.createdBy}</Text>
                      </View>

                      {/* Third row: Created on */}
                      <View style={styles.timelineMetaRow}>
                        <CalendarIcon width={12} height={12} color="#6B7280" />
                        <Text style={styles.metaText}>{update.createdOn}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}

              {billFollowupUpdates.length === 0 && (
                <Text style={styles.noUpdatesText}>No updates yet</Text>
              )}
            </ScrollView>
          </Card>

          {/* Action Buttons */}
          {bill.status !== 'PAYMENT' && (
            <View style={styles.actionButtons}>
              <Button
                style={styles.primaryActionButton}
                onPress={handleUpdateProgressClick}
              >
                <Text style={styles.primaryActionText}>Update Progress</Text>
              </Button>
              {/* <Button variant="outline" style={styles.secondaryActionButton}>
            <Text style={styles.secondaryActionText}>Reassign Team</Text>
          </Button> */}
              <Button
                variant="destructive"
                style={styles.escalateActionButton}
                onPress={handleEscalateClick}
              >
                <Text style={styles.escalateActionText}>Escalate to Management</Text>
              </Button>
            </View>
          )}

          {/* Tasks Popup Modal */}
          <Modal
            visible={showUpdateProgress}
            transparent={true}
            animationType="slide"
            onRequestClose={() => setShowUpdateProgress(false)}
          >
            <View style={styles.tasksModalOverlay}>
              <TouchableOpacity
                activeOpacity={1}
                style={styles.tasksModalBackdrop}
                onPress={() => setShowUpdateProgress(false)}
              />
              <View style={styles.tasksModalContent}>
                <View style={styles.tasksModalHeader}>
                  <Text style={styles.tasksModalTitle}>Select a Task</Text>
                  <TouchableOpacity
                    onPress={() => setShowUpdateProgress(false)}
                    style={styles.closeButton}
                    activeOpacity={0.7}
                  >
                    <XIcon width={24} height={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  style={styles.tasksModalList}
                  showsVerticalScrollIndicator={false}
                >
                  {billTasks.length > 0 ? (
                    [...billTasks]
                      .sort((a, b) => {
                        const seqA = parseInt(a.taskSequence) || 0;
                        const seqB = parseInt(b.taskSequence) || 0;
                        return seqA - seqB;
                      })
                      .map((task, index, sortedTasks) => {
                        // Task status color mapping
                        const getTaskStatusColors = (status: string) => {
                          const normalizedStatus = status?.toUpperCase() || '';
                          if (normalizedStatus.includes('PENDING')) {
                            return { bgColor: '#FEF3C7', textColor: '#92400E' }; // Yellow
                          }
                          if (normalizedStatus.includes('IN-PROGRESS') || normalizedStatus.includes('IN PROGRESS')) {
                            return { bgColor: '#FED7AA', textColor: '#9A3412' }; // Orange
                          }
                          if (normalizedStatus.includes('COMPLETED')) {
                            return { bgColor: '#D1FAE5', textColor: '#065F46' }; // Green
                          }
                          // Default
                          return { bgColor: '#F3F4F6', textColor: '#374151' };
                        };

                        const statusColors = getTaskStatusColors(task.taskStatus);

                        return (
                          <TouchableOpacity
                            key={task.id}
                            style={[
                              styles.taskModalItem,
                              index === sortedTasks.length - 1 && styles.taskModalItemLast
                            ]}
                            onPress={() => {
                              setShowUpdateProgress(false);
                              handleViewTask(task.id);
                            }}
                            activeOpacity={0.7}
                          >
                            <View style={styles.taskModalContent}>
                              <Badge style={styles.taskSequenceBadge}>
                                <Text style={styles.taskSequenceBadgeText}>{task?.taskSequence}</Text>
                              </Badge>
                              <View style={styles.taskModalInfo}>
                                <Text style={styles.taskModalName}>{task?.taskId}</Text>
                                {task.taskStatus && (
                                  <View style={[styles.taskStatusBadge, { backgroundColor: statusColors.bgColor }]}>
                                    <Text style={[styles.taskStatusText, { color: statusColors.textColor }]}>
                                      {task.taskStatus}
                                    </Text>
                                  </View>
                                )}
                              </View>
                            </View>
                            <ChevronRightIcon width={20} height={20} color="#6B7280" />
                          </TouchableOpacity>
                        );
                      })
                  ) : (
                    <View style={styles.noTasksModalContainer}>
                      <Text style={styles.noTasksModalText}>No tasks found for this bill</Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>
          </Modal>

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

        </View>
      </ScrollView>

      <DelayReasonsDialog
        open={showDelayDialog}
        onClose={() => setShowDelayDialog(false)}
        billId={bill.id}
        billName={bill.projectName}
      />

      <DepartmentContactSheet
        open={showContactSheet}
        onClose={() => setShowContactSheet(false)}
        billNumber={bill.billNumber}
        projectName={bill.projectName}
        currentStatus={bill.status}
        stages={bill.stages}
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
  scrollContent: {
    flex: 1,
  },
  notFoundContainer: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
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
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  content: {
    padding: 8,
    // paddingBottom: 100,
  },
  card: {
    padding: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937'
  },
  sectionTitleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  infoList: {
    gap: 0,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusInfo: {
    fontSize: 10,
  },
  separator: {
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  stageIndicatorsContainer: {
    position: 'relative',
    paddingTop: 16,
    paddingBottom: 20,
  },
  progressBarBg: {
    position: 'absolute',
    top: 32,
    left: 16,
    right: 16,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
    zIndex: 0,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  stageIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    position: 'relative',
    zIndex: 1,
  },
  stageItem: {
    alignItems: 'center',
  },
  stageCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stageCircleActive: {
    backgroundColor: '#003366',
  },
  stageCircleInactive: {
    backgroundColor: '#E5E7EB',
  },
  stageCircleText: {
    fontSize: 12,
    fontWeight: '600',
  },
  stageCircleTextActive: {
    color: '#FFFFFF',
  },
  stageCircleTextInactive: {
    color: '#9CA3AF',
  },
  stageLabel: {
    fontSize: 10,
  },
  stageLabelActive: {
    color: '#1F2937',
  },
  stageLabelInactive: {
    color: '#9CA3AF',
  },
  sequenceCard: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#9CA3AF',
    height: 48,
    justifyContent: 'center',
  },
  sequenceCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sequenceCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sequenceCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
  },
  sequenceCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sequenceCardCount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#003366',
  },
  hindranceCard: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#DC2626',
    height: 48,
    justifyContent: 'center',
  },
  hindranceCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hindranceCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hindranceCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  hindranceCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hindranceCardCount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#DC2626',
  },
  delayCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#F97316',
  },
  delayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  delayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  delayTitleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  categoryBadge: {
    backgroundColor: '#FED7AA',
  },
  delayContent: {
    gap: 0,
  },
  delayItem: {
    paddingVertical: 8,
  },
  delayLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  delayValue: {
    fontSize: 14,
    color: '#1F2937',
  },
  delayInfoRow: {
    flexDirection: 'row',
    gap: 16,
    paddingVertical: 8,
  },
  delayInfoItem: {
    flex: 1,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  updateDelayButton: {
    height: 48,
    marginBottom: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: 10,
  },
  updateDelayButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  updateDelayText: {
    color: '#DC2626',
    fontWeight: '600',
    fontSize: 16,
    flex: 1,
    marginLeft: 8,
  },
  addDelayCard: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
  },
  addDelayContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  addDelayText: {
    fontSize: 14,
    color: '#6B7280',
    marginVertical: 12,
  },
  addDelayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addDelayButtonText: {
    color: '#374151',
  },
  followUpCard: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    padding: 16,
    marginBottom: 8,
  },
  followUpContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  followUpText: {
    fontSize: 14,
    color: '#1E3A8A',
  },
  teamList: {
    gap: 8,
  },
  teamMember: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#003366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  memberName: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  memberCallButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 'auto',
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  quickActionButton: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
  },
  quickActionText: {
    fontSize: 14,
    color: '#374151',
  },
  timelineContainer: {
    maxHeight: 300,
  },
  timeline: {
    gap: 0,
    paddingRight: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineIconCol: {
    alignItems: 'center',
  },
  timelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,

    backgroundColor: 'rgba(0,51,102,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineText: {
    fontSize: 14,
    color: '#333941',
    marginBottom: 4,
  },
  timelineText1: {
    fontSize: 14,
    color: '#1F2937',
    marginBottom: 4,
    fontWeight: '600',
  },
  timelineStatusRow: {
    marginBottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  timelineStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  timelineMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  timelineMeta: {
    flexDirection: 'row',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  noUpdatesText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 16,
  },
  actionButtons: {
    gap: 8,
  },
  primaryActionButton: {
    height: 48,
    backgroundColor: '#003366',
  },
  primaryActionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  escalateActionButton: {
    height: 48,
  },
  escalateActionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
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
    paddingRight: 8,
  },
  dropdownPlaceholder: {
    fontSize: 14,
    color: '#9CA3AF',
    flex: 1,
    paddingRight: 8,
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
  tasksModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  tasksModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  tasksModalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  tasksModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tasksModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  tasksModalList: {
    paddingHorizontal: 16,
    maxHeight: 500,
  },
  taskModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  taskModalItemLast: {
    borderBottomWidth: 0,
  },
  taskModalContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  taskSequenceBadge: {
    backgroundColor: '#003366',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskSequenceBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  taskModalName: {
    fontSize: 16,
    color: '#1F2937',
    flex: 1,
    marginRight: 8,
  },
  taskModalInfo: {
    flex: 1,
    gap: 6,
  },
  taskStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  taskStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  noTasksModalContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  noTasksModalText: {
    fontSize: 14,
    color: '#6B7280',
  },
  accordionTaskContent: {
    padding: 0,
  },
  accordionTaskInfo: {
    gap: 8,
  },
  accordionTaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  accordionTaskLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
  },
  accordionTaskValueWithBg: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    overflow: 'hidden',
  },
  innerAccordion: {
    paddingVertical: 12,
    paddingLeft: 16,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  innerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  innerLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  innerValue: {
    fontSize: 13,
    color: '#1F2937',
    flex: 1,
    textAlign: 'right',
  },
  noTasksContainer: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noTasksText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});
