import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, BackHandler, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import ExpenseApprovalDetail from '../(expenses)/ExpenseApprovalDetail';
import { BarChart3Icon, BellIcon, CalendarIcon, ChartIcon, CheckCircleIcon, CheckSquareIcon, ClockIcon, HomeIcon, ShieldCheckIcon, ShieldNewIcon, XCircleIcon } from '@/components/svg';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';

import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { refundAmount } from '@/utils/currency';
import { DashboardStats } from '@/types';
import { useRolePermissions } from '@/hooks/useRolePermissions';

interface TechnicalGMDashboardStats {
    approved: string;
    pending: string;
    rejected: string;
    approvedamount: string;
}

interface PendingApproval {
    id: string;
    category: string;
    project: string;
    submittedBy: string;
    date: string;
    amount: string;
    rolename: string;
}

interface TechnicalGMDashboardProps {
    currentTab: string;
}


interface recentActivity {
    id: string;
    docid: string;
    projid: string;
    category: string;
    totappamt: string;
    hours_diff: string;
    status: string;
}

interface BudgetApprovalCardCount {
    pendingcount: number;
    approvecount: number;
    rejectcount: number;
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


export default function TechnicalGMDashboard() {
    const router = useRouter();
    const { user } = useUserContext();
    const [newCurrentTab, setNewCurrentTab] = useState<'dashboard' | 'approvals'>('dashboard');
    const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
    const { hasPermission } = useRolePermissions();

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
        if (!user?.mailid || !user?.rolename) return [] as TechnicalGMDashboardStats[];
        return selectSiteExpenseByKey('select_technical_gm_dashboard', [
            user.rolename,
            user.rolename,
            user.rolename,
            user.rolename,
            user.mailid,
            user.rolename,
            user.rolename,
            user.rolename,
            user.mailid,
            user.rolename,
            user.rolename,
        ]) as TechnicalGMDashboardStats[];
    }, [user?.mailid, user?.rolename]);

    const dashboardStatsAdhoc: DashboardStats = selectByKey('select_dashboardstats', [
        user?.rolename, user?.rolename, user?.mailid, user?.mailid,
        'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects',
        user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
        'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
        user?.rolename, user?.rolename, user?.mailid,
    ])[0] || {};

    const row0 = dashboardCount[0] as unknown as Record<string, unknown> | undefined;
    const strStat = (v: unknown) => (v != null && v !== '' ? String(v) : '0');
    const approvalStats = {
        pending: strStat(
            row0?.pending ?? row0?.PENDING ?? row0?.pendingcount,
        ),
        approved: strStat(
            row0?.approved ?? row0?.APPROVED ?? row0?.approvecount,
        ),
        rejected: strStat(
            row0?.rejected ?? row0?.REJECTED ?? row0?.rejectcount ?? row0?.rejectedcount,
        ),
        approvedamount: strStat(row0?.approvedamount ?? row0?.APPROVEDAMOUNT),
    };

    const dashboardAmount = useMemo(() => {
        if (!user?.mailid || !user?.rolename) return [] as any[];
        // Query has 10 placeholders: 5 per UNION branch (pu mailid, ap rolename, rolename IN, rolename NOT IN, pu mailid).
        return selectSiteExpenseByKey('select_technical_gm_dashboard_amount', [
            user.mailid,
            user.rolename,
            user.rolename,
            user.rolename,
            user.mailid,
            user.mailid,
            user.rolename,
            user.rolename,
            user.rolename,
            user.mailid,
        ]) as any[];
    }, [user?.mailid, user?.rolename]);


    const amountStats = dashboardAmount[0] ?? { APPROVEDAMOUNT: 0, WEEKAMT: 0 };

    const totalApprovedAmount = refundAmount(
        Number(amountStats.APPROVEDAMOUNT ?? amountStats.approvedamount ?? 0) || 0,
    );
    const weekAmount = refundAmount(
        Number(amountStats.WEEKAMT ?? amountStats.weekamt ?? 0) || 0,
    );

    const formatDateDDMMYYYY = (dateStr: string) => {
        if (!dateStr) return '-';
        const onlyDate = dateStr.split(' ')[0];
        const [year, month, day] = onlyDate.split('-');
        if (!year || !month || !day) return dateStr;

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dayNum = Number(day);
        const monthIndex = Number(month) - 1;
        const yearNum = Number(year);

        if (Number.isNaN(dayNum) || monthIndex < 0 || monthIndex > 11 || Number.isNaN(yearNum)) {
            return dateStr;
        }

        return `${dayNum} ${monthNames[monthIndex]} ${yearNum}`;
    };

    const truncateText = (text: string, maxLength: number) => {
        if (!text) return '';
        return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
    };

    const getUniqueCommaSeparatedValue = (value?: string) => {
        const parts = String(value ?? '')
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);

        return Array.from(new Set(parts)).join(', ');
    };

    const pendingApprovals: PendingApproval[] = (selectSiteExpenseByKey('select_technical_gm_pending_review', [
        user?.mailid, user?.rolename, user?.rolename, user?.rolename, user?.rolename, user?.rolename, user?.mailid
    ]) as PendingApproval[]) ?? [];


    console.log("pendingApprovals", pendingApprovals, user?.mailid, user?.rolename);

    const budgetApprovalCardCount: BudgetApprovalCardCount =
        (user?.mailid && user?.rolename)
            ? ((selectSiteExpenseByKey('Select_BudgetList_Card_Count', [
                user.rolename,
                user.rolename,
                user.rolename,
                user.mailid,
                user.rolename,
                user.rolename,
                user.rolename,
                user.mailid,
                user.rolename,
            ]) as BudgetApprovalCardCount[])[0] ?? { pendingcount: 0, approvecount: 0, rejectcount: 0 })
            : { pendingcount: 0, approvecount: 0, rejectcount: 0 };

    const monthlyStats = [
        { label: 'Total Approved', value: totalApprovedAmount, color: '#16a34a', bg: '#fef9c3' },
        { label: 'This Week', value: weekAmount, color: '#2563eb', bg: '#dcfce7' },
        //{ label: 'Avg Approval Time', value: '2.5h', color: '#9333ea', bg: '#faf5ff' },
    ];

    const recentActivityFormatted = useMemo(() => {
        const raw = selectSiteExpenseByKey('select_technical_gm_recent_activity',
            [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) as recentActivity[];
        return (raw ?? []).map(a => ({
            ...a,
            formatted_time: formatHoursDiff(a.hours_diff)
        }));
    }, [user?.mailid, user?.rolename]);



    if (__DEV__) {
        recentActivityFormatted.forEach((row, i) => {
            const r = row as unknown as Record<string, unknown>;
            console.log(`[TechnicalGM] recentActivity[${i}] hours_diff debug`, {
                hours_diff: r.hours_diff,
                HOURS_DIFF: r.HOURS_DIFF,
                keys: Object.keys(r),
            });
        });
    }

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
                {/* )}     */}
                <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                    <View style={styles.banner}>
                        <View style={styles.bannerSubRow}>
                            <ShieldNewIcon width={16} height={16} color="#ffffff" />
                            <Text style={styles.bannerSubText}>Technical GM Dashboard</Text>
                        </View>
                        <Text style={styles.bannerTitle}>Construction Materials</Text>
                        <Text style={styles.bannerDesc}>Construction expense approval authority</Text>
                    </View>

                    <View style={styles.statsRow}>
                        {monthlyStats.map((s, i) => (
                            <View key={i} style={[styles.miniStatCard, { backgroundColor: s.bg }]}>
                                <Text style={styles.miniStatLabel}>{s.label}</Text>
                                <Text style={[styles.miniStatValue, { color: s.color }]}>
                                    {s.label === 'Avg Approval Time' ? s.value : `₹${s.value}`}
                                </Text>
                            </View>
                        ))}
                    </View>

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
                                onPress={() => router.push({ pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList', params: { moduleType: 'GM ROLE' } })}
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
                                    <CheckCircleIcon width={20} height={20} color="#ffffff" />
                                </View>
                                <View style={{ marginLeft: 10 }}>
                                    <Text style={styles.cardTitle2}>Expense Approvals</Text>
                                    <Text style={styles.cardSub}>Awaiting your review</Text>
                                </View>
                            </View>

                            <SafeTouchableOpacity
                                style={styles.viewBtn}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                        params: { status: 'all', userrole: user?.rolename ?? '' },
                                    } as any)
                                }
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>

                        <View style={[styles.approvalRow, { marginHorizontal: 0, marginTop: 12, marginBottom: 0 }]}>
                            {[
                                {
                                    label: 'Pending',
                                    num: approvalStats.pending,
                                    numColor: '#854d0e',
                                    labelColor: '#a16207',
                                    bg: '#fef9c3',
                                    filter: 'pending' as const,
                                    Icon: ClockIcon,
                                },
                                {
                                    label: 'Approved',
                                    num: approvalStats.approved,
                                    numColor: '#166534',
                                    labelColor: '#15803d',
                                    bg: '#dcfce7',
                                    filter: 'approved' as const,
                                    Icon: CheckCircleIcon,
                                },
                                {
                                    label: 'Rejected',
                                    num: approvalStats.rejected,
                                    numColor: '#991b1b',
                                    labelColor: '#dc2626',
                                    bg: '#fee2e2',
                                    filter: 'rejected' as const,
                                    Icon: XCircleIcon,
                                },
                            ].map((s) => (
                                <SafeTouchableOpacity
                                    key={s.label}
                                    style={[styles.approvalCard, { backgroundColor: s.bg }]}
                                    onPress={() =>
                                        router.navigate({
                                            pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                            params: { status: s.filter, userrole: user?.rolename ?? '' },
                                        } as any)
                                    }
                                >
                                    <View style={styles.approvalIcon}>
                                        <s.Icon width={20} height={20} color={s.numColor} />
                                    </View>
                                    <Text style={[styles.approvalNum, { color: s.numColor }]}>{s.num}</Text>
                                    <Text style={[styles.approvalLabel, { color: s.labelColor }]}>{s.label}</Text>
                                </SafeTouchableOpacity>
                            ))}
                        </View>
                    </View>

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
                                    router.navigate({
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
                        {/* <View style={[styles.statsRow, { marginTop: 12 }]}>
                                    {[
                                        { label: 'Pending', value: 3, bg: '#fef9c3', numColor: '#854d0e', lblColor: '#a16207' },
                                        { label: 'Approved', value: 8, bg: '#dcfce7', numColor: '#166534', lblColor: '#15803d' },
                                        { label: 'Rejected', value: 1, bg: '#fee2e2', numColor: '#991b1b', lblColor: '#dc2626' },
                                    ].map(({ label, value, bg, numColor, lblColor }) => (
                                        <SafeTouchableOpacity
                                            key={label}
                                            style={[styles.miniStat, { backgroundColor: bg }]}
                                            onPress={() => router.navigate('/(site-expense)/(budget)/BudgetApproval' as any)}
                                        >
                                            <Text style={[styles.miniStatNum, { color: numColor }]}>{value}</Text>
                                            <Text style={[styles.miniStatLabel, { color: lblColor }]}>{label}</Text>
                                        </SafeTouchableOpacity>
                                    ))}
                                </View> */}
                        <View style={[styles.statsRow, { marginTop: 12 }]}>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'PENDING',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{budgetApprovalCardCount.pendingcount}</Text>
                                <Text style={[styles.miniStatLabel, { color: 'a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'APPROVED',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={[styles.miniStatNum, { color: '#166534' }]}>{budgetApprovalCardCount.approvecount}</Text>
                                <Text style={[styles.miniStatLabel, { color: '15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() =>
                                    router.navigate({
                                        pathname: '/(site-expense)/(budget)/BudgetApproval',
                                        params: {
                                            status: 'REJECTED',
                                            userrole: user?.rolename ?? '',
                                        },
                                    } as any)
                                }
                            >
                                <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{budgetApprovalCardCount.rejectcount}</Text>
                                <Text style={[styles.miniStatLabel, { color: 'dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>


                        </View>
                    </View>


                    <View style={[styles.card, { backgroundColor: '#eef2ff', borderWidth: 2, borderColor: '#c7d2fe' }]}>
                        <Text style={styles.cardTitle}>Your Position in Approval Flow</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.flowRow}>
                                {['Exec ✓', '›', 'PM ✓', '›', 'AGM ✓', '›', 'Tech GM (You)', '›', 'HO Admin', '›', 'HO Acct'].map((item, i) =>
                                    item === '›' ? <Text key={i} style={styles.arrow}>›</Text> : (
                                        <View key={i} style={[styles.flowChip, item.includes('You') && { backgroundColor: '#4f46e5' }, item.includes('✓') && { backgroundColor: '#dcfce7' }]}>
                                            <Text style={[styles.flowChipText, item.includes('You') && { color: '#fff' }, item.includes('✓') && { color: '#166534' }]}>{item}</Text>
                                        </View>
                                    )
                                )}
                            </View>
                        </ScrollView>
                        <Text style={styles.flowSub}>Construction Material Approval - Team 1</Text>
                    </View>

                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <Text style={styles.cardTitle}>Pending Technical Review</Text>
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
                            <Text style={styles.noRecordsText}>No records found</Text>
                        ) : (
                            <ScrollView
                                style={styles.recentActivityScroll}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={true}
                                persistentScrollbar={true}
                                contentContainerStyle={{ paddingBottom: 4 }}
                            >
                                {pendingApprovals.map((exp) => {
                                    const workflow = selectSiteExpenseByKey('select_workflow_indicator', [exp.id]) as any[];
                                    const pmWorkflow = workflow.find(w => w.rolename === 'PM ROLE');
                                    const agmWorkflow = workflow.find(w => w.rolename === 'AGM ROLE');

                                    const pmStatus = pmWorkflow?.status || 'PENDING';
                                    const agmStatus = agmWorkflow?.status || 'PENDING';

                                    const getStatusConfig = (status: string, label: string) => {
                                        if (status === 'APPROVED') return { style: styles.chipGreen, textStyle: styles.chipGreenText, icon: '✓' };
                                        if (status === 'REJECTED') return { style: styles.chipRed, textStyle: styles.chipRedText, icon: '✗' };
                                        return { style: styles.chipOrange, textStyle: styles.chipOrangeText, icon: '...' };
                                    };

                                    const pmConfig = getStatusConfig(pmStatus, 'PM');
                                    const agmConfig = getStatusConfig(agmStatus, 'AGM');

                                    return (
                                        <SafeTouchableOpacity
                                            key={`${exp.id}-${exp.category}`}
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
                                                <Text style={styles.expCat}>{exp.category}</Text>
                                                <Text style={styles.expAmt}>₹{Number(exp.amount).toLocaleString('en-IN')}</Text>
                                            </View>
                                            <Text style={styles.expPurpose}>{exp.project}</Text>
                                            <View style={styles.chipRow}>
                                                <View style={pmConfig.style}>
                                                    <Text style={pmConfig.textStyle}>PM {pmConfig.icon}</Text>
                                                </View>
                                                <View style={agmConfig.style}>
                                                    <Text style={agmConfig.textStyle}>AGM {agmConfig.icon}</Text>
                                                </View>
                                            </View>
                                            <View style={styles.rowBetween}>
                                                <View>
                                                    <Text style={styles.expMeta} numberOfLines={1} ellipsizeMode="tail">
                                                        {truncateText(exp.project, 32)}
                                                    </Text>
                                                    <Text style={styles.expMeta} numberOfLines={1} ellipsizeMode="tail">
                                                        {exp.submittedBy}
                                                    </Text>
                                                </View>
                                                <View style={styles.dateRow}>
                                                    {/* <CalendarIcon color="#6B7280" width={12} height={12} /> */}
                                                    <Text style={styles.cardDateText}>{formatDateDDMMYYYY(exp.date)}</Text>
                                                </View>
                                            </View>
                                        </SafeTouchableOpacity>
                                    );
                                })}





                                {/*  {pendingApprovals.map((exp) => (
                                    <SafeTouchableOpacity
                                        key={`${exp.id}-${exp.docid}-${exp.category}`}
                                        style={styles.expRow}
                                        onPress={() => setSelectedExpenseId(exp.docid)}
                                    >
                                        <View style={styles.rowBetween}>
                                            <Text style={styles.expCat}>{exp.category}</Text>
                                            <Text style={styles.expAmt}>₹{Number(exp.appamt).toLocaleString('en-IN')}</Text>
                                        </View>
                                
                                        <Text style={styles.expPurpose}>{exp.itemremarks}</Text>
                                        <View style={styles.chipRow}>
                                            <View style={styles.chipGreen}><Text style={styles.chipGreenText}>PM ✓</Text></View>
                                            <View style={styles.chipGreen}><Text style={styles.chipGreenText}>AGM ✓</Text></View>
                                        </View>
                                        <View style={styles.rowBetween}>
                                            <View>
                                                <Text style={styles.expMeta} numberOfLines={1} ellipsizeMode="tail">
                                                    {truncateText(exp.projid, 32)}
                                                </Text>
                                                <Text style={styles.expMeta} numberOfLines={1} ellipsizeMode="tail">
                                                    {exp.firstname} ({exp.rolename})
                                                </Text>
                                            </View>
                                            <View style={styles.dateRow}>
                                                
                                                <Text style={styles.cardDateText}>{formatDateDDMMYYYY(exp.expdate)}</Text>
                                            </View>
                                        </View>
                                    </SafeTouchableOpacity>
                                ))} */}


                            </ScrollView>
                        )}
                    </View>

                    <View style={styles.card}>
                        <View style={[styles.rowBetween, { marginBottom: 8 }]}>
                            <Text style={[styles.cardTitle, { marginBottom: 0 }]}>Recent Activity </Text>
                            <View style={styles.countBadge}>
                                <Text style={styles.countBadgeText}>{recentActivityFormatted.length}</Text>
                            </View>
                        </View>
                        {recentActivityFormatted.length === 0 ? (
                            <Text style={styles.noRecordsText}>No records found</Text>
                        ) : (
                            <ScrollView
                                style={styles.recentActivityScroll}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={true}
                                persistentScrollbar={true}
                                contentContainerStyle={{ paddingBottom: 4 }}
                            >
                                {recentActivityFormatted.map((a) => (
                                    <View key={a.id} style={styles.activityRow}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.actId}>{a.docid}</Text>
                                            <Text style={styles.expMeta} numberOfLines={1} ellipsizeMode="tail">
                                                {getUniqueCommaSeparatedValue(a.category)} • ₹{Number(a.totappamt).toLocaleString('en-IN')}
                                            </Text>
                                        </View>
                                        <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                                            <Text style={styles.approvedTxt}>{a.status}</Text>
                                            <Text style={styles.expMeta}>{a.formatted_time}</Text>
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
    banner: { margin: 16, padding: 16, borderRadius: 16, backgroundColor: '#4f46e5' },
    bannerSubRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    bannerSubText: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginLeft: 6 },
    bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
    bannerDesc: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
    statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 8, marginBottom: 10 },
    miniStatCard: { flex: 1, borderRadius: 12, padding: 10 },
    miniStatLabel: { fontSize: 10, color: '#6b7280', marginBottom: 3, textAlign: 'center' },
    miniStatValue: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
    row: { flexDirection: 'row', alignItems: 'center' },
    approvalRow: { flexDirection: 'row', marginHorizontal: 16, gap: 8, marginBottom: 10 },
    approvalCard: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12 },
    approvalIcon: { width: 20, height: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
    approvalNum: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
    approvalLabel: { fontSize: 11, color: '#6b7280' },
    card: {
        backgroundColor: '#fff', borderRadius: 16, padding: 16,
        marginHorizontal: 16, marginBottom: 10,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2,
    },
    cardTitle: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 10 },
    countBadge: { backgroundColor: '#fef9c3', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20, justifyContent: 'center', minHeight: 22 },
    countBadgeText: { fontSize: 11, color: '#a16207', fontWeight: '700' },
    recentActivityScroll: { minHeight: 100, maxHeight: 280 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    iconCircle: { width: 40, height: 40, backgroundColor: '#9333ea', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    cardTitle2: { fontSize: 13, fontWeight: '700', color: '#111827' },
    cardSub: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    viewBtn: { backgroundColor: '#9333ea', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    viewBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
    viewAll: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    flowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    flowChip: { backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, marginHorizontal: 2 },
    flowChipText: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
    arrow: { fontSize: 16, color: '#9ca3af', marginHorizontal: 2 },
    flowSub: { fontSize: 11, color: '#6b7280', marginTop: 6 },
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
    expMeta: { fontSize: 11, color: '#9ca3af', flexShrink: 1 },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    cardDateText: { fontSize: 12, color: '#6b7280' },
    activityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginTop: 6 },
    actId: { fontSize: 13, fontWeight: '600', color: '#111827' },
    approvedTxt: { fontSize: 13, color: '#16a34a', fontWeight: '700' },
    noRecordsText: { fontSize: 12, color: '#9ca3af', marginTop: 8 },
    miniStat: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10 },
    miniStatNum: { fontSize: 20, fontWeight: '500' },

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
