import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import DocumentList from '../(billtrack)/(bills)/(documents)/DocumentList';
import TaskSequence from '../(billtrack)/(bills)/(sequence)/TaskSequence';
import BillDetail from '../(billtrack)/(bills)/BillDetail';
import BillList from '../(billtrack)/(bills)/BillList';
import AdhocTaskList from '../(billtrack)/(dashboards)/(adhoc)/AdhocTaskList';
import EscalatedList from '../(billtrack)/(dashboards)/(escalated)/EscalatedList';
import HindranceMDTaskList from '../(billtrack)/(dashboards)/(hindrance)/HindranceTaskList';
import DashboardMD from '../(billtrack)/(dashboards)/DashboardMD';
import HindranceTaskDetail from '../(billtrack)/(hindrance)/HindranceTaskDetail';
import HindranceTaskList from '../(billtrack)/(hindrance)/HindranceTaskList';
import NotificationsList from '../(billtrack)/(notifications)/NotificationsList';
import PreambleList from '../(billtrack)/(preamble)/PreambleList';
import ReportsBillList from '../(billtrack)/(reports)/(bills)/BillList';
import ReportsTaskList from '../(billtrack)/(reports)/(tasks)/TaskList';
import Reports from '../(billtrack)/(reports)/Reports';
import TaskDetail from '../(billtrack)/(tasks)/TaskDetail';
import TaskList from '../(billtrack)/(tasks)/TaskList';
import BottomNav from '../(tabs)/BillTrack';

import { ExitAppModal } from '@/components/ui/exit-app-modal';
import NetworkStatusIndicator from '@/components/ui/NetworkStatusIndicator';
import { useUserContext } from '@/context/UserContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { useSyncListener } from '@/hooks/useSyncListener';
import { BillStatus, Document, HindranceTaskAllocation } from '@/types';

type NavItem = 'bills' | 'preamble' | 'tasks' | 'reports' | 'hindrance';

type ViewState =
  | { type: 'nav'; projectId?: string }
  | { type: 'bill-detail'; data: string }
  | { type: 'task-detail'; data: string }
  | { type: 'task-sequence'; data: string }
  | { type: 'dashboard' }
  | { type: 'preamble' }
  | { type: 'bill-scanner' }
  | { type: 'notifications' }
  | { type: 'documents'; data: { projectName: string; billNumber: string } }
  | { type: 'document-viewer'; data: Document }
  | { type: 'hindrance-tasks'; data: { projectId: string; billId: string } }
  | { type: 'hindrance-tasks-all'; projectId?: string }
  | { type: 'hindrance-task-detail'; data: { taskId: string; projectId: string; billId: string } }
  | { type: 'adhoc-tasks'; projectId?: string }
  | { type: 'escalated-list' }
  | { type: 'reports-task-list'; data: { taskId: string } }
  | { type: 'reports-bill-list'; data: { departmentId?: string; projectId?: string } }
  | {
    type: 'hindrance-add'; data: {
      billNo: string; billAmount: number; hindranceFormData?: {
        projectid: string;
        priority: string;
        jobdetails: string;
        duedate: string;
        hindrancetype: string;
        billid: string;
        billamount: number;
        taskallocations: HindranceTaskAllocation[];
      }; editingTaskId?: string
    }
  };

interface BillTrackProps {
  onBack?: () => void;
  onLogout?: () => void;
}

type NavigationState = {
  viewState: ViewState;
  activeTab: NavItem | null;
};

export default function BillTrack({ onBack, onLogout }: BillTrackProps) {
  const router = useRouter();
  const syncCounter = useSyncListener();
  const { user } = useUserContext();
  const { isNavItemVisible } = useRolePermissions();
  const [userRole, setUserRole] = useState<string>('md');
  const [activeTab, setActiveTab] = useState<NavItem | null>(null);
  const [viewState, setViewState] = useState<ViewState>({ type: 'dashboard' });

  const [billListInitialFilter, setBillListInitialFilter] = useState<BillStatus | 'all' | null>(null);
  const [billListInitialOverdueFilter, setBillListInitialOverdueFilter] = useState<boolean | null>(null);
  const [taskListInitialSearchQuery, setTaskListInitialSearchQuery] = useState<string | null>(null);
  const [navigationHistory, setNavigationHistory] = useState<NavigationState[]>([]);
  const [showExitModal, setShowExitModal] = useState(false);

  const isMainNavScreen = ['nav', 'dashboard'].includes(viewState.type);
  const pushToHistory = (currentViewState: ViewState, currentTab: NavItem | null) => {
    setNavigationHistory(prev => [...prev, { viewState: currentViewState, activeTab: currentTab }]);
  };

  /* ===============================
     HARDWARE / GESTURE BACK
  =============================== */
  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      if (onBack) {
        onBack();
        return true;
      }
      return false;
    };

    const handler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => handler.remove();
  }, [router, onBack]);

  /* ===============================
     NAVIGATION HANDLERS
  =============================== */
  const handleBackToNav = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      setViewState({ type: 'nav' });
    }
  };

  const handleNavigateToBill = (billId: string) => {
    // Block navigation if user has no permissions
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'bill-detail', data: billId });
  };

  const handleNavigateToHome = () => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'dashboard' });
    setActiveTab(null as any); // Clear active tab indicator on dashboard
  };

  const handleNavigateToPreamble = () => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'preamble' });
  };


  const handleNavigateToTask = (taskIdOrData: string | {
    projectid: string;
    priority: string;
    jobdetails: string;
    duedate: string;
    hindrancetype: string;
    billid: string;
    billamount: number;
    taskallocations: HindranceTaskAllocation[];
    editingTaskId?: string;
  }) => {
    pushToHistory(viewState, activeTab);
    if (typeof taskIdOrData === 'string') {
      setViewState({ type: 'task-detail', data: taskIdOrData });
    } else {
      // Navigate to HindranceAdd with all bill-related tasks for editing
      setViewState({
        type: 'hindrance-add',
        data: {
          billNo: taskIdOrData.billid,
          billAmount: taskIdOrData.billamount,
          hindranceFormData: taskIdOrData,
          editingTaskId: taskIdOrData.editingTaskId,
        },
      });
    }
  };

  const handleNavigateToTasks = () => {
    pushToHistory(viewState, activeTab);
    setActiveTab('tasks');
    setViewState({ type: 'nav' });
  };

  const handleNavigateToBillScanner = () => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'bill-scanner' });
  };

  const handleNavigateToNotifications = () => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'notifications' });
  };

  const handleNavigateToDocuments = (projectName: string, billNumber: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'documents', data: { projectName, billNumber } });
  };

  const handleNavigateToBillList = (statusFilter?: BillStatus | 'all', overdueFilter?: boolean) => {
    pushToHistory(viewState, activeTab);
    setBillListInitialFilter(statusFilter || null);
    setBillListInitialOverdueFilter(overdueFilter !== undefined ? overdueFilter : null);
    setActiveTab('bills');
    setViewState({ type: 'nav' });
  };

  const handleNavigateToTaskList = (searchQuery?: string, taskId?: string) => {
    pushToHistory(viewState, activeTab);
    if (taskId) {
      setViewState({ type: 'reports-task-list', data: { taskId } });
    } else {
      setTaskListInitialSearchQuery(searchQuery || null);
      setActiveTab('tasks');
      setViewState({ type: 'nav' });
    }
  };

  const handleNavigateToReportsBillList = (departmentId?: string, projectId?: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'reports-bill-list', data: { departmentId, projectId } });
  };

  const handleNavigateToHindranceTasks = (projectId: string, billId: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'hindrance-tasks', data: { projectId, billId } });
  };

  const handleNavigateToTaskSequence = (billId: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'task-sequence', data: billId });
  };

  const handleNavigateToAllHindranceTasks = (projectId?: string) => {
    pushToHistory(viewState, activeTab);
    setActiveTab('hindrance');
    setViewState({ type: 'nav', projectId });
  };

  const handleNavigateToAdhocTasks = (projectId?: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'adhoc-tasks', projectId });
  };

  const handleNavigateToEscalatedList = () => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'escalated-list' });
  };

  const handleNavigateToModules = () => {
    if (onBack) {
      onBack();
    }
  };

  const handleNavigateToHindranceTask = (taskId: string, projectId: string, billId: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'hindrance-task-detail', data: { taskId, projectId, billId } });
  };

  const handleNavigateToHindranceTaskFromAll = (taskId: string, projectId?: string, billId?: string) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'hindrance-task-detail', data: { taskId, projectId: projectId || '', billId: billId || '' } });
  };

  const handleNavigateToHindranceAdd = (billNo: string, billAmount: number) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'hindrance-add', data: { billNo, billAmount } });
  };

  const handleNavigateToDocument = (doc: Document) => {
    pushToHistory(viewState, activeTab);
    setViewState({ type: 'document-viewer', data: doc });
  };

  // const handleTabChange = (tab: NavItem) => {
  //   // Only push to history if changing tabs (not initial load)
  //   if (activeTab !== tab) {
  //     pushToHistory(viewState, activeTab);
  //   }
  //   setActiveTab(tab);
  // };


  const handleTabChange = (tab: NavItem) => {    
    // Push current state
    pushToHistory(viewState, activeTab);

    // 🔑 IMPORTANT: leave dashboard mode
    if (viewState.type === 'dashboard') {
      setViewState({ type: 'nav' });
    }

    setActiveTab(tab);
  };

  /* ===============================
     DETAIL SCREENS
  =============================== */
  
  // Block all detail screens and navigation if user has no permissions
  // if (hasNoPermissions && accessDeniedMessage) {
  //   return (
  //     <View style={styles.container}>
  //       <Modal
  //         visible={true}
  //         transparent={true}
  //         animationType="fade"
  //         onRequestClose={() => BackHandler.exitApp()}
  //       >
  //         <View style={styles.accessDeniedModalOverlay}>
  //           <View style={styles.accessDeniedModalContainer}>
  //             <Text style={styles.accessDeniedModalTitle}>Access Denied</Text>
  //             <Text style={styles.accessDeniedModalMessage}>{accessDeniedMessage}</Text>
  //             <TouchableOpacity
  //               style={styles.accessDeniedModalButton}
  //               onPress={() => BackHandler.exitApp()}
  //               activeOpacity={0.7}
  //             >
  //               <Text style={styles.accessDeniedModalButtonText}>OK</Text>
  //             </TouchableOpacity>
  //           </View>
  //         </View>
  //       </Modal>
  //     </View>
  //   );
  // }

  if (viewState.type === 'bill-detail') {
    return (
      <BillDetail
        onBack={handleBackToNav}
        onNavigateToDocuments={handleNavigateToDocuments}
        onNavigateToHindranceTasks={handleNavigateToHindranceTasks}
        onNavigateToTaskSequence={handleNavigateToTaskSequence}
      />
    );
  }

  if (viewState.type === 'task-detail') {
    return <TaskDetail />;
  }

  if (viewState.type === 'task-sequence') {
    return <TaskSequence />;
  }

  if (viewState.type === 'notifications') {
    return (
      <NotificationsList
      />
    );
  }

  if (viewState.type === 'documents') {
    return (
      <DocumentList
      />
    );
  }

  if (viewState.type === 'hindrance-tasks') {
    return (
      <HindranceTaskList
      />
    );
  }

  if (viewState.type === 'hindrance-tasks-all') {
    return (
      <HindranceMDTaskList
      />
    );
  }

  if (viewState.type === 'hindrance-task-detail') {
    return (
      <HindranceTaskDetail
      />
    );
  }

  if (viewState.type === 'adhoc-tasks') {
    return (
      <AdhocTaskList
      />
    );
  }

  if (viewState.type === 'escalated-list') {
    return (
      <EscalatedList
      />
    );
  }


  if (viewState.type === 'reports-task-list') {
    return (
      <ReportsTaskList
      />
    );
  }

  if (viewState.type === 'reports-bill-list') {
    return (
      <ReportsBillList
      />
    );
  }

  /* ===============================
     MAIN TAB CONTENT
     =============================== */
  const renderContent = () => {

    if (viewState.type === 'dashboard') {
      if (userRole === 'md') {
        return (
          <DashboardMD
          />
        );
      }
    }


    if (viewState.type !== 'nav') {
      return null;
    }



    switch (activeTab) {
      // case 'dashboard':
      //   if (userRole === 'md') {
      //     return (
      //       <DashboardMD
      //         onNavigateToBill={handleNavigateToBill}
      //         onNavigateToNotifications={handleNavigateToNotifications}
      //         onNavigateToBillList={handleNavigateToBillList}
      //         onNavigateToAllHindranceTasks={handleNavigateToAllHindranceTasks}
      //         onNavigateToAdhocTasks={handleNavigateToAdhocTasks}
      //         onNavigateToEscalatedList={handleNavigateToEscalatedList}
      //         onNavigateToProfile={handleNavigateToProfile}
      //       />
      //     );
      //   }
      //   if (userRole === 'bill-in-charge') {
      //     return (
      //       <DashboardBillInCharge
      //         onNavigateToBill={handleNavigateToBill}
      //         onNavigateToTasks={handleNavigateToTasks}
      //         onNavigateToNotifications={handleNavigateToNotifications}
      //       />
      //     );
      //   }
      //   return (
      //     <DashboardLiaison
      //       onNavigateToBill={handleNavigateToBill}
      //       onNavigateToNotifications={handleNavigateToNotifications}
      //     />
      //   );



      case 'preamble':
        return <PreambleList /> ;
      case 'bills':
        return (
          <BillList
            onNavigateToBill={handleNavigateToBill}
            initialStatusFilter={billListInitialFilter || undefined}
            initialOverdueFilter={billListInitialOverdueFilter !== null ? billListInitialOverdueFilter : undefined}
            onFilterSet={() => {
              setBillListInitialFilter(null);
              setBillListInitialOverdueFilter(null);
            }}
          />
        );

      case 'tasks':
        return (
          <TaskList
            initialSearchQuery={taskListInitialSearchQuery || undefined}
            onSearchQuerySet={() => {
              setTaskListInitialSearchQuery(null);
            }}
          />
        );

      case 'reports':
        // Check if user has access to Reports using permissions
        const hasReportsAccess = isNavItemVisible('reports');

        if (!hasReportsAccess) {
          // Return null if no access (redirect handled by useEffect)
          return null;
        }

        return (
          <Reports
          />
        );

      case 'hindrance':
        if (userRole === 'md') {
          return (
            <HindranceMDTaskList
            />
          );
        }
        return null;

      default:
        return null;
    }
  };

  /* ===============================
     MAIN LAYOUT
  =============================== */

  return (
    <View style={styles.container}>
      {/* Network Status Indicator */}
      <NetworkStatusIndicator />

      {renderContent()}

      {/* DASHBOARD
      <View style={[styles.tabContainer, activeTab !== 'dashboard' && styles.hidden]}>
        {userRole === 'md' && (
          <DashboardMD
            onNavigateToBill={handleNavigateToBill}
            onNavigateToNotifications={handleNavigateToNotifications}
            onNavigateToBillList={handleNavigateToBillList}
            onNavigateToAllHindranceTasks={handleNavigateToAllHindranceTasks}
            onNavigateToAdhocTasks={handleNavigateToAdhocTasks}
            onNavigateToEscalatedList={handleNavigateToEscalatedList}
            onNavigateToModules={handleNavigateToModules}
            onNavigateToReportsBillList={handleNavigateToReportsBillList}
          />
        )}

        {userRole === 'bill-in-charge' && (
          <DashboardBillInCharge
            onNavigateToBill={handleNavigateToBill}
            onNavigateToTasks={handleNavigateToTasks}
            onNavigateToNotifications={handleNavigateToNotifications}
          />
        )}

        {userRole === 'liaison' && (
          <DashboardLiaison
            onNavigateToBill={handleNavigateToBill}
            onNavigateToNotifications={handleNavigateToNotifications}
          />
        )}
      </View>

      {/* BILLS */}
      {/* <View style={[styles.tabContainer, activeTab !== 'bills' && styles.hidden]}>
        <BillList
          onNavigateToBill={handleNavigateToBill}
          initialStatusFilter={billListInitialFilter || undefined}
          initialOverdueFilter={billListInitialOverdueFilter ?? undefined}
          onFilterSet={() => {
            setBillListInitialFilter(null);
            setBillListInitialOverdueFilter(null);
          }}
        />
      </View>

      {/* TASKS */}
      {/* <View style={[styles.tabContainer, activeTab !== 'tasks' && styles.hidden]}>
        <TaskList onNavigateToTask={handleNavigateToTask} />
      </View> */}

      {/* REPORTS */}
      {/* <View style={[styles.tabContainer, activeTab !== 'reports' && styles.hidden]}>
        <Reports onNavigateToBill={handleNavigateToBill} />
      </View> */}

      {/* HINDRANCE */}
      {/* <View style={[styles.tabContainer, activeTab !== 'hindrance' && styles.hidden]}>
        {userRole === 'md' && (
          <HindranceMDTaskList
            onBack={handleBackToNav}
            onNavigateToHindranceTask={handleNavigateToHindranceTaskFromAll}
          />
        )}
      </View>  */}

      {isMainNavScreen && (
        <>
          <BottomNav
            activeTab={viewState.type === 'dashboard' ? null : activeTab}
            onTabChange={handleTabChange}
          />
          {/* <FloatingActionButton
            onScanBill={handleNavigateToBillScanner}
          /> */}
        </>
      )}

      {/* Exit App Modal */}
      <ExitAppModal
        visible={showExitModal}
        onClose={() => setShowExitModal(false)}
        onConfirm={() => {
          setShowExitModal(false);
          BackHandler.exitApp();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  tabContainer: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
  accessDeniedModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  accessDeniedModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  accessDeniedModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#DC2626',
    marginBottom: 12,
    textAlign: 'center',
  },
  accessDeniedModalMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  accessDeniedModalButton: {
    backgroundColor: '#DC2626',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  accessDeniedModalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});