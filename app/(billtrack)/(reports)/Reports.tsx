import { useUserContext } from '@/context/UserContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Dimensions, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { DonutChart } from '../../../components/charts';
import AlertTriangleIcon from '../../../components/svg/AlertTriangleIcon';
import BarChart3Icon from '../../../components/svg/BarChart3Icon';
import BriefcaseIcon from '../../../components/svg/BriefcaseIcon';
import Building2Icon from '../../../components/svg/Building2Icon';
import CalendarIcon from '../../../components/svg/CalendarIcon';
import ChevronDownIcon from '../../../components/svg/ChevronDownIcon';
import ClipboardCheckIcon from '../../../components/svg/ClipboardCheckIcon';
import ExpandIcon from '../../../components/svg/ExpandIcon';
import FileTextIcon from '../../../components/svg/FileTextIcon';
import IndianRupeeIcon from '../../../components/svg/IndianRupeeIcon';
import ReceiptIcon from '../../../components/svg/ReceiptIcon';
import ShieldIcon from '../../../components/svg/ShieldIcon';
import TrendingUpIcon from '../../../components/svg/TrendingUpIcon';
import UsersIcon from '../../../components/svg/UsersIcon';
import WalletIcon from '../../../components/svg/WalletIcon';
import XIcon from '../../../components/svg/XIcon';
import { Badge } from '../../../components/ui/badge';
import { Card } from '../../../components/ui/card';
import { DropdownModal } from '../../../components/ui/dropdown-modal';
import { FullscreenChartView } from '../../../components/ui/fullscreen-chart-view';
import { Bill, BillStatus, ChartDataItem, DashboardStats, DepartmentData, DirectBills, Followup, ProjectWiseData, ProjectWiseFollowup, ProjectWiseRefundsRow1, ProjectWiseRefundsRow2, RefundsRow1, RefundsRow2, TopDelayReason } from '../../../types';
import { formatIndianAmount, refundAmount } from '../../../utils/currency';
import { useLocalSearchParams, useRouter } from 'expo-router';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const SCREEN_WIDTH = Dimensions.get('window').width;

const PROJECT_COL_WIDTH = SCREEN_WIDTH * 0.46;
const AMOUNT_COL_WIDTH = SCREEN_WIDTH * 0.30;
// const CARD_WIDTH = SCREEN_WIDTH * 0.45;
// const CARD_MARGIN = 8;
// Calculate CARD_WIDTH accounting for container padding (12*2 = 24) and gap (6)
const CARD_WIDTH = '47%';

export default function Reports() {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  // Get role-based permissions
  const { hasPermission } = useRolePermissions();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showFullscreenPieChart, setShowFullscreenPieChart] = useState(false);
  const [showFullscreenDeptChart, setShowFullscreenDeptChart] = useState(false);
  const [showFullscreenProjectChart, setShowFullscreenProjectChart] = useState(false);
  const [tooltipVisible, setTooltipVisible] = useState(false);
  const [tooltipText, setTooltipText] = useState('');
  const [criticalBillsDisplayCount, setCriticalBillsDisplayCount] = useState(10);
  const [refundsDisplayCount, setRefundsDisplayCount] = useState(10);
  const [followupDisplayCount, setFollowupDisplayCount] = useState(10);
  const [departmentDisplayCount, setDepartmentDisplayCount] = useState(10);
  const [projectDisplayCount, setProjectDisplayCount] = useState(10);
  const [selectedFollowupType, setSelectedFollowupType] = useState<string | null>(null);
  const [selectedRefundType, setSelectedRefundType] = useState<string | null>(null);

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

  // Get user data from context
  const { user } = useUserContext();

  // Memoize project filter to avoid recalculations
  const projectFilter = useMemo(() => {
    return selectedProjectId === '' || !selectedProjectId ? 'All Projects' : selectedProjectId;
  }, [selectedProjectId]);

  // Memoize all database queries - only run when projectFilter changes
  // const bills = useMemo(() => (selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) || []) as Bill[], [user?.mailid, user?.rolename, user?.rolename, user?.mailid]);

  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as Bill[];

  const allProjectList = useMemo(() => {
    const projects = selectByKey('select_projectmast', [user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mailid, user?.rolename, user?.rolename, user?.mailid]);
    if (!projects || !Array.isArray(projects)) {
      return [];
    }
    return projects.sort((a, b) => {
      const nameA = (a?.projectName || a?.id || '').toLowerCase();
      const nameB = (b?.projectName || b?.id || '').toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [user]);


  const dashboardStats: DashboardStats = selectByKey('select_dashboardstats', [
    user?.rolename, user?.rolename, user?.mailid, user?.mailid, 
    projectFilter, projectFilter,user?.rolename, user?.rolename,user?.mailid, user?.mobilenumber,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    projectFilter, projectFilter,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    projectFilter, projectFilter,projectFilter, projectFilter,user?.mailid,
    user?.rolename, user?.rolename, user?.mailid,
    //  user?.mobilenumber,
    // user?.mailid, user?.rolename, user?.rolename, user?.mailid,
    // user?.mailid, user?.rolename, user?.rolename, user?.mailid,
    // projectFilter, projectFilter, user?.mailid,
    // user?.rolename, user?.rolename, user?.mailid
  ])[0] || {};
  
  // const dashboardStats = useMemo(() => {
  //   const stats = selectByKey('select_dashboardstats', [
  //     user?.rolename, user?.rolename, user?.mailid,
  //     user?.mailid, projectFilter, projectFilter,
  //     user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
  //     user?.mailid, user?.rolename, user?.rolename, user?.mailid,
  //     user?.mailid, user?.rolename, user?.rolename, user?.mailid,
  //     projectFilter, projectFilter, user?.mailid,
  //     user?.rolename, user?.rolename, user?.mailid
    
  //   ]);
  //   if (!stats || !Array.isArray(stats) || stats.length === 0) {
  //     return {} as DashboardStats;
  //   }
  //   return (stats[0] || {}) as DashboardStats;
  // }, [projectFilter, user?.mailid, user?.rolename]);

  // const departmentData = useMemo(() => {
  //   const data = selectByKey('select_departmentwiseperformance', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  //   return Array.isArray(data) ? data : [];
  // }, [projectFilter, user?.mailid, user?.rolename]);

  const departmentData: DepartmentData[] = selectByKey('select_departmentwiseperformance', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  // const projectWiseData = useMemo(() => {
  //   const data = selectByKey('select_projectwise_bill_status', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  //   return Array.isArray(data) ? data : [];
  // }, [projectFilter, user?.mailid, user?.rolename]);

  const projectWiseData: ProjectWiseData[] = selectByKey('select_projectwise_bill_status', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  // const topDelayReasons = useMemo(() => {
  //   const data = selectByKey('select_top5_delay_reasons', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  //   return Array.isArray(data) ? data : [];
  // }, [projectFilter, user?.mailid, user?.rolename]);

  const topDelayReasons: TopDelayReason[] = selectByKey('select_top5_delay_reasons', [
    user?.mailid, projectFilter, projectFilter, user?.rolename, 
    user?.rolename, user?.mailid, user?.mobilenumber]);

  // const billStageData = useMemo(() => {
  //   const data = selectByKey('select_billstagedistribution', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  //   return Array.isArray(data) ? data : [] as ChartDataItem[];
  // }, [projectFilter, user?.mailid, user?.rolename]);

  const billStageData: ChartDataItem[] = selectByKey('select_billstagedistribution', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  // const directBills = useMemo(() => {
  //   return selectByKey('select_direct_bills', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  // }, [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  const directBills: DirectBills[] = selectByKey('select_direct_bills', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  // console.log(directBills);

  // const followup = useMemo(() => {
  //   const data = selectByKey('select_followup', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  //   return Array.isArray(data) ? data : [];
  // }, [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  // console.log(followup);

  const followup: Followup[] = selectByKey('select_followup', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  // const projectWiseFollowup = useMemo(() => {
  //   const data = selectByKey('select_projectwise_followup', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);
  //   return Array.isArray(data) ? data : [];
  // }, [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  const projectWiseFollowup: ProjectWiseFollowup[] = selectByKey('select_projectwise_followup', [user?.mailid, projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid]);

  // const check = useMemo(() => {
  //   return selectByKey('select_check', [user?.mailid]);
  // }, [user?.mailid]);
  // console.log(check);

  // Filter project-wise followup data based on selected type
  const filteredProjectWiseFollowup = useMemo(() => {
    if (!selectedFollowupType || !projectWiseFollowup || !Array.isArray(projectWiseFollowup)) {
      return [];
    }
    return projectWiseFollowup.filter((item: any) =>
      item.followuptype === selectedFollowupType
    );
  }, [projectWiseFollowup, selectedFollowupType]);

  // const refunds_row1 = useMemo(() => {
  //   const data = selectByKey('select_refunds_row1', [
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,

  //   ]);
  //   return Array.isArray(data) ? data : [];
  // }, [user?.mailid, projectFilter, user?.rolename]);

  const refunds_row1: RefundsRow1[] = selectByKey('select_refunds_row1', [
    user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,]) as RefundsRow1[];

  // const refunds_row2 = useMemo(() => {
  //   const data = selectByKey('select_refunds_row2', [
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,

  //   ]);
  //   return Array.isArray(data) ? data : [];
  // }, [user?.mailid, projectFilter, user?.rolename]);

  const refunds_row2: RefundsRow2[] = selectByKey('select_refunds_row2', [
      user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,]) as RefundsRow2[];

  // console.log(refunds_row1, refunds_row2);

  const projectWiseRefunds_row1: ProjectWiseRefundsRow1[] = selectByKey('select_refunds_by_project_row1', [
    user?.mailid,
        projectFilter,
        projectFilter,
        user?.rolename,
        user?.rolename,
        user?.mailid,
        user?.mailid,
        projectFilter,
        projectFilter,
        user?.rolename,
        user?.rolename,
        user?.mailid,
    ]) as ProjectWiseRefundsRow1[];

  // const projectWiseRefunds_row1 = useMemo(() => {
  //   const data = selectByKey('select_refunds_by_project_row1', [
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //   ]);
  //   return Array.isArray(data) ? data : [];
  // }, [user?.mailid, projectFilter, user?.rolename]);

  const projectWiseRefunds_row2: ProjectWiseRefundsRow2[] = selectByKey('select_refunds_by_project_row2', [
    user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      user?.mailid,
      projectFilter,
      projectFilter,
      user?.rolename,
      user?.rolename,
      user?.mailid,]) as ProjectWiseRefundsRow2[];

  // const projectWiseRefunds_row2 = useMemo(() => {
  //   const data = selectByKey('select_refunds_by_project_row2', [
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //     user?.mailid,
  //     projectFilter,
  //     projectFilter,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //   ]);
  //   return Array.isArray(data) ? data : [];
  // }, [user?.mailid, projectFilter, user?.rolename]);

  // console.log( projectWiseRefunds_row2);

  // Filter project-wise refund data based on selected type
  const filteredProjectWiseRefunds = useMemo(() => {
    if (!selectedRefundType) {
      return [];
    }

    // Use row1 for TOTAL and RECEIVED, row2 for TO_BE_RECEIVED and DELAYED
    let sourceData: any[] = [];
    if (selectedRefundType === 'TOTAL' || selectedRefundType === 'RECEIVED') {
      sourceData = projectWiseRefunds_row1 && Array.isArray(projectWiseRefunds_row1) ? projectWiseRefunds_row1 : [];
    } else if (selectedRefundType === 'TO_BE_RECEIVED' || selectedRefundType === 'DELAYED') {
      sourceData = projectWiseRefunds_row2 && Array.isArray(projectWiseRefunds_row2) ? projectWiseRefunds_row2 : [];
    }

    if (!sourceData || sourceData.length === 0) {
      return [];
    }

    return sourceData.map((item: any) => {
      let amount = 0;
      switch (selectedRefundType) {
        case 'TOTAL':
          amount = Number(item.totalrefamt) || 0;
          break;
        case 'RECEIVED':
          amount = Number(item.acccreditamt) || 0;
          break;
        case 'TO_BE_RECEIVED':
          amount = Number(item.tobereceivedamt) || 0;
          break;
        case 'DELAYED':
          amount = Number(item.overdueamt) || 0;
          break;
      }
      return {
        ...item,
        refundamount: amount,
      };
    }).filter((item: any) => item.refundamount > 0);
  }, [projectWiseRefunds_row1, projectWiseRefunds_row2, selectedRefundType]);

  // Memoize filtered critical bills
  const filteredCriticalBills = useMemo(() => {
    return bills.filter(b => {
      const isOverdue = b.isOverdue;
      const matchesOverdue = isOverdue === 'TRUE' || isOverdue === 'true' || String(isOverdue).toUpperCase() === 'TRUE';
      const matchesProject = projectFilter === 'All Projects' || b.projectName === projectFilter;
      const status = b.status;
      return matchesOverdue && matchesProject && status !== 'PAYMENT';
    });
  }, [bills, projectFilter]);

  // Reset display count when project filter changes
  useEffect(() => {
    setCriticalBillsDisplayCount(10);
  }, [projectFilter]);

  // Reset display count when refund type changes
  useEffect(() => {
    setRefundsDisplayCount(10);
  }, [selectedRefundType]);

  // Reset display count when followup type changes
  useEffect(() => {
    setFollowupDisplayCount(10);
  }, [selectedFollowupType]);

  // Reset display counts when project filter changes
  useEffect(() => {
    setDepartmentDisplayCount(10);
    setProjectDisplayCount(10);
  }, [projectFilter]);

  // Memoize paginated critical bills
  const paginatedCriticalBills = useMemo(() => {
    return filteredCriticalBills.slice(0, criticalBillsDisplayCount);
  }, [filteredCriticalBills, criticalBillsDisplayCount]);

  const hasMoreCriticalBills = useMemo(() => {
    return filteredCriticalBills.length > criticalBillsDisplayCount;
  }, [filteredCriticalBills.length, criticalBillsDisplayCount]);

  const overdueCount = useMemo(() => filteredCriticalBills.length, [filteredCriticalBills.length]);

  // Memoize paginated refunds
  const paginatedRefunds = useMemo(() => {
    return filteredProjectWiseRefunds.slice(0, refundsDisplayCount);
  }, [filteredProjectWiseRefunds, refundsDisplayCount]);

  const hasMoreRefunds = useMemo(() => {
    return filteredProjectWiseRefunds.length > refundsDisplayCount;
  }, [filteredProjectWiseRefunds.length, refundsDisplayCount]);

  // Memoize paginated followup
  const paginatedFollowup = useMemo(() => {
    return filteredProjectWiseFollowup.slice(0, followupDisplayCount);
  }, [filteredProjectWiseFollowup, followupDisplayCount]);

  const hasMoreFollowup = useMemo(() => {
    return filteredProjectWiseFollowup.length > followupDisplayCount;
  }, [filteredProjectWiseFollowup.length, followupDisplayCount]);

  // Memoize max values for bar charts
  const maxDeptValue = useMemo(() => {
    return departmentData.length > 0
      ? Math.max(...departmentData.map(d => d.pending + d.cleared))
      : 0;
  }, [departmentData]);

  const maxProjectValue = useMemo(() => {
    return projectWiseData.length > 0
      ? Math.max(...projectWiseData.map(p => p.pending + p.cleared))
      : 0;
  }, [projectWiseData]);

  // Memoize sorted data
  const sortedDepartmentData = useMemo(() => {
    if (!departmentData || !Array.isArray(departmentData)) {
      return [];
    }
    return [...departmentData].sort((a, b) => (b?.pending || 0) - (a?.pending || 0));
  }, [departmentData]);

  const sortedProjectWiseData = useMemo(() => {
    if (!projectWiseData || !Array.isArray(projectWiseData)) {
      return [];
    }
    return [...projectWiseData].sort((a, b) => (b?.pending || 0) - (a?.pending || 0));
  }, [projectWiseData]);

  // Memoize paginated department data
  const paginatedDepartmentData = useMemo(() => {
    return sortedDepartmentData.slice(0, departmentDisplayCount);
  }, [sortedDepartmentData, departmentDisplayCount]);

  const hasMoreDepartments = useMemo(() => {
    return sortedDepartmentData.length > departmentDisplayCount;
  }, [sortedDepartmentData.length, departmentDisplayCount]);

  // Memoize paginated project data
  const paginatedProjectWiseData = useMemo(() => {
    return sortedProjectWiseData.slice(0, projectDisplayCount);
  }, [sortedProjectWiseData, projectDisplayCount]);

  const hasMoreProjects = useMemo(() => {
    return sortedProjectWiseData.length > projectDisplayCount;
  }, [sortedProjectWiseData.length, projectDisplayCount]);

  // Memoize pie chart data
  const pieChartData = useMemo(() => {
    return billStageData
      .filter((item) => {
        const count = typeof item.count === 'number' ? item.count : Number(item.count) || 0;
        return count > 0;
      })
      .map((item) => ({
        label: item.name || '',
        value: typeof item.count === 'number' ? item.count : Number(item.count) || 0,
        color: item.fill || '#3B82F6',
      }));
  }, [billStageData]);

  // Memoize pie chart legend data
  const pieLegendData = useMemo(() => {
    return pieChartData.map((item) => ({
      name: item.label,
      value: item.value,
      color: item.color,
    }));
  }, [pieChartData]);

  // Memoize event handlers
  const handleLoadMoreCriticalBills = useCallback(() => {
    if (hasMoreCriticalBills) {
      setCriticalBillsDisplayCount(prev =>
        Math.min(prev + 10, filteredCriticalBills.length)
      );
    }
  }, [hasMoreCriticalBills, filteredCriticalBills.length]);

  const handleLoadMoreRefunds = useCallback(() => {
    if (hasMoreRefunds) {
      setRefundsDisplayCount(prev =>
        Math.min(prev + 10, filteredProjectWiseRefunds.length)
      );
    }
  }, [hasMoreRefunds, filteredProjectWiseRefunds.length]);

  const handleLoadMoreFollowup = useCallback(() => {
    if (hasMoreFollowup) {
      setFollowupDisplayCount(prev =>
        Math.min(prev + 10, filteredProjectWiseFollowup.length)
      );
    }
  }, [hasMoreFollowup, filteredProjectWiseFollowup.length]);

  const handleLoadMoreDepartments = useCallback(() => {
    if (hasMoreDepartments) {
      setDepartmentDisplayCount(prev =>
        Math.min(prev + 10, sortedDepartmentData.length)
      );
    }
  }, [hasMoreDepartments, sortedDepartmentData.length]);

  const handleLoadMoreProjects = useCallback(() => {
    if (hasMoreProjects) {
      setProjectDisplayCount(prev =>
        Math.min(prev + 10, sortedProjectWiseData.length)
      );
    }
  }, [hasMoreProjects, sortedProjectWiseData.length]);

  const handlePieSlicePress = useCallback((label: string, value: number, index: number) => {
    // Close fullscreen view if open
    if (showFullscreenPieChart) {
      setShowFullscreenPieChart(false);
    }

    // Map pie chart label to BillStatus
    // The label should match the bill stage name exactly
    const statusMap: Record<string, BillStatus | 'all'> = {
      'INITIATED': 'INITIATED',
      'BILL PREPARATION': 'BILL PREPARATION',
      'BILL SUBMISSION & PASSING': 'BILL SUBMISSION & PASSING',
      'BILL REALISATION': 'BILL REALISATION',
      'PAYMENT': 'PAYMENT',
    };

    const statusFilter = statusMap[label] || 'all';
    
    // If a project is selected, navigate to ReportsBillList with projectName
    if (selectedProjectId && selectedProjectId !== '') {
      // onNavigateToReportsBillList?.(undefined, selectedProjectId);
      router.push({
        pathname: '/(billtrack)/(reports)/(bills)/BillList',
        params: { projectId: selectedProjectId }
      });
    } else {
      // Otherwise, navigate to regular BillList with status filter
      // onNavigateToBillList?.(statusFilter);
      router.push({
        pathname: '/(billtrack)/(bills)/BillList',
        params: { initialStatusFilter: statusFilter }
      });
    }
  }, [router, selectedProjectId, showFullscreenPieChart]);

  const handleProjectSelect = useCallback((item: any) => {
    if (item && typeof item !== 'string') {
      setSelectedProjectId(item.value || item.id || '');
    } else if (typeof item === 'string') {
      setSelectedProjectId(item);
    } else if (item === null) {
      setSelectedProjectId('');
    }
    setShowProjectDropdown(false);
  }, []);

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setSelectedProjectId('');
  }, []);

  const handleTooltipPress = useCallback((text: string) => {
    if (tooltipVisible && tooltipText === text) {
      // If tooltip is already open for this project, close it
      setTooltipVisible(false);
      setTooltipText('');
    } else {
      // Otherwise, open it for the clicked project
      setTooltipText(text);
      setTooltipVisible(true);
    }
  }, [tooltipVisible, tooltipText]);

  const handleTooltipClose = useCallback(() => {
    setTooltipVisible(false);
  }, []);

  const handleDelayReasonPress = useCallback((reason: string) => {
    // reason is actually the taskId from the query (TASKID AS reason)
    // onNavigateToTaskList?.(undefined, reason);
    router.push({
      pathname: '/(billtrack)/(reports)/(tasks)/TaskList',
      params: { taskId: reason, projid: selectedProjectId || '' }
    });
  }, [router, selectedProjectId]);

  const handleDepartmentClick = useCallback((department: string) => {
    // onNavigateToReportsBillList?.(department, undefined);
    router.push({
      pathname: '/(billtrack)/(reports)/(bills)/BillList',
      params: { departmentId: department, projectId: selectedProjectId || undefined }
    });
  }, [router, selectedProjectId]);

  const handleProjectClick = useCallback((project: string) => {
    // onNavigateToReportsBillList?.(undefined, project);
    router.push({
      pathname: '/(billtrack)/(reports)/(bills)/BillList',
      params: { projectId: project }
    });
  }, [router]);

  // Memoize fullscreen chart data calculations
  const fullscreenDeptChartData = useMemo(() => {
    return sortedDepartmentData.map((dept) => {
      const total = dept.pending + dept.cleared;
      const barTotalWidth = total > 0 ? (total / maxDeptValue) * 100 : 0;
      const pendingRatio = total > 0 ? (dept.pending / total) * 100 : 0;
      const clearedRatio = total > 0 ? (dept.cleared / total) * 100 : 0;
      const pendingWidth = barTotalWidth * (pendingRatio / 100);
      const clearedWidth = barTotalWidth * (clearedRatio / 100);
      return { dept, total, barTotalWidth, pendingWidth, clearedWidth };
    });
  }, [sortedDepartmentData, maxDeptValue]);

  const fullscreenProjectChartData = useMemo(() => {
    return sortedProjectWiseData.map((project) => {
      const total = project.pending + project.cleared;
      const barTotalWidth = total > 0 ? (total / maxProjectValue) * 100 : 0;
      const pendingRatio = total > 0 ? (project.pending / total) * 100 : 0;
      const clearedRatio = total > 0 ? (project.cleared / total) * 100 : 0;
      const pendingWidth = barTotalWidth * (pendingRatio / 100);
      const clearedWidth = barTotalWidth * (clearedRatio / 100);
      return { project, total, barTotalWidth, pendingWidth, clearedWidth };
    });
  }, [sortedProjectWiseData, maxProjectValue]);

  // Memoize pie chart total
  const pieChartTotal = useMemo(() => {
    return pieChartData.reduce((sum, item) => sum + item.value, 0);
  }, [pieChartData]);

  // Memoize fullscreen department chart render
  const renderFullscreenDeptChart = useMemo(() => {
    return fullscreenDeptChartData.map(({ dept, barTotalWidth, pendingWidth, clearedWidth }) => (
      <View key={dept.department} style={styles.horizontalBarGroup}>
        <View style={styles.labelContainer}>
          <TouchableOpacity
            onPress={() => handleTooltipPress(dept.department)}
            activeOpacity={0.7}
          >
            <Text style={styles.fullscreenHorizontalBarLabel} numberOfLines={1}>{dept.department}</Text>
          </TouchableOpacity>
          {tooltipVisible && tooltipText === dept.department && (
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleTooltipClose}
              style={styles.tooltip}
            >
              <Text style={styles.tooltipText}>{dept.department}</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.fullscreenHorizontalBarContainer}>
          {dept.cleared === 0 ? (
            <View style={[styles.horizontalBar, styles.pendingBar, { width: `${barTotalWidth}%` }]}>
              <Text style={styles.fullscreenBarText}>{dept.pending}</Text>
            </View>
          ) : (
            <>
              {pendingWidth > 0 && (
                <View style={[styles.horizontalBar, styles.pendingBar, { width: `${pendingWidth}%` }]}>
                  <Text style={styles.fullscreenBarText}>{dept.pending}</Text>
                </View>
              )}
              {clearedWidth > 0 && (
                <View style={[styles.horizontalBar, styles.clearedBar, { width: `${clearedWidth}%` }]}>
                  <Text style={styles.fullscreenBarText}>{dept.cleared}</Text>
                </View>
              )}
            </>
          )}
        </View>
      </View>
    ));
  }, [fullscreenDeptChartData, tooltipVisible, tooltipText, handleTooltipPress, handleTooltipClose]);

  // Memoize fullscreen project chart render
  const renderFullscreenProjectChart = useMemo(() => {
    return fullscreenProjectChartData.map(({ project, barTotalWidth, pendingWidth, clearedWidth }) => (
      <View key={project.project} style={styles.horizontalBarGroup}>
        <View style={styles.labelContainer}>
          <TouchableOpacity
            onPress={() => handleTooltipPress(project.project)}
            activeOpacity={0.7}
          >
            <Text style={styles.fullscreenHorizontalBarLabel} numberOfLines={1}>{project.project}</Text>
          </TouchableOpacity>
          {tooltipVisible && tooltipText === project.project && (
            <TouchableOpacity
              activeOpacity={1}
              onPress={handleTooltipClose}
              style={styles.tooltip}
            >
              <Text style={styles.tooltipText}>{project.project}</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.fullscreenHorizontalBarContainer}>
          {project.cleared === 0 ? (
            <View style={[styles.horizontalBar, styles.pendingBar, { width: `${barTotalWidth}%` }]}>
              <Text style={styles.fullscreenBarText}>{project.pending}</Text>
            </View>
          ) : (
            <>
              {pendingWidth > 0 && (
                <View style={[styles.horizontalBar, styles.pendingBar, { width: `${pendingWidth}%` }]}>
                  <Text style={styles.fullscreenBarText}>{project.pending}</Text>
                </View>
              )}
              {clearedWidth > 0 && (
                <View style={[styles.horizontalBar, styles.clearedBar, { width: `${clearedWidth}%` }]}>
                  <Text style={styles.fullscreenBarText}>{project.cleared}</Text>
                </View>
              )}
            </>
          )}
        </View>
      </View>
    ));
  }, [fullscreenProjectChartData, tooltipVisible, tooltipText, handleTooltipPress, handleTooltipClose]);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Reports & Analytics</Text>
            <Text style={styles.headerSubtitle}>Bill Clearance Insights</Text>
          </View>
          {/* <BarChart3Icon width={32} height={32} color="rgba(255,255,255,0.7)" /> */}

          <TouchableOpacity
            onPress={()=>router.push({ pathname: '/(modules)/billtrack'})}
          >
            <Image
              source={require('../../../assets/images/psk_logo.png')}
              style={styles.icon}
              resizeMode="contain"
            />
          </TouchableOpacity>

        </View>
        <View style={styles.filterContainer}>
          <View style={styles.filterRow}>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowProjectDropdown(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.filterButtonText} numberOfLines={1}>
                {selectedProjectId || 'All Projects'}
              </Text>
              {selectedProjectId ? (
                <TouchableOpacity
                  onPress={handleClearProject}
                  style={styles.clearButton}
                  activeOpacity={0.7}
                >
                  <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              ) : (
                <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              )}
            </TouchableOpacity>
          </View>
          {/* <View style={styles.filterRow}>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowValuePercentageDropdown(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.filterButtonText} numberOfLines={1}>
                {selectedValuePercentage}
              </Text>
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.filterButton}
              onPress={() => setShowBillAmountDropdown(true)}
              activeOpacity={0.7}
            >
              <Text style={styles.filterButtonText} numberOfLines={1}>
                {selectedBillAmount}
              </Text>
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            </TouchableOpacity>
          </View> */}
        </View>
      </View>

      <View style={styles.content}>
        {/* Export Button */}
        {/* <Button variant="outline" style={styles.exportButton}>
          <DownloadIcon width={20} height={20} color="#374151" />
          <Text style={styles.exportButtonText}>Export Report (PDF/Excel)</Text>
        </Button> */}

        {/* Scrollable Content from Key Metrics */}
        <ScrollView
          style={styles.reportsScroll}
          contentContainerStyle={styles.reportsContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Key Metrics Summary */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Key Metrics</Text>

            <View style={styles.metricsGrid}>
              {hasPermission('REPORTS', 'R-PBILLS') && (
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#FFF4E6' }]}
                  onPress={() => {
                    if (selectedProjectId && selectedProjectId !== '') {
                      router.push({
                        pathname: '/(billtrack)/(reports)/(bills)/BillList',
                        params: { 
                          projectId: selectedProjectId
                        }
                      });
                    } else {
                      router.push({
                        pathname: '/(billtrack)/(bills)/BillList',
                        params: { 
                          initialStatusFilter: 'all'
                        }
                      });
                    }
                  }}
                  activeOpacity={0.7}
                  disabled={(dashboardStats.pendingBills || 0) === 0}
                >
                  <Text style={styles.metricLabel}>Pending Bills</Text>
                  <Text style={[styles.metricValue, { color: '#F5A623' }]}>
                    {dashboardStats.pendingBills}
                  </Text>
                  <Text style={[styles.metricAmount, { color: '#00A86B' }]}>
                    {formatIndianAmount(dashboardStats.pendingAmount || 0)}
                  </Text>
                </TouchableOpacity>
              )}

              {hasPermission('REPORTS', 'R-CLBILLS') && (
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#E6F7F0' }]}
                  // onPress={() => onNavigateToBillList?.('PAYMENT')}
                  onPress={() => router.push({
                    pathname: '/(billtrack)/(reports)/(bills)/BillList',
                    params: { initialStatusFilter: 'PAYMENT' }
                  })}
                  activeOpacity={0.7}
                  disabled={true}
                >
                  <Text style={styles.metricLabel}>Cleared Bills</Text>
                  <Text style={[styles.metricValue, { color: '#00A86B' }]}>
                    {dashboardStats.clearedBills}
                  </Text>
                  <Text style={[styles.metricAmount, { color: '#C57D09' }]}>
                    {formatIndianAmount(dashboardStats.clearedAmount || 0)}
                  </Text>
                </TouchableOpacity>
              )}

              {hasPermission('REPORTS', 'R-ADTASK') && (
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#EFF6FF' }]}
                  // onPress={() => onNavigateToAdhocTasks?.(selectedProjectId || undefined)}
                  onPress={() => router.push({
                    pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList',
                    params: { projectId: selectedProjectId || undefined }
                  })}
                  activeOpacity={0.7}
                  disabled={(dashboardStats.pendingAdhoc || 0) === 0}
                >
                  <Text style={styles.metricLabel}>Adhoc Tasks</Text>
                  <Text style={[styles.metricValue, { color: '#3B82F6' }]}>{dashboardStats.pendingAdhoc}/{dashboardStats.completedAdhoc}</Text>
                </TouchableOpacity>
              )}

              {hasPermission('REPORTS', 'R-ESC') && (
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#FEE2E2' }]}
                  // onPress={() => onNavigateToEscalatedList?.()}
                  onPress={() => router.push({
                    pathname: '/(billtrack)/(dashboards)/(escalated)/EscalatedList',
                  })}
                  activeOpacity={0.7}
                  disabled={(dashboardStats.escalatedCases || 0) === 0}
                >
                  <Text style={styles.metricLabel}>Escalations</Text>
                  <Text style={[styles.metricValue, { color: '#DC2626' }]}>{dashboardStats.escalatedCases}</Text>
                </TouchableOpacity>
              )}

              {hasPermission('REPORTS', 'R-HIND') && (
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#FEE2E2' }]}
                  // onPress={() => onNavigateToAllHindranceTasks?.(selectedProjectId || undefined)}
                  onPress={() => router.push({
                    pathname: '/(billtrack)/(dashboards)/(hindrance)/HindranceTaskList',
                    params: { projid: selectedProjectId || '' }
                  })}
                  activeOpacity={0.7}
                  disabled={(dashboardStats.hindrances || 0) === 0}
                >
                  <Text style={styles.metricLabel}>Hindrances</Text>
                  <Text style={[styles.metricValue, { color: '#DC2626' }]}>{dashboardStats.hindrances}</Text>
                </TouchableOpacity>
              )}

              {hasPermission('REPORTS', 'R-OFFINFIELD') && (
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#EFF6FF' }]}
                  onPress={() => router.push({
                    pathname: '/(billtrack)/(dashboards)/(officersfield)/MapScreen',
                    params: { projectId: selectedProjectId || undefined }
                  })}
                  activeOpacity={0.7}
                  disabled={(dashboardStats.officersinfield || 0) === 0}
                >
                  <Text style={styles.metricLabel}>Officers in Field</Text>
                  <Text style={[styles.metricValue, { color: '#3B82F6' }]}>{dashboardStats.officersinfield}</Text>
                </TouchableOpacity>
              )}
            </View>
          </Card>

          {/* Direct Bills */}
          {directBills.length > 0 && (hasPermission('REPORTS', 'R-TAGG') || hasPermission('REPORTS', 'R-RLAMT') || hasPermission('REPORTS', 'R-BLMOP') || hasPermission('REPORTS', 'R-BALAGAMT')) && (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <BriefcaseIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Direct Bills - Work Done</Text>
                </View>
              </View>

              <View style={styles.metricsGrid}>
                {(() => {
                  const totalAgreementValue = directBills.reduce((sum, bill) => {
                    const value = Number(bill.agreementvalue) || 0;
                    return isFinite(sum + value) ? sum + value : sum;
                  }, 0);
                  const totalRealisationAmt = directBills.reduce((sum, bill) => {
                    const value = Number(bill.realisationamt) || 0;
                    return isFinite(sum + value) ? sum + value : sum;
                  }, 0);
                  const totalWorkDone = directBills.reduce((sum, bill) => {
                    const value = Number(bill.workdonevalue) || 0;
                    return isFinite(sum + value) ? sum + value : sum;
                  }, 0);
                  const totalBalance = directBills.reduce((sum, bill) => {
                    const value = Number(bill.balaceworkdone) || 0;
                    return isFinite(sum + value) ? sum + value : sum;
                  }, 0);
                  const isBalancePositive = totalBalance >= 0;

                  return (
                    <>
                      {hasPermission('REPORTS', 'R-TAGG') && (
                        <View style={[styles.metricCard, { backgroundColor: '#F3E8FF' }]}>
                          <View style={styles.metricLabelRow}>
                            <FileTextIcon width={16} height={16} color="#8B5CF6" />
                            <Text style={styles.metricLabel}>Total agreement</Text>
                          </View>
                          <Text style={[styles.metricValue, { color: '#8B5CF6' }]}>
                            {formatIndianAmount(totalAgreementValue)}
                          </Text>
                        </View>
                      )}

                      {hasPermission('REPORTS', 'R-RLAMT') && (
                        <View style={[styles.metricCard, { backgroundColor: '#DBEAFE' }]}>
                          <View style={styles.metricLabelRow}>
                            <IndianRupeeIcon width={16} height={16} color="#2563EB" />
                            <Text style={styles.metricLabel}>Realisation amount</Text>
                          </View>
                          <Text style={[styles.metricValue, { color: '#2563EB' }]}>
                            {formatIndianAmount(totalRealisationAmt)}
                          </Text>
                        </View>
                      )}

                      {hasPermission('REPORTS', 'R-BLMOP') && (
                        <View style={[styles.metricCard, { backgroundColor: '#D1FAE5' }]}>
                          <View style={styles.metricLabelRow}>
                            <ClipboardCheckIcon width={16} height={16} color="#059669" />
                            <Text style={styles.metricLabel}>Billed as per MOP</Text>
                          </View>
                          <Text style={[styles.metricValue, { color: '#059669' }]}>
                            {formatIndianAmount(totalWorkDone)}
                          </Text>
                        </View>
                      )}

                      {hasPermission('REPORTS', 'R-BALAGAMT') && (
                        <View style={[styles.metricCard, {
                          backgroundColor: isBalancePositive ? '#FEF3C7' : '#FEE2E2'
                        }]}>
                          <View style={styles.metricLabelRow}>
                            <WalletIcon width={16} height={16} color={isBalancePositive ? '#D97706' : '#DC2626'} />
                            <Text style={styles.metricLabel}>Bal as per agmt.</Text>
                          </View>
                          <Text style={[styles.metricValue, {
                            color: isBalancePositive ? '#D97706' : '#DC2626'
                          }]}>
                            {formatIndianAmount(totalBalance)}
                          </Text>
                        </View>
                      )}
                    </>
                  );
                })()}
              </View>
            </Card>
          )}

          {/* Followup */}
          {followup && followup.length > 0 && followup[0] && (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <CalendarIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Followup</Text>
                </View>
              </View>

              <View style={styles.metricsGrid}>
                {(() => {
                  const followupData = followup[0];
                  const billFollowup = Number(followupData?.billfollowup) || 0;
                  const legalFollowup = Number(followupData?.legalfollowupamount) || 0;
                  const oldBillsFollowup = Number(followupData?.oldbillsfollowupamount) || 0;
                  const rasFollowup = Number(followupData?.rasfollowupamount) || 0;


                  return (
                    <>
                      {hasPermission('REPORTS', 'R-BLFOLLOW') && (
                        <TouchableOpacity
                          style={[
                            styles.metricCard,
                            {
                              backgroundColor: selectedFollowupType === 'BILL FOLLOWUP' ? '#DBEAFE' : '#E0F2FE',
                              borderWidth: selectedFollowupType === 'BILL FOLLOWUP' ? 2 : 0,
                              borderColor: '#2563EB',
                            }
                          ]}
                          onPress={() => setSelectedFollowupType(selectedFollowupType === 'BILL FOLLOWUP' ? null : 'BILL FOLLOWUP')}
                          activeOpacity={0.7}
                        >
                          <View style={styles.metricLabelRow}>
                            <ReceiptIcon width={16} height={16} color="#2563EB" />
                            <Text style={styles.metricLabel}>Bill Followup</Text>
                          </View>
                          <Text style={[styles.metricValue, { color: '#2563EB' }]}>
                            {formatIndianAmount(billFollowup)}
                          </Text>
                        </TouchableOpacity>
                      )}

                      {hasPermission('REPORTS', 'R-LGLFOLLOW') && (
                        <TouchableOpacity
                          style={[
                            styles.metricCard,
                            {
                              backgroundColor: selectedFollowupType === 'LEGAL FOLLOWUP' ? '#FDE68A' : '#FEF3C7',
                              borderWidth: selectedFollowupType === 'LEGAL FOLLOWUP' ? 2 : 0,
                              borderColor: '#D97706',
                            }
                          ]}
                          onPress={() => setSelectedFollowupType(selectedFollowupType === 'LEGAL FOLLOWUP' ? null : 'LEGAL FOLLOWUP')}
                          activeOpacity={0.7}
                        >
                          <View style={styles.metricLabelRow}>
                            <ShieldIcon width={16} height={16} color="#D97706" />
                            <Text style={styles.metricLabel}>Legal Followup</Text>
                          </View>
                          <Text style={[styles.metricValue, { color: '#D97706' }]}>
                            {formatIndianAmount(legalFollowup)}
                          </Text>
                        </TouchableOpacity>
                      )}

                      <TouchableOpacity
                        style={[
                          styles.metricCard,
                          {
                            backgroundColor: selectedFollowupType === 'OLD BILLS' ? '#EDE9FE' : '#F3E8FF',
                            borderWidth: selectedFollowupType === 'OLD BILLS' ? 2 : 0,
                            borderColor: '#8B5CF6',
                          }
                        ]}
                        onPress={() => setSelectedFollowupType(selectedFollowupType === 'OLD BILLS' ? null : 'OLD BILLS')}
                        activeOpacity={0.7}
                      >
                        <View style={styles.metricLabelRow}>
                          <FileTextIcon width={16} height={16} color="#8B5CF6" />
                          <Text style={styles.metricLabel}>Old Bills</Text>
                        </View>
                        <Text style={[styles.metricValue, { color: '#8B5CF6' }]}>
                          {formatIndianAmount(oldBillsFollowup)}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.metricCard,
                          {
                            backgroundColor: selectedFollowupType === 'RAS' ? '#CCFBF1' : '#D1FAE5',
                            borderWidth: selectedFollowupType === 'RAS' ? 2 : 0,
                            borderColor: '#059669',
                          }
                        ]}
                        onPress={() => setSelectedFollowupType(selectedFollowupType === 'RAS' ? null : 'RAS')}
                        activeOpacity={0.7}
                      >
                        <View style={styles.metricLabelRow}>
                          <BriefcaseIcon width={16} height={16} color="#059669" />
                          <Text style={styles.metricLabel}>Board Approval (RAS)</Text>
                        </View>
                        <Text style={[styles.metricValue, { color: '#059669' }]}>
                          {formatIndianAmount(rasFollowup)}
                        </Text>
                      </TouchableOpacity>
                    </>
                  );
                })()}
              </View>

              {/* Project-wise Followup Table */}
              {selectedFollowupType && (
                <View style={styles.followupTableContainer}>
                  <Text style={styles.followupTableTitle}>
                    {selectedFollowupType === 'BILL FOLLOWUP' ? 'Bill Followup' :
                      selectedFollowupType === 'LEGAL FOLLOWUP' ? 'Legal Followup' :
                        selectedFollowupType === 'OLD BILLS' ? 'Old Bills' :
                          selectedFollowupType === 'RAS' ? 'RAS' : 'Followup'} - Project Wise
                  </Text>
                  {filteredProjectWiseFollowup.length > 0 ? (
                    <View style={{ maxHeight: SCREEN_HEIGHT * 0.30 }}>
                      <ScrollView
                        nestedScrollEnabled
                        showsVerticalScrollIndicator={true}
                        persistentScrollbar={true}
                      >
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={true}
                          contentContainerStyle={styles.followupTableScrollContent}
                        >
                          <View style={styles.followupTable}>
                            {/* Header Row */}
                            <View style={styles.followupTableHeaderRow}>
                              <Text style={[styles.followupTableHeaderText, styles.followupTableProjectCol]}>Project</Text>
                              <Text style={[styles.followupTableHeaderText, styles.followupTableAmountCol, styles.followupTableAmountText]}>Amount</Text>
                            </View>

                            {/* Data Rows */}
                            {paginatedFollowup.map((item: any, index: number) => {
                              const projectName = item.projectname || 'N/A';
                              const isLastFewItems = index >= paginatedFollowup.length - 3;
                              return (
                                <View key={item.id || index} style={styles.followupTableRow}>
                                  <View style={styles.followupTableProjectNameContainer}>
                                    <TouchableOpacity
                                      onPress={() => handleTooltipPress(projectName)}
                                      activeOpacity={0.7}
                                    >
                                      <Text style={[styles.followupTableCellText, styles.followupTableProjectCol]} numberOfLines={1}>
                                        {projectName}
                                      </Text>
                                    </TouchableOpacity>
                                    {tooltipVisible && tooltipText === projectName && (
                                      <TouchableOpacity
                                        activeOpacity={1}
                                        onPress={handleTooltipClose}
                                        style={[
                                          styles.followupTooltip,
                                          isLastFewItems ? styles.followupTooltipTop : styles.followupTooltipBottom
                                        ]}
                                      >
                                        <Text style={styles.tooltipText}>{projectName}</Text>
                                      </TouchableOpacity>
                                    )}
                                  </View>
                                  <Text style={[styles.followupTableCellText, styles.followupTableAmountCol, styles.followupTableAmountText]}>
                                    {formatIndianAmount(Number(item.followupamount) || 0)}
                                  </Text>
                                </View>
                              );
                            })}
                          </View>
                        </ScrollView>
                        {hasMoreFollowup && (
                          <TouchableOpacity
                            style={styles.loadMoreButton}
                            onPress={handleLoadMoreFollowup}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.loadMoreButtonText}>
                              Load More ({paginatedFollowup.length} of {filteredProjectWiseFollowup.length})
                            </Text>
                          </TouchableOpacity>
                        )}
                      </ScrollView>
                    </View>
                  ) : (
                    <View style={styles.noDataContainer}>
                      <BarChart3Icon width={48} height={48} color="#004080" />
                      <Text style={styles.noDataText}>No data found</Text>
                    </View>
                  )}
                </View>
              )}
            </Card>
          )}

          {/* Refunds */}
          {((refunds_row1 && refunds_row1.length > 0 && refunds_row1[0]) || (refunds_row2 && refunds_row2.length > 0 && refunds_row2[0])) && (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <WalletIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Refunds</Text>
                </View>
              </View>

              <View style={styles.metricsGrid}>
                {(() => {
                  const refundDataRow1 = refunds_row1 && refunds_row1.length > 0 ? refunds_row1[0] : null;
                  const refundDataRow2 = refunds_row2 && refunds_row2.length > 0 ? refunds_row2[0] : null;
                  
                  const totalRefund = Number(refundDataRow1?.totalrefamt) || 0;
                  const receivedRefund = Number(refundDataRow1?.acccreditamt) || 0;
                  const toBeReceivedRefund = Number(refundDataRow2?.tobereceivedamt) || 0;
                  const delayedRefund = Number(refundDataRow2?.overdueamt) || 0;

                  return (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.metricCard,
                          {
                            backgroundColor: selectedRefundType === 'TOTAL' ? '#DBEAFE' : '#E0F2FE',
                            borderWidth: selectedRefundType === 'TOTAL' ? 2 : 0,
                            borderColor: '#2563EB',
                          }
                        ]}
                        onPress={() => setSelectedRefundType(selectedRefundType === 'TOTAL' ? null : 'TOTAL')}
                        activeOpacity={0.7}
                      >
                        <View style={styles.metricLabelRow}>
                          <WalletIcon width={16} height={16} color="#2563EB" />
                          <Text style={styles.metricLabel}>Total</Text>
                        </View>
                        <Text style={[styles.metricValue, { color: '#2563EB' }]}>
                          {formatIndianAmount(totalRefund)}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.metricCard,
                          {
                            backgroundColor: selectedRefundType === 'RECEIVED' ? '#D1FAE5' : '#CCFBF1',
                            borderWidth: selectedRefundType === 'RECEIVED' ? 2 : 0,
                            borderColor: '#059669',
                          }
                        ]}
                        onPress={() => setSelectedRefundType(selectedRefundType === 'RECEIVED' ? null : 'RECEIVED')}
                        activeOpacity={0.7}
                      >
                        <View style={styles.metricLabelRow}>
                          <ClipboardCheckIcon width={16} height={16} color="#059669" />
                          <Text style={styles.metricLabel}>Received</Text>
                        </View>
                        <Text style={[styles.metricValue, { color: '#059669' }]}>
                          {formatIndianAmount(receivedRefund)}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.metricCard,
                          {
                            backgroundColor: selectedRefundType === 'TO_BE_RECEIVED' ? '#FDE68A' : '#FEF3C7',
                            borderWidth: selectedRefundType === 'TO_BE_RECEIVED' ? 2 : 0,
                            borderColor: '#D97706',
                          }
                        ]}
                        onPress={() => setSelectedRefundType(selectedRefundType === 'TO_BE_RECEIVED' ? null : 'TO_BE_RECEIVED')}
                        activeOpacity={0.7}
                      >
                        <View style={styles.metricLabelRow}>
                          <CalendarIcon width={16} height={16} color="#D97706" />
                          <Text style={styles.metricLabel}>To Be Received</Text>
                        </View>
                        <Text style={[styles.metricValue, { color: '#D97706' }]}>
                          {formatIndianAmount(toBeReceivedRefund)}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.metricCard,
                          {
                            backgroundColor: selectedRefundType === 'DELAYED' ? '#FEE2E2' : '#FEF2F2',
                            borderWidth: selectedRefundType === 'DELAYED' ? 2 : 0,
                            borderColor: '#DC2626',
                          }
                        ]}
                        onPress={() => setSelectedRefundType(selectedRefundType === 'DELAYED' ? null : 'DELAYED')}
                        activeOpacity={0.7}
                      >
                        <View style={styles.metricLabelRow}>
                          <AlertTriangleIcon width={16} height={16} color="#DC2626" />
                          <Text style={styles.metricLabel}>Delayed</Text>
                        </View>
                        <Text style={[styles.metricValue, { color: '#DC2626' }]}>
                          {formatIndianAmount(delayedRefund)}
                        </Text>
                      </TouchableOpacity>
                    </>
                  );
                })()}
              </View>

              {/* Project-wise Refunds Table */}
              {selectedRefundType && (
                <View style={styles.followupTableContainer}>
                  <Text style={styles.followupTableTitle}>
                    {selectedRefundType === 'TOTAL' ? 'Total' :
                      selectedRefundType === 'RECEIVED' ? 'Received' :
                        selectedRefundType === 'TO_BE_RECEIVED' ? 'To Be Received' :
                          selectedRefundType === 'DELAYED' ? 'Delayed' : 'Refunds'} - Project Wise
                  </Text>
                  {filteredProjectWiseRefunds.length > 0 ? (
                    <View style={{ maxHeight: SCREEN_HEIGHT * 0.30 }}>
                      <ScrollView
                        nestedScrollEnabled
                        showsVerticalScrollIndicator={true}
                        persistentScrollbar={true}
                        onScrollBeginDrag={handleTooltipClose}
                      >
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={true}
                          contentContainerStyle={styles.followupTableScrollContent}
                          onScrollBeginDrag={handleTooltipClose}
                        >
                          <View style={styles.followupTable}>
                            {/* Header Row */}
                            <View style={styles.followupTableHeaderRow}>
                              <Text style={[styles.followupTableHeaderText, styles.followupTableProjectCol]}>Project</Text>
                              <Text style={[styles.followupTableHeaderText, styles.followupTableAmountCol, styles.followupTableAmountText]}>Amount</Text>
                            </View>

                            {/* Data Rows */}
                            {paginatedRefunds.map((item: any, index: number) => {
                              const projectName = item.projid || 'N/A';
                              const isLastFewItems = index >= paginatedRefunds.length - 3;
                              return (
                                <View key={item.projid || index} style={styles.followupTableRow}>
                                  <View style={styles.followupTableProjectNameContainer}>
                                    <TouchableOpacity
                                      onPress={() => handleTooltipPress(projectName)}
                                      activeOpacity={0.7}
                                    >
                                      <Text style={[styles.followupTableCellText, styles.followupTableProjectCol]} numberOfLines={1}>
                                        {projectName}
                                      </Text>
                                    </TouchableOpacity>
                                    {tooltipVisible && tooltipText === projectName && (
                                      <TouchableOpacity
                                        activeOpacity={1}
                                        onPress={handleTooltipClose}
                                        style={[
                                          styles.followupTooltip,
                                          isLastFewItems ? styles.followupTooltipTop : styles.followupTooltipBottom
                                        ]}
                                      >
                                        <Text style={styles.tooltipText}>{projectName}</Text>
                                      </TouchableOpacity>
                                    )}
                                  </View>
                                  <Text style={[styles.followupTableCellText, styles.followupTableAmountCol, styles.followupTableAmountText]}>
                                    {refundAmount(Number(item.refundamount) || 0)}
                                  </Text>
                                </View>
                              );
                            })}
                          </View>
                        </ScrollView>
                        {hasMoreRefunds && (
                          <TouchableOpacity
                            style={styles.loadMoreButton}
                            onPress={handleLoadMoreRefunds}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.loadMoreButtonText}>
                              Load More ({paginatedRefunds.length} of {filteredProjectWiseRefunds.length})
                            </Text>
                          </TouchableOpacity>
                        )}
                      </ScrollView>
                    </View>
                  ) : (
                    <View style={styles.noDataContainer}>
                      <BarChart3Icon width={48} height={48} color="#004080" />
                      <Text style={styles.noDataText}>No data found</Text>
                    </View>
                  )}
                </View>
              )}
            </Card>
          )}

          {/* Critical Bills */}
          {hasPermission('REPORTS', 'R-CTCLBILLS') && (
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <AlertTriangleIcon width={20} height={20} color="#F5A623" />
                  <Text style={styles.cardTitle}>Critical Bills</Text>
                </View>
              <Badge variant="destructive" style={styles.criticalBadge}>
                {overdueCount}
              </Badge>
            </View>

            {filteredCriticalBills.length > 0 ? (
              <View style={styles.criticalBillsContainer}>
                <ScrollView
                  nestedScrollEnabled={true}
                  showsVerticalScrollIndicator={true}
                  style={styles.criticalBillsScrollView}
                  contentContainerStyle={styles.criticalBillsListContent}
                >
                  {paginatedCriticalBills.map((bill) => (
                    <TouchableOpacity
                      key={bill.id}
                      style={styles.billItem}
                      // onPress={() => onNavigateToBill?.(bill.id)}
                      onPress={() => router.push({
                        pathname: '/(billtrack)/(bills)/BillDetail',
                        params: { billId: bill.id }
                      })}
                      activeOpacity={0.7}
                    >
                      <View style={styles.billHeader}>
                        <View style={styles.billInfo}>
                          <Text style={styles.billName}>{bill.projectName}</Text>
                          <Text style={styles.billNumber}>{bill.billNumber}</Text>
                        </View>
                        <Badge
                          variant="destructive"
                          style={styles.criticalBadge}
                        >
                          Overdue {bill.overdueDays} days
                        </Badge>
                      </View>
                      <View style={styles.billMeta}>
                        <View style={styles.metaItem}>
                          <CalendarIcon width={12} height={12} color="#6b7280" />
                          <Text style={styles.metaText}>{bill.lastFollowUpDate || 'Not Available'}</Text>
                        </View>
                        <View style={styles.metaItem}>
                          <UsersIcon width={12} height={12} color="#6b7280" />
                          <Text style={styles.metaText}>{bill.assignedTocnt || 0}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                  {hasMoreCriticalBills && (
                    <TouchableOpacity
                      style={styles.loadMoreButton}
                      onPress={handleLoadMoreCriticalBills}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.loadMoreButtonText}>
                        Load More ({paginatedCriticalBills.length} of {filteredCriticalBills.length})
                      </Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>
            ) : (
              <View style={styles.noDataContainer}>
                <BarChart3Icon width={48} height={48} color="#004080" />
                <Text style={styles.noDataText}>No data available</Text>
              </View>
            )}
          </Card>
          )}

          {/* Bill Stage Distribution - Pie Chart */}
          {hasPermission('REPORTS', 'R-BLSTGDIS') && (
            <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <TrendingUpIcon width={20} height={20} color="#003366" />
                <Text style={styles.cardHeaderTitle}>Bill Stage Distribution</Text>
              </View>
              {pieChartData.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowFullscreenPieChart(true)}
                  style={styles.expandButton}
                  activeOpacity={0.7}
                >
                  <ExpandIcon width={20} height={20} color="#003366" />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.pieChartContainer}>
              {pieChartData.length > 0 ? (
                <View style={styles.pieChartWrapper}>
                  <DonutChart
                    data={pieChartData}
                    size={200}
                    innerRadius={45}
                    showLabels={true}
                    showLegend={false}
                    onSlicePress={handlePieSlicePress}
                  />
                  {/* Center label overlay */}
                  <View style={styles.pieCenter}>
                    <Text style={styles.pieCenterValue}>{pieChartTotal}</Text>
                    <Text style={styles.pieCenterLabel}>Total</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.noDataContainer}>
                  <BarChart3Icon width={48} height={48} color="#004080" />
                  <Text style={styles.noDataText}>No data available</Text>
                </View>
              )}
            </View>
            <View style={styles.pieLegendContainer}>
              {pieLegendData.map((item, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.pieLegendItem}
                  onPress={() => handlePieSlicePress(item.name, item.value, index)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <Text style={styles.pieLegendText}>{item.name}</Text>
                  <Text style={styles.pieLegendValue}>{item.value}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </Card>
          )}

          {/* Department-wise Performance - Horizontal Stacked Bar */}
          {/* <Card style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.cardHeaderLeft}>
                <Building2Icon width={20} height={20} color="#004080" />
                <Text style={styles.sectionTitle}>Department-wise Performance</Text>
              </View>
              {sortedDepartmentData.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowFullscreenDeptChart(true)}
                  style={styles.expandButton}
                  activeOpacity={0.7}
                >
                  <ExpandIcon width={20} height={20} color="#1F2937" />
                </TouchableOpacity>
              )}
            </View>

            {sortedDepartmentData.length > 0 ? (
              <>
                <View style={{ maxHeight: SCREEN_HEIGHT * 0.35 }}>
                  <ScrollView nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                    persistentScrollbar={true}
                  >
                    <View style={styles.horizontalBarChart}>
                      {sortedDepartmentData.map((dept) => {
                        const total = dept.pending + dept.cleared;
                        const barTotalWidth = total > 0 ? (total / maxDeptValue) * 100 : 0;
                        const pendingRatio = total > 0 ? (dept.pending / total) * 100 : 0;
                        const clearedRatio = total > 0 ? (dept.cleared / total) * 100 : 0;
                        const pendingWidth = barTotalWidth * (pendingRatio / 100);
                        const clearedWidth = barTotalWidth * (clearedRatio / 100);

                        return (
                          <View key={dept.department} style={styles.horizontalBarGroup}>
                            <Text style={styles.horizontalBarLabel} numberOfLines={1}>{dept.department}</Text>
                            <View style={styles.horizontalBarContainer}>
                              {dept.cleared === 0 ? (
                                // If no cleared data, show full bar as pending
                                <View style={[styles.horizontalBar, styles.pendingBar, { width: `${barTotalWidth}%` }]}>
                                  {barTotalWidth > 15 && (
                                    <Text style={styles.barText}>{dept.pending}</Text>
                                  )}
                                </View>
                              ) : (
                                // If cleared data exists, split the bar
                                <>
                                  {pendingWidth > 0 && (
                                    <View style={[styles.horizontalBar, styles.pendingBar, { width: `${pendingWidth}%` }]}>
                                      {pendingWidth > 15 && (
                                        <Text style={styles.barText}>{dept.pending}</Text>
                                      )}
                                    </View>
                                  )}
                                  {clearedWidth > 0 && (
                                    <View style={[styles.horizontalBar, styles.clearedBar, { width: `${clearedWidth}%` }]}>
                                      {clearedWidth > 8 ? (
                                        <Text style={styles.barText}>{dept.cleared}</Text>
                                      ) : clearedWidth > 3 ? (
                                        <Text style={styles.smallBarText}>{dept.cleared}</Text>
                                      ) : (
                                        <Text style={[styles.smallBarText, { fontSize: 8 }]}>{dept.cleared}</Text>
                                      )}
                                    </View>
                                  )}
                                </>
                              )}
                            </View>
                            <Text style={styles.horizontalBarTotal}>{total}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>

                <View style={styles.barLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#F5A623' }]} />
                    <Text style={styles.legendItemText}>Pending</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#00A86B' }]} />
                    <Text style={styles.legendItemText}>Cleared</Text>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.noDataContainer}>
                <BarChart3Icon width={48} height={48} color="#004080" />
                <Text style={styles.noDataText}>No data available</Text>
              </View>
            )}
          </Card> */}

          {/* Department-wise Performance - Table */}
          {hasPermission('REPORTS', 'R-DPTPER') && (
            <Card style={styles.card}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.cardHeaderLeft}>
                  <Building2Icon width={20} height={20} color="#004080" />
                  <Text style={styles.sectionTitle}>Department-wise Performance</Text>
                </View>
              {/* {sortedDepartmentData.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowFullscreenDeptChart(true)}
                  style={styles.expandButton}
                  activeOpacity={0.7}
                >
                  <ExpandIcon width={20} height={20} color="#1F2937" />
                </TouchableOpacity>
              )} */}
            </View>

            {sortedDepartmentData.length > 0 ? (
              <View style={{ maxHeight: SCREEN_HEIGHT * 0.35 }}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={true}
                  persistentScrollbar={true}
                >
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={true}
                    contentContainerStyle={styles.followupTableScrollContent}
                  >
                    <View style={styles.followupTable}>
                      {/* Header Row */}
                      <View style={styles.followupTableHeaderRow}>
                        <Text style={[styles.followupTableHeaderText, styles.deptTableDeptCol]}>Department</Text>
                        <Text style={[styles.followupTableHeaderText, styles.deptTableCountCol, styles.followupTableAmountText]}>Pending/Cleared</Text>
                      </View>

                      {/* Data Rows */}
                      {paginatedDepartmentData.map((dept, index) => {
                        const departmentName = dept.department || 'N/A';
                        return (
                          <TouchableOpacity
                            key={dept.department || index}
                            onPress={() => handleDepartmentClick(dept.department)}
                            activeOpacity={0.7}
                            style={styles.followupTableRow}
                          >
                            <View style={styles.followupTableProjectNameContainer}>
                              <Text style={[styles.followupTableCellText, styles.deptTableDeptCol]} numberOfLines={1}>
                                {departmentName}
                              </Text>
                            </View>
                            <View style={[styles.deptTableCountCol, { alignItems: 'flex-end', flexDirection: 'column', justifyContent: 'flex-end' }]}>
                              <Text style={[styles.followupTableCellText, { color: '#F5A623', fontWeight: '600' }]} numberOfLines={2}>
                                {dept.pending} / <Text style={[styles.followupTableCellText, { color: '#00A86B', fontWeight: '600' }]}>
                                  {dept.cleared}
                                </Text>
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                  {hasMoreDepartments && (
                    <TouchableOpacity
                      style={styles.loadMoreButton}
                      onPress={handleLoadMoreDepartments}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.loadMoreButtonText}>
                        Load More ({paginatedDepartmentData.length} of {sortedDepartmentData.length})
                      </Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>
            ) : (
              <View style={styles.noDataContainer}>
                <BarChart3Icon width={48} height={48} color="#004080" />
                <Text style={styles.noDataText}>No data available</Text>
              </View>
            )}
          </Card>
          )}

          {/* Project-wise Summary - Horizontal Stacked Bar */}
          {/* <Card style={styles.card}>
            <View style={styles.sectionTitleRow}>
              <View style={styles.cardHeaderLeft}>
                <BriefcaseIcon width={20} height={20} color="#004080" />
                <Text style={styles.sectionTitle}>Project-wise Bill Status</Text>
              </View>
              {sortedProjectWiseData.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowFullscreenProjectChart(true)}
                  style={styles.expandButton}
                  activeOpacity={0.7}
                >
                  <ExpandIcon width={20} height={20} color="#1F2937" />
                </TouchableOpacity>
              )}
            </View>

            {sortedProjectWiseData.length > 0 ? (
              <>
                <View style={{ maxHeight: SCREEN_HEIGHT * 0.35 }}>
                  <ScrollView nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                    persistentScrollbar={true}
                  >
                    <View style={styles.horizontalBarChart}>
                      {sortedProjectWiseData.map((project) => {
                        const total = project.pending + project.cleared;
                        const barTotalWidth = total > 0 ? (total / maxProjectValue) * 100 : 0;
                        const pendingRatio = total > 0 ? (project.pending / total) * 100 : 0;
                        const clearedRatio = total > 0 ? (project.cleared / total) * 100 : 0;
                        const pendingWidth = barTotalWidth * (pendingRatio / 100);
                        const clearedWidth = barTotalWidth * (clearedRatio / 100);

                        return (
                          <View key={project.project} style={styles.horizontalBarGroup}>
                            <Text style={styles.horizontalBarLabel} numberOfLines={1}>{project.project}</Text>
                            <View style={styles.horizontalBarContainer}>
                              {project.cleared === 0 ? (
                                // If no cleared data, show full bar as pending
                                <View style={[styles.horizontalBar, styles.pendingBar, { width: `${barTotalWidth}%` }]}>
                                  {barTotalWidth > 15 && (
                                    <Text style={styles.barText}>{project.pending}</Text>
                                  )}
                                </View>
                              ) : (
                                // If cleared data exists, split the bar
                                <>
                                  {pendingWidth > 0 && (
                                    <View style={[styles.horizontalBar, styles.pendingBar, { width: `${pendingWidth}%` }]}>
                                      {pendingWidth > 15 && (
                                        <Text style={styles.barText}>{project.pending}</Text>
                                      )}
                                    </View>
                                  )}
                                  {clearedWidth > 0 && (
                                    <View style={[styles.horizontalBar, styles.clearedBar, { width: `${clearedWidth}%` }]}>
                                      {clearedWidth > 8 ? (
                                        <Text style={styles.barText}>{project.cleared}</Text>
                                      ) : clearedWidth > 3 ? (
                                        <Text style={styles.smallBarText}>{project.cleared}</Text>
                                      ) : (
                                        <Text style={[styles.smallBarText, { fontSize: 8 }]}>{project.cleared}</Text>
                                      )}
                                    </View>
                                  )}
                                </>
                              )}
                            </View>
                            <Text style={styles.horizontalBarTotal}>{total}</Text>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>

                <View style={styles.barLegend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#F5A623' }]} />
                    <Text style={styles.legendItemText}>Pending</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: '#00A86B' }]} />
                    <Text style={styles.legendItemText}>Cleared</Text>
                  </View>
                </View>
              </>
            ) : (
              <View style={styles.noDataContainer}>
                <BarChart3Icon width={48} height={48} color="#004080" />
                <Text style={styles.noDataText}>No data available</Text>
              </View>
            )}
          </Card> */}

          {/* Project-wise Summary - Table */}
          {hasPermission('REPORTS', 'R-PRJWISEBLS') && (
            <Card style={styles.card}>
              <View style={styles.sectionTitleRow}>
                <View style={styles.cardHeaderLeft}>
                  <BriefcaseIcon width={20} height={20} color="#004080" />
                  <Text style={styles.sectionTitle}>Project-wise Bill Status</Text>
                </View>
              {/* {sortedProjectWiseData.length > 0 && (
                <TouchableOpacity
                  onPress={() => setShowFullscreenProjectChart(true)}
                  style={styles.expandButton}
                  activeOpacity={0.7}
                >
                  <ExpandIcon width={20} height={20} color="#1F2937" />
                </TouchableOpacity>
              )} */}
            </View>

            {sortedProjectWiseData.length > 0 ? (
              <View style={{ maxHeight: SCREEN_HEIGHT * 0.35 }}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={true}
                  persistentScrollbar={true}
                >
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={true}
                    contentContainerStyle={styles.followupTableScrollContent}
                  >
                    <View style={styles.followupTable}>
                      {/* Header Row */}
                      <View style={styles.followupTableHeaderRow}>
                        <Text style={[styles.followupTableHeaderText, styles.deptTableDeptCol]}>Project</Text>
                        <Text style={[styles.followupTableHeaderText, styles.deptTableCountCol, styles.followupTableAmountText]}>Pending/Cleared</Text>
                      </View>

                      {/* Data Rows */}
                      {paginatedProjectWiseData.map((project, index) => {
                        const projectName = project.project || 'N/A';
                        return (
                          <TouchableOpacity
                            key={project.project || index}
                            onPress={() => handleProjectClick(project.project)}
                            activeOpacity={0.7}
                            style={styles.followupTableRow}
                          >
                            <View style={styles.followupTableProjectNameContainer}>
                              <Text style={[styles.followupTableCellText, styles.deptTableDeptCol]} numberOfLines={2}>
                                {projectName}
                              </Text>
                            </View>
                            <View style={[styles.deptTableCountCol, { alignItems: 'flex-end', flexDirection: 'column', justifyContent: 'flex-end' }]}>
                              <Text style={[styles.followupTableCellText, { color: '#F5A623', fontWeight: '600' }]} numberOfLines={2}>
                                {project.pending} / <Text style={[styles.followupTableCellText, { color: '#00A86B', fontWeight: '600' }]}>
                                  {project.cleared}
                                </Text>
                              </Text>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                  {hasMoreProjects && (
                    <TouchableOpacity
                      style={styles.loadMoreButton}
                      onPress={handleLoadMoreProjects}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.loadMoreButtonText}>
                        Load More ({paginatedProjectWiseData.length} of {sortedProjectWiseData.length})
                      </Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>
            ) : (
              <View style={styles.noDataContainer}>
                <BarChart3Icon width={48} height={48} color="#004080" />
                <Text style={styles.noDataText}>No data available</Text>
              </View>
            )}
          </Card>
          )}

          {/* Clearance Time Trend - Line Chart */}
          {/* <Card style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Clearance Time Trend</Text>
            <TrendingUpIcon width={20} height={20} color="#16A34A" />
          </View>

          {/* Simple line chart visualization */}
          {/* <View style={styles.lineChartContainer}>
            <View style={styles.lineChart}>
              {clearanceTimeData.map((item, index) => {
                const height = (item.days / maxClearanceTime) * 120;
                return (
                  <View key={item.month} style={styles.lineChartItem}>
                    <View style={styles.lineChartBar}>
                      <View style={[styles.lineChartBar,styles.lineChartFill, { height }]}>
                      </View>
                    </View>
                    <Text style={styles.lineChartValue}>{item.days}</Text>
                    <Text style={styles.lineChartLabel}>{item.month}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.trendInsight}>
            <Text style={styles.trendInsightText}>
              ✓ Average clearance time has improved by <Text style={styles.boldText}>18%</Text> over the last 5 months
            </Text>
          </View>
        </Card> */}

          {/* Top 5 Delay Reasons */}
          {hasPermission('REPORTS', 'R-TOPDLYRSN') && (
            <Card style={styles.card}>
              <View style={styles.cardHeaderLeft}>
                <AlertTriangleIcon width={20} height={20} color="#F5A623" />
                <Text style={styles.cardTitle}>Top 5 Delay Reasons</Text>
              </View>

            {topDelayReasons.length > 0 ? (
              topDelayReasons.map((item, index) => {
                return (
                  <TouchableOpacity
                    key={index}
                    style={styles.delayItem}
                    onPress={() => handleDelayReasonPress(item.reason)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.delayRank}>
                      <Text style={styles.delayRankText}>{index + 1}</Text>
                    </View>
                    <View style={styles.delayContent}>
                      <Text style={styles.delayReason}>{item.reason}</Text>
                      {/* <View style={[styles.categoryBadge, { backgroundColor: colors.bg }]}>
                      <Text style={[styles.categoryText, { color: colors.text }]}>
                        {item.category}
                      </Text>
                    </View> */}
                    </View>
                    <View style={styles.delayCount}>
                      <Text style={styles.delayCountValue}>{item.count}</Text>
                      <Text style={styles.delayCountLabel}>bills</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.noDataContainer}>
                <BarChart3Icon width={48} height={48} color="#004080" />
                <Text style={styles.noDataText}>No data available</Text>
              </View>
            )}
          </Card>
          )}

          {/* Summary Insights */}
          {/* <View style={styles.insightsCard}
        >
          <Text style={styles.insightsTitle}>Summary Insights</Text>

          <View style={styles.insightsList}>
            <View style={styles.insightItem}>
              <Text style={styles.insightBullet}>•</Text>
              <Text style={styles.insightText}>PWD has the highest pending bills (3) - consider additional liaison support</Text>
            </View>
            <View style={styles.insightItem}>
              <Text style={[styles.insightBullet, { color: '#86EFAC' }]}>•</Text>
              <Text style={styles.insightText}>School Complex project has 100% clearance rate</Text>
            </View>
            <View style={styles.insightItem}>
              <Text style={styles.insightBullet}>•</Text>
              <Text style={styles.insightText}>{dashboardStats.escalatedCases} bills require immediate management attention</Text>
            </View>
            <View style={styles.insightItem}>
              <Text style={[styles.insightBullet, { color: '#93C5FD' }]}>•</Text>
              <Text style={styles.insightText}>Target: Reduce average clearance time to 15 days by end of quarter</Text>
            </View>
          </View>
        </View> */}
        </ScrollView>
      </View>

      {/* Project Filter Dropdown Modal */}
      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={allProjectList.map((project) => ({
          id: project.projectName || project.id,
          label: project.projectName || project.id,
          value: project.projectName || project.id,
        }))}
        selectedValue={selectedProjectId}
        onSelect={handleProjectSelect}
        title="Select Project"
      />


      {/* Fullscreen Pie Chart */}
      <FullscreenChartView
        visible={showFullscreenPieChart}
        onClose={() => setShowFullscreenPieChart(false)}
        title="Bill Stage Distribution"
      >
        <View style={styles.fullscreenPieChartContainer}>
          {pieChartData.length > 0 ? (
            <>
              <View style={styles.fullscreenPieChartWrapper}>
                <DonutChart
                  data={pieChartData}
                  size={300}
                  innerRadius={60}
                  showLabels={true}
                  showLegend={false}
                  labelFontSize={18}
                  onSlicePress={handlePieSlicePress}
                />
                <View style={styles.fullscreenPieCenter}>
                  <Text style={styles.fullscreenPieCenterValue}>
                    {pieChartTotal}
                  </Text>
                  <Text style={styles.fullscreenPieCenterLabel}>Total</Text>
                </View>
              </View>
              <View style={styles.fullscreenPieLegendContainer}>
                {pieLegendData.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.fullscreenPieLegendItem}
                    onPress={() => handlePieSlicePress(item.name, item.value, index)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.legendDot, { backgroundColor: item.color, width: 16, height: 16, borderRadius: 8 }]} />
                    <Text style={styles.fullscreenPieLegendText}>{item.name}</Text>
                    <Text style={styles.fullscreenPieLegendValue}>{item.value}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          ) : (
            <View style={styles.noDataContainer}>
              <BarChart3Icon width={48} height={48} color="#004080" />
              <Text style={styles.noDataText}>No data available</Text>
            </View>
          )}
        </View>
      </FullscreenChartView>

      {/* Fullscreen Department Chart */}
      <FullscreenChartView
        visible={showFullscreenDeptChart}
        onClose={() => setShowFullscreenDeptChart(false)}
        title="Department-wise Performance"
      >
        <View style={styles.fullscreenChartContainer}>
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            persistentScrollbar={true}
            onScrollBeginDrag={handleTooltipClose}
          >
            <View style={styles.horizontalBarChart}>
              {renderFullscreenDeptChart}
            </View>
          </ScrollView>
          <View style={styles.fullscreenBarLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F5A623', width: 16, height: 16, borderRadius: 8 }]} />
              <Text style={styles.fullscreenLegendItemText}>Pending</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#00A86B', width: 16, height: 16, borderRadius: 8 }]} />
              <Text style={styles.fullscreenLegendItemText}>Cleared</Text>
            </View>
          </View>
        </View>
      </FullscreenChartView>

      {/* Fullscreen Project Chart */}
      <FullscreenChartView
        visible={showFullscreenProjectChart}
        onClose={() => setShowFullscreenProjectChart(false)}
        title="Project-wise Bill Status"
      >
        <View style={styles.fullscreenChartContainer}>
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            persistentScrollbar={true}
            onScrollBeginDrag={handleTooltipClose}
          >
            <View style={styles.horizontalBarChart}>
              {renderFullscreenProjectChart}
            </View>
          </ScrollView>
          <View style={styles.fullscreenBarLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#F5A623', width: 16, height: 16, borderRadius: 8 }]} />
              <Text style={styles.fullscreenLegendItemText}>Pending</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#00A86B', width: 16, height: 16, borderRadius: 8 }]} />
              <Text style={styles.fullscreenLegendItemText}>Cleared</Text>
            </View>
          </View>
        </View>
      </FullscreenChartView>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // marginBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  filterContainer: {
    // marginTop: 8,
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    minWidth: 0,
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
  content: {
    flex: 1,
    padding: 12,
  },
  reportsScroll: {
    flex: 1,
  },
  reportsContent: {
    paddingBottom: 50,
  },
  card: {
    padding: 12,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 6,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricCard: {
    width: CARD_WIDTH,
    padding: 12,
    borderRadius: 12,
  },
  metricLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  metricAmount: {
    fontSize: 18,
    fontWeight: '600',
    // opacity: 0.9,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendItemText: {
    fontSize: 12,
    color: '#374151',
  },
  pendingBar: {
    backgroundColor: '#F5A623',
  },
  clearedBar: {
    backgroundColor: '#00A86B',
  },
  barLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  horizontalBarChart: {
    gap: 12,
  },
  horizontalBarGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  horizontalBarLabel: {
    width: 80,
    fontSize: 11,
    color: '#6B7280',
  },
  horizontalBarContainer: {
    flex: 1,
    flexDirection: 'row',
    height: 20,
    borderRadius: 4,
    overflow: 'hidden',
  },
  horizontalBar: {
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  barText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  smallBarText: {
    fontSize: 9,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  horizontalBarTotal: {
    width: 24,
    fontSize: 12,
    color: '#374151',
    textAlign: 'right',
    marginRight: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  expandButton: {
    padding: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    flex: 1,
  },
  pieChartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieChartWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noDataContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  pieCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieCenterValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#003366',
  },
  pieCenterLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  noDataText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
  },
  pieLegendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 8,
  },
  pieLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#f9fafb',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  pieLegendText: {
    fontSize: 12,
    color: '#374151',
  },
  pieLegendValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#003366',
  },
  delayItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  delayRank: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#003366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  delayRankText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  delayContent: {
    flex: 1,
  },
  delayReason: {
    fontSize: 14,
    color: '#1f2937',
    marginBottom: 4,
  },
  delayCount: {
    alignItems: 'flex-end',
  },
  delayCountValue: {
    fontSize: 25,
    fontWeight: '600',
    color: '#003366',
  },
  delayCountLabel: {
    fontSize: 10,
    color: '#6b7280',
  },
  criticalBadge: {
    marginLeft: 'auto',
  },
  billItem: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  billHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  billInfo: {
    flex: 1,
    marginRight: 8,
  },
  billName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    marginBottom: 2,
  },
  billNumber: {
    fontSize: 12,
    color: '#6b7280',
  },
  billMeta: {
    flexDirection: 'row',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
  },
  fullscreenPieChartContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  fullscreenPieChartWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
  },
  fullscreenPieCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenPieCenterValue: {
    fontSize: 35,
    fontWeight: '700',
    color: '#003366',
  },
  fullscreenPieCenterLabel: {
    fontSize: 18,
    color: '#6b7280',
  },
  fullscreenPieLegendContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    marginTop: 20,
  },
  fullscreenPieLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f9fafb',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
  },
  fullscreenPieLegendText: {
    fontSize: 16,
    color: '#374151',
  },
  fullscreenPieLegendValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
  },
  fullscreenChartContainer: {
    flex: 1,
    width: '100%',
  },
  fullscreenBarLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  fullscreenLegendItemText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
  fullscreenHorizontalBarLabel: {
    width: 150,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  fullscreenHorizontalBarContainer: {
    flex: 1,
    flexDirection: 'row',
    height: 24,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  fullscreenBarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  labelContainer: {
    position: 'relative',
    width: 150,
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: '#1F2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    maxWidth: 300,
    top: 24,
    left: 0,
  },
  tooltipText: {
    fontSize: 12,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  criticalBillsContainer: {
    minHeight: SCREEN_HEIGHT * 0.4,
    maxHeight: SCREEN_HEIGHT * 0.6,
  },
  criticalBillsScrollView: {
    flex: 1,
  },
  criticalBillsListContent: {
    flexGrow: 1,
  },
  loadMoreButton: {
    padding: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  loadMoreButtonText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  followupTableContainer: {
    // marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  followupTableTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  followupTableScrollContent: {
    paddingRight: 8,
  },
  followupTable: {
    minWidth: '100%',
  },
  followupTableHeaderRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    marginBottom: 4,
    gap: 12,
  },
  followupTableHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#374151',
    textAlign: 'left',
  },
  followupTableProjectCol: {
    width: PROJECT_COL_WIDTH,
    minWidth: PROJECT_COL_WIDTH,
  },
  followupTableAmountCol: {
    width: AMOUNT_COL_WIDTH,
    minWidth: AMOUNT_COL_WIDTH,
  },
  followupTableRow: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    gap: 12,
  },
  followupTableProjectNameContainer: {
    position: 'relative',
  },
  followupTooltip: {
    position: 'absolute',
    backgroundColor: '#1F2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    maxWidth: 300,
    left: 0,
  },
  followupTooltipBottom: {
    top: 24,
  },
  followupTooltipTop: {
    bottom: 24,
  },
  followupTableCellText: {
    fontSize: 14,
    color: '#1F2937',
    textAlign: 'left',
  },
  followupTableAmountText: {
    textAlign: 'right',
  },
  deptTableDeptCol: {
    width: PROJECT_COL_WIDTH,
    minWidth: PROJECT_COL_WIDTH,
  },
  deptTableCountCol: {
    width: AMOUNT_COL_WIDTH,
    minWidth: AMOUNT_COL_WIDTH,
  },
  icon: {
    width: 90,
    height: 90,
  },
});
