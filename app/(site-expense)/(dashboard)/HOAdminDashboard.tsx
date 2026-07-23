import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, BackHandler, RefreshControl, Modal } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import ExpenseApprovalDetail from '../(expenses)/ExpenseApprovalDetail';
import { BarChart3Icon, BellIcon, ChartIcon, CheckBoxIcon, CheckCircleIcon, CheckSquareIcon, ClockIcon, HomeIcon, MoveRightIcon, ShieldCheckIcon, TrendingUpIcon, XCircleIcon } from '@/components/svg';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';

import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { refundAmount } from '@/utils/currency';
import { formatRelativeTime } from '@/utils/date';
import { useSyncListener } from '@/hooks/useSyncListener';
import { DashboardStats } from '@/types';
import { useRolePermissions } from '@/hooks/useRolePermissions';

interface approvalStats {
    approvecount: number;
    pendingcount: number;
    rejectedcount: number;
}

interface monthlyStats {
    pendingtransfer: number;
    appamt: number;
    transferamt: number;
}

interface BudgetApprovalCardCount {
    pendingcount: number;
    approvecount: number;
    rejectcount: number;
}

interface categoryBreakdown {
    category: string;
    count: number;
    amount: string;
}

interface pendingApprovals {
    id: string;
    category: string;
    project: string;
    submittedBy: string;
    date: string;
    amount: string;
    rolename: string;
}

interface recentFinalApprovals {
    id: string;
    amount: string;
    executive: string;
    time?: string;
    date?: string;
    role: string;
    fundTransferred: string;
    transferredAmount: string;
    transferType: string;
    status: string;
    partialReason: string;
}

interface Notification {
    id: string;
    isRead: string;
    readTime: string;
    isDelete: string;
    tableName: string;
    deleteTime: string;
    message: string;
    dueDate: string;
    title: string;
    allocationTo: string;
    projectId: string;
    billNo: string;
    billAmount: string;
    createdBy: string;
    createdOn: string;
    type: string;
    isCancelled: string;
    recordId: string;
    syncStatus: string;
    lastSynced: string;
}

export default function HOAdminDashboard() {
    const router = useRouter();
    const { user } = useUserContext();
    const { hasPermission } = useRolePermissions();
    const [approvalStats, setApprovalStats] = useState<approvalStats>({ approvecount: 0, pendingcount: 0, rejectedcount: 0 });
    const [monthlyStats, setMonthlyStats] = useState<monthlyStats>({ pendingtransfer: 0, appamt: 0, transferamt: 0 });
    const [budgetApprovalCardCount, setBudgetApprovalCardCount] = useState<BudgetApprovalCardCount>({ pendingcount: 0, approvecount: 0, rejectcount: 0 });
    const [categoryBreakdown, setCategoryBreakdown] = useState<categoryBreakdown[]>([]);
    const [pendingApprovals, setPendingApprovals] = useState<pendingApprovals[]>([]);
    const [recentFinalApprovals, setRecentFinalApprovals] = useState<recentFinalApprovals[]>([]);
    const [newCurrentTab, setNewCurrentTab] = useState<'dashboard' | 'approvals'>('dashboard');
    const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const syncCounter = useSyncListener();
    const loadDashboardData = useCallback(() => {
        if (!user?.mailid || !user?.rolename) {
            setBudgetApprovalCardCount({ pendingcount: 0, approvecount: 0, rejectcount: 0 });
            setMonthlyStats({ pendingtransfer: 0, appamt: 0, transferamt: 0 });
            setApprovalStats({ approvecount: 0, pendingcount: 0, rejectedcount: 0 });
            setCategoryBreakdown([]);
            setPendingApprovals([]);
            setRecentFinalApprovals([]);
            return;
        }
        const params = [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
        ];

        const expenseApprovalStatsParams = [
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
        const stat2Row = selectSiteExpenseByKey('select_ho_admin_dashboard_stat2', expenseApprovalStatsParams)[0] as
            | approvalStats
            | undefined;
        const toCount = (v: unknown) => {
            const n = Number(v ?? 0);
            return Number.isFinite(n) ? n : 0;
        };
        setApprovalStats({
            pendingcount: toCount(stat2Row?.pendingcount),
            approvecount: toCount(stat2Row?.approvecount),
            rejectedcount: toCount(stat2Row?.rejectedcount),
        });
        try {
            const stats1Rows = selectSiteExpenseByKey('select_ho_admin_dashboard_stats1', params) as monthlyStats[];
            const stats1 = stats1Rows?.[0];
            setMonthlyStats(stats1 ?? { pendingtransfer: 0, appamt: 0, transferamt: 0 });
            const categoryBreakdownRows = selectSiteExpenseByKey('select_ho_admin_dashboard_category_wise_approved', [
                user.rolename, // CASE 1
                user.rolename, // CASE 2
                user.rolename, // CASE 3
                user.mailid,   // pu.usercreid

                user.rolename, // ap.arolename
                user.rolename, // da.arolename

                user.rolename, // role IN
                user.rolename, // role NOT IN
                user.mailid,   // pu.usercreid

                user.rolename  // ap.arolename (PM ROLE check)
            ]) as categoryBreakdown[];
            setCategoryBreakdown(categoryBreakdownRows ?? []);

            const budgetParams = [
                user.rolename,
                user.rolename,
                user.rolename,
                user.mailid,
                'ADMINSTRATIVE ROLE',
                user.rolename,
                user.rolename,
                user.mailid,
                user.rolename,
            ];
            const budgetRows = selectSiteExpenseByKey('Select_BudgetList_Card_Count', budgetParams) as BudgetApprovalCardCount[];
            const b0 = budgetRows?.[0];
            setBudgetApprovalCardCount({
                pendingcount: toCount(b0?.pendingcount),
                approvecount: toCount(b0?.approvecount),
                rejectcount: toCount(b0?.rejectcount),
            });
        } catch (e) {
            console.warn('[HOAdminDashboard] summary load failed', e);
        }

        const params4 = [user.mailid, user.rolename, user.rolename, user.rolename, user.rolename, user.rolename, user.mailid];
        const params3 = [user.mailid, user.rolename, user.rolename, user.mailid];
        try {
            const pendingRows = selectSiteExpenseByKey('select_ho_admin_dashboard_pending_final_approval', params4) as pendingApprovals[];
            setPendingApprovals(pendingRows ?? []);
            // console.warn('pendingRows', pendingRows, user?.rolename, user?.mailid);

            const recentRows = selectSiteExpenseByKey('select_ho_admin_dashboard_recent_final_approvals', params3) as recentFinalApprovals[];
            setRecentFinalApprovals(recentRows ?? []);
        } catch (e) {
            console.warn('[HOAdminDashboard] lists load failed', e);
        }
    }, [user?.mailid, user?.rolename]);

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
        loadDashboardData();
    }, [loadDashboardData, syncCounter]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        try {
            loadDashboardData();
        } finally {
            setRefreshing(false);
        }
    }, [loadDashboardData, syncCounter]);

    function uniqueCategoriesDisplay(value: string | undefined | null): string {
        if (value == null || String(value).trim() === '') return '—';
        const parts = String(value)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        const seen = new Set<string>();
        const unique: string[] = [];
        for (const p of parts) {
            if (!seen.has(p)) {
                seen.add(p);
                unique.push(p);
            }
        }
        return unique.join(', ');
    }

        const notifications: Notification[] = selectByKey('select_mobile_notification', [user?.rolename, user?.rolename, user?.mailid,user?.mailid]) as Notification[];
    
    
        const unreadNotificationCount = useMemo(() =>
            notifications.filter(n => n.isRead === 'false').length,
            [notifications]
        );

    const dashboardStatsAdhoc: DashboardStats = selectByKey('select_dashboardstats', [
        user?.rolename, user?.rolename, user?.mailid, user?.mailid,
        'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects',
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
        user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};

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
                {/* )}     */}
                <ScrollView
                    style={styles.container}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
                >
                    <View style={styles.banner}>
                        <View style={styles.bannerSubRow}>
                            <ShieldCheckIcon width={15} height={15} color="#ffffff" />
                            <Text style={styles.bannerSub}>H.O. Admin Dashboard</Text>
                        </View>
                        <Text style={styles.bannerTitle}>Final Approval</Text>
                        <Text style={styles.bannerDesc}>Head Office final approval & fund authorization</Text>
                    </View>

                     {/* Adhoc Tasks - MD only */}
                     {hasPermission('EXPENSE', 'H-ADC TASK') && (
                     <View style={[styles.moduleCard, styles.mdCard, { marginHorizontal: 8, marginBottom: 8 }]}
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

                    <View style={styles.statsRow}>
                        <View style={[styles.miniStat, { backgroundColor: '#f0fdf4' }]}>
                            <View style={styles.miniStatIconRow}>
                                <TrendingUpIcon width={15} height={15} color="#16a34a" />
                            </View>
                            <Text style={styles.miniStatLabel}>Total Approved</Text>
                            <Text style={[styles.miniStatVal, { color: '#16a34a' }]}>₹{refundAmount(monthlyStats.appamt)}</Text>
                        </View>
                        <View style={[styles.miniStat, { backgroundColor: '#fff7ed' }]}>
                            <View style={styles.miniStatIconRow}>
                                <ClockIcon width={15} height={15} color="#ea580c" />
                            </View>
                            <Text style={styles.miniStatLabel}>Pending Transfer</Text>
                            <Text style={[styles.miniStatVal, { color: '#ea580c' }]}>₹{refundAmount(monthlyStats.pendingtransfer)}</Text>
                        </View>
                        <View style={[styles.miniStat, { backgroundColor: '#eff6ff' }]}>
                            <View style={styles.miniStatIconRow}>
                                <CheckCircleIcon width={15} height={15} color="#2563eb" />
                            </View>
                            <Text style={styles.miniStatLabel}>Transferred</Text>
                            <Text style={[styles.miniStatVal, { color: '#2563eb' }]}>₹{refundAmount(monthlyStats.transferamt)}</Text>
                        </View>
                    </View>

                    {/* Expense Approvals (header + 3 mini cards) */}
                    <View style={[styles.card, { backgroundColor: '#faf5ff' }]}>
                        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                            <View style={styles.row}>
                                <View style={[styles.iconCircle, { backgroundColor: '#9333ea' }]}>
                                    <CheckSquareIcon width={20} height={20} color="#ffffff" />
                                </View>
                                <View style={{ marginLeft: 10 }}>
                                    <Text style={styles.cardTitle2}>Expense Approvals</Text>
                                    <Text style={styles.cardSub}>Awaiting your review</Text>
                                </View>
                            </View>
                            <SafeTouchableOpacity
                                style={[styles.viewBtn, { backgroundColor: '#9333ea' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'all', userrole: 'ADMINSTRATIVE ROLE' },
                                    })
                                }
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>

                        <View style={[styles.approvalRow, { marginTop: 12 }]}>
                            <SafeTouchableOpacity
                                style={[styles.approvalCard, { backgroundColor: '#fef9c3' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'pending', userrole: 'ADMINSTRATIVE ROLE' },
                                    })
                                }
                            >
                                <Text style={[styles.approvalNum, { color: '#854d0e' }]}>{approvalStats.pendingcount}</Text>
                                <Text style={[styles.approvalLabel, { color: '#a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.approvalCard, { backgroundColor: '#dcfce7' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'approved', userrole: 'ADMINSTRATIVE ROLE' },
                                    } as any)
                                }
                            >
                                <Text style={[styles.approvalNum, { color: '#166534' }]}>{approvalStats.approvecount}</Text>
                                <Text style={[styles.approvalLabel, { color: '#15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.approvalCard, { backgroundColor: '#fee2e2' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'rejected', userrole: 'ADMINSTRATIVE ROLE' },
                                    } as any)
                                }
                            >
                                <Text style={[styles.approvalNum, { color: '#991b1b' }]}>{approvalStats.rejectedcount}</Text>
                                <Text style={[styles.approvalLabel, { color: '#dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>
                        </View>
                    </View>

                    {/* Budget Approvals (above Final Approval Stage) */}
                    <View style={[styles.card, { backgroundColor: '#eff6ff' }]}>
                        <View style={styles.rowBetween}>
                            <View style={styles.row}>
                                <View style={[styles.iconCircle, { backgroundColor: '#2563eb' }]}>
                                    <Text style={{ color: '#fff', fontSize: 21 }}>₹</Text>
                                </View>
                                <View style={{ marginLeft: 10 }}>
                                    <Text style={styles.cardTitle2}>Budget Approvals</Text>
                                    <Text style={styles.cardSub}>Budget requests with quotations</Text>
                                </View>
                            </View>
                            <SafeTouchableOpacity
                                onPress={() => router.navigate(
                                    {
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'all',
                                            userrole: 'ADMINSTRATIVE ROLE'
                                        }
                                    } as any)
                                }
                                style={[styles.viewBtn, { backgroundColor: '#2563eb' }]}
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        <View style={styles.budgetStatsRow}>
                            <SafeTouchableOpacity
                                style={[styles.budgetMiniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() => router.navigate(
                                    {
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'PENDING',
                                            userrole: 'ADMINSTRATIVE ROLE'
                                        }
                                    } as any)
                                }
                            >
                                <Text style={[styles.budgetMiniStatNum, { color: '#854d0e' }]}>{budgetApprovalCardCount.pendingcount}</Text>
                                <Text style={[styles.budgetMiniStatLabel, { color: '#a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.budgetMiniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() => router.navigate(
                                    {
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'APPROVED',
                                            userrole: 'ADMINSTRATIVE ROLE'
                                        }
                                    } as any)
                                }
                            >
                                <Text style={[styles.budgetMiniStatNum, { color: '#166534' }]}>{budgetApprovalCardCount.approvecount}</Text>
                                <Text style={[styles.budgetMiniStatLabel, { color: '#15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.budgetMiniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate(
                                    {
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'REJECTED',
                                            userrole: 'ADMINSTRATIVE ROLE'
                                        }
                                    } as any)
                                }
                            >
                                <Text style={[styles.budgetMiniStatNum, { color: '#991b1b' }]}>{budgetApprovalCardCount.rejectcount}</Text>
                                <Text style={[styles.budgetMiniStatLabel, { color: '#dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>
                        </View>
                    </View>

                    <View style={[styles.card, { backgroundColor: '#f5f3ff', borderWidth: 2, borderColor: '#ddd6fe' }]}>
                        <Text style={styles.cardTitle}>Final Approval Stage</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.flowRow}>
                                {['Exec ✓', '›', 'PM ✓', '›', 'AGM ✓', '›', 'Tech GM ✓', '›', 'Proj GM ✓', '›', 'ERP Aud ✓', '›', 'HO Admin (You)'].map((item, i) =>
                                    item === '›' ? <Text key={i} style={styles.arrow}>›</Text> : (
                                        <View key={i} style={[styles.chip, item.includes('You') && { backgroundColor: '#7c3aed' }, item.includes('✓') && { backgroundColor: '#dcfce7' }]}>
                                            <Text style={[styles.chipText, item.includes('You') && { color: '#fff' }, item.includes('✓') && { color: '#166534' }]}>{item}</Text>
                                        </View>
                                    )
                                )}
                            </View>
                        </ScrollView>
                        <View style={styles.infoBanner}>
                            <Text style={styles.infoBannerText}>After your approval, expenses are sent to <Text style={{ fontWeight: '700' }}>HO Accountant</Text> for fund transfer.</Text>
                        </View>
                    </View>
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Category-wise Approved (This Month)</Text>
                        {categoryBreakdown.map((item) => (
                            <View key={item.category} style={styles.catRow}>
                                <View>
                                    <Text style={styles.catName}>{item.category}</Text>
                                    <Text style={styles.catCount}>{item.count} expenses</Text>
                                </View>
                                <Text style={styles.catAmt}>₹{refundAmount(item.amount)}</Text>
                            </View>
                        ))}
                    </View>
                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <View style={styles.cardTitleRow}>
                                <CheckSquareIcon width={15} height={15} color="#ea580c" />
                                <Text style={[styles.cardTitle, styles.cardTitleInline]} numberOfLines={1}>Pending Final Approval</Text>
                            </View>
                            <SafeTouchableOpacity
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: {
                                            status: 'all',
                                            userrole: 'ADMINSTRATIVE ROLE'
                                        },
                                    } as any)
                                }
                            >
                                <Text style={styles.viewAll}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        <View style={styles.listCardContent}>
                            {pendingApprovals.length === 0 ? (
                                <View style={styles.emptyStateWrap}>
                                    <ClockIcon width={40} height={40} color="#9ca3af" />
                                    <Text style={styles.emptyStateTitle}>No data found</Text>
                                    <Text style={styles.emptyStateSubtitle}>Pending final approval requests will appear here.</Text>
                                </View>
                            ) : (
                                <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={true} nestedScrollEnabled keyboardShouldPersistTaps="handled" persistentScrollbar={true}>
                                    {pendingApprovals.map((exp) => {
                                        const workflowRows = selectSiteExpenseByKey('select_workflow_indicator', [exp.id]) as any[] | undefined;
                                        const workflow = Array.isArray(workflowRows) ? workflowRows : [];
                                        const normalize = (v: unknown) => String(v ?? '').trim().toUpperCase();

                                        // Exclude current approver and accountant from "previous steps" status.
                                        const currentRole = normalize(exp.rolename);

                                        // Find current role index based on sequence (already ordered by appsequence)
                                        // Find any role where previous roles are not fully approved
                                        let previousPending = false;
                                        let anyRejected = false;

                                        for (let i = 0; i < workflow.length; i++) {
                                            const current = workflow[i];
                                            const status = normalize(current.status);

                                            // Check all previous steps
                                            const prevSteps = workflow.slice(0, i);

                                            const prevNotApproved = prevSteps.some((w) => {
                                                const s = normalize(w.status);
                                                return s !== 'APPROVED' && s !== 'YES';
                                            });

                                            const prevRejected = prevSteps.some((w) => {
                                                const s = normalize(w.status);
                                                return s === 'REJECTED';
                                            });

                                            // 🚨 If current step is processed while previous not complete → flag
                                            if ((status === 'APPROVED' || status === 'YES') && prevNotApproved) {
                                                previousPending = true;
                                            }

                                            if (prevRejected) {
                                                anyRejected = true;
                                            }
                                        };
                                        // Check rejection
                                        // const anyRejected = previousSteps.some((w) => {
                                        //     const status = normalize(w.status);
                                        //     return status === 'REJECTED';
                                        // });

                                        // // Check pending
                                        // const previousPending = previousSteps.some((w) => {
                                        //     const status = normalize(w.status);
                                        //     return status !== 'APPROVED' && status !== 'YES';
                                        // });
                                        return (
                                            <SafeTouchableOpacity
                                                key={exp.id}
                                                style={styles.pendingRow}
                                                // onPress={() => setSelectedExpenseId(exp.id)}
                                                onPress={() => {
                                                    router.push({
                                                        pathname: '/(site-expense)/(expenses)/ExpenseApprovalDetail',
                                                        params: {
                                                            expenseId: exp.id,
                                                        }
                                                    } as any);
                                                }}
                                            >
                                                <LinearGradient
                                                    colors={['#fff7ed', '#fefce8']}
                                                    start={{ x: 0, y: 0 }}
                                                    end={{ x: 1, y: 0 }}
                                                    style={styles.pendingRowGradient}
                                                >
                                                    <View style={styles.rowBetween}>
                                                        <Text style={styles.expCat}>{uniqueCategoriesDisplay(exp.category)}</Text>
                                                        <Text style={styles.expAmt}>₹{refundAmount(exp.amount)}</Text>
                                                    </View>
                                                    <Text style={styles.meta}>{exp.rolename}</Text>

                                                    {anyRejected ? (
                                                        <View style={[styles.allApprovedChip, { backgroundColor: '#fee2e2' }]}>
                                                            <Text style={[styles.allApprovedChipText, { color: '#dc2626' }]}>
                                                                ✗ Rejection in Previous Step
                                                            </Text>
                                                        </View>
                                                    ) : previousPending ? (
                                                        <View style={[styles.allApprovedChip, { backgroundColor: '#fff7ed', borderColor: '#fdba74', borderWidth: 1 }]}>
                                                            <Text style={[styles.allApprovedChipText, { color: '#ea580c' }]}>
                                                                Previous Approvals Pending
                                                            </Text>
                                                        </View>
                                                    ) : (
                                                        <View style={styles.allApprovedChip}>
                                                            <Text style={styles.allApprovedChipText}>
                                                                ✓ All Previous Approvals Complete
                                                            </Text>
                                                        </View>
                                                    )}

                                                    <View style={styles.rowBetween}>
                                                        <View style={{ flex: 1, minWidth: 0 }}>
                                                            <Text
                                                                style={styles.meta}
                                                                numberOfLines={2}
                                                                ellipsizeMode="tail"
                                                            >
                                                                {exp.project}
                                                            </Text>
                                                            <Text
                                                                style={styles.meta}
                                                                numberOfLines={2}
                                                                ellipsizeMode="tail"
                                                            >
                                                                {exp.submittedBy}
                                                            </Text>
                                                        </View>
                                                        <Text style={[styles.meta, { marginLeft: 8, flexShrink: 0 }]}>{exp.date}</Text>
                                                    </View>
                                                </LinearGradient>
                                            </SafeTouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            )}
                        </View>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Recent Final Approvals</Text>
                        <View style={styles.listCardContent}>
                            {recentFinalApprovals.length === 0 ? (
                                <View style={styles.emptyStateWrap}>
                                    <CheckCircleIcon width={40} height={40} color="#9ca3af" />
                                    <Text style={styles.emptyStateTitle}>No data found</Text>
                                    <Text style={styles.emptyStateSubtitle}>Recent final approvals will appear here.</Text>
                                </View>
                            ) : (
                                <ScrollView style={styles.listScroll} showsVerticalScrollIndicator={true} nestedScrollEnabled keyboardShouldPersistTaps="handled" persistentScrollbar={true}>
                                    {recentFinalApprovals.map((a) => (
                                        <View key={a.id} style={styles.recentRow}>
                                            <View style={styles.rowBetween}>
                                                <Text style={styles.expCat}>{a.id}</Text>
                                                <Text style={styles.catAmt}>₹{refundAmount(a.amount)}</Text>
                                            </View>
                                            <View style={styles.rowBetween}>
                                                <Text style={styles.meta}>Executive: {a.executive}</Text>
                                                <Text style={styles.meta}>{formatRelativeTime(a.date)}</Text>
                                            </View>
                                            <View style={styles.statusSeparator} />
                                            <View style={styles.statusRow}>
                                                <MoveRightIcon width={12} height={12} color="#2563eb" />
                                                <Text style={styles.statusTxt}>{a.status}</Text>
                                            </View>
                                            {a.fundTransferred === 'true' && (
                                                <>
                                                    <View style={styles.statusSeparator} />
                                                    <View style={styles.transferRow}>
                                                        <MoveRightIcon width={12} height={12} color="#2563eb" />
                                                        <Text style={[styles.transferTxt, styles.transferTxtWrap]} numberOfLines={5} ellipsizeMode="tail">
                                                            Fund Transferred: {a.transferType === 'full' ? 'Full' : 'Partial'} - ₹{refundAmount(a.transferredAmount)} {a.partialReason && (`(Budget constraints - ₹${refundAmount(a.partialReason)} pending)`)}
                                                        </Text>
                                                    </View>
                                                </>
                                            )}
                                        </View>
                                    ))}
                                </ScrollView>
                            )}
                        </View>
                    </View>
                </ScrollView>
                <View style={styles.bottomNav}>
                    <SafeTouchableOpacity
                        style={[styles.navItem, newCurrentTab === 'dashboard' && styles.navItemActive]}
                        onPress={() => setNewCurrentTab('dashboard')}
                    >
                        <Text style={[styles.navIcon, newCurrentTab === 'dashboard' && styles.navIconActive]}>
                            <ChartIcon width={20} height={20} color={newCurrentTab === 'dashboard' ? '#2563eb' : '#6b7280'} />
                        </Text>
                        <Text style={[styles.navLabel, newCurrentTab === 'dashboard' && styles.navLabelActive]}>Dashboard</Text>



                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                        style={styles.navItem}
                        onPress={() =>
                            router.navigate({
                                pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                params: { status: 'pending' },
                            } as any)
                        }
                    >
                        <View style={styles.badgeContainer}>
                            <Text style={styles.navIcon}>
                                <CheckSquareIcon width={20} height={20} color={newCurrentTab === 'approvals' ? '#2563eb' : '#6b7280'} />
                            </Text>
                            <View style={styles.badge}><Text style={styles.badgeText}>3</Text></View>
                        </View>
                        <Text style={styles.navLabel}>Approvals</Text>
                    </SafeTouchableOpacity>
                </View>
                {/* {selectedExpenseId && (
                    <Modal
                        visible={!!selectedExpenseId}
                        animationType="slide"
                        onRequestClose={() => setSelectedExpenseId(null)}
                    >
                        <ExpenseApprovalDetail
                            expenseId={selectedExpenseId}
                            userRole={user?.rolename || ''}
                            userName={user?.firstname || ''}
                            onClose={() => setSelectedExpenseId(null)}
                        />
                    </Modal>
                )} */}
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    banner: { margin: 8, padding: 12, borderRadius: 16, backgroundColor: '#7c3aed' },
    bannerSubRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 6 },
    bannerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
    bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
    bannerDesc: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
    statsRow: { flexDirection: 'row', marginHorizontal: 8, gap: 6, marginBottom: 8 },
    miniStat: {
        flex: 1,
        borderRadius: 12,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        alignItems: 'flex-start',
    },
    miniStatIconRow: { marginBottom: 4 },
    miniStatLabel: { fontSize: 10, color: '#6b7280', marginBottom: 2 },
    miniStatVal: { fontSize: 16, fontWeight: '700' },
    approvalRow: { flexDirection: 'row', gap: 8 },
    approvalCard: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10 },
    approvalNum: { fontSize: 20, fontWeight: '500' },
    approvalLabel: { fontSize: 12, marginTop: 1 },
    card: { backgroundColor: '#fff', borderRadius: 12, padding: 10, marginHorizontal: 8, marginBottom: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 0.5 },
    cardTitle: { fontSize: 14, fontWeight: '500', color: '#111827', marginBottom: 8 },
    cardTitleInline: { marginBottom: 0, flexShrink: 1 },
    cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    viewAll: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    row: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    cardTitle2: { fontSize: 14.5, fontWeight: '700', color: '#111827' },
    cardSub: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    viewBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    viewBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
    budgetStatsRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
    budgetMiniStat: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10 },
    budgetMiniStatNum: { fontSize: 20, fontWeight: '500' },
    budgetMiniStatLabel: { fontSize: 12, marginTop: 1 },
    flowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    chip: { backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, marginHorizontal: 2 },
    chipText: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
    arrow: { fontSize: 16, color: '#9ca3af', marginHorizontal: 2 },
    infoBanner: { backgroundColor: '#eff6ff', borderRadius: 10, padding: 10, marginTop: 8, borderWidth: 1, borderColor: '#bfdbfe' },
    infoBannerText: { fontSize: 12, color: '#1e3a8a' },
    catRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginBottom: 6 },
    catName: { fontSize: 13, fontWeight: '700', color: '#111827' },
    catCount: { fontSize: 11, color: '#9ca3af' },
    catAmt: { fontSize: 13, color: '#16a34a', fontWeight: '700' },
    pendingRow: { borderRadius: 10, padding: 0, marginTop: 8, borderWidth: 1, borderColor: '#ffd7a8', overflow: 'hidden' },
    pendingRowGradient: { padding: 10, borderRadius: 10 },
    expCat: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expAmt: { fontSize: 13, fontWeight: '700', color: '#111827' },
    meta: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
    allApprovedChip: { backgroundColor: '#dcfce7', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start', marginVertical: 6 },
    allApprovedChipText: { fontSize: 11, color: '#166534', fontWeight: '700' },
    recentRow: { backgroundColor: '#f0fdf4', borderRadius: 10, padding: 10, marginTop: 6, borderWidth: 1, borderColor: '#bbf7d0' },
    statusSeparator: { height: 1, backgroundColor: '#bbf7d0', marginVertical: 6 },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    statusTxt: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    transferTxt: { fontSize: 12, color: '#2563eb', fontWeight: '600', marginTop: 2 },
    transferTxtWrap: { flex: 1, minWidth: 0 },
    transferRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
    listCardContent: {
        minHeight: 120,
        maxHeight: 280,
    },
    listScroll: {
        maxHeight: 260,
    },
    emptyStateWrap: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
        paddingHorizontal: 16,
    },
    emptyStateTitle: {
        marginTop: 8,
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
    },
    emptyStateSubtitle: {
        marginTop: 4,
        fontSize: 12,
        color: '#9ca3af',
        textAlign: 'center',
    },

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
