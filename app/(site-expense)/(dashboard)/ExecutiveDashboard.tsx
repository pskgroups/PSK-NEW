import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, RefreshControl, FlatList, InteractionManager, BackHandler, ActivityIndicator } from 'react-native';
import ReportsPage from '../(reports)/ReportsPage';
import { router } from 'expo-router';
import HappayWallet from '../(wallet)/HappayWallet';
import ExpenseSubmission from '../(expenses)/ExpenseSubmission';
import BudgetRequest from '../(budget)/BudgetRequest';
import {
    AlertCircleIcon,
    CheckCircleIcon,
    ClockIcon,
    XCircleIcon,
    DollarIcon,
    FileTextIcon,
    MoveRightIcon,
    ChevronRightIcon,
    FileIcon,
    CheckIcon,
    CheckCheckIcon,
    CheckCircle2Icon,
    HomeIcon,
    ChartIcon,
    WalletIcon,
    CheckSquareIcon,
    BellIcon,
    BarChart3Icon,
    PlusIcon,
} from '@/components/svg';
import AssignTaskDialog from '@/app/(billtrack)/(dashboards)/AssignTaskDialog';
import { useUserContext } from '@/context/UserContext';
import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';
import { useRolePermissions } from "@/hooks/useRolePermissions";
import { DashboardStats } from "@/types";


interface ExpenseApprovalStats {
    pending: number;
    approved: number;
    rejected: number;
}

interface Notification {
    isRead?: string;
    [key: string]: any;
}

type ExecutiveTabs = 'dashboard' | 'happayWallet' | 'expenseSubmission' | 'budgetRequest' | 'reports';

export default function ExecutiveDashboard() {
    const [refreshing, setRefreshing] = useState(false);
    const [showAssignTask, setShowAssignTask] = useState(false);
    const { user } = useUserContext();
    console.log('user', user);
    const [pendingCount, setPendingCount] = useState(0);
    const [pendingAmount, setPendingAmount] = useState(0);
    const [approvedCount, setApprovedCount] = useState(0);
    const [approvedAmount, setApprovedAmount] = useState(0);
    const [rejectedCount, setRejectedCount] = useState(0);
    const [rejectedAmount, setRejectedAmount] = useState(0);
    const [budgetPendingCount, setBudgetPendingCount] = useState(0);
    const [budgetPendingAmount, setBudgetPendingAmount] = useState(0);
    const [budgetApprovedCount, setBudgetApprovedCount] = useState(0);
    const [budgetApprovedAmount, setBudgetApprovedAmount] = useState(0);
    const [budgetRejectedCount, setBudgetRejectedCount] = useState(0);
    const [budgetRejectedAmount, setBudgetRejectedAmount] = useState(0);
    const { hasPermission } = useRolePermissions();

    const [onEndReachedCalledDuringMomentum, setOnEndReachedCalledDuringMomentum] = useState(false);
    const [transferStats, setTransferStats] = useState({
        fullamt: 0,
        partialamt: 0,
        thismonth: 0,
        famount: 0,
        pamount: 0,
        apamount: 0
    });

    const [expenseApprovalStats, setExpenseApprovalStats] = useState<ExpenseApprovalStats>({
        pending: 0, approved: 0, rejected: 0,
    });

    /** Same role string as budget stats SQL (`unexpappdetail.arolename` + SITE ACCOUNTANT CASE). Pass to BudgetApproval so drill-down counts match. */
    const budgetQueueRole = useMemo(() => {
        const trimmed = user?.rolename?.trim();
        return trimmed ? trimmed : (user?.rolename ?? '');
    }, [user?.rolename, user?.rolename]);

    const PAGE_SIZE = 20;
    const [newCurrentTab, setNewCurrentTab] = useState<ExecutiveTabs>('dashboard');

    // const initialdata = [user?.mailid, 'SITE ACCOUNTANT ROLE', user?.rolename, user?.rolename, user?.mailid];
    const initialdata = [
        user?.rolename,
        user?.rolename,
        user?.rolename,
        user?.rolename,
        user?.mailid,
        user?.rolename,
        user?.rolename,
        user?.rolename,
        user?.mailid,
        user?.rolename,
        user?.rolename,
    ];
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
        InteractionManager.runAfterInteractions(() => {
            expenseApprovalCard(initialdata);
        });
        // budgetApprovalCard(initialdata);
    }, []);
    const expenseApprovalCard = (data: any) => {
        setExpenseApprovalStats(
            selectSiteExpenseByKey('select_pm_role_expense_counts', data)[0]
            ?? { pending: 0, approved: 0, rejected: 0 }
        );
    }



    const [expensesData, setExpensesData] = useState<any[]>([]);
    const [page, setPage] = useState(0);
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);
    const [showAllExpenses, setShowAllExpenses] = useState(false);
    /** True while the first page of submitted expenses is loading (avoids empty / bogus rows on reload). */
    const [expensesInitialLoading, setExpensesInitialLoading] = useState(false);

    const loadExpensesPage = (nextPage: number): Promise<void> => {
        if (!user?.mailid) return Promise.resolve();
        // Always allow page 0 (refresh / user change); pagination must not block reload.
        if (nextPage > 0 && (loadingMore || !hasMore)) return Promise.resolve();

        return new Promise((resolve) => {
            InteractionManager.runAfterInteractions(() => {
                void (async () => {
                    try {
                        setLoadingMore(true);

                        const result = await selectSiteExpenseByKey('select_executive_all_expenses', [
                            user?.mailid?.toLowerCase() || '',
                            user?.rolename || '',
                            user?.rolename || '',
                            user?.mailid?.toLowerCase() || '',
                            PAGE_SIZE,
                            nextPage * PAGE_SIZE
                        ]);

                        if (!result?.length) {
                            setHasMore(false);
                            if (nextPage === 0) {
                                setExpensesData([]);
                            }
                            return;
                        }

                        const mapped = result
                            .map((row: any, index: number) => {
                                const dpbasicId = row.DPBASICID ?? row.dpbasicid;
                                if (dpbasicId == null || dpbasicId === '') {
                                    return null;
                                }

                                const docId = row.DOCID ?? row.docid;
                                const docDate = row.DOCDATE ?? row.docdate;
                                const projId = row.PROJID ?? row.projid;
                                const subcategory = row.SUBCATEGORY ?? row.subcategory;
                                const amountRaw = row.amount ?? row.AMOUNT ?? row.netamt;
                                const reason =
                                    row.reason ?? row.REASON ?? row.remarks ?? row.REMARKS ?? '';
                                const uploadName =
                                    row.docuploadfilename ?? row.DOCUPLOADFILENAME ?? null;

                                const status = (row.status || row.STATUS || 'pending').toString().toLowerCase();

                                let approvedBy = '';
                                let pendingWith = '';
                                let pendingLabel = '';

                                const approver =
                                    row.APPROVEDBY ||
                                    row.approvedby ||
                                    row.APPROVED_BY ||
                                    row.approved_by ||
                                    '';

                                if (status === 'approved') {
                                    approvedBy = approver || 'H.O Accountant';
                                } else if (status === 'rejected') {
                                    approvedBy = approver || 'Project Manager';
                                } else if (status === 'pending') {
                                    pendingWith = approver || 'Project Manager';
                                }

                                return {
                                    id: String(dpbasicId),
                                    dpbasicid: dpbasicId,
                                    documentId: docId,
                                    comments: reason || '',

                                    type: subcategory ?? 'Expense',
                                    project: projId || 'Unknown Project',
                                    rawDate: docDate,

                                    date: docDate
                                        ? new Date(docDate).toLocaleDateString('en-GB', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                        })
                                        : '',

                                    amount: Number(amountRaw) || 0,

                                    amountFormatted: `₹${Number(amountRaw ?? 0).toLocaleString('en-IN')}`,

                                    status,

                                    statusStyle: getStatusStyle(status),

                                    statusLabel: getStatusLabel(status),

                                    approvedBy,
                                    pendingWith,
                                    pendingLabel,
                                    approvalRemarks: reason || '',

                                    attachment: uploadName,
                                    reason: reason || '',
                                };
                            })
                            .filter((item): item is NonNullable<typeof item> => item != null);

                        setExpensesData((prev) => {
                            if (nextPage === 0) return mapped;

                            const map = new Map(prev.map((i) => [i.id, i]));
                            mapped.forEach((i) => map.set(i.id, i));

                            return Array.from(map.values());
                        });
                        setPage(nextPage);

                        if (result.length < PAGE_SIZE) {
                            setHasMore(false);
                        }
                    } catch (e) {
                        console.log('Pagination error:', e);
                    } finally {
                        setLoadingMore(false);
                        if (nextPage === 0) {
                            setExpensesInitialLoading(false);
                        }
                        resolve();
                    }
                })();
            });
        });
    };

    // Initial load

    // console.log(expensesData, "LLLLLLLLLLLLLLLLLLLLLLLLl")

    useEffect(() => {
        if (!user?.mailid) {
            setExpensesInitialLoading(false);
            setExpensesData([]);
            return;
        }
        setExpensesInitialLoading(true);
        setExpensesData([]);
        InteractionManager.runAfterInteractions(() => {
            setPage(0);
            setHasMore(true);
            void loadExpensesPage(0);
            loadBudgetStats();
            loadExpenseStats();
            loadTransferStats();
        });
    }, [user]);

    const onRefresh = async () => {
        setRefreshing(true);

        setPage(0);
        setHasMore(true);
        setExpensesData([]);
        if (user?.mailid) {
            setExpensesInitialLoading(true);
        }

        await Promise.all([
            loadExpenseStats(),
            loadBudgetStats(),
            loadTransferStats(),
            loadExpensesPage(0),
        ]);

        setRefreshing(false);
    };

    const loadExpenseStats = async () => {
        if (!user?.mailid) return;
        try {
            const pending = await selectSiteExpenseByKey('select_exec_pending_count', [user.mailid, user.rolename, user.rolename, user.mailid]);
            const approved = await selectSiteExpenseByKey('select_exec_approved_count', [user.mailid, user.rolename, user.rolename, user.mailid]);
            const rejected = await selectSiteExpenseByKey('select_exec_rejected_count', [user.mailid, user.rolename, user.rolename, user.mailid]);

            if (pending?.length) {
                setPendingCount(pending[0].PENDING ?? 0);
                setPendingAmount(pending[0].TOTALAMOUNT ?? 0);
            }
            if (approved?.length) {
                setApprovedCount(approved[0].APPROVED ?? 0);
                setApprovedAmount(approved[0].AMOUNT ?? 0);
            }
            if (rejected?.length) {
                setRejectedCount(rejected[0].REJECTED ?? 0);
                setRejectedAmount(rejected[0].AMOUNT ?? 0);
            }
        } catch (error) {
            console.log('Expense stats error:', error);
        }
    };

    const loadBudgetStats = async () => {
        if (!user?.mailid || !user?.rolename) return;
        try {
            const pending = await selectSiteExpenseByKey('select_exec_budget_pending', [
                budgetQueueRole,
                budgetQueueRole,
                budgetQueueRole,
                user.mailid,
                budgetQueueRole,
                user.rolename,
                user.rolename,
                user.mailid,
            ]);
            const approved = await selectSiteExpenseByKey('select_exec_budget_approved', [
                budgetQueueRole,
                budgetQueueRole,
                budgetQueueRole,
                user.mailid,
                budgetQueueRole,
                user.rolename,
                user.rolename,
                user.mailid,
            ]);
            const rejected = await selectSiteExpenseByKey('select_exec_budget_rejected', [
                budgetQueueRole,
                budgetQueueRole,
                budgetQueueRole,
                user.mailid,
                budgetQueueRole,
                user.rolename,
                user.rolename,
                user.mailid,
            ]);

            if (pending?.length) {
                const row = pending[0] as Record<string, number | null | undefined>;
                const p = row.pending ?? row.PENDING;
                const a = row.amount ?? row.AMOUNT;
                setBudgetPendingCount(Number(p ?? 0));
                setBudgetPendingAmount(Number(a ?? 0));
            }
            if (approved?.length) {
                const row = approved[0];
                setBudgetApprovedCount(row.approved ?? 0);
                setBudgetApprovedAmount(row.amount ?? 0);
            }
            if (rejected?.length) {
                const row = rejected[0];
                setBudgetRejectedCount(row.rejected ?? row.REJECTED ?? 0);
                setBudgetRejectedAmount(row.rejected_amount ?? row.REJECTED_AMOUNT ?? row.amount ?? row.AMOUNT ?? 0);
            }
        } catch (error) {
            console.log("Budget stats error:", error);
        }
    };

    const loadTransferStats = async () => {
        if (!user?.mailid) return;

        try {
            const paramsArray = [
                user.mailid,     // 1st ? → pu.usercreid
                user.rolename,   // 2nd ? → IN (...)
                user.rolename,   // 3rd ? → NOT IN (...)
                user.mailid      // 4th ? → pu.usercreid again
            ];
            console.log(paramsArray, "00000000000000000")
            // 🔹 1. FULL AMOUNT
            const fullRes = await selectSiteExpenseByKey(
                "select_fund_trns_happay_full_amt",
                paramsArray
            );
            console.log(fullRes, "1111111111111111")
            // 🔹 2. PARTIAL AMOUNT
            const partialRes = await selectSiteExpenseByKey(
                "select_fund_trns_happay_partial",
                paramsArray
            );
            console.log(partialRes, '22222222222222')
            // 🔹 3. THIS MONTH TRANSFER
            const monthRes = await selectSiteExpenseByKey(
                "select_fund_trns_happay_trnsamt",
                paramsArray
            );
            console.log(monthRes, '3333333333333')
            console.log("FULL RES:", fullRes);
            console.log("PARTIAL RES:", partialRes);
            console.log("MONTH RES:", monthRes);

            const fullRow = fullRes?.[0] || {};
            const partialRow = partialRes?.[0] || {};
            const monthRow = monthRes?.[0] || {};

            setTransferStats({
                fullamt: Number(fullRow.fullamt) || 0,
                partialamt: Number(partialRow.partialamt) || 0,
                thismonth: Number(monthRow.transamt) || 0,

                // amounts
                famount: Number(fullRow.transmat) || 0,
                pamount: Number(partialRow.transmat) || 0,
                apamount: Number(partialRow.dappamt) || 0
            });

            console.log("✅ fullamt:", fullRow.fullamt);
            console.log("✅ partialamt:", partialRow.partialamt);
            console.log("✅ thismonth:", monthRow.transamt);

        } catch (error) {
            console.log("❌ Transfer stats error:", error);
        }
    };

    const getStatusStyle = (status: string) => {
        if (status === 'approved') return { bg: '#dcfce7', text: '#166534' };
        if (status === 'rejected') return { bg: '#fee2e2', text: '#991b1b' };
        return { bg: '#fef3c7', text: '#92400e' };
    };

    const getStatusLabel = (status: string) => {
        if (status === 'approved') return (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <CheckCircleIcon width={15} height={15} color="#bbefce" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#bbefce' }}>Approved</Text>
            </View>
        );
        if (status === 'rejected') return (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <XCircleIcon width={15} height={15} color="#dc2626" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#dc2626' }}>Rejected</Text>
            </View>
        );
        return (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <ClockIcon width={15} height={15} color="#ea580c" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#ea580c' }}>Pending</Text>
            </View>
        );
    };
    const displayedExpenses = useMemo(() => {
        const sorted = [...expensesData].sort((a, b) => {
            const timeA = a.rawDate != null ? new Date(a.rawDate).getTime() : 0;
            const timeB = b.rawDate != null ? new Date(b.rawDate).getTime() : 0;
            const safeA = Number.isFinite(timeA) ? timeA : 0;
            const safeB = Number.isFinite(timeB) ? timeB : 0;
            return safeB - safeA;
        });
        console.log(sorted, "1111111111111")

        return showAllExpenses ? sorted : sorted.slice(0, 4);
    }, [expensesData, showAllExpenses]);

    const dashboardStatsAdhoc: DashboardStats = selectByKey('select_dashboardstats', [
        user?.rolename, user?.rolename, user?.mailid, user?.mailid,
        'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects',
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
        user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};


    // if (currentTab === 'reports') return <ReportsPage />;
    // if (currentTab === 'happayWallet') return <HappayWallet />;
    // if (currentTab === 'expenseSubmission') return <ExpenseSubmission />;
    // if (currentTab === 'budgetRequest') return <BudgetRequest />;

    const approvalStats = {
        pending: { count: pendingCount, amount: pendingAmount },
        approved: { count: approvedCount, amount: approvedAmount },
        rejected: { count: rejectedCount, amount: rejectedAmount }
    };

    const budgetApprovalStats = {
        pending: { count: budgetPendingCount, amount: budgetPendingAmount },
        approved: { count: budgetApprovedCount, amount: budgetApprovedAmount },
        rejected: { count: budgetRejectedCount, amount: budgetRejectedAmount }
    };


    const renderExpenseItem = ({ item }: { item: any }) => {
        console.log(item, "")
        const st = item.statusStyle;

        return (
            <SafeTouchableOpacity
                style={styles.expenseItem}
                onPress={() =>
                    router.navigate({
                        pathname: '/(site-expense)/(expenses)/ExpenseDetailView',
                        params: { expenseId: item.id }
                    } as any)
                }
            >

                {/* Top Row */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', }}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.expType}>{item.type ?? 'Expense'}</Text>
                        <Text style={[styles.expMeta, { fontWeight: '400', color: "grey" }]}>{item.project ?? 'Unknown Project'}</Text>
                    </View>

                    <Text style={styles.expAmount}>{item.amountFormatted ?? '₹0'}</Text>
                </View>

                {/* Stage Badge */}
                <View style={[styles.stageBadge, {
                    backgroundColor:
                        item?.status === 'pending'
                            ? st.bg
                            : item?.status === 'approved'
                                ? "#16a34a"
                                : "#f17777",
                    flexDirection: 'row',
                    alignItems: 'center',   // ✅ vertical alignment
                    paddingHorizontal: 6,   // ✅ better spacing
                    paddingVertical: 3,
                    top: 3
                }]}>

                    {item.status === 'rejected' ? (
                        <XCircleIcon width={14} height={14} color="#dc2626" />
                    ) : item.status === 'approved' ? (
                        <CheckCircleIcon width={14} height={14} color="#bbefce" />
                    ) : (
                        <ClockIcon width={14} height={14} color="#ca3500" />
                    )}

                    <Text
                        style={{
                            fontSize: 11,
                            fontWeight: '400',
                            marginLeft: 4,   // 🔥 THIS FIXES LEFT SHIFT
                            color:
                                item?.status === 'pending'
                                    ? "#C2410C"
                                    : item?.status === 'approved'
                                        ? "#a0e8ba"
                                        : "#dc2626"
                        }}
                    >
                        {item.status === 'pending'
                            ? `Pending with ${item.pendingWith ?? 'Project Manager'}`
                            : item.status === 'approved'
                                ? `Approved by ${item.approvedBy ?? 'H.O Accountant'}`
                                : item.status === 'rejected'
                                    ? `Rejected by ${item.approvedBy ?? 'Project Manager'}`
                                    : item.status ?? ''}
                    </Text>

                </View>
                <View style={styles.rowBetween}>
                    <Text style={styles.expDate}>{item.date ?? ''}</Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View style={[styles.stageBadge, {
                            backgroundColor:
                                item?.status === 'pending'
                                    ? st.bg
                                    : item?.status === 'approved'
                                        ? "#16a34a"
                                        : "#f17777", flexDirection: 'row'
                        }]}>
                            <Text
                                style={[
                                    styles.statusBadgeText,
                                    {
                                        color: "#FEF3C7",   // 🔥 softer/lighter shade
                                        fontWeight: '400'  // 🔥 normal/light text
                                    }
                                ]}
                            >
                                {getStatusLabel(item.status)}
                            </Text>
                        </View>

                        <ChevronRightIcon width={15} height={15} color="#A3A3A3" />
                    </View>
                </View>
                {/* Rejection Reason */}
                {item.status === 'rejected' && item.comments?.trim() && (
                    <View
                        style={{
                            marginTop: 10,
                            borderWidth: 1,
                            borderColor: '#fca5a5',
                            backgroundColor: '#fef2f2',
                            padding: 10,
                            borderRadius: 10
                        }}
                    >
                        <Text
                            style={{
                                fontWeight: '700',
                                color: '#b91c1c',
                                marginBottom: 4
                            }}
                        >
                            💬 Rejection Reason ({item.approvedBy})
                        </Text>

                        <Text
                            style={{
                                fontSize: 12,
                                color: '#dc2626'
                            }}
                        >
                            {item.comments}
                        </Text>
                    </View>
                )}

            </SafeTouchableOpacity>
        );
    };
    const totalBudgetCount =
        budgetPendingCount +
        budgetApprovedCount +
        budgetRejectedCount;

    const totalBudgetAmount =
        budgetPendingAmount +
        budgetApprovedAmount +
        budgetRejectedAmount;

    const notifications: Notification[] = selectByKey('select_mobile_notification', [user?.rolename, user?.rolename, user?.mailid,user?.mailid]) as Notification[];


    const unreadNotificationCount = useMemo(() =>
        notifications.filter(n => n.isRead === 'false').length,
        [notifications]
    );
    return (
        <>
            <View style={styles.container}>
                {/* {newCurrentTab === 'dashboard' && ( */}
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <Text style={styles.headerTitle}>Site Expenses</Text>
                        <Text style={styles.headerSubtitle}>
                            {user?.firstname} • {user?.rolename}
                        </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <SafeTouchableOpacity
                            style={styles.notificationButton}
                            onPress={() => router.push('/(billtrack)/(notifications)/NotificationsList')}
                        >
                            <BellIcon width={20} height={20} color="#ffffff" />
                            {unreadNotificationCount > 0 && (
                                <View style={styles.notificationBadge}>
                                    <Text style={styles.notificationBadgeText}>{unreadNotificationCount}</Text>
                                </View>
                            )}
                        </SafeTouchableOpacity>
                        <SafeTouchableOpacity
                            style={styles.modulesButton}
                            onPress={() => {
                                router.navigate({
                                    pathname: '/(modules)/modules',
                                })
                            }}
                            activeOpacity={0.7}
                        >
                            <HomeIcon width={20} height={20} color="#ffffff" />
                        </SafeTouchableOpacity>
                    </View>
                </View>
                {/* )} */}
                <FlatList
                    style={styles.container}
                    data={[]}
                    renderItem={null}
                    keyExtractor={(item: any) => item.id}
                    contentContainerStyle={{}}
                    showsVerticalScrollIndicator={false}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }

                    ListHeaderComponent={
                        <View style={{ gap: 10, marginTop: 10 }}>

                            {/* Adhoc Tasks - MD only */}
                            {hasPermission('EXPENSE', 'H-ADC TASK') && (
                                <View style={[styles.moduleCard, styles.mdCard, { marginHorizontal: 16 }]}
                                >
                                    <View style={styles.moduleCardRow}>
                                        <View style={[styles.moduleIcon, { backgroundColor: '#6366f1' }]}>
                                            <BarChart3Icon width={24} height={24} color="#fff" />
                                        </View>
                                        <View style={styles.moduleInfo}>
                                            <Text style={styles.moduleTitle}>Adhoc Tasks</Text>
                                            <Text style={styles.moduleSubtitle}>Reports & Insights</Text>
                                        </View>
                                        {/* <TouchableOpacity style={[styles.alertBadge, { flexDirection: 'row', alignItems: 'center', gap: 4 }]}
                                            onPress={() => setShowAssignTask(true)}
                                        >
                                            <PlusIcon width={12} height={12} color="#fff" />
                                            <Text style={styles.alertBadgeText}>Add Task</Text>
                                        </TouchableOpacity> */}
                                    </View>
                                    <TouchableOpacity style={styles.moduleStatsRow}
                                        onPress={() => router.push({ pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList', params: { moduleType: 'SITE EXPENSES' } })}
                                    >
                                        <View style={styles.moduleStat}>
                                            <Text style={[styles.moduleStatValue, { color: '#16a34a' }]}>{dashboardStatsAdhoc.pendingAdhoc}</Text>
                                            <Text style={styles.moduleStatLabel}>Pending</Text>
                                        </View>
                                        <View style={styles.moduleStat}>
                                            <Text style={[styles.moduleStatValue, { color: '#16a34a' }]}>{dashboardStatsAdhoc.completedAdhoc}</Text>
                                            <Text style={styles.moduleStatLabel}>Total</Text>
                                        </View>
                                    </TouchableOpacity>
                                </View>
                            )}

                            <View style={styles.card}>
                                <Text style={[styles.cardTitle, { fontWeight: '900' }]}>My Expense Approval Status</Text>

                                <View style={[styles.statsRow, { marginTop: 20, }]}>

                                    {/* Pending */}
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#fff7ed' }]}
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(expenses)/AllExpenses' as any)
                                        }
                                    >
                                        <View style={[styles.iconWrap, { backgroundColor: '#fed7aa' }]}>
                                            <ClockIcon width={18} height={18} color="#ea580c" />
                                        </View>

                                        <Text style={[styles.statNum, { color: '#ea580c' }]}>
                                            {approvalStats.pending.count}
                                        </Text>

                                        <Text style={styles.statLabel}>Pending</Text>

                                        <Text style={[styles.statAmount, { color: '#ea580c' }]}>
                                            ₹ {Number(approvalStats.pending.amount).toLocaleString('en-IN')}
                                        </Text>
                                    </SafeTouchableOpacity>


                                    {/* Approved */}
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#f0fdf4' }]}
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(expenses)/AllExpenses' as any)
                                        }
                                    >
                                        <View style={[styles.iconWrap, { backgroundColor: '#bbf7d0' }]}>
                                            <CheckCircleIcon width={18} height={18} color="#16a34a" />
                                        </View>

                                        <Text style={[styles.statNum, { color: '#16a34a' }]}>
                                            {approvalStats.approved.count}
                                        </Text>

                                        <Text style={styles.statLabel}>Approved</Text>

                                        <Text style={[styles.statAmount, { color: '#16a34a' }]}>
                                            ₹ {Number(approvalStats.approved.amount).toLocaleString('en-IN')}
                                        </Text>
                                    </SafeTouchableOpacity>


                                    {/* Rejected */}
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#fef2f2' }]}
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(expenses)/AllExpenses' as any)
                                        }
                                    >
                                        <View style={[styles.iconWrap, { backgroundColor: '#fecaca' }]}>
                                            <XCircleIcon width={18} height={18} color="#dc2626" />
                                        </View>

                                        <Text style={[styles.statNum, { color: '#dc2626' }]}>
                                            {approvalStats.rejected.count}
                                        </Text>

                                        <Text style={styles.statLabel}>Rejected</Text>

                                        <Text style={[styles.statAmount, { color: '#dc2626' }]}>
                                            ₹ {Number(approvalStats.rejected.amount).toLocaleString('en-IN')}
                                        </Text>
                                    </SafeTouchableOpacity>

                                </View>
                            </View>

                            {/* <View style={[styles.card, { backgroundColor: '#faf5ff' }]}>
                                <View style={styles.rowBetween}>
                                    <View style={styles.row}>
                                        <View style={styles.iconCircle}>
                                            <CheckSquareIcon width={20} height={20} color="#ffffff" />
                                        </View>
                                        <View style={{ marginLeft: 10 }}>
                                            <Text style={styles.cardTitle2}>Expense Approvals</Text>
                                            <Text style={styles.cardSub}>Awaiting your review</Text>
                                        </View>
                                    </View>
                                    <SafeTouchableOpacity
                                        style={styles.viewBtn}
                                        onPress={() => router.navigate({ 
                                            pathname: '/(site-expense)/(expenses)/ExpenseApproval', 
                                            params: { 
                                            status: 'pending',
                                            userrole: 'SITE ACCOUNTANT ROLE'
                                            } })}
                                    >
                                        <Text style={styles.viewBtnText}>View All</Text>
                                    </SafeTouchableOpacity>
                                </View>
                                <View style={[styles.statsRow, { marginTop: 12 }]}>
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                        onPress={() => router.navigate({ pathname: '/(site-expense)/(expenses)/ExpenseApproval', 
                                            params: { status: 'pending', userrole: 'SITE ACCOUNTANT ROLE' } })}
                                    >
                                        <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{expenseApprovalStats.pending}</Text>
                                        <Text style={[styles.miniStatLabel, { color: '#a16207' }]}>Pending</Text>
                                    </SafeTouchableOpacity>
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                        onPress={() => router.navigate({ pathname: '/(site-expense)/(expenses)/ExpenseApproval', 
                                            params: { status: 'approved', userrole: 'SITE ACCOUNTANT ROLE' } })}
                                    >
                                        <Text style={[styles.miniStatNum, { color: '#166534' }]}>{expenseApprovalStats.approved}</Text>
                                        <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>Approved</Text>
                                    </SafeTouchableOpacity>
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                        onPress={() => router.navigate({ pathname: '/(site-expense)/(expenses)/ExpenseApproval', 
                                            params: { status: 'rejected', userrole: 'SITE ACCOUNTANT ROLE' } })}
                                    >
                                        <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{expenseApprovalStats.rejected}</Text>
                                        <Text style={[styles.miniStatLabel, { color: '#dc2626' }]}>Rejected</Text>
                                    </SafeTouchableOpacity>
                                </View>
                            </View> */}


                            {/* Budget Status */}
                            {/* <View style={[styles.card, { backgroundColor: '#eff6ff', padding: 16 }]}>
                                <View style={{ flexDirection: 'row', }}>
                                    <FileTextIcon width={20} height={20} color='blue' />
                                    <Text style={[styles.cardTitle, { marginLeft: 10, fontWeight: '500' }]}>My Budget Request Approval Status

                                    </Text>
                                </View>
                                <View style={[styles.statsRow, { marginTop: 30 }]}>

                                    <SafeTouchableOpacity
                                        style={[styles.statCard, { backgroundColor: '#fff', borderColor: '#fed7aa', borderWidth: 2 }]}
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(budget)/BudgetApproval' as any)
                                        }

                                    >
                                        <ClockIcon width={20} height={20} color="#ea580c" />

                                        <Text style={[styles.statNum, { color: '#ea580c' }]}>
                                            {budgetApprovalStats.pending.count}
                                        </Text>

                                        <Text style={styles.statLabel}>Pending</Text>

                                        <Text style={[styles.statAmount, { color: '#ea580c' }]}>
                                            {budgetApprovalStats.pending.amount}
                                        </Text>
                                    </SafeTouchableOpacity>


                                    <SafeTouchableOpacity
                                        style={[styles.statCard, { backgroundColor: '#fff', borderColor: '#bbf7d0', borderWidth: 2 }]}
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(budget)/BudgetApproval' as any)
                                        }

                                    >
                                        <CheckCircleIcon width={20} height={20} color="#16a34a" />

                                        <Text style={[styles.statNum, { color: '#16a34a' }]}>
                                            {budgetApprovalStats.approved.count}
                                        </Text>

                                        <Text style={styles.statLabel}>Approved</Text>

                                        <Text style={[styles.statAmount, { color: '#16a34a' }]}>
                                            {budgetApprovalStats.approved.amount}
                                        </Text>
                                    </SafeTouchableOpacity>


                                    <SafeTouchableOpacity
                                        style={[styles.statCard, { backgroundColor: '#fff', borderColor: '#fecaca', borderWidth: 2 }]}
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(budget)/BudgetApproval' as any)
                                        }

                                    >
                                        <XCircleIcon width={20} height={20} color="#dc2626" />

                                        <Text style={[styles.statNum, { color: '#dc2626' }]}>
                                            {budgetApprovalStats.rejected.count}
                                        </Text>

                                        <Text style={styles.statLabel}>Rejected</Text>

                                        <Text style={[styles.statAmount, { color: '#dc2626' }]}>
                                            {budgetApprovalStats.rejected.amount}
                                        </Text>
                                    </SafeTouchableOpacity>

                                </View>
                                <View style={[styles.card, { width: '100%', right: 10, marginBottom: 10, top: 10, borderColor: 'blue', borderWidth: 1 }]}>
                                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <AlertCircleIcon width={10} height={10} color='grey' />
                                            <Text style={{ marginLeft: 10, fontWeight: '400', color: 'grey' }}>Total Budget Requests</Text>
                                        </View>
                                        <Text style={{ fontWeight: '500', color: 'blue' }}>7</Text>
                                    </View>

                                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
                                        <Text style={{ fontWeight: '400', color: 'grey' }}>Total Amount Requested</Text>
                                        <Text style={{ fontWeight: '500', color: 'blue' }}>₹2,90,000</Text>
                                    </View>
                                </View>
                            </View> */}

                            <View style={[styles.card, { backgroundColor: '#eff6ff' }]}>
                                <View style={styles.rowBetween}>
                                    <View style={styles.row}>
                                        <View style={[styles.iconCircle, { backgroundColor: '#2563eb' }]}>
                                            <Text style={{ color: '#fff', fontSize: 16 }}>₹</Text>
                                        </View>
                                        <View style={{ marginLeft: 10 }}>
                                            <Text style={styles.cardTitle2}>Budget Approvals</Text>
                                            <Text style={styles.cardSub}>Budget requests with quotations</Text>
                                        </View>
                                    </View>
                                    <SafeTouchableOpacity
                                        style={[styles.viewBtn, { backgroundColor: '#2563eb' }]}
                                        onPress={() => router.navigate({
                                            pathname: '/(site-expense)/(budget)/BudgetApproval',
                                            params: { status: 'all', userrole: budgetQueueRole }
                                        })}
                                    >
                                        <Text style={styles.viewBtnText}>View All</Text>
                                    </SafeTouchableOpacity>
                                </View>
                                <View style={[styles.statsRow, { marginTop: 12 }]}>

                                    {/* Pending */}
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                        onPress={() => router.navigate({
                                            pathname: '/(site-expense)/(budget)/BudgetApproval',
                                            params: { status: 'PENDING', userrole: budgetQueueRole }
                                        })}
                                    >
                                        <View style={[styles.miniIconWrap, { backgroundColor: '#fde68a' }]}>
                                            <ClockIcon width={16} height={16} color="#ea580c" />
                                        </View>

                                        <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>
                                            {budgetApprovalStats.pending.count}
                                        </Text>

                                        <Text style={[styles.miniStatLabel, { color: '#a16207' }]}>
                                            Pending
                                        </Text>

                                        <Text style={[styles.miniStatAmount, { color: '#854d0e' }]}>
                                            ₹ {Number(budgetApprovalStats.pending.amount).toLocaleString('en-IN')}
                                        </Text>
                                    </SafeTouchableOpacity>


                                    {/* Approved */}
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                        onPress={() => router.navigate({
                                            pathname: '/(site-expense)/(budget)/BudgetApproval',
                                            params: { status: 'APPROVED', userrole: budgetQueueRole }
                                        })}
                                    >
                                        <View style={[styles.miniIconWrap, { backgroundColor: '#bbf7d0' }]}>
                                            <CheckCircleIcon width={16} height={16} color="#16a34a" />
                                        </View>

                                        <Text style={[styles.miniStatNum, { color: '#166534' }]}>
                                            {budgetApprovalStats.approved.count}
                                        </Text>

                                        <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>
                                            Approved
                                        </Text>

                                        <Text style={[styles.miniStatAmount, { color: '#166534' }]}>
                                            ₹ {Number(budgetApprovalStats.approved.amount).toLocaleString('en-IN')}
                                        </Text>
                                    </SafeTouchableOpacity>


                                    {/* Rejected */}
                                    <SafeTouchableOpacity
                                        style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                        onPress={() => router.navigate({
                                            pathname: '/(site-expense)/(budget)/BudgetApproval',
                                            params: { status: 'REJECTED', userrole: budgetQueueRole }
                                        })}
                                    >
                                        <View style={[styles.miniIconWrap, { backgroundColor: '#fecaca' }]}>
                                            <XCircleIcon width={16} height={16} color="#dc2626" />
                                        </View>

                                        <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>
                                            {budgetApprovalStats.rejected.count}
                                        </Text>

                                        <Text style={[styles.miniStatLabel, { color: '#dc2626' }]}>
                                            Rejected
                                        </Text>

                                        <Text style={[styles.miniStatAmount, { color: '#991b1b' }]}>
                                            ₹ {Number(budgetApprovalStats.rejected.amount).toLocaleString('en-IN')}
                                        </Text>
                                    </SafeTouchableOpacity>

                                </View>
                                <View style={[styles.card, { width: '100%', right: 10, marginBottom: 10, top: 10, borderColor: 'blue', borderWidth: 1 }]}>
                                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <AlertCircleIcon width={10} height={10} color='grey' />
                                            <Text style={{ marginLeft: 10, fontWeight: '400', color: 'grey' }}>Total Budget Requests</Text>
                                        </View>
                                        <Text style={{ fontWeight: '500', color: 'blue' }}>{totalBudgetCount}</Text>
                                    </View>

                                    <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
                                        <Text style={{ fontWeight: '400', color: 'grey' }}>Total Amount Requested</Text>
                                        <Text style={{ fontWeight: '500', color: 'blue' }}>₹{Number(totalBudgetAmount || 0).toLocaleString('en-IN')}</Text>
                                    </View>
                                </View>
                            </View>

                            <SafeTouchableOpacity
                                onPress={() =>
                                    // router.navigate('/(site-expense)/(expenses)/AllExpenses' as any)
                                    router.navigate({
                                        pathname: '/(site-expense)/(drilldown)/HOAccountantDrillDown',
                                        params: { view: 'history' },
                                    } as any)
                                }
                                style={{ marginTop: 20 }}
                            >
                                <View style={styles.transferCard}>
                                    <View style={styles.transferHeader}>
                                        <View style={styles.transferIconBox}>
                                            {/* <Text style={{ fontSize: 22 }}>💰</Text> */}
                                            <DollarIcon width={20} height={20} color={newCurrentTab === 'expenseSubmission' ? '#2563eb' : '#FFF'} />
                                        </View>
                                        <View>
                                            <Text style={styles.transferTitle}>My Fund Transfers</Text>
                                            <Text style={styles.transferSub}>Funds received to Happay Card</Text>
                                        </View>
                                    </View>
                                    <View style={styles.statsRow}>

                                        <View style={styles.transferStat}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <CheckCircle2Icon width={15} height={20} color='#FFF' />
                                                <Text style={[styles.transferLabel, { marginLeft: 5, fontWeight: '700' }]}>Full Payments</Text>
                                            </View>
                                            <Text style={styles.transferNum}>{transferStats.fullamt}</Text>
                                            <Text style={styles.transferAmount}>₹ {Number(transferStats.famount || 0).toLocaleString('en-IN')}
                                            </Text>
                                        </View>

                                        <View style={[styles.transferStat, { backgroundColor: 'rgba(245,158,11,0.3)', borderWidth: 2, borderColor: 'rgba(252,211,77,0.5)' }]}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <AlertCircleIcon width={15} height={20} color='#FFF' />
                                                <Text style={[styles.transferLabel, { marginLeft: 5, fontWeight: '700' }]}>Partial Payments</Text>
                                            </View>
                                            <Text style={styles.transferNum}>
                                                {Number(transferStats.partialamt || 0)}
                                            </Text>

                                            <Text style={styles.transferAmount}>
                                                ₹ {Number(transferStats.pamount || 0).toLocaleString('en-IN')}
                                            </Text>

                                            <Text style={[styles.transferAmount, { opacity: 0.75 }]}>
                                                of ₹ {Number(transferStats.apamount || 0).toLocaleString('en-IN')}
                                            </Text>
                                        </View>

                                    </View>
                                    <View style={styles.totalRow}>
                                        <View>
                                            <Text style={styles.totalLabel}>Total Received This Month</Text>
                                            <Text style={styles.totalValue}>
                                                ₹ {Number(transferStats.thismonth || 0).toLocaleString('en-IN')}
                                            </Text>
                                        </View>
                                        <ChevronRightIcon width={20} height={20} color='#FFF' />
                                    </View>
                                </View>
                            </SafeTouchableOpacity>


                            {/* My Submitted Expenses Card */}
                            <View style={styles.card}>

                                {/* Header */}
                                <View style={{
                                    flexDirection: 'row',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    marginBottom: 10
                                }}>
                                    <Text style={styles.cardTitle}>My Submitted Expenses</Text>

                                    <SafeTouchableOpacity
                                        onPress={() =>
                                            router.navigate('/(site-expense)/(expenses)/AllExpenses' as any)
                                        }
                                        activeOpacity={0.7}
                                        style={styles.viewAllBtn}
                                    >
                                        <Text style={styles.viewAllText}>View All</Text>
                                        <MoveRightIcon width={16} height={16} color="#2563eb" />
                                    </SafeTouchableOpacity>
                                </View>

                                {/* Expense Items INSIDE card — show loader until first page is ready */}
                                {expensesInitialLoading && displayedExpenses.length === 0 ? (
                                    <View style={{ paddingVertical: 24, alignItems: 'center' }}>
                                        <ActivityIndicator size="small" color="#2563eb" />
                                        <Text style={{ marginTop: 8, fontSize: 13, color: '#6b7280' }}>
                                            Loading expenses…
                                        </Text>
                                    </View>
                                ) : (
                                    displayedExpenses.map((item) => (
                                        <View key={item.id}>
                                            {renderExpenseItem({ item })}
                                        </View>
                                    ))
                                )}

                            </View>
                        </View>
                    }

                    onEndReached={() => {
                        if (!showAllExpenses) return;

                        if (!onEndReachedCalledDuringMomentum && !loadingMore && hasMore) {
                            loadExpensesPage(page + 1);
                        }
                    }}

                    onMomentumScrollBegin={() => {
                        setOnEndReachedCalledDuringMomentum(false);
                    }}
                    onEndReachedThreshold={0.3}

                    initialNumToRender={6}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                    removeClippedSubviews={true}
                    updateCellsBatchingPeriod={50}

                    ListFooterComponent={
                        loadingMore ? (
                            <Text style={{ textAlign: 'center', padding: 10 }}>
                                Loading more...
                            </Text>
                        ) : (
                            <View style={{ height: 30 }} />
                        )
                    }
                />
                <View style={styles.bottomNav}>
                    <SafeTouchableOpacity
                        style={[styles.navItem, newCurrentTab === 'dashboard' && styles.navItemActive]}
                        onPress={() => {
                            setNewCurrentTab('dashboard');
                            router.navigate({
                                pathname: '/(site-expense)/(dashboard)/ExecutiveDashboard',
                            })
                        }}
                    >
                        <Text style={[styles.navIcon, newCurrentTab === 'dashboard' && styles.navIconActive]}>
                            <ChartIcon width={20} height={20} color={newCurrentTab === 'dashboard' ? '#2563eb' : '#6b7280'} />
                        </Text>
                        <Text style={[styles.navLabel, newCurrentTab === 'dashboard' && styles.navLabelActive]}>Dashboard</Text>
                    </SafeTouchableOpacity>

                    <SafeTouchableOpacity
                        style={[styles.navItem, newCurrentTab === 'happayWallet' && styles.navItemActive]}
                        onPress={() => {
                            // setNewCurrentTab('happayWallet');
                            router.navigate({
                                pathname: '/(site-expense)/(wallet)/HappayWallet',
                            })
                        }}
                    >
                        <Text style={[styles.navIcon, newCurrentTab === 'happayWallet' && styles.navIconActive]}><WalletIcon width={20} height={20} color={newCurrentTab === 'happayWallet' ? '#2563eb' : '#6b7280'} /></Text>
                        <Text style={[styles.navLabel, newCurrentTab === 'happayWallet' && styles.navLabelActive]}>Happay</Text>
                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                        style={[styles.navItem, newCurrentTab === 'expenseSubmission' && styles.navItemActive]}
                        onPress={() => {
                            // setNewCurrentTab('expenseSubmission');
                            router.navigate({
                                pathname: '/(site-expense)/(expenses)/ExpenseSubmission',
                            })
                        }}
                    >
                        <Text style={[styles.navIcon, newCurrentTab === 'expenseSubmission' && styles.navIconActive]}><DollarIcon width={20} height={20} color={newCurrentTab === 'expenseSubmission' ? '#2563eb' : '#6b7280'} /></Text>
                        <Text style={[styles.navLabel, newCurrentTab === 'expenseSubmission' && styles.navLabelActive]}>Expenses</Text>
                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                        style={[styles.navItem, newCurrentTab === 'budgetRequest' && styles.navItemActive]}
                        onPress={() => {
                            // setNewCurrentTab('budgetRequest');
                            router.navigate({
                                pathname: '/(site-expense)/(budget)/BudgetRequest',
                            })
                        }}
                    >
                        <Text style={[styles.navIcon, newCurrentTab === 'budgetRequest' && styles.navIconActive]}><FileTextIcon width={20} height={20} color={newCurrentTab === 'budgetRequest' ? '#2563eb' : '#6b7280'} /></Text>
                        <Text style={[styles.navLabel, newCurrentTab === 'budgetRequest' && styles.navLabelActive]}>Budget</Text>
                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                        style={[styles.navItem, newCurrentTab === 'reports' && styles.navItemActive]}
                        onPress={() => {
                            // setNewCurrentTab('reports');
                            router.navigate({
                                pathname: '/(site-expense)/(reports)/ReportsPage',
                            })
                        }}
                    >
                        <Text style={[styles.navIcon, newCurrentTab === 'reports' && styles.navIconActive]}><ChartIcon width={20} height={20} color={newCurrentTab === 'reports' ? '#2563eb' : '#6b7280'} /></Text>
                        <Text style={[styles.navLabel, newCurrentTab === 'reports' && styles.navLabelActive]}>Reports</Text>
                    </SafeTouchableOpacity>
                </View>
            </View>
            <AssignTaskDialog
                open={showAssignTask}
                onClose={() => setShowAssignTask(false)}
                moduleType="SITE EXPENSES"
            />
        </>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    card: {
        backgroundColor: '#fff', borderRadius: 16, padding: 16,
        marginHorizontal: 16,
        // marginBottom: 8,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2, overflow: 'visible'
    },
    cardTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 12 },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10, // if not supported, use marginHorizontal on cards
    },

    statCard: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 10,
    },

    iconWrap: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },
    statNum: { fontSize: 24, fontWeight: '700', marginBottom: 2 },
    statLabel: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
    statAmount: { fontSize: 11, fontWeight: '600' },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
    infoLabel: { fontSize: 12, color: '#6b7280' },
    infoValue: { fontSize: 12, fontWeight: '700', color: '#111827' },
    transferCard: {
        backgroundColor: '#059669', borderRadius: 16, padding: 16,
        marginHorizontal: 16, marginBottom: 8,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 6,
    },
    transferHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
    transferIconBox: { width: 44, height: 44, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    transferTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
    transferSub: { color: 'rgba(255,255,255,0.75)', fontSize: 11, marginTop: 2 },
    transferStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 12 },
    transferLabel: { color: '#fff', fontSize: 11, marginBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 4 },
    transferNum: { color: '#fff', fontSize: 24, fontWeight: '700' },
    transferAmount: { color: 'rgba(255,255,255,0.9)', fontSize: 11 },
    totalRow: {
        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 12, marginTop: 10,
    },
    totalLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 11, marginBottom: 4 },
    totalValue: { color: '#fff', fontSize: 20, fontWeight: '700' },
    viewAll: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    viewAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center', // 🔥 keeps both centered nicely
        gap: 4,                   // 🔥 consistent spacing
    },

    viewAllText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#2563eb',
        lineHeight: 16,           // 🔥 aligns text vertically with icon
    },
    expRow: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 14,
        marginHorizontal: 12,
        marginVertical: 6,


        // iOS Shadow
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 4,

        // Android Shadow
        elevation: 4,
    },
    expenseItem: {
        backgroundColor: '#f3f4f6',
        borderRadius: 12,
        padding: 14,
        marginBottom: 10
    },
    expType: { fontSize: 13, fontWeight: '500', color: '#111827' },
    expMeta: { fontSize: 12, color: '#000', fontWeight: "700", marginTop: 1 },
    expAmount: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expDate: { fontSize: 11, color: '#9ca3af' },
    stageBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    stageBadgeText: { fontSize: 11, fontWeight: '600' },
    statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
    statusBadgeText: { fontSize: 11, },
    transferInfoBox: {
        marginTop: 8, padding: 10, borderRadius: 10, borderWidth: 2,
    },
    transferInfoLabel: { fontSize: 12, fontWeight: '700' },
    transferInfoAmount: { fontSize: 13, fontWeight: '700' },
    partialReason: { fontSize: 11, color: '#92400e', marginTop: 4 },
    approverRemarksBox: {
        marginTop: 8, padding: 10, borderRadius: 8, backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe',
    },
    approverRemarksLabel: { fontSize: 12, fontWeight: '600', color: '#1e3a8a', marginBottom: 2 },
    approverRemarksText: { fontSize: 12, color: '#1d4ed8' },
    transferDate: { fontSize: 11, color: '#6b7280', marginTop: 4 },
    commentBox: { marginTop: 8, padding: 10, borderRadius: 10, borderWidth: 1 },
    commentLabel: { fontSize: 12, fontWeight: '700', marginBottom: 2 },
    commentText: { fontSize: 12 },
    statIcon: { width: 20, height: 20, justifyContent: 'center', alignItems: 'center' },

    header: {
        backgroundColor: '#2563eb',
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 5,
    },
    headerLeft: { flex: 1 },
    headerTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
    headerSubtitle: { color: '#bfdbfe', fontSize: 12, marginTop: 2 },
    modulesButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255,255,255,0.15)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    bottomNav: {
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-around',
        paddingVertical: 8,
        paddingBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 8,
    },
    navItem: { alignItems: 'center', paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10 },
    navItemActive: { backgroundColor: '#eff6ff' },
    navIcon: { fontSize: 20, marginBottom: 2 },
    navIconActive: { color: '#2563eb' },
    navLabel: { fontSize: 10, color: '#6b7280' },
    navLabelActive: { color: '#2563eb', fontWeight: '600' },
    badgeContainer: { position: 'relative' },
    badge: {
        position: 'absolute',
        top: -8,
        right: -10,
        backgroundColor: '#ef4444',
        borderRadius: 8,
        minWidth: 16,
        height: 16,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 3,
    },
    badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },

    row: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: { width: 40, height: 40, backgroundColor: '#9333ea', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    cardTitle2: { fontSize: 13, fontWeight: '700', color: '#111827' },
    cardSub: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    viewBtn: { backgroundColor: '#9333ea', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    viewBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
    miniStat: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 14,
    },

    miniIconWrap: {
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },

    miniStatNum: {
        fontSize: 18,
        fontWeight: '700',
    },

    miniStatLabel: {
        fontSize: 11,
        marginTop: 2,
    },

    miniStatAmount: {
        fontSize: 11,
        fontWeight: '600',
        marginTop: 4,
    },
    notificationBadge: {
        position: 'absolute',
        top: -2,
        right: -2,
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#ef4444',
        alignItems: 'center',
        justifyContent: 'center',
    },
    notificationBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#ffffff',
    },
    notificationButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    statValue: {
        // marginTop: 20,
        fontSize: 25,
        fontWeight: '700',
        backgroundColor: '#ffffff',
        color: '#111827',
        textAlign: 'center',
      },
    moduleCard: { borderRadius: 16, padding: 12, borderWidth: 2 },
    mdCard: { backgroundColor: '#f5f3ff', borderColor: '#c4b5fd' },
    moduleCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    moduleIcon: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    moduleInfo: { flex: 1 },
    moduleTitle: { fontSize: 15, fontWeight: '600', color: '#1f2937' },
    moduleSubtitle: { fontSize: 12, color: '#9ca3af', marginTop: 2 },
    alertBadge: { backgroundColor: '#6366f1', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
    alertBadgeText: { fontSize: 12, color: '#fff', fontWeight: '600' },
    moduleStatsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.06)' },
    moduleStat: { alignItems: 'center' },
    moduleStatValue: { fontSize: 18, fontWeight: '700' },
    moduleStatLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
});