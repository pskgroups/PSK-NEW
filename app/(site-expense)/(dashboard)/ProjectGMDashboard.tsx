import { AlertCircleIcon, BarChart3Icon, BellIcon, Building2Icon, ChartIcon, CheckCircleIcon, CheckSquareIcon, ClockIcon, HomeIcon, XCircleIcon } from '@/components/svg';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';

import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, BackHandler, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import ExpenseApprovalDetail from '../(expenses)/ExpenseApprovalDetail';
import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import IndianRupeeIcon from '../../../components/svg/IndianRupeeIcon';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatDate } from '@/utils/date';
import { DashboardStats } from '@/types';
import { useRolePermissions } from '@/hooks/useRolePermissions';



interface ProjectGMDashboardProps {
    currentTab: string;
}


interface PGMDashStatus {
    approved: string;
    pending: string;
    rejected: string;
    approvedamount: string;
}

interface PGMPwiseStats {
    projid: string;
    approved: string;
    pending: string;
    total: string;
}

interface PendingApproval {
    id: string;
    category: string;
    project: string;
    submittedBy: string;
    date: string;
    amount: string;
    itemremarks: string;
}


interface recentActivity {
    DOCID: string;
    DPBASICID: string;
    PROJID: string;
    hours_diff: string;
}

interface BudgetApprovalCardCount {
    pendingcount: number;
    approvecount: number;
    rejectcount: number;
}

interface ExpenseApprovalStats {
    pending: number;
    approved: number;
    rejected: number;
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

export default function ProjectGMDashboard() {
    const router = useRouter();
    const { hasPermission } = useRolePermissions();

    const { user } = useUserContext();
    const [budgetApprovalCardCount, setBudgetApprovalCardCount] = useState<BudgetApprovalCardCount>({ pendingcount: 0, approvecount: 0, rejectcount: 0 });
    const [newCurrentTab, setNewCurrentTab] = useState<'dashboard' | 'approvals'>('dashboard');
    const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
    const [expenseApprovalStats, setExpenseApprovalStats] = useState<ExpenseApprovalStats>({
        pending: 0, approved: 0, rejected: 0,
    });

    const formatHoursDiff = (timestamp: string) => {
        if (!timestamp) return 'Pending';

        let start: Date;
        try {
            const parts = timestamp.split(/[- /:]/);
            if (parts.length >= 3) {
                const isFormatDMY = parts[0].length <= 2;
                const year = isFormatDMY ? parseInt(parts[2], 10) : parseInt(parts[0], 10);
                const month = isFormatDMY ? parseInt(parts[1], 10) : parseInt(parts[1], 10);
                const day = isFormatDMY ? parseInt(parts[0], 10) : parseInt(parts[2], 10);
                const hh = parts[3] ? parseInt(parts[3], 10) : 0;
                const mm = parts[4] ? parseInt(parts[4], 10) : 0;
                const ss = parts[5] ? parseInt(parts[5], 10) : 0;
                start = new Date(year, month - 1, day, hh, mm, ss);
            } else {
                start = new Date(timestamp);
            }
        } catch (e) {
            start = new Date(timestamp);
        }

        if (isNaN(start.getTime())) return timestamp;

        const now = new Date();
        const diffInMs = now.getTime() - start.getTime();
        const diffInHours = diffInMs / (1000 * 60 * 60);

        if (diffInHours < 24) {
            const h = Math.floor(diffInHours);
            if (h < 0) return 'Just now';
            return h === 0 ? 'Just now' : `${h} hour${h > 1 ? 's' : ''} ago`;
        } else {
            const days = Math.floor(diffInHours / 24);
            return `${days} day${days > 1 ? 's' : ''} ago`;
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
    const dashboardCount = useMemo(() => {
        return selectSiteExpenseByKey('select_pgm_dashboard', [
            user?.mailid, user?.rolename, user?.rolename, user?.mailid,
            user?.mailid, user?.rolename, user?.rolename, user?.mailid,
            user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        ]) as PGMDashStatus[];
    }, [user?.mailid, user?.rolename]);

    useEffect(() => {
        if (!user?.mailid || !user?.rolename) return;

        const budgetParams = [
            user.rolename,
            user.rolename,
            user.rolename,
            user.mailid,
            'P & M ROLE',
            user.rolename,
            user.rolename,
            user.mailid,
            user.rolename,
        ];
        const budgetRows = selectSiteExpenseByKey(
            'Select_BudgetList_Card_Count',
            budgetParams
        ) as BudgetApprovalCardCount[];

        setBudgetApprovalCardCount({
            pendingcount: budgetRows?.[0]?.pendingcount ?? 0,
            approvecount: budgetRows?.[0]?.approvecount ?? 0,
            rejectcount: budgetRows?.[0]?.rejectcount ?? 0,
        });

        const expenseApprovalStatsParams = [
            user?.mailid,
            user?.rolename,
            user?.rolename,
            user?.mailid,
            user?.rolename,
        ];

        setExpenseApprovalStats(
            selectSiteExpenseByKey('select_pgm_role_expense_counts', expenseApprovalStatsParams)[0]
            ?? { pending: 0, approved: 0, rejected: 0 }
        );

    }, [user?.mailid, user?.rolename]);
    const projectWiseStats = useMemo(() => {
        return selectSiteExpenseByKey('select_pgm_projectwise_summary', [
            user?.rolename, user?.rolename, user?.rolename,
            user?.rolename, user?.rolename, user?.rolename,
            user?.mailid, user?.rolename,
            user?.rolename, user?.rolename, user?.mailid,
            user?.rolename,
        ]) as PGMPwiseStats[];
    }, [user?.mailid, user?.rolename]);


    const pendingApprovals = useMemo(() => {
        return selectSiteExpenseByKey('select_pgm_pending_approval', [
            user?.mailid,   // ? not in (...)
            user?.mailid      // pu.usercreid again
        ]) as PendingApproval[];
    }, [user?.mailid, user?.rolename]);


    const totalPrjct = useMemo(() => {
        const res = selectSiteExpenseByKey('select_pgm_totl_prjct', [user?.mailid]);
        return res[0]?.totalproject || 0;
    }, [user?.mailid]);


    const recentActivityFormatted = useMemo(() => {
        const raw = selectSiteExpenseByKey('select_pgm_pending_recent_activity',
            [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as recentActivity[];
        return (raw ?? []).map(a => ({
            ...a,
            formatted_time: formatHoursDiff(a.hours_diff)
        }));
    }, [user?.mailid, user?.rolename]);

    console.log('recentActivity:', recentActivityFormatted, 'rolename ', user?.rolename);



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
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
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
                <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                    <View style={styles.banner}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Building2Icon width={20} height={20} color="#fff" />
                            <Text style={styles.bannerSub}>Plant & Machinery Manager</Text>
                        </View>
                        <Text style={styles.bannerTitle}>Machinery Expenses</Text>
                        <Text style={styles.bannerDesc}>Machinery expense approval authority</Text>
                    </View>

                    {/* Adhoc Tasks - MD only */}
                    {hasPermission('EXPENSE', 'H-ADC TASK') && (
                        <View style={[styles.moduleCard, styles.mdCard, { marginHorizontal: 8 }]}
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

                    <View style={[styles.statsRow, { marginHorizontal: 8, marginBottom: 10, alignItems: 'stretch' }]}>
                        <View style={[styles.miniStat, { backgroundColor: '#fef9c3', justifyContent: 'center' }]}>
                            <Text style={[styles.miniStatLabel, { textAlign: 'center', minHeight: 26 }]} numberOfLines={2}>Pending</Text>
                            <Text style={[styles.miniStatValue, { color: '#ea580c' }]}>{dashboardCount[0].pending}</Text>
                        </View>
                        <View style={[styles.miniStat, { backgroundColor: '#dcfce7', justifyContent: 'center' }]}>
                            <Text style={[styles.miniStatLabel, { textAlign: 'center', minHeight: 26 }]} numberOfLines={2}>Total Approved</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                                <IndianRupeeIcon width={16} height={16} color="#16a34a" />
                                <Text style={[styles.miniStatValue, { color: '#16a34a' }]}>
                                    {dashboardCount[0].approvedamount}
                                </Text>
                            </View>
                        </View>
                        <View style={[styles.miniStat, { backgroundColor: '#fee2e2', justifyContent: 'center' }]}>
                            <Text style={[styles.miniStatLabel, { textAlign: 'center', minHeight: 26 }]} numberOfLines={2}>Projects</Text>
                            <Text style={[styles.miniStatValue, { color: '#2563eb' }]}>{totalPrjct}</Text>
                        </View>
                    </View>


                    <View style={[styles.card, { backgroundColor: '#faf5ff' }]}>

                        {/* Header */}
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
                                    params: { status: 'pending', userrole: user?.rolename },

                                })}
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>

                        {/* Stats */}
                        <View style={[styles.statsRow, { marginTop: 12 }]}>

                            {/* Pending */}

                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'pending', userrole: user?.rolename },
                                    })
                                }
                            >
                                <ClockIcon width={20} height={20} color="#ea580c" />
                                <Text style={[styles.miniStatNum, { color: '#ea580c' }]}>
                                    {expenseApprovalStats.pending}
                                </Text>
                                <Text style={[styles.miniStatLabel, { color: '#c2410c' }]}>
                                    Pending
                                </Text>
                            </SafeTouchableOpacity>

                            {/* Approved Amount */}
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'approved', userrole: user?.rolename },
                                    })
                                }
                            >
                                <CheckCircleIcon width={20} height={20} color="#16a34a" />
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    {/* <IndianRupeeIcon width={14} height={14} color="#16a34a" /> */}
                                    <Text style={[styles.miniStatNum, { color: '#16a34a', marginLeft: 4 }]}>
                                        {expenseApprovalStats.approved}
                                    </Text>
                                </View>
                                <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>
                                    Approved
                                </Text>
                            </SafeTouchableOpacity>

                            {/* Projects */}
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'rejected', userrole: user?.rolename }
                                })}
                            >
                                <XCircleIcon width={20} height={20} color="#dc2626" />
                                <Text style={[styles.approvalNum, { color: '#dc2626' }]}>{expenseApprovalStats.rejected}</Text>
                                <Text style={styles.approvalLabel}>Rejected</Text>

                            </SafeTouchableOpacity>

                        </View>
                    </View>

                    <View style={[styles.card, { backgroundColor: '#eff6ff' }]}>

                        {/* Header */}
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
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: { status: 'all', userrole: 'P & M ROLE' },
                                    })
                                }
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>

                        {/* Approval Style Cards */}
                        <View style={[styles.approvalRow, { marginTop: 12 }]}>

                            {/* Pending */}
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'PENDING', userrole: 'P & M ROLE' }
                                })}
                            >
                                <ClockIcon width={20} height={20} color="#ea580c" />
                                <Text style={[styles.approvalNum, { color: '#ea580c' }]}>
                                    {budgetApprovalCardCount.pendingcount}
                                </Text>
                                <Text style={styles.approvalLabel}>Pending</Text>
                            </SafeTouchableOpacity>

                            {/* Approved */}
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'APPROVED', userrole: 'P & M ROLE' }
                                })}
                            >
                                <CheckCircleIcon width={20} height={20} color="#16a34a" />
                                <Text style={[styles.approvalNum, { color: '#16a34a' }]}>
                                    {budgetApprovalCardCount.approvecount}
                                </Text>
                                <Text style={styles.approvalLabel}>Approved</Text>
                            </SafeTouchableOpacity>

                            {/* Rejected */}
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'REJECTED', userrole: 'P & M ROLE' }
                                })}
                            >
                                <XCircleIcon width={20} height={20} color="#dc2626" />
                                <Text style={[styles.approvalNum, { color: '#dc2626' }]}>
                                    {budgetApprovalCardCount.rejectcount}
                                </Text>
                                <Text style={styles.approvalLabel}>Rejected</Text>
                            </SafeTouchableOpacity>

                        </View>
                    </View>

                    <View style={[styles.card, { backgroundColor: '#f0fdfa', borderWidth: 2, borderColor: '#99f6e4' }]}>
                        <Text style={styles.cardTitle}>Your Position in Approval Flow</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.flowRow}>
                                {['Exec ✓', '›', 'PM ✓', '›', 'AGM ✓', '›', 'P&M Mgr (You)', '›', 'HO Admin', '›', 'HO Acct'].map((item, i) =>
                                    item === '›' ? <Text key={i} style={styles.arrow}>›</Text> : (
                                        <View key={i} style={[styles.flowChip, item.includes('You') && { backgroundColor: '#0d9488' }, item.includes('✓') && { backgroundColor: '#dcfce7' }]}>
                                            <Text style={[styles.chipText, item.includes('You') && { color: '#fff' }, item.includes('✓') && { color: '#166534' }]}>{item}</Text>
                                        </View>
                                    )
                                )}
                            </View>
                        </ScrollView>
                        <Text style={styles.flowSub}>Machinery Expense Approval - Team 2</Text>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Project-wise Summary</Text>
                        {projectWiseStats.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#f0fdf4' }]}>
                                    <Building2Icon width={20} height={20} color="#16a34a" />
                                </View>
                                <Text style={styles.emptyTitle}>No projects found</Text>
                                <Text style={styles.emptySubtitle}>There are currently no projects assigned to you.</Text>
                            </View>
                        ) : (
                            <ScrollView style={styles.recentActivityScroll} nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
                                {projectWiseStats.map((p, idx) => (
                                    <View key={`${p.projid}-${idx}`} style={styles.projectRow}>
                                        <View style={styles.rowBetween}>
                                            <Text style={styles.projectName} numberOfLines={2}>{p.projid}</Text>


                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <IndianRupeeIcon width={15} height={15} color="#16a34a" />
                                                <Text style={[styles.projectAmt, { color: '#16a34a' }]}>
                                                    {p.total}</Text>
                                            </View>


                                            {/* <Text style={styles.projectAmt}>{p.total}</Text> */}
                                        </View>
                                        <View style={styles.rowNear}>

                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <ClockIcon width={12} height={12} color="#ea580c" />
                                                <Text style={styles.metastatus}>
                                                    {p.pending} pending</Text>
                                            </View>
                                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                <CheckCircleIcon width={12} height={12} color="#16a34a" />
                                                <Text style={styles.metastatus}>
                                                    {p.approved} approved</Text>
                                            </View>




                                            {/* <Text style={styles.metastatus}>
                                        <ClockIcon width={12} height={12} color="#ea580c" /> {p.pending} pending</Text> */}
                                            {/* <Text style={styles.metastatus}>
                                        <CheckCircleIcon width={12} height={12} color="#16a34a" /> {p.approved} approved</Text> */}
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        )}
                    </View>

                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <Text style={styles.cardTitle}><CheckSquareIcon width={15} height={15} color="#ea580c" /> Pending Your Approval</Text>
                            <SafeTouchableOpacity
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'pending' },
                                    } as any)
                                }
                            >
                                <Text style={styles.viewAll}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        {pendingApprovals.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#fee2e2' }]}>
                                    <AlertCircleIcon width={20} height={20} color="#b91c1c" />
                                </View>
                                <Text style={styles.emptyTitle}>No pending expenses</Text>
                                <Text style={styles.emptySubtitle}>New requests will appear here when submitted.</Text>
                            </View>
                        ) : (
                            <ScrollView style={styles.recentActivityScroll} nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
                                {pendingApprovals.map((exp, idx) => {
                                    const workflow = selectSiteExpenseByKey('select_workflow_indicator', [exp.id]) as any[];
                                    const pmWorkflow = workflow.find(w => w.rolename === 'PM ROLE');
                                    const agmWorkflow = workflow.find(w => w.rolename === 'AGM ROLE');

                                    const pmStatus = pmWorkflow?.status || 'PENDING';
                                    const agmStatus = agmWorkflow?.status || 'PENDING';

                                    const getStatusConfig = (status: string) => {
                                        if (status === 'APPROVED') return { style: styles.chipGreen, textStyle: styles.chipGreenText, icon: '✓' };
                                        if (status === 'REJECTED') return { style: styles.chipRed, textStyle: styles.chipRedText, icon: '✗' };
                                        return { style: styles.chipOrange, textStyle: styles.chipOrangeText, icon: '...' };
                                    };

                                    const pmConfig = getStatusConfig(pmStatus);
                                    const agmConfig = getStatusConfig(agmStatus);

                                    return (
                                        <SafeTouchableOpacity
                                            key={exp.id ?? `${exp.project ?? 'project'}-${exp.category ?? 'category'}-${idx}`}
                                            style={styles.expRow}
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
                                            <View style={styles.rowBetween}>
                                                <Text style={[styles.expCat, { flex: 1, marginRight: 8 }]} numberOfLines={1}>{exp.category}</Text>
                                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                                    <IndianRupeeIcon width={14} height={14} color="#111827" />
                                                    <Text style={styles.expAmt}>{exp.amount}</Text>
                                                </View>
                                            </View>
                                            <Text style={styles.expPurpose} numberOfLines={2}>{exp.itemremarks}</Text>
                                            <View style={styles.chipRow}>
                                                <View style={pmConfig.style}><Text style={pmConfig.textStyle}>PM {pmConfig.icon}</Text></View>
                                                <View style={agmConfig.style}><Text style={agmConfig.textStyle}>AGM {agmConfig.icon}</Text></View>
                                            </View>
                                            <View style={{ marginTop: 4 }}>
                                                <Text style={[styles.meta, { color: '#374151', fontWeight: '500' }]}
                                                    numberOfLines={3} ellipsizeMode="tail">
                                                    {exp.project}
                                                </Text>
                                                <View style={[styles.rowBetween, { marginTop: 4 }]}>
                                                    <Text style={[styles.meta, { color: '#6b7280' }]}>{exp.submittedBy}</Text>
                                                </View>
                                            </View>
                                        </SafeTouchableOpacity>
                                    )
                                })}
                            </ScrollView>
                        )}
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Recent Activity</Text>
                        {recentActivityFormatted.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#eff6ff' }]}>
                                    <ClockIcon width={20} height={20} color="#1d4ed8" />
                                </View>
                                <Text style={styles.emptyTitle}>No recent activity</Text>
                                <Text style={styles.emptySubtitle}>Your latest approvals will appear here.</Text>
                            </View>
                        ) : (
                            <ScrollView style={styles.recentActivityScroll} nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
                                {recentActivityFormatted.map((a, idx) => (
                                    <View key={`${a.DOCID}-${a.PROJID}-${idx}`} style={styles.actRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.expCat}>{a.DOCID}</Text>
                                            <Text style={styles.meta}>{a.PROJID}</Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end' }}>
                                            <Text style={styles.approvedTxt}>Approved</Text>
                                            <Text style={styles.meta}>{a.formatted_time}</Text>
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                    <View style={{ height: 30 }} />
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
    recentActivityScroll: { minHeight: 100, maxHeight: 280 },
    emptyCardState: { padding: 24, alignItems: 'center' },
    emptyIconCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    emptyTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
    emptySubtitle: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
    banner: { margin: 8, padding: 16, borderRadius: 16, backgroundColor: '#0f766e' },
    bannerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginBottom: 4 },
    bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
    bannerDesc: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },

    miniStatValue: { fontSize: 16, fontWeight: '700' },
    miniAmtValue: { fontSize: 20, fontWeight: '700', marginTop: -2 },

    approvalRow: { flexDirection: 'row', marginHorizontal: 16, gap: 8, marginBottom: 10 },
    approvalCard: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12 },
    approvalNum: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
    approvalLabel: { fontSize: 11, color: '#6b7280' },

    cardTitle: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 10 },
    rowNear: { flexDirection: 'row', alignItems: 'center', gap: 15, marginTop: 4 },
    flowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    flowChip: { backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, marginHorizontal: 2 },
    chipText: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
    arrow: { fontSize: 16, color: '#9ca3af', marginHorizontal: 2 },
    flowSub: { fontSize: 11, color: '#6b7280', marginTop: 6 },
    projectRow: { backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginBottom: 6 },
    projectName: { fontSize: 13, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
    projectAmt: { fontSize: 14, color: '#16a34a', fontWeight: '700', marginTop: -2 },
    meta: { fontSize: 11, color: '#9ca3af' },
    metastatus: { fontSize: 11, color: '#9ca3af', marginLeft: 4 },
    expRow: { backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginTop: 8 },
    expCat: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expAmt: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expPurpose: { fontSize: 11, color: '#6b7280', marginTop: 2, marginBottom: 6 },
    chipRow: { flexDirection: 'row', gap: 6, marginBottom: 6 },
    chipGreen: { backgroundColor: '#dcfce7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipGreenText: { fontSize: 10, color: '#166534', fontWeight: '700' },
    chipOrange: { backgroundColor: '#fff7ed', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipOrangeText: { fontSize: 10, color: '#9a3412', fontWeight: '700' },
    chipRed: { backgroundColor: '#fef2f2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipRedText: { fontSize: 10, color: '#991b1b', fontWeight: '700' },
    actRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginTop: 6 },
    approvedTxt: { fontSize: 13, color: '#16a34a', fontWeight: '700' },






    card: {
        backgroundColor: '#fff', borderRadius: 16, padding: 12,
        margin: 8, marginBottom: 8,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5,
    },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    row: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: { width: 40, height: 40, backgroundColor: '#9333ea', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    cardTitle2: { fontSize: 13, fontWeight: '700', color: '#111827' },
    cardSub: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    viewBtn: { backgroundColor: '#9333ea', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    viewBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
    statsRow: { flexDirection: 'row', gap: 8 },
    miniStat: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10},
    miniStatNum: { fontSize: 20, fontWeight: '500' },
    miniStatLabel: { fontSize: 11, marginTop: 1 },
    sectionTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 8 },
    sectionTitleRow: { alignItems: 'center', gap: 8 },
    sectionTitleInline: { marginBottom: 0 },
    viewAll: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    countBadge: { backgroundColor: '#fef9c3', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, justifyContent: 'center', minHeight: 22 },
    countBadgeText: { fontSize: 11, color: '#a16207', fontWeight: '700' },
    pendingRow: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#fefce8',
        borderRadius: 10, padding: 10, marginBottom: 6, borderWidth: 1, borderColor: '#fde047',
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
    moduleCard: { borderRadius: 16, padding: 12, borderWidth: 2, marginBottom: 10 },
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
