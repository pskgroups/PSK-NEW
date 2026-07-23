import { useUserContext } from '@/context/UserContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Dimensions, Image, InteractionManager, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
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
import { Badge } from '../../../components/ui/badge';
import { Card } from '../../../components/ui/card';
import { FullscreenChartView } from '../../../components/ui/fullscreen-chart-view';
import { Bill, BillStatus, ChartDataItem, DashboardStats, DepartmentData, Followup, ProjectWiseData, ProjectWiseFollowup, ProjectWiseRefundsRow1, ProjectWiseRefundsRow2, RefundsRow1, RefundsRow2, TopDelayReason } from '../../../types';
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

interface MdDashboardProject {
  PROJECTMASTID: number | string;
  PROJID: string;
  PROJECTDESC?: string;
}

interface InventoryMetric {
  label: string;
  value: number;
  bg: string;
  color: string;
}

const EMPTY_DASHBOARD_STATS = {} as DashboardStats;

const DEFAULT_INVENTORY_METRICS: InventoryMetric[] = [
  { label: 'Cement Bags', value: 0, bg: '#FFFEBB', color: '#FCA5A5' },
  { label: 'Steel (Tons)', value: 0, bg: '#FFF6FF', color: '#60A5FA' },
  { label: 'Timber', value: 0, bg: '#ECFDF5', color: '#A78BFA' },
  { label: 'Plant Machinery', value: 0, bg: '#FFF7ED', color: '#FCD34D' },
  { label: 'Vehicles Count', value: 0, bg: '#F0F9FF', color: '#7DD3FC' },
  { label: 'Rental Items Count', value: 0, bg: '#FEF9C3', color: '#FB923C' },
  { label: 'Pending PO', value: 0, bg: '#FEF2F2', color: '#FDA4AF' },
  { label: "Today's GRN", value: 0, bg: '#F5F3FF', color: '#4ADE80' },
  { label: 'Damaged Items', value: 0, bg: '#FEE2E2', color: '#DC2626' },
];

const mapMdDashboardProjects = (projects: unknown): MdDashboardProject[] => {
  if (!projects || !Array.isArray(projects)) {
    return [];
  }
  return (projects as Record<string, unknown>[])
    .map((project) => ({
      PROJECTMASTID: (project.PROJECTMASTID ?? project.projectmastid ?? '') as number | string,
      PROJID: String(project.PROJID ?? project.projid ?? ''),
      PROJECTDESC: String(project.PROJECTDESC ?? project.projectdesc ?? ''),
    }))
    .sort((a, b) => a.PROJID.toLowerCase().localeCompare(b.PROJID.toLowerCase()));
};

const buildInventoryMetrics = (
  mailid: string | undefined,
  rolename: string | undefined,
  projectFilter: string,
): InventoryMetric[] => {
  const pendingPoQueryParams = [
    mailid, projectFilter, projectFilter, rolename, rolename, mailid,
    mailid, projectFilter, projectFilter, rolename, rolename, mailid,
    mailid, projectFilter, projectFilter, rolename, rolename, mailid,
    mailid, projectFilter, projectFilter, rolename, rolename, mailid,
  ];

  const pendingPoStats = (selectByKey('select_inventory_md_dashboard_stats', pendingPoQueryParams)[0] || {}) as Record<string, number>;
  const todayGrnStats = (selectByKey('select_inventory_md_dashboard_today_grn', [
    mailid, projectFilter, projectFilter,
    rolename, rolename, mailid,
  ])[0] || {}) as Record<string, number>;
  const vehicleStats = (selectByKey('select_vehicle_entry_dash_status', [])[0] || {}) as Record<string, number>;
  const rentalStats = (selectByKey('select_rental_items_md_dashboard_stats', [
    mailid, projectFilter, projectFilter,
    mailid, projectFilter, projectFilter,
  ])[0] || {}) as Record<string, number>;
  const rentalItemsCount = Number(rentalStats.rentalitems ?? rentalStats.RENTALITEMS) || 0;
  const damagedItemsStats = (selectByKey('select_damaged_items_md_dashboard_stats', [
    mailid, projectFilter, projectFilter,
    rolename, rolename, mailid,
  ])[0] || {}) as Record<string, number>;
  const damagedItemsCount = Number(damagedItemsStats.damageditems ?? damagedItemsStats.DAMAGEDITEMS) || 0;
  const inventoryStats = (selectByKey('select_md_dashboard_inventory', [
    mailid, projectFilter, projectFilter,
    rolename, rolename, mailid,
  ])[0] || {}) as Record<string, number>;

  return [
    { label: 'Cement Bags', value: Number(inventoryStats.cementbags ?? inventoryStats.CEMENTBAGS) || 0, bg: '#FFFEBB', color: '#FCA5A5' },
    { label: 'Steel (Tons)', value: Number(inventoryStats.steel ?? inventoryStats.STEEL) || 0, bg: '#FFF6FF', color: '#60A5FA' },
    { label: 'Timber', value: Number(inventoryStats.timber ?? inventoryStats.TIMBER) || 0, bg: '#ECFDF5', color: '#A78BFA' },
    { label: 'Plant Machinery', value: Number(inventoryStats.plantmachineries ?? inventoryStats.PLANTMACHINERIES) || 0, bg: '#FFF7ED', color: '#FCD34D' },
    { label: 'Vehicles Count', value: Number(vehicleStats.total) || 0, bg: '#F0F9FF', color: '#7DD3FC' },
    { label: 'Rental Items Count', value: rentalItemsCount, bg: '#FEF9C3', color: '#FB923C' },
    { label: 'Pending PO', value: Number(pendingPoStats.pendingpo ?? pendingPoStats.PENDINGPO) || 0, bg: '#FEF2F2', color: '#FDA4AF' },
    { label: "Today's GRN", value: Number(todayGrnStats.todaygrn ?? todayGrnStats.TODAYGRN) || 0, bg: '#F5F3FF', color: '#4ADE80' },
    { label: 'Damaged Items', value: damagedItemsCount, bg: '#FEE2E2', color: '#DC2626' },
  ];
};

const buildProjectScopedParams = (
  mailid: string | undefined,
  rolename: string | undefined,
  projectFilter: string,
) => [mailid, projectFilter, projectFilter, rolename, rolename, mailid];

const yieldToMainThread = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export default function Reports() {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  // Get role-based permissions
  const { hasPermission } = useRolePermissions();

  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [projectAutoScroll, setProjectAutoScroll] = useState(true);
  const projectScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const [bills, setBills] = useState<Bill[]>([]);
  const [allProjectList, setAllProjectList] = useState<MdDashboardProject[]>([]);
  const [inventoryMetrics, setInventoryMetrics] = useState<InventoryMetric[]>(DEFAULT_INVENTORY_METRICS);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats>(EMPTY_DASHBOARD_STATS);
  const [activeProjectsStats, setActiveProjectsStats] = useState({ totalProjects: 0, totalEmployee: 0 });
  const [labourPresentStats, setLabourPresentStats] = useState({ labourPresent: 0 });
  const [departmentData, setDepartmentData] = useState<DepartmentData[]>([]);
  const [projectWiseData, setProjectWiseData] = useState<ProjectWiseData[]>([]);
  const [topDelayReasons, setTopDelayReasons] = useState<TopDelayReason[]>([]);
  const [billStageData, setBillStageData] = useState<ChartDataItem[]>([]);
  const [followup, setFollowup] = useState<Followup[]>([]);
  const [budgetPendingCount, setBudgetPendingCount] = useState(0);
  const [budgetPendingAmount, setBudgetPendingAmount] = useState(0);
  const [budgetApprovedCount, setBudgetApprovedCount] = useState(0);
  const [budgetApprovedAmount, setBudgetApprovedAmount] = useState(0);
  const [expensePendingCount, setExpensePendingCount] = useState(0);
  const [expensePendingAmount, setExpensePendingAmount] = useState(0);
  const [expenseApprovedCount, setExpenseApprovedCount] = useState(0);
  const [expenseApprovedAmount, setExpenseApprovedAmount] = useState(0);
  const [releasedExpenseAmount, setReleasedExpenseAmount] = useState(0);
  const [tenderNoticeCount, setTenderNoticeCount] = useState(0);
  const [tenderNoticeAmount, setTenderNoticeAmount] = useState(0);
  const [tenderApprovalCount, setTenderApprovalCount] = useState(0);
  const [tenderApprovalAmount, setTenderApprovalAmount] = useState(0);
  const [projectWiseFollowup, setProjectWiseFollowup] = useState<ProjectWiseFollowup[]>([]);
  const [refunds_row1, setRefundsRow1] = useState<RefundsRow1[]>([]);
  const [refunds_row2, setRefundsRow2] = useState<RefundsRow2[]>([]);
  const [projectWiseRefunds_row1, setProjectWiseRefundsRow1] = useState<ProjectWiseRefundsRow1[]>([]);
  const [projectWiseRefunds_row2, setProjectWiseRefundsRow2] = useState<ProjectWiseRefundsRow2[]>([]);
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);

  const dashboardFetchTokenRef = useRef(0);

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

  useEffect(() => () => {
    if (projectScrollTimeoutRef.current) clearTimeout(projectScrollTimeoutRef.current);
  }, []);

  // Get user data from context
  const { user } = useUserContext();

  // Memoize project filter to avoid recalculations
  const projectFilter = useMemo(() => {
    return selectedProjectId === '' || !selectedProjectId ? 'All Projects' : selectedProjectId;
  }, [selectedProjectId]);

  const mdDashboardStatsParams = useMemo(() => [
    user?.rolename, user?.rolename, user?.mailid, user?.mailid,
    projectFilter, projectFilter, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    projectFilter, projectFilter,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    projectFilter, projectFilter, projectFilter, projectFilter, user?.mailid,
    user?.rolename, user?.rolename, user?.mailid,
  ], [user?.rolename, user?.mailid, user?.mobilenumber, projectFilter]);

  const loadDashboardData = useCallback(async () => {
    if (!user?.mailid) {
      setBills([]);
      setAllProjectList([]);
      setInventoryMetrics(DEFAULT_INVENTORY_METRICS);
      setDashboardStats(EMPTY_DASHBOARD_STATS);
      setActiveProjectsStats({ totalProjects: 0, totalEmployee: 0 });
      setLabourPresentStats({ labourPresent: 0 });
      setDepartmentData([]);
      setProjectWiseData([]);
      setTopDelayReasons([]);
      setBillStageData([]);
      setFollowup([]);
      setBudgetPendingCount(0);
      setBudgetPendingAmount(0);
      setBudgetApprovedCount(0);
      setBudgetApprovedAmount(0);
      setExpensePendingCount(0);
      setExpensePendingAmount(0);
      setTenderNoticeCount(0);
      setTenderNoticeAmount(0);
      setTenderApprovalCount(0);
      setTenderApprovalAmount(0);
      setProjectWiseFollowup([]);
      setRefundsRow1([]);
      setRefundsRow2([]);
      setProjectWiseRefundsRow1([]);
      setProjectWiseRefundsRow2([]);
      setIsDashboardLoading(false);
      return;
    }

    const fetchToken = ++dashboardFetchTokenRef.current;
    const isStale = () => fetchToken !== dashboardFetchTokenRef.current;
    const scopedParams = buildProjectScopedParams(user.mailid, user.rolename, projectFilter);

    setIsDashboardLoading(true);

    try {
    await new Promise<void>((resolve) => {
      InteractionManager.runAfterInteractions(() => resolve());
    });
    if (isStale()) return;

    // Tier 1: header dropdown + above-the-fold summary cards
    const tier1ProjectList = mapMdDashboardProjects(selectByKey('select_md_dashboard_project_list', [user.mailid]));
    const tier1Stats = selectByKey('select_MD_dashboardstats', mdDashboardStatsParams);
    const tier1ActiveStats = selectByKey('select_active_projects', [
      projectFilter, projectFilter, projectFilter, projectFilter,
    ]);
    const tier1ActiveRow = (tier1ActiveStats[0] || {}) as Record<string, number>;
    const tier1LabourStats = selectByKey('select_labour_dashboard_stats', [projectFilter, projectFilter]);
    const tier1LabourRow = (tier1LabourStats[0] || {}) as Record<string, number>;
    if (isStale()) return;
    setAllProjectList(tier1ProjectList);
    setDashboardStats((tier1Stats[0] || {}) as DashboardStats);
    setActiveProjectsStats({
      totalProjects: Number(tier1ActiveRow.TOTALPROJECTS ?? tier1ActiveRow.totalprojects ?? 0),
      totalEmployee: Number(tier1ActiveRow.TOTALEMPLOYEE ?? tier1ActiveRow.totalemployee ?? 0),
    });
    setLabourPresentStats({
      labourPresent: Number(tier1LabourRow.TODAYLABOUR ?? tier1LabourRow.todaylabour ?? 0),
    });

    const tier1RefundsRow1 = selectByKey('select_refunds_row1', [
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
    ]) as RefundsRow1[];
    const tier1RefundsRow2 = selectByKey('select_refunds_row2', [
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
    ]) as RefundsRow2[];
    const tier1Followup = selectByKey('select_followup', scopedParams) as Followup[];
    const tier1BudgetPending = (selectByKey('select_md_dashboard_budget_pending', scopedParams)[0] || {}) as Record<string, number>;
    const tier1BudgetApproved = (selectByKey('select_md_dashboard_budget_approved', scopedParams)[0] || {}) as Record<string, number>;
    const tier1ExpensePending = (selectByKey('select_md_dashboard_expense_pending', scopedParams)[0] || {}) as Record<string, number>;
    const tier1ExpenseApproved = (selectByKey('select_md_dashboard_expense_approved', scopedParams)[0] || {}) as Record<string, number>;
    const tier1ReleasedExpense = (selectByKey('select_md_dashboard_released_expense', scopedParams)[0] || {}) as Record<string, number>;
    const tier1TenderNotice = (selectByKey('select_md_dashboard_tender_notice', [])[0] || {}) as Record<string, number>;
    const tier1TenderApproved = (selectByKey('select_md_dashboard_tender_notice_approved', [])[0] || {}) as Record<string, number>;
    if (isStale()) return;
    setRefundsRow1(tier1RefundsRow1);
    setRefundsRow2(tier1RefundsRow2);
    setFollowup(tier1Followup);
    setBudgetPendingCount(Number(tier1BudgetPending.pending ?? tier1BudgetPending.PENDING) || 0);
    setBudgetPendingAmount(Number(tier1BudgetPending.pendingamount ?? tier1BudgetPending.PENDINGAMOUNT) || 0);
    setBudgetApprovedCount(Number(tier1BudgetApproved.approved ?? tier1BudgetApproved.APPROVED) || 0);
    setBudgetApprovedAmount(Number(tier1BudgetApproved.approvedamount ?? tier1BudgetApproved.APPROVEDAMOUNT) || 0);
    setExpensePendingCount(Number(tier1ExpensePending.pending ?? tier1ExpensePending.PENDING) || 0);
    setExpensePendingAmount(Number(tier1ExpensePending.pendingamount ?? tier1ExpensePending.PENDINGAMOUNT) || 0);
    setExpenseApprovedCount(Number(tier1ExpenseApproved.approved ?? tier1ExpenseApproved.APPROVED) || 0);
    setExpenseApprovedAmount(Number(tier1ExpenseApproved.approvedamount ?? tier1ExpenseApproved.APPROVEDAMOUNT) || 0);
    setReleasedExpenseAmount(Number(tier1ReleasedExpense.transferamt ?? tier1ReleasedExpense.TRANSFERAMT) || 0);
    setTenderNoticeCount(Number(tier1TenderNotice.tendercount ?? tier1TenderNotice.TENDERCOUNT) || 0);
    setTenderNoticeAmount(Number(tier1TenderNotice.tendervalue ?? tier1TenderNotice.TENDERVALUE) || 0);
    setTenderApprovalCount(Number(tier1TenderApproved.tendercount ?? tier1TenderApproved.TENDERCOUNT) || 0);
    setTenderApprovalAmount(Number(tier1TenderApproved.tendervalue ?? tier1TenderApproved.TENDERVALUE) || 0);

    await yieldToMainThread();
    if (isStale()) return;

    // Tier 2: inventory metrics
    const tier2InventoryMetrics = buildInventoryMetrics(user.mailid, user.rolename, projectFilter);
    if (isStale()) return;
    setInventoryMetrics(tier2InventoryMetrics);

    await yieldToMainThread();
    if (isStale()) return;

    // Tier 3: charts and analytics sections
    const tier3DepartmentData = selectByKey('select_departmentwiseperformance', scopedParams) as DepartmentData[];
    const tier3ProjectWiseData = selectByKey('select_projectwise_bill_status', scopedParams) as ProjectWiseData[];
    const tier3TopDelayReasons = selectByKey('select_top5_delay_reasons', [
      user.mailid, projectFilter, projectFilter, user.rolename,
      user.rolename, user.mailid, user.mobilenumber,
    ]) as TopDelayReason[];
    const tier3BillStageData = selectByKey('select_billstagedistribution', scopedParams) as ChartDataItem[];
    if (isStale()) return;
    setDepartmentData(tier3DepartmentData);
    setProjectWiseData(tier3ProjectWiseData);
    setTopDelayReasons(tier3TopDelayReasons);
    setBillStageData(tier3BillStageData);

    await yieldToMainThread();
    if (isStale()) return;

    // Tier 4: heavy list queries deferred until after first paint
    const tier4ProjectWiseFollowup = selectByKey('select_projectwise_followup', scopedParams) as ProjectWiseFollowup[];
    const tier4ProjectWiseRefundsRow1 = selectByKey('select_refunds_by_project_row1', [
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
    ]) as ProjectWiseRefundsRow1[];
    const tier4ProjectWiseRefundsRow2 = selectByKey('select_refunds_by_project_row2', [
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
      user.mailid, projectFilter, projectFilter, user.rolename, user.rolename, user.mailid,
    ]) as ProjectWiseRefundsRow2[];
    const tier4Bills = selectByKey('select_bills', [
      user.mailid, user.rolename, user.rolename, user.mailid,
    ]) as Bill[];
    if (isStale()) return;
    setProjectWiseFollowup(tier4ProjectWiseFollowup);
    setProjectWiseRefundsRow1(tier4ProjectWiseRefundsRow1);
    setProjectWiseRefundsRow2(tier4ProjectWiseRefundsRow2);
    setBills(tier4Bills);
    } finally {
      if (fetchToken === dashboardFetchTokenRef.current) {
        setIsDashboardLoading(false);
      }
    }
  }, [
    user?.mailid,
    user?.rolename,
    user?.mobilenumber,
    mdDashboardStatsParams,
    projectFilter,
    syncCounter,
  ]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  const expenseBudgetMetrics = useMemo(() => {
    return [
      {
        label: 'Budget Approval Request Pending',
        value: `${formatIndianAmount(budgetPendingAmount)} (${budgetPendingCount})`,
        bg: '#EFF6FF',
        color: '#60A5FA',
      },
      {
        label: 'Expense Approval Request Pending',
        value: `${formatIndianAmount(expensePendingAmount)} (${expensePendingCount})`,
        bg: '#FFFBEB',
        color: '#FBBF24',
      },
      {
        label: 'Approved Budget Request',
        value: `${formatIndianAmount(budgetApprovedAmount)} (${budgetApprovedCount})`,
        bg: '#F5F3FF',
        color: '#A78BFA',
      },
      {
        label: 'Approved Expense Request',
        value: `${formatIndianAmount(expenseApprovedAmount)} (${expenseApprovedCount})`,
        bg: '#ECFDF5',
        color: '#4ADE80',
      },
      {
        label: 'Amount Released for Expense',
        value: formatIndianAmount(releasedExpenseAmount),
        bg: '#F0FDFA',
        color: '#5EEAD4',
      },
      // {
      //   label: 'Happay Card on site Count',
      //   value: String(rasFollowup),
      //   bg: '#FFF1F2',
      //   color: '#FDA4AF',
      // },
    ];
  }, [releasedExpenseAmount, budgetPendingCount, budgetPendingAmount, budgetApprovedCount, budgetApprovedAmount, expensePendingCount, expensePendingAmount, expenseApprovedCount, expenseApprovedAmount]);

  // Filter project-wise followup data based on selected type
  const filteredProjectWiseFollowup = useMemo(() => {
    if (!selectedFollowupType || !projectWiseFollowup || !Array.isArray(projectWiseFollowup)) {
      return [];
    }
    return projectWiseFollowup.filter((item: any) =>
      item.followuptype === selectedFollowupType
    );
  }, [projectWiseFollowup, selectedFollowupType]);

  const billsMetrics = useMemo(() => {
    return [
      { label: 'Pending Bills', value: String(dashboardStats.pendingBills || 0), bg: '#EFF6FF', color: '#60A5FA' },
      { label: 'Hindrance', value: String(dashboardStats.hindrances || 0), bg: '#ECFDF5', color: '#4ADE80' },
      { label: 'Preamble', value: String(dashboardStats.preambles || 0), bg: '#FFFBEB', color: '#FBBF24' },
      { label: 'Escalations', value: String(dashboardStats.escalatedCases || 0), bg: '#FEF2F2', color: '#FCA5A5' },
      { label: 'Cleared Bills', value: String(dashboardStats.clearedBills || 0), bg: '#F0FDF4', color: '#4ADE80' },
    ];
  }, [dashboardStats]);

  const tenderMetrics = useMemo(() => {
    return [
      {
        label: 'Tender Notice',
        value: `${formatIndianAmount(tenderNoticeAmount)} (${tenderNoticeCount})`,
        bg: '#EFF6FF',
        color: '#60A5FA',
      },
      {
        label: 'Tender Approval',
        value: `${formatIndianAmount(tenderApprovalAmount)} (${tenderApprovalCount})`,
        bg: '#F5F3FF',
        color: '#A78BFA',
      },
    ];
  }, [tenderNoticeAmount, tenderNoticeCount, tenderApprovalAmount, tenderApprovalCount]);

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
  }, [bills, projectFilter, syncCounter]);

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

  const onChangeProject = useCallback((item: MdDashboardProject) => {
    const projId = item.PROJID;
    setSelectedProjectId(projId === 'All Projects' ? '' : projId);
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
            <Text style={styles.headerTitle}>MD Dashboard</Text>
            <Text style={styles.headerSubtitle}>Analytics &amp; Reports</Text>
          </View>
          {/* <BarChart3Icon width={32} height={32} color="rgba(255,255,255,0.7)" /> */}

          <TouchableOpacity
             onPress={()=>router.push({ pathname: '/(modules)/modules'})}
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
            <View style={styles.projectDropdownWrapper}>
              <Dropdown
                style={styles.projectDropdown}
                containerStyle={styles.projectDropdownContainer}
                selectedTextStyle={styles.projectDropdownSelectedText}
                placeholderStyle={styles.projectDropdownSelectedText}
                itemTextStyle={styles.projectDropdownItemText}
                activeColor="rgba(0, 64, 128, 0.08)"
                data={allProjectList}
                autoScroll={projectAutoScroll}
                labelField="PROJID"
                valueField="PROJID"
                value={selectedProjectId || 'All Projects'}
                placeholder="All Projects"
                searchField="PROJID"
                search
                searchPlaceholder="Search project..."
                onChange={onChangeProject}
                onFocus={() => {
                  if (projectScrollTimeoutRef.current) clearTimeout(projectScrollTimeoutRef.current);
                  setProjectAutoScroll(true);
                  projectScrollTimeoutRef.current = setTimeout(() => {
                    setProjectAutoScroll(false);
                    projectScrollTimeoutRef.current = null;
                  }, 400);
                }}
                onBlur={() => {
                  if (projectScrollTimeoutRef.current) {
                    clearTimeout(projectScrollTimeoutRef.current);
                    projectScrollTimeoutRef.current = null;
                  }
                  setProjectAutoScroll(true);
                }}
                maxHeight={SCREEN_HEIGHT * 0.5}
                dropdownPosition="bottom"
                showsVerticalScrollIndicator={true}
                flatListProps={{ showsVerticalScrollIndicator: true }}
                renderRightIcon={() => (
                  <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.8)" />
                )}
                renderItem={(item: MdDashboardProject) => (
                  <View style={styles.projectDropdownItem}>
                    <Text style={styles.projectDropdownItemLabel}>{item.PROJID}</Text>
                    {item.PROJID === (selectedProjectId || 'All Projects') ? (
                      <Ionicons name="checkmark" size={18} color="#004080" />
                    ) : null}
                  </View>
                )}
              />
            </View>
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
          {isDashboardLoading ? (
            <>
              {Array.from({ length: 5 }).map((_, index) => (
                <DashboardSkeletonCard key={`dashboard-skeleton-${index}`} />
              ))}
            </>
          ) : (
          <>
          {/* Active Projects */}
          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Active Projects</Text>

            <View style={[styles.metricsGrid, styles.activeProjectsGrid]}>
                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#FFF4E6' }]}
                  activeOpacity={0.7}
                  disabled={(activeProjectsStats.totalProjects || 0) === 0}
                  onPress={() => router.push({
                    pathname: '/(site-expense)/mddashboardlist/totalproject',
                    params: { projectId: selectedProjectId || '' },
                  })}
                >
                  <Text style={styles.metricLabel}>Total Projects</Text>
                  <Text style={[styles.metricValue, { color: '#F5A623' }]}>
                    {activeProjectsStats.totalProjects}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#E6F7F0' }]}
                  activeOpacity={0.7}
                  disabled={(activeProjectsStats.totalEmployee || 0) === 0}
                  onPress={() => router.push({
                    pathname: '/(site-expense)/mddashboardlist/staffonproject',
                    params: { projectId: selectedProjectId || '' },
                  })}
                >
                  <Text style={styles.metricLabel}>Staff on projects</Text>
                  <Text style={[styles.metricValue, { color: '#00A86B' }]}>
                    {activeProjectsStats.totalEmployee}
                  </Text>
                </TouchableOpacity>
             

                <TouchableOpacity
                  style={[styles.metricCard, { backgroundColor: '#EFF6FF' }]}
                  activeOpacity={0.7}
                  disabled={(labourPresentStats.labourPresent || 0) === 0}
                >
                  <Text style={styles.metricLabel}>Labour Present</Text>
                  <Text style={[styles.metricValue, { color: '#3B82F6' }]}>{labourPresentStats.labourPresent}</Text>
                </TouchableOpacity>
            </View>
          </Card>

          {/* Inventory Cards */}
            <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <BriefcaseIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Inventory</Text>
                </View>
              </View>

              <View style={[styles.metricsGrid, styles.activeProjectsGrid]}>
                {inventoryMetrics.map((metric) => (
                  <View
                    key={metric.label}
                    style={[styles.metricCard, { backgroundColor: metric.bg }]}
                  >
                    <Text style={styles.metricLabel}>{metric.label}</Text>
                    <Text style={[styles.metricValue, { color: metric.color }]}>
                      {metric.value}
                    </Text>
                  </View>
                ))}
              </View>
            </Card>

          {/* Followup */}
          <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <CalendarIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Expense / Budget</Text>
                </View>
              </View>

              <View style={[styles.metricsGrid, styles.activeProjectsGrid]}>
                {expenseBudgetMetrics.map((metric) => (
                  <View
                    key={metric.label}
                    style={[styles.metricCard, { backgroundColor: metric.bg }]}
                  >
                    <Text style={styles.metricLabel}>{metric.label}</Text>
                    <Text style={[styles.metricValue, { color: metric.color }]}>
                      {metric.value}
                    </Text>
                  </View>
                ))}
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

          {/* Bills */}
          <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <WalletIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Bills</Text>
                </View>
              </View>

              <View style={[styles.metricsGrid, styles.activeProjectsGrid]}>
                {billsMetrics.map((metric) => (
                  <View
                    key={metric.label}
                    style={[styles.metricCard, { backgroundColor: metric.bg }]}
                  >
                    <Text style={styles.metricLabel}>{metric.label}</Text>
                    <Text style={[styles.metricValue, { color: metric.color }]}>
                      {metric.value}
                    </Text>
                  </View>
                ))}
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

          {/* Tender */}
          <Card style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderLeft}>
                  <WalletIcon width={20} height={20} color="#004080" />
                  <Text style={styles.cardTitle}>Tender</Text>
                </View>
              </View>

              <View style={[styles.metricsGrid, styles.activeProjectsGrid]}>
                {tenderMetrics.map((metric) => (
                  <View
                    key={metric.label}
                    style={[styles.metricCard, { backgroundColor: metric.bg }]}
                  >
                    <Text style={styles.metricLabel}>{metric.label}</Text>
                    <Text style={[styles.metricValue, { color: metric.color }]}>
                      {metric.value}
                    </Text>
                  </View>
                ))}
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
          </>
          )}
         
        </ScrollView>
      </View>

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

const DashboardSkeletonCard = () => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    shimmer.start();
    return () => shimmer.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <Card style={styles.card}>
      <View style={styles.dashboardSkeletonSection}>
        <Animated.View style={[styles.dashboardSkeletonTitle, { opacity }]} />
        <View style={[styles.metricsGrid, styles.activeProjectsGrid]}>
          <Animated.View style={[styles.dashboardSkeletonMetricCard, { opacity }]} />
          <Animated.View style={[styles.dashboardSkeletonMetricCard, { opacity }]} />
          <Animated.View style={[styles.dashboardSkeletonMetricCard, { opacity }]} />
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 19,
    paddingLeft: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    backgroundColor: '#004080',
    paddingTop: 2,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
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
  projectDropdownWrapper: {
    flex: 1,
    position: 'relative',
    overflow: 'visible',
    zIndex: 1000,
  },
  projectDropdown: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    paddingBottom: 5,
    borderColor: 'rgba(255,255,255,0.3)',
    minHeight: 50,
  },
  projectDropdownContainer: {
    width: '100%',
    borderRadius: 10,
    marginTop: 6,
    paddingVertical: 6,
    maxHeight: SCREEN_HEIGHT * 0.555,
    left: 0,
    right: 0,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  projectDropdownSelectedText: {
    fontSize: 14,
    color: '#FFFFFF',
    flexWrap: 'wrap',
    flexShrink: 1,
    lineHeight: 18,
  },
  projectDropdownItemText: {
    fontSize: 14,
    color: '#1F2937',
  },
  projectDropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  projectDropdownItemLabel: {
    fontSize: 14,
    color: '#1F2937',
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
  activeProjectsGrid: {
    justifyContent: 'flex-start',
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
  dashboardSkeletonSection: {
    gap: 12,
  },
  dashboardSkeletonTitle: {
    width: '45%',
    height: 18,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  dashboardSkeletonMetricCard: {
    width: '47%',
    height: 72,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
  },
});
