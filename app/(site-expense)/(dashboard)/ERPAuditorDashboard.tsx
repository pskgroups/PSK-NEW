import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, BackHandler, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import ExpenseApprovalDetail from '../(expenses)/ExpenseApprovalDetail';
import FileCheckIcon from '@/components/svg/FileCheckIcon';
import { AlertCircleIcon, BarChart3Icon, BellIcon, ChartIcon, CheckCircleIcon, CheckSquareIcon, ClockIcon, HomeIcon, XCircleIcon } from '@/components/svg';
import AssignTaskDialog from '@/app/(billtrack)/(dashboards)/AssignTaskDialog';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';

import MoneyBagIcon from '@/components/svg/MoneyBagIcon';
import { useUserContext } from '@/context/UserContext';
import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatDate, formatDateslash } from '@/utils/date';
import { refundAmount } from '@/utils/currency';
import { DashboardStats } from '@/types';
import { useRolePermissions } from '@/hooks/useRolePermissions';

interface ERPAuditorDashboardProps {
    currentTab: string;
}

interface PendingApprovals {
    id: string;
    category: string;
    project: string;
    submittedBy: string;
    date: string;
    amount: string;
    rolename: string;
    remarks?: string;
    submittedon: string;
    submittedby: string;
}

interface RecentActivity {
    FIRSTNAME: string;
    ROLENAME: string;
    UNPLANEXPBASICID: string;
    appamt: string;
    approvedon: string;
    appstatus: string;
    partialamount: string;
    status: string;
    transferamt: number;
    DOCID: string;
}

interface Cardstats {
    approvecount: number;
    pendingcount: number;
    rejectedcount: number;
}

interface ExpenseApprovalStats {
    pending: number;
    approved: number;
    rejected: number;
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

export default function ERPAuditorDashboard() {
    const router = useRouter();
    const { user } = useUserContext();
    const { hasPermission } = useRolePermissions();
    const [pendingApprovalsList, setPendingApprovalsList] = useState<PendingApprovals[]>([]);
    const [recentActivityList, setRecentActivityList] = useState<RecentActivity[]>([]);
    const [dashboardStats, setDashboardStats] = useState<Cardstats>({ approvecount: 0, pendingcount: 0, rejectedcount: 0 });
    const [newCurrentTab, setNewCurrentTab] = useState<'dashboard' | 'approvals'>('dashboard');
    const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);


    const [expenseApprovalStats, setExpenseApprovalStats] = useState<ExpenseApprovalStats>({
        pending: 0, approved: 0, rejected: 0,
    });
    const [budgetApprovalCardCount, setBudgetApprovalCardCount] = useState<BudgetApprovalCardCount>({ pendingcount: 0, approvecount: 0, rejectcount: 0 });
    const [showAssignTask, setShowAssignTask] = useState(false);

    const initialdata = [user?.mailid, user?.rolename, user?.rolename, user?.mailid];
    const pendingParams = [user?.mailid, user?.rolename, user?.rolename, user?.mailid, 'ERP AUDIT ROLE'];

    // const expenseApprovalParams = [user?.mailid, 'ERP AUDIT ROLE', user?.rolename, user?.rolename, user?.mailid];
    const expenseApprovalParams = [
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
    const budgetApprovalParams = [
        user?.rolename,
        user?.rolename,
        user?.rolename,
        user?.mailid,
        'ERP AUDIT ROLE',
        user?.rolename,
        user?.rolename,
        user?.mailid,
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
        pendingApprovalListFunc(pendingParams);
        recentActivityListFunc(initialdata);
        dashboardStatsFunc(initialdata);
        expenseApprovalCard(expenseApprovalParams);
        budgetApprovalCard(budgetApprovalParams);
    }, []);

    const expenseApprovalCard = (_data: any) => {
        const countParams = [
            user?.mailid,
            user?.rolename,
            user?.rolename,
            user?.mailid,
            'ERP AUDIT ROLE',
        ];
        const resultCardCount = selectSiteExpenseByKey("select_erpaudit_expense_count", countParams) as ExpenseApprovalStats[];
        if (resultCardCount && resultCardCount.length > 0) {
            setExpenseApprovalStats({
                pending: Number(resultCardCount[0].pending ?? 0),
                approved: Number(resultCardCount[0].approved ?? 0),
                rejected: Number(resultCardCount[0].rejected ?? 0),
            });
        } else {
            setExpenseApprovalStats({ pending: 0, approved: 0, rejected: 0 });
        }
    }

    const budgetApprovalCard = (data: any) => {
        const resultCardCount = selectSiteExpenseByKey("Select_BudgetList_Card_Count", data) as BudgetApprovalCardCount[];
        if (resultCardCount && resultCardCount.length > 0) {
            setBudgetApprovalCardCount({
                pendingcount: resultCardCount[0].pendingcount ?? 0,
                approvecount: resultCardCount[0].approvecount ?? 0,
                rejectcount: resultCardCount[0].rejectcount ?? 0,
            });
        }
    }

    const pendingApprovalListFunc = (data: any) => {
        const resultCardCount = selectSiteExpenseByKey("Select_ERPAuditor_Expense_Pending", data) as PendingApprovals[];
        setPendingApprovalsList(resultCardCount || []);
    }

    const recentActivityListFunc = (data: any) => {
        const resultCardCount = selectSiteExpenseByKey("Select_ERPAuditor_Expense_Recent_Activity", data) as RecentActivity[];
        setRecentActivityList(resultCardCount || []);
    }

    const dashboardStatsFunc = (data: any) => {
        const resultCardCount = selectSiteExpenseByKey("Select_ERPAuditor_Dashboard_Stats", data) as Cardstats[];
        if (resultCardCount && resultCardCount.length > 0) {
            setDashboardStats(resultCardCount[0]);
        }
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

    console.log('user?.rolename,', user?.rolename);

    return (
        <>
            <View style={styles.container}>
                {newCurrentTab === 'dashboard' && (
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
                )}
                <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                    <View style={styles.banner}>
                        <View style={styles.bannerSubRow}>
                            <FileCheckIcon width={15} height={15} color="#ffffff" />
                            <Text style={styles.bannerSub}>ERP Auditor Dashboard</Text>
                        </View>
                        <Text style={styles.bannerTitle}>Administrative Expenses</Text>
                        <Text style={styles.bannerDesc}>Administrative expense approval authority</Text>
                    </View>

                     {/* Adhoc Tasks - MD only */}
                     {hasPermission('EXPENSE', 'H-ADC TASK') && (
                        <View style={[styles.moduleCard, styles.mdCard, { marginHorizontal: 8 , marginBottom: 8}]}>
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
                                onPress={() => router.push({ pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList', params: { moduleType: 'ERP AUDIT ROLE' } })}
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
                                        status: 'all',
                                        userrole: 'ERP AUDIT ROLE'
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
                                    params: { status: 'pending', userrole: 'PM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{expenseApprovalStats.pending}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'approved', userrole: 'PM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#166534' }]}>{expenseApprovalStats.approved}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                    params: { status: 'rejected', userrole: 'PM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{expenseApprovalStats.rejected}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>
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
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'all', userrole: 'ERP AUDIT ROLE' }
                                })}
                            >
                                <Text style={styles.viewBtnText}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        <View style={[styles.statsRow, { marginTop: 12 }]}>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fef9c3' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'PENDING', userrole: 'ERP AUDIT ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{budgetApprovalCardCount.pendingcount}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'APPROVED', userrole: 'ERP AUDIT ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#166534' }]}>{budgetApprovalCardCount.approvecount}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'REJECTED', userrole: 'ERP AUDIT ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{budgetApprovalCardCount.rejectcount}</Text>
                                <Text style={[styles.miniStatLabel, { color: '#dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>
                        </View>
                    </View>

                    <View style={[styles.card, { backgroundColor: '#ecfeff', borderWidth: 2, borderColor: '#a5f3fc' }]}>
                        <Text style={styles.cardTitle}>Your Position in Approval Flow</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            <View style={styles.flowRow}>
                                {['Exec', 'PM ', 'AGM', 'ERP Aud (You)', 'HO Admin', 'HO Acct'].map((item, i) =>
                                    item === '›' ? <Text key={i} style={styles.arrow}>&#8230;</Text> : (
                                        <View key={i} style={[styles.chip, item.includes('You') && { backgroundColor: '#0891b2' }, item.includes('✓') && { backgroundColor: '#dcfce7' }]}>
                                            <Text style={[styles.chipText, item.includes('You') && { color: '#fff' }, item.includes('✓') && { color: '#166534' }]}>{item}</Text>
                                        </View>
                                    )
                                )}
                            </View>
                        </ScrollView>
                        <Text style={styles.flowSub}>Administrative Expense Approval - Team 3</Text>
                    </View>

                    <View style={{ height: 1 }} />

                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <View style={styles.cardTitleRow}>
                                <CheckSquareIcon width={20} height={20} color="#ea580c" />
                                <Text style={styles.cardTitle}>Pending Audit Review</Text>
                            </View>
                            {pendingApprovalsList.length > 0 && (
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
                            )}

                        </View>
                        {pendingApprovalsList.length > 0 ? (
                            <ScrollView
                                style={[
                                    styles.pendingAuditListScroll,
                                    pendingApprovalsList.length > 2 && styles.pendingAuditListScrollCapped,
                                ]}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={pendingApprovalsList.length > 2}
                                persistentScrollbar={true}
                                contentContainerStyle={styles.pendingAuditListContent}
                            >
                                {pendingApprovalsList.map((exp) => {
                                    const workflow = selectSiteExpenseByKey('select_workflow_indicator', [exp.id]) as any[];
                                    const pmWorkflow = workflow?.find(w => w.rolename === 'PM ROLE');
                                    const agmWorkflow = workflow?.find(w => w.rolename === 'AGM ROLE');

                                    const pmStatus = pmWorkflow?.status || 'PENDING';
                                    const agmStatus = agmWorkflow?.status || 'PENDING';

                                    const getStatusConfig = (status: string) => {
                                        if (status === 'APPROVED') return { style: styles.chipGreen, textStyle: styles.chipGreenText, };
                                        if (status === 'REJECTED') return { style: styles.chipRed, textStyle: styles.chipRedText, };
                                        return { style: styles.chipOrange, textStyle: styles.chipOrangeText, };
                                    };

                                    const pmConfig = getStatusConfig(pmStatus);
                                    const agmConfig = getStatusConfig(agmStatus);

                                    return (
                                        <SafeTouchableOpacity
                                            key={exp.id}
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
                                                <Text style={styles.expAmt}>₹{refundAmount(Number(exp.amount))}</Text>
                                            </View>
                                            <Text style={styles.meta}>{exp.remarks}</Text>
                                            <View style={styles.chipRow}>
                                                <View style={pmConfig.style}><Text style={pmConfig.textStyle}>PM</Text></View>
                                                <View style={agmConfig.style}><Text style={agmConfig.textStyle}>AGM</Text></View>
                                                <View style={styles.chipblue}><Text style={styles.chipBlueText}>ERP Aud (You) </Text></View>
                                            </View>
                                            <View style={styles.rowBetween}>
                                                <Text style={styles.meta}>{exp.project}{exp.submittedby}</Text>
                                                <Text style={styles.meta}>{formatDate(exp.submittedon)}</Text>
                                            </View>
                                        </SafeTouchableOpacity>
                                    );
                                })}
                            </ScrollView>
                        ) : (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#fee2e2' }]}>
                                    <AlertCircleIcon width={20} height={20} color="#b91c1c" />
                                </View>
                                <Text style={styles.emptyTitle}>No pending expenses</Text>
                                <Text style={styles.emptySubtitle}>New requests will appear here when submitted.</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Recent Audit Activity</Text>
                        {recentActivityList.length > 0 ? (
                            <ScrollView
                                style={[
                                    styles.recentActivityListScroll,
                                    recentActivityList.length > 3 && styles.recentActivityListScrollCapped,
                                ]}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={recentActivityList.length > 3}
                                persistentScrollbar={true}
                                contentContainerStyle={styles.recentActivityListContent}
                            >
                                {recentActivityList.map((a, index) => (
                                    <View key={index} style={styles.activityItem}>
                                        <View style={styles.rowBetween}>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.activityMainText}>{a.DOCID} </Text>
                                                <Text style={[styles.activityMainText, { fontWeight: '700' }]}>₹{refundAmount(Number(a.appamt ?? 0))}</Text>
                                            </View>
                                            <View style={styles.activityRight}>
                                                <Text
                                                    style={[
                                                        styles.activityActionText,
                                                        { color: a.appstatus === 'Approved' ? '#16a34a' : '#d97706' },
                                                    ]}
                                                >
                                                    {a.appstatus}
                                                </Text>
                                                <Text style={styles.activityTimeText}>{formatDateslash(a.approvedon)}</Text>
                                            </View>
                                        </View>
                                        {a.transferamt > 0 && (
                                            <View
                                                style={[
                                                    styles.transferNotice,
                                                    a.status?.toLowerCase() === 'partial'
                                                        ? styles.transferNoticePartial
                                                        : styles.transferNoticeFull,
                                                ]}
                                            >
                                                <View style={styles.transferNoticeRow}>
                                                    <MoneyBagIcon width={20} height={20} color="black" fill="yellow" />
                                                    <Text
                                                        style={[
                                                            styles.transferNoticeText,
                                                            a.status?.toLowerCase() === 'partial'
                                                                ? styles.transferNoticeTextPartial
                                                                : styles.transferNoticeTextFull,
                                                        ]}
                                                    >
                                                        {a.status === 'Full' ? 'Full' : 'Partial'} Transfer: ₹{refundAmount(Number(a.transferamt ?? 0))}
                                                        {a.status?.toLowerCase() === 'partial' ? ' (Partial payment completed)' : ''}
                                                    </Text>
                                                </View>
                                            </View>
                                        )}
                                    </View>
                                ))}
                            </ScrollView>
                        ) : (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#fee2e2' }]}>
                                    <AlertCircleIcon width={20} height={20} color="#b91c1c" />
                                </View>
                                <Text style={styles.emptyTitle}>No recent audit activity</Text>
                                <Text style={styles.emptySubtitle}>New requests will appear here when submitted.</Text>
                            </View>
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
            <AssignTaskDialog
                open={showAssignTask}
                onClose={() => setShowAssignTask(false)}
                moduleType="ERP AUDIT ROLE"
            />
        </>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    banner: { margin: 8, padding: 16, borderRadius: 16, backgroundColor: '#0e7490' },
    bannerSubRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4, gap: 6 },
    bannerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
    bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginBottom: 4 },
    bannerDesc: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
    statsRow: { flexDirection: 'row', marginHorizontal: 16, gap: 8, marginBottom: 10 },
    miniStat: {
        flex: 1,
        borderRadius: 12,
        padding: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb',
        alignItems: 'center',
    },
    miniStatLabel: { fontSize: 10, color: '#6b7280', marginBottom: 3 },
    miniStatVal: { fontSize: 16, fontWeight: '700' },
    approvalRow: { flexDirection: 'row', marginHorizontal: 16, gap: 8, marginBottom: 10 },
    approvalCard: { flex: 1, alignItems: 'center', padding: 12, borderRadius: 12 },
    approvalNum: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
    approvalLabel: { fontSize: 11, color: '#6b7280' },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginHorizontal: 8, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
    cardTitle: { fontSize: 13, fontWeight: '700', color: '#111827' },
    cardTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    viewAll: { fontSize: 12, color: '#2563eb', fontWeight: '600' },
    flowRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
    chip: { backgroundColor: '#f3f4f6', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8, marginHorizontal: 2 },
    chipText: { fontSize: 11, color: '#6b7280', fontWeight: '600' },
    arrow: { fontSize: 16, color: '#9ca3af', marginHorizontal: 2 },
    flowSub: { fontSize: 11, color: '#6b7280', marginTop: 6 },
    compLabel: { fontSize: 12, color: '#374151' },
    compStatus: { fontSize: 12, fontWeight: '700' },
    progressBar: { height: 6, backgroundColor: '#f3f4f6', borderRadius: 3, marginTop: 4, overflow: 'hidden' },
    progressFill: { height: 6, borderRadius: 3 },
    expRow: { backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginTop: 8 },
    expCat: { fontSize: 13, fontWeight: '700', color: '#111827' },
    expAmt: { fontSize: 13, fontWeight: '700', color: '#111827' },
    meta: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
    chipRow: { flexDirection: 'row', gap: 6, marginVertical: 6 },
    chipGreen: { backgroundColor: '#dcfce7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipblue: { backgroundColor: '#0891B2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipGreenText: { fontSize: 10, color: '#166534', fontWeight: '700' },
    chipBlueText: { fontSize: 10, color: '#ffffff', fontWeight: '700' },
    chipOrange: { backgroundColor: '#fff7ed', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipOrangeText: { fontSize: 10, color: '#9a3412', fontWeight: '700' },
    chipRed: { backgroundColor: '#fef2f2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
    chipRedText: { fontSize: 10, color: '#991b1b', fontWeight: '700' },
    activityItem: { padding: 8, backgroundColor: '#f9fafb', borderRadius: 10, marginTop: 8 },
    pendingAuditListScroll: { marginTop: 2 },
    pendingAuditListScrollCapped: { maxHeight: 215 },
    pendingAuditListContent: { paddingBottom: 4 },
    recentActivityListScroll: { marginTop: 2 },
    recentActivityListScrollCapped: { maxHeight: 245 },
    recentActivityListContent: { paddingBottom: 4 },
    activityMainText: { fontSize: 14, color: '#111827' },
    activitySubText: { fontSize: 12, color: '#4b5563', marginTop: 2 },
    activityRight: { alignItems: 'flex-end', marginLeft: 8 },
    activityActionText: { fontSize: 14, fontWeight: '600' },
    activityTimeText: { fontSize: 12, color: '#6b7280', marginTop: 2 },
    transferNotice: { marginTop: 8, paddingTop: 8, borderTopWidth: 1 },
    transferNoticeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 },
    transferNoticeFull: { borderTopColor: '#bbf7d0' },
    transferNoticePartial: { borderTopColor: '#fde68a' },
    transferNoticeText: { fontSize: 12, flexShrink: 1, flexWrap: 'wrap' },
    transferNoticeTextFull: { color: '#15803d' },
    transferNoticeTextPartial: { color: '#b45309' },
    emptyCardState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 24,
        paddingHorizontal: 12,
        gap: 8,
    },
    emptyIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyTitle: {
        fontSize: 13,
        fontWeight: '600',
        color: '#111827',
        textAlign: 'center',
    },
    emptySubtitle: {
        fontSize: 11,
        color: '#6b7280',
        textAlign: 'center',
    },

    row: { flexDirection: 'row', alignItems: 'center' },
    iconCircle: { width: 40, height: 40, backgroundColor: '#9333ea', borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    cardTitle2: { fontSize: 13, fontWeight: '700', color: '#111827' },
    cardSub: { fontSize: 11, color: '#9ca3af', marginTop: 1 },
    viewBtn: { backgroundColor: '#9333ea', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
    viewBtnText: { color: '#fff', fontSize: 11, fontWeight: '700' },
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
