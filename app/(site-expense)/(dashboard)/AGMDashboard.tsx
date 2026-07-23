import React, { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
    InteractionManager, View, Text, TouchableOpacity, ScrollView, StyleSheet,
    BackHandler, ActivityIndicator, Animated, Modal
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import ExpenseApprovalDetail from '../(expenses)/ExpenseApprovalDetail';
import {
    AlertCircleIcon, AlertTriangleIcon, BarChart3Icon, BellIcon, ChartIcon, CheckCircle2Icon, CheckCircleIcon, CheckIcon, CheckSquareIcon, ChevronRightIcon,
    ClockIcon, DollarIcon, FileTextIcon, HomeIcon, MessageMoreIcon, MessageSquareIcon, MoveRightIcon, XCircleIcon, XIcon
} from '@/components/svg';
import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { DashboardStats } from '@/types';
import { formatDate } from '@/utils/date';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';




interface AGMDashstatus {
    approved: string;
    pending: string;
    rejected: string;
}

interface PendingApprovals {
    Dpbasicid: string;
    Docid: string;
    Docdate: string;
    Projid: string;
    Amount: string;
    Subcategory: string;
    Eitemids: string;
    Itemremarks: string;
    Accountant: string;
    Submittedon: string;
    Bcategory: string;
    Apptype: string;
    Approvedby: string;
    Approvedon: string;
    Arolename: string;
    Typesofpay: string;
    Docupload: string;
    Docuploadfilename: string;
    status: string;
    Role: string;
}


interface recentActivity {
    id: string;
    docid: string;
    projid: string;
    hours_diff: string;
}

interface BudgetApprovalCardCount {
    pendingcount: number;
    approvecount: number;
    rejectcount: number;
}


interface AGMDashboardProps {
    currentTab: string;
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

export default function AGMDashboard() {
    const router = useRouter();

    const { user } = useUserContext();
    const { hasPermission } = useRolePermissions();
    const [newCurrentTab, setNewCurrentTab] = useState<'dashboard' | 'approvals'>('dashboard');

    const [isLoading, setIsLoading] = useState(false);
    const [isListLoading, setIsListLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [dashboardCount, setDashboardCount] = useState<AGMDashstatus[]>([{ approved: "0", pending: "0", rejected: "0" }]);
    const [recentActivity, setRecentActivity] = useState<recentActivity[]>([]);
    const [lastSevenActivities, setLastSevenActivities] = useState<recentActivity[]>([]);
    const [pendingApprovals, setPendingApprovals] = useState<PendingApprovals[]>([]);
    const [budgetApprovalCardCount, setBudgetApprovalCardCount] = useState<BudgetApprovalCardCount[]>([{ pendingcount: 0, approvecount: 0, rejectcount: 0 }]);
    const [expenseApprovalStats, setExpenseApprovalStats] = useState<ExpenseApprovalStats>({
        pending: 0, approved: 0, rejected: 0,
    });
    const [isNavigating, setIsNavigating] = useState(false);
    const fetchTokenRef = useRef(0);
    const isFetchingRef = useRef(false);
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    const formatHoursDiff = (timestamp: string) => {
        if (!timestamp) return 'Pending';

        // Manual parse for "DD-MM-YYYY HH:mm:ss" which Date constructor often fails on mobile
        let start: Date;
        try {
            const parts = timestamp.split(/[- /:]/);
            if (parts.length >= 3) {
                // Check if it's YYYY-MM-DD or DD-MM-YYYY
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
            if (h < 0) return 'Just now'; // Handle future drift or current time
            return h === 0 ? 'Just now' : `${h} hour${h > 1 ? 's' : ''} ago`;
        } else {
            const days = Math.floor(diffInHours / 24);
            return `${days} day${days > 1 ? 's' : ''} ago`;
        }
    };

    const handleNavigate = (route: any) => {
        if (isNavigating) return;
        setIsNavigating(true);
        router.navigate(route);
        setTimeout(() => setIsNavigating(false), 500);
    };

    useEffect(() => {
        if (!isLoading) return;
        const shimmer = Animated.loop(
            Animated.sequence([
                Animated.timing(shimmerAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
                Animated.timing(shimmerAnim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
            ])
        );
        shimmer.start();
        return () => shimmer.stop();
    }, [isLoading, shimmerAnim]);

    const skeletonOpacity = shimmerAnim.interpolate({
        inputRange: [0, 1],
        outputRange: [0.35, 0.85],
    });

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

    // useEffect(() => {
    //     ExpenseApprovalStats();
    //     BudgetApprovalCardCount();
    //     DashboardCount();
    //     RecentActivity();
    //     PendingApprovals();
    // }, []);

    const fetchDashboardData = useCallback(async () => {
        if (!user?.mailid || !user?.rolename) {
            setIsLoading(false);
            setIsListLoading(false);
            return;
        }
        if (isFetchingRef.current) return;

        const fetchToken = ++fetchTokenRef.current;
        isFetchingRef.current = true;

        try {
            setIsLoading(true);
            setIsListLoading(true);
            setError(null);

            // Yield to the event loop so React can render the skeleton UI and complete any navigation animations
            await new Promise(resolve => setTimeout(resolve, 0));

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

            const expenseStats =
                selectSiteExpenseByKey('select_pm_role_expense_counts', expenseApprovalStatsParams)[0]
                ?? { pending: 0, approved: 0, rejected: 0 };

            // Critical summary cards first so the screen becomes useful quickly.
            const count = selectSiteExpenseByKey('select_agm_dashboard', [
                user?.mailid, user?.rolename, user?.rolename, user?.mailid
            ]) as AGMDashstatus[];

            const budgetparams = [user?.rolename, user?.rolename, user?.rolename, user?.mailid,
                'AGM ROLE', user?.rolename, user?.rolename, user?.mailid, user?.rolename,
            ];
            const budgetCardCount = selectSiteExpenseByKey('Select_BudgetList_Card_Count', budgetparams) as BudgetApprovalCardCount[];

            if (fetchToken !== fetchTokenRef.current) return;

            setExpenseApprovalStats(expenseStats);
            setDashboardCount(count?.length ? count : [{ approved: "0", pending: "0", rejected: "0" }]);
            setBudgetApprovalCardCount(budgetCardCount?.length ? budgetCardCount : [{ pendingcount: 0, approvecount: 0, rejectcount: 0 }]);
            setIsLoading(false);

            // Defer heavy list queries until after first paint for better perceived performance.
            setTimeout(() => {
                if (fetchToken !== fetchTokenRef.current) return;
                try {
                    const recent = selectSiteExpenseByKey('select_agm_recent_activity', [
                        user?.mailid, user?.rolename, user?.rolename, user?.rolename, user?.mailid
                    ]) as recentActivity[];

                    const pending = selectSiteExpenseByKey('select_agm_pending_approval', [
                        user?.mailid, user?.rolename, user?.rolename, user?.rolename, user?.rolename, user?.mailid
                    ]) as PendingApprovals[];

                    if (fetchToken !== fetchTokenRef.current) return;

                    const recentFormatted = (recent ?? []).map(activity => ({
                        ...activity,
                        hours_diff: formatHoursDiff(activity.hours_diff)
                    }));

                    setRecentActivity(recentFormatted);
                    setLastSevenActivities(recentFormatted);
                    setPendingApprovals(pending ?? []);
                } catch (listErr) {
                    // Non-critical data; keep core dashboard visible.
                } finally {
                    if (fetchToken === fetchTokenRef.current) {
                        setIsListLoading(false);
                    }
                    isFetchingRef.current = false;
                }
            }, 0);

        } catch (err) {
            setError("Failed to load dashboard data. Please try again.");
            setIsLoading(false);
            setIsListLoading(false);
            isFetchingRef.current = false;
        }
    }, [user?.mailid, user?.rolename]);

    useFocusEffect(
        useCallback(() => {
            InteractionManager.runAfterInteractions(() => {
                fetchDashboardData();
            });
        }, [fetchDashboardData])
    );

    // const ExpenseApprovalStats =()=>{
    //     const expenseApprovalStatsParams = [
    //         user?.rolename,
    //         user?.rolename,
    //         user?.rolename,
    //         user?.rolename,
    //         user?.mailid,
    //         user?.rolename,
    //         user?.rolename,
    //         user?.rolename,
    //         user?.mailid,
    //         user?.rolename,
    //         user?.rolename,
    //     ];

    //     setExpenseApprovalStats(
    //         selectSiteExpenseByKey('select_pm_role_expense_counts', expenseApprovalStatsParams)[0]
    //         ?? { pending: 0, approved: 0, rejected: 0 }
    //     );
    // }

    // const BudgetApprovalCardCount =()=>{
    //     const budgetApprovalCardCountParams = [user?.rolename, user?.rolename, user?.rolename, user?.mailid,
    //         'AGM ROLE', user?.rolename, user?.rolename, user?.mailid,
    //     ];
    //     const budgetCardCount = selectSiteExpenseByKey('Select_BudgetList_Card_Count', budgetApprovalCardCountParams) as BudgetApprovalCardCount[];
    //     setBudgetApprovalCardCount(budgetCardCount?.length ? budgetCardCount : [{ pendingcount: 0, approvecount: 0, rejectcount: 0 }]);
    // }

    // const DashboardCount =()=>{
    //     const dashboardCountParams = [user?.mailid, user?.rolename, user?.rolename, user?.mailid,
    //         user?.mailid, user?.rolename, user?.rolename, user?.mailid,
    //         user?.mailid, user?.rolename, user?.rolename, user?.mailid,
    //     ];
    //     const dashboardCount = selectSiteExpenseByKey('select_agm_dashboard', dashboardCountParams) as AGMDashstatus[];
    //     setDashboardCount(dashboardCount?.length ? dashboardCount : [{ approved: "0", pending: "0", rejected: "0" }]);
    // }

    // const RecentActivity =()=>{
    //     const recent = selectSiteExpenseByKey('select_agm_recent_activity', [
    //         user?.mailid, user?.rolename, user?.rolename, user?.rolename, user?.mailid
    //     ]) as recentActivity[];

    //     const recentFormatted = (recent ?? []).map(activity => ({
    //         ...activity,
    //         hours_diff: formatHoursDiff(activity.hours_diff)
    //     }));

    //     setRecentActivity(recentFormatted);
    //     setLastSevenActivities(recentFormatted);

    // }

    // const PendingApprovals =()=>{
    //     const pending = selectSiteExpenseByKey('select_agm_pending_approval', [
    //         user?.mailid, user?.rolename, user?.rolename, user?.rolename, user?.rolename, user?.mailid
    //     ]) as PendingApprovals[];
    //     setPendingApprovals(pending ?? []);
    // }

    const dashboardStatsAdhoc: DashboardStats = selectByKey('select_dashboardstats', [
        user?.rolename, user?.rolename, user?.mailid, user?.mailid,
        'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects',
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
        user?.rolename, user?.rolename, user?.mailid,
    ])[0] || {};

    if (error) {
        return (
            <View style={[styles.container, { justifyContent: 'center', alignItems: 'center', padding: 20 }]}>
                <AlertCircleIcon width={48} height={48} color="#ef4444" />
                <Text style={{ marginTop: 12, color: '#ef4444', textAlign: 'center', fontSize: 16 }}>{error}</Text>
                <SafeTouchableOpacity
                    onPress={() => { setIsLoading(true); setError(null); }}
                    style={[styles.viewBtn, { marginTop: 20, paddingHorizontal: 20 }]}
                >
                    <Text style={[styles.viewBtnText, { fontSize: 14 }]}>Retry</Text>
                </SafeTouchableOpacity>
            </View>
        );
    }
    const notifications: Notification[] = selectByKey('select_mobile_notification', [user?.rolename, user?.rolename, user?.mailid,user?.mailid]) as Notification[];


    const unreadNotificationCount = useMemo(() =>
        notifications.filter(n => n.isRead === 'false').length,
        [notifications]
    );

    console.log('user?.rolename,', user?.rolename);
    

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
                                handleNavigate({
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
                    {/* Header Banner */}
                    <View style={styles.headerBanner}>
                        <Text style={styles.bannerRole}>AGM Approval Dashboard</Text>
                        <Text style={styles.bannerTitle}>Expense Approvals</Text>
                        <Text style={styles.bannerSub}>Review expenses approved by Project Managers</Text>
                    </View>

                    {/* Stats Row */}
                    {/* <View style={styles.statsRow}>
                        <SafeTouchableOpacity
                            style={[styles.statCard, { backgroundColor: '#fff7ed' }]}
                            onPress={() =>
                                handleNavigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'pending' },
                                } as any)
                            }
                        >
                            <Text style={styles.statIcon}><ClockIcon width={20} height={20} color="#ea580c" /></Text>
                            <Text style={[styles.statNum, { color: '#9a3412' }]}>{dashboardCount[0].pending}</Text>
                            <Text style={styles.statLabel}>Pending</Text>
                        </SafeTouchableOpacity>
                        <SafeTouchableOpacity
                            style={[styles.statCard, { backgroundColor: '#f0fdf4' }]}
                            onPress={() =>
                                handleNavigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'approved' },
                                } as any)
                            }
                        >
                            <Text style={styles.statIcon}><CheckCircleIcon width={20} height={20} color="#16a34a" /></Text>
                            <Text style={[styles.statNum, { color: '#166534' }]}>{dashboardCount[0].approved}</Text>
                            <Text style={styles.statLabel}>Approved</Text>
                        </SafeTouchableOpacity>
                        <SafeTouchableOpacity
                            style={[styles.statCard, { backgroundColor: '#fef2f2' }]}
                            onPress={() =>
                                handleNavigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'rejected' },
                                } as any)
                            }
                        >
                            <Text style={styles.statIcon}><XCircleIcon width={20} height={20} color="#dc2626" /></Text>
                            <Text style={[styles.statNum, { color: '#991b1b' }]}>{dashboardCount[0].rejected}</Text>
                            <Text style={styles.statLabel}>Rejected</Text>
                        </SafeTouchableOpacity>
                    </View> */}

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
                                onPress={() => router.push({ pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList', params: { moduleType: 'AGM ROLE' } })}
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

                    <View style={[styles.card, { backgroundColor: '#faf5ff' }]}>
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
                                        userrole: 'AGM ROLE'
                                    }
                                })}
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        <View style={[styles.statsRow, { marginTop: 12 }]}>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'pending', userrole: 'AGM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{expenseApprovalStats.pending}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'approved', userrole: 'AGM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#166534' }]}>{expenseApprovalStats.approved}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'rejected', userrole: 'AGM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{expenseApprovalStats.rejected}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>
                        </View>
                        {isLoading && (
                            <View style={{ marginTop: 10, alignItems: 'flex-end' }}>
                                <ActivityIndicator size="small" color="#9333ea" />
                            </View>
                        )}
                    </View>


                    {/* Budget Approvals */}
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
                                onPress={() =>
                                    handleNavigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'all',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        <View style={[styles.statsRow, { marginTop: 12 }]}>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() =>
                                    handleNavigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'PENDING',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{budgetApprovalCardCount[0]?.pendingcount ?? 0}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() =>
                                    handleNavigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'APPROVED',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={[styles.miniStatNum, { color: '#166534' }]}>{budgetApprovalCardCount[0]?.approvecount ?? 0}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() =>
                                    handleNavigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'REJECTED',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{budgetApprovalCardCount[0]?.rejectcount ?? 0}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>
                        </View>
                    </View>

                    {/* Approval Workflow Position */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Your Position in Approval Flow</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.flowRow}>
                                {[
                                    { label: 'Executive ✓', active: false, done: true },
                                    { label: '→', isArrow: true },
                                    { label: 'PM ✓', active: false, done: true },
                                    { label: '→', isArrow: true },
                                    { label: 'AGM (You)', active: true },
                                    { label: '→', isArrow: true },
                                    { label: 'Tech GM', active: false },
                                    { label: '→', isArrow: true },
                                    { label: 'Proj GM', active: false },
                                    { label: '→', isArrow: true },
                                    { label: 'ERP Aud', active: false },
                                    { label: '→', isArrow: true },
                                    { label: 'HO Admin', active: false },
                                ].map((item, i) =>
                                    item.isArrow ? (
                                        <Text key={i} style={styles.flowArrow}>›</Text>
                                    ) : (
                                        <View
                                            key={i}
                                            style={[
                                                styles.flowStep,
                                                item.active && styles.flowStepActive,
                                                item.done && styles.flowStepDone,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.flowStepText,
                                                    item.active && { color: '#fff' },
                                                    item.done && { color: '#166534' },
                                                ]}
                                            >
                                                {item.label}
                                            </Text>
                                        </View>
                                    )
                                )}
                            </View>
                        </ScrollView>
                    </View>

                    {/* Pending Approvals */}
                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <Text style={styles.cardTitle}>Pending Your Approval</Text>
                            <SafeTouchableOpacity
                                onPress={() => handleNavigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'pending', userrole: 'AGM ROLE' }
                                })}
                            >
                                <Text style={styles.viewAll}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        {isListLoading ? (
                            <View style={styles.sectionLoader}>
                                <ActivityIndicator size="small" color="#2563eb" />
                            </View>
                        ) : pendingApprovals.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#fee2e2' }]}>
                                    <AlertCircleIcon width={20} height={20} color="#b91c1c" />
                                </View>
                                <Text style={styles.emptyTitle}>No pending expenses</Text>
                                <Text style={styles.emptySubtitle}>New requests will appear here when submitted.</Text>
                            </View>
                        ) : (
                            <ScrollView
                                style={styles.scrollContainer}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={false}
                            >
                                {pendingApprovals.map((exp) => (
                                    <SafeTouchableOpacity
                                        key={exp.Dpbasicid}
                                        style={styles.expenseRow}
                                        // onPress={() => setSelectedExpenseId(exp.Dpbasicid)}
                                        onPress={() => {
                                            router.push({
                                                pathname: '/(site-expense)/(expenses)/ExpenseApprovalDetail',
                                                params: {
                                                    expenseId: exp.Dpbasicid,
                                                    onApprove: (expenseId: string, remarks: string | undefined, selfieData: string | undefined) => {
                                                        fetchDashboardData();
                                                    }
                                                }
                                            } as any);
                                        }}
                                    >
                                        <View style={styles.rowBetween}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.expenseCategory}>{exp.Subcategory}</Text>
                                                <Text style={styles.expensePurpose}>{exp.Itemremarks}</Text>
                                            </View>
                                            <Text style={styles.expenseAmount}>{exp.Amount}</Text>
                                        </View>
                                        <View style={[styles.rowBetween, { marginTop: 6 }]}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.expenseMeta} numberOfLines={1} ellipsizeMode="tail">{exp.Projid}</Text>
                                                <Text style={styles.expenseMeta} numberOfLines={1} ellipsizeMode="tail">
                                                    {exp.Role
                                                        ? `${exp.Accountant} (${exp.Role})`
                                                        : exp.Accountant}
                                                </Text>
                                            </View>
                                            <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                                                {exp.status === 'PM approved' && (
                                                    <Text style={styles.pmApprovedBadge}>{exp.status}</Text>
                                                )}
                                                <Text style={styles.expenseMeta}>{formatDate(exp.Submittedon)}</Text>
                                            </View>
                                        </View>
                                    </SafeTouchableOpacity>
                                ))}
                            </ScrollView>
                        )}
                    </View>

                    {/* Recent Activity */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Recent Activity</Text>
                        {isListLoading ? (
                            <View style={styles.sectionLoader}>
                                <ActivityIndicator size="small" color="#2563eb" />
                            </View>
                        ) : lastSevenActivities.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#eff6ff' }]}>
                                    <ClockIcon width={20} height={20} color="#1d4ed8" />
                                </View>
                                <Text style={styles.emptyTitle}>No recent activity</Text>
                                <Text style={styles.emptySubtitle}>Your latest approvals will appear here.</Text>
                            </View>
                        ) : (
                            <ScrollView
                                style={styles.recentActivityScroll}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={true}
                                persistentScrollbar={true}
                                contentContainerStyle={{ paddingBottom: 4 }}
                            >
                                {lastSevenActivities.map((activity) => (
                                    <View key={activity.id} style={styles.activityRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.activityId} numberOfLines={1} ellipsizeMode="tail">{activity.docid}</Text>
                                            <Text style={styles.expenseMeta} numberOfLines={1} ellipsizeMode="tail">{activity.projid}</Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                                            <Text style={styles.approvedText}>  {'Approved'}</Text>
                                            <Text style={styles.expenseMeta}>{activity.hours_diff}</Text>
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
                            handleNavigate({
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

                    console.log("user", user?.rolename),
                    console.log("user erole", user?.erprole),


                    console.log("user firstname", user?.firstname),
                    console.log("selectedExpenseId", selectedExpenseId),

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
                            onApprove={() => {
                                fetchDashboardData();
                                setSelectedExpenseId(null);
                            }}
                        />
                    </Modal>
                )} */}
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    skeletonCard: { backgroundColor: '#e5e7eb' },
    skeletonLine: { backgroundColor: '#d1d5db', borderRadius: 4 },
    skeletonCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#d1d5db' },
    emptyCardState: { padding: 24, alignItems: 'center' },
    sectionLoader: { paddingVertical: 20, alignItems: 'center', justifyContent: 'center' },
    emptyIconCircle: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    emptyTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
    emptySubtitle: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
    scrollContainer: { maxHeight: 320 },
    recentActivityScroll: { minHeight: 100, maxHeight: 280 },

    container: { flex: 1, backgroundColor: '#f9fafb' },
    headerBanner: {
        margin: 16, padding: 16, borderRadius: 16,
        backgroundColor: '#9333ea',
    },
    bannerRole: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginBottom: 4 },
    bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
    bannerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
    statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 10, marginBottom: 12 },
    statCard: {
        flex: 1, alignItems: 'center', padding: 12,
        borderRadius: 12, shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 2, elevation: 1,
    },
    statIcon: { fontSize: 20, marginBottom: 4 },
    statNum: { fontSize: 22, fontWeight: '700' },
    statLabel: { fontSize: 11, color: '#6b7280', marginTop: 2 },
    card: {
        backgroundColor: '#fff', borderRadius: 16, padding: 16,
        marginHorizontal: 16, marginBottom: 12,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
    },
    cardTitle: { fontSize: 14, fontWeight: '700', color: '#111827', marginBottom: 12 },
    flowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    flowStep: {
        paddingHorizontal: 10, paddingVertical: 6,
        backgroundColor: '#f3f4f6', borderRadius: 8, marginHorizontal: 2,
    },
    flowStepActive: { backgroundColor: '#2563eb' },
    flowStepDone: { backgroundColor: '#dcfce7' },
    flowStepText: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
    flowArrow: { fontSize: 16, color: '#9ca3af', marginHorizontal: 2 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    viewAll: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    expenseRow: {
        backgroundColor: '#f9fafb', borderRadius: 10, padding: 12,
        marginBottom: 8,
    },
    expenseCategory: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expensePurpose: { fontSize: 11, color: '#6b7280', marginTop: 2 },
    expenseAmount: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expenseMeta: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    pmApprovedBadge: { fontSize: 11, color: '#00a63e', fontWeight: '700' },
    activityRow: {
        flexDirection: 'row', justifyContent: 'space-between',
        alignItems: 'flex-start', backgroundColor: '#f9fafb',
        borderRadius: 10, padding: 10, marginBottom: 6,
    },
    activityId: { fontSize: 13, fontWeight: '600', color: '#111827' },
    approvedText: { fontSize: 13, color: '#00a63e', fontWeight: '700' },
    row: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: { width: 40, height: 40, backgroundColor: '#9333ea', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    cardTitle2: { fontSize: 13, fontWeight: '700', color: '#111827' },
    cardSub: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    viewBtn: { backgroundColor: '#9333ea', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    viewBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
    miniStat: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10 },
    miniStatNum: { fontSize: 20, fontWeight: '500' },
    miniStatLabel: { fontSize: 11, marginTop: 1 },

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
    moduleCard: { borderRadius: 16, padding: 12, borderWidth: 2, marginBottom: 12 },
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
