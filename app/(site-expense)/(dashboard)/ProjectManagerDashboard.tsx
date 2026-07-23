import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { InteractionManager, View, Text, TouchableOpacity, FlatList, ScrollView, StyleSheet, BackHandler, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import ExpenseApprovalDetail from '../(expenses)/ExpenseApprovalDetail';
import { AlertCircleIcon, AlertTriangleIcon, CheckSquareIcon, BookOpenIcon, PlusIcon, TrendingUpIcon, HomeIcon, ChartIcon, WalletIcon, BellIcon, BarChart3Icon } from '@/components/svg';
import AssignTaskDialog from '@/app/(billtrack)/(dashboards)/AssignTaskDialog';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';

import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { formatDate, formatRelativeTime } from '@/utils/date';
import { refundAmount } from '@/utils/currency';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { DashboardStats } from '@/types';

interface ProjectManagerDashboardProps {
    currentTab: string;
    onTabChange: (tab: string) => void;
}

interface ExpenseApprovalStats {
    pending: number;
    approved: number;
    rejected: number;
}

interface PendingExpense {
    id: string;
    category: string;
    project: string;
    submittedBy: string;
    date: string;
    amount: string;
}

interface StatsCounts {
    total: number;
}
interface StatsThismonthCounts {
    thismonth: number;
}

interface StatsCountsHappay {
    happaybal: number;
}

interface Project {
    name: string;
    spent: string;
    expenses: number;
    lastExpense: string;
}

interface RECENT_TXNS {
    id: string;
    description: string;
    amount: string;
    date: string;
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

// Static data outside component to avoid re-creation on every render
// const RECENT_TXNS = [
//     { id: 'TXN-5012', description: 'Cement Purchase - Site A', amount: '-₹45,000', date: '28 Jan, 10:30 AM', status: 'completed' },
//     { id: 'TXN-5011', description: 'Labor Payment - Weekly', amount: '-₹1,25,000', date: '27 Jan, 03:45 PM', status: 'completed' },
//     { id: 'TXN-5010', description: 'Budget Allocation', amount: '+₹2,00,000', date: '26 Jan, 09:15 AM', status: 'completed' },
//     { id: 'TXN-5009', description: 'Equipment Rental', amount: '-₹18,500', date: '26 Jan, 11:20 AM', status: 'pending' },
// ];

const LIST_SECTIONS = [
    { id: 'approval' }, { id: 'budget' }, { id: 'pending' }, { id: 'stats' },
    { id: 'projects' }, { id: 'transactions' }, { id: 'actions' }, { id: 'erp' },
];

type ProjectManagerTabs = 'dashboard' | 'expenseSubmission' | 'happayWallet';

export default function ProjectManagerDashboard() {
    const router = useRouter();
    const { user, newRole } = useUserContext();
    const [expenseApprovalStats, setExpenseApprovalStats] = useState<ExpenseApprovalStats>({
        pending: 0, approved: 0, rejected: 0,
    });
    const [pendingExpenses, setPendingExpenses] = useState<PendingExpense[]>([]);
    const [statsCounts, setStatsCounts] = useState<StatsCounts>({ total: 0 });
    const [statsThismonthCounts, setStatsThismonthCounts] = useState<StatsThismonthCounts>({ thismonth: 0 });
    const [statsCountsHappay, setStatsCountsHappay] = useState<StatsCountsHappay>({ happaybal: 0 });
    const [projects, setProjects] = useState<Project[]>([]);
    const [recentTransactions, setRecentTransactions] = useState<RECENT_TXNS[]>([]);
    const [budgetApprovalCardCount, setBudgetApprovalCardCount] = useState<BudgetApprovalCardCount>({ pendingcount: 0, approvecount: 0, rejectcount: 0 });
    const [newCurrentTab, setNewCurrentTab] = useState<ProjectManagerTabs>('dashboard');
    const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
    const [showAssignTask, setShowAssignTask] = useState(false);
    const { hasPermission } = useRolePermissions();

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
        if (!user?.mailid || !user?.rolename) {
            return;
        }
        InteractionManager.runAfterInteractions(() => {
            const params = [user.mailid, user.rolename, user.rolename, user.rolename, user.mailid];
            const cparams = [user.mailid, user.rolename, user.rolename, user.mailid];
            const budgetparams = [user?.rolename, user?.rolename, user?.rolename, user?.mailid,
                'PM ROLE', user?.rolename, user?.rolename, user?.mailid,
            user?.rolename,
            ];

            const expenseApprovalStatsParams = [
                user?.rolename, user?.rolename, user?.rolename, user?.rolename,
                user?.mailid, user?.rolename, user?.rolename, user?.rolename,
                user?.mailid, user?.rolename, user?.rolename,
            ];

            setExpenseApprovalStats(
                selectSiteExpenseByKey('select_pm_role_expense_counts', expenseApprovalStatsParams)[0]
                ?? { pending: 0, approved: 0, rejected: 0 }
            );
            setBudgetApprovalCardCount(
                selectSiteExpenseByKey('Select_BudgetList_Card_Count', budgetparams)[0]
                ?? { pendingcount: 0, approvecount: 0, rejectcount: 0 }
            );
            setPendingExpenses(
                selectSiteExpenseByKey('select_pm_role_pending_expenses', params) ?? []
            );
            setStatsCounts(
                selectSiteExpenseByKey('select_pm_role_stats_counts', cparams)[0]
                ?? { total: 0 }
            );
            setStatsThismonthCounts(
                selectSiteExpenseByKey('select_pm_role_stats_thismonth_counts', cparams)[0]
                ?? { thismonth: 0 }
            );
            setStatsCountsHappay(
                selectSiteExpenseByKey('select_pm_role_stats_happay', cparams)[0]
                ?? { happaybal: 0 }
            );
            setProjects(
                selectSiteExpenseByKey('select_pm_role_my_projects', cparams) ?? []
            );
            setRecentTransactions(
                (selectSiteExpenseByKey('select_pm_role_recent_transactions', [
                    user.mailid,      // for pu join
                    user.rolename,    // da.arolename
                    user.rolename,    // role check
                    user.rolename,    // role check
                    user.mailid       // final pu check
                ]
                ) ?? [])
            );
        });
    }, [user?.mailid, user?.rolename]);

    // ─── Project row renderer ────────────────────────────────────────────────
    const renderProjectItem = useCallback(({ item: p }: { item: Project }) => (
        <View style={styles.projectRow}>
            <View style={styles.projectNameRow}>
                <View style={styles.projectNameWrap}>
                    <Text style={styles.projectName} numberOfLines={5}>{p.name}</Text>
                </View>
                <View style={styles.expBadge}>
                    <Text style={styles.expBadgeText}>{p.expenses} Expenses</Text>
                </View>
            </View>
            <View style={styles.rowBetween}>
                <View>
                    <Text style={styles.projMeta}>Total Spent</Text>
                    <Text style={[styles.projValue, { color: '#ea580c' }]}>{refundAmount(p.spent)}</Text>
                </View>
                <View>
                    <Text style={styles.projMeta}>Last Expense</Text>
                    <Text style={styles.projValue}>{formatRelativeTime(p.lastExpense)}</Text>
                </View>
            </View>
        </View>
    ), []);

    // ─── Section renderer ────────────────────────────────────────────────────
    const renderSection = useCallback(({ item }: { item: { id: string } }) => {
        switch (item.id) {

            case 'approval':
                return (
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
                                        userrole: 'PM ROLE'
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
                );

            case 'budget':
                return (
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
                                    params: { status: 'all', userrole: 'PM ROLE' }
                                })}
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
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'PENDING', userrole: 'PM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#854d0e' }]}>{budgetApprovalCardCount.pendingcount}</Text>
                                <Text style={[styles.miniStatLabel, { color: 'a16207' }]}>Pending</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#dcfce7' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'APPROVED', userrole: 'PM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#166534' }]}>{budgetApprovalCardCount.approvecount}</Text>
                                <Text style={[styles.miniStatLabel, { color: '15803d' }]}>Approved</Text>
                            </SafeTouchableOpacity>
                            <SafeTouchableOpacity
                                style={[styles.miniStat, { backgroundColor: '#fee2e2' }]}
                                onPress={() => router.navigate({
                                    pathname: '/(site-expense)/(budget)/BudgetApproval',
                                    params: { status: 'REJECTED', userrole: 'PM ROLE' }
                                })}
                            >
                                <Text style={[styles.miniStatNum, { color: '#991b1b' }]}>{budgetApprovalCardCount.rejectcount}</Text>
                                <Text style={[styles.miniStatLabel, { color: 'dc2626' }]}>Rejected</Text>
                            </SafeTouchableOpacity>


                        </View>
                    </View>
                );

            case 'pending':
                return (
                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <View style={[styles.row, styles.sectionTitleRow]}>
                                <Text style={[styles.sectionTitle, styles.sectionTitleInline]}>Pending Expenses</Text>
                                <View style={styles.countBadge}>
                                    <Text style={styles.countBadgeText}>{expenseApprovalStats.pending}</Text>
                                </View>
                            </View>
                            <SafeTouchableOpacity onPress={() => router.navigate({
                                pathname: '/(site-expense)/(expenses)/ExpenseApproval',
                                params: { status: 'pending', userrole: 'PM ROLE' }
                            })}>
                                <Text style={styles.viewAll}>View All</Text>
                            </SafeTouchableOpacity>
                        </View>
                        {pendingExpenses.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#fee2e2' }]}>
                                    <AlertCircleIcon width={20} height={20} color="#b91c1c" />
                                </View>
                                <Text style={styles.emptyTitle}>No pending expenses</Text>
                                <Text style={styles.emptySubtitle}>New requests will appear here when submitted.</Text>
                            </View>
                        ) : (
                            pendingExpenses.map((exp) => (
                                <SafeTouchableOpacity
                                    key={exp.id}
                                    style={styles.pendingRow}
                                    // onPress={() => router.navigate({ pathname: '/(site-expense)/(expenses)/ExpenseApproval', 
                                    //     params: { status: 'pending', userrole: 'PM ROLE' } })}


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
                                    <View style={styles.pendingIcon}>
                                        <AlertCircleIcon width={20} height={20} color="#fff" />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.pendingCategory} numberOfLines={1}>{exp.category}</Text>
                                        <Text style={styles.pendingMeta}>{exp.project}</Text>
                                        <Text style={styles.pendingMeta}>{exp.submittedBy} • {formatDate(exp.date)}</Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={styles.pendingAmount}>₹{refundAmount(exp.amount)}</Text>
                                        <Text style={{ fontSize: 16, color: '#9ca3af' }}>›</Text>
                                    </View>
                                </SafeTouchableOpacity>
                            ))
                        )}
                    </View>
                );

            case 'stats':
                return (
                    <View style={styles.statsGrid}>
                        <View style={styles.statsRow2}>
                            <View style={[styles.statCard, { backgroundColor: '#fff7ed' }]}>
                                <Text style={styles.statBoxLabel}>Total Expenses</Text>
                                <Text style={[styles.statBoxValue, { color: '#ea580c' }]}>₹{refundAmount(statsCounts.total)}</Text>
                            </View>
                            <View style={[styles.statCard, { backgroundColor: '#eff6ff' }]}>
                                <Text style={styles.statBoxLabel}>This Month</Text>
                                <Text style={[styles.statBoxValue, { color: '#2563eb' }]}>₹{refundAmount(statsThismonthCounts.thismonth)}</Text>
                            </View>
                        </View>
                        <View style={styles.statsRow2}>
                            <View style={[styles.statCard, { backgroundColor: '#f0fdf4' }]}>
                                <Text style={styles.statBoxLabel}>Happay Balance</Text>
                                <Text style={[styles.statBoxValue, { color: '#16a34a' }]}>₹{refundAmount(statsCountsHappay.happaybal)}</Text>
                            </View>
                            <View style={[styles.statCard, { backgroundColor: '#faf5ff' }]}>
                                <Text style={styles.statBoxLabel}>Pending Approvals</Text>
                                <Text style={[styles.statBoxValue, { color: '#9333ea' }]}>{expenseApprovalStats.pending}</Text>
                            </View>
                        </View>
                    </View>
                );

            case 'projects':
                return (
                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>My Projects</Text>
                            <View style={styles.countBadge}>
                                <Text style={styles.countBadgeText}>{projects.length}</Text>
                            </View>
                        </View>
                        {projects.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#eff6ff' }]}>
                                    <BookOpenIcon width={20} height={20} color="#1d4ed8" />
                                </View>
                                <Text style={styles.emptyTitle}>No projects found</Text>
                                <Text style={styles.emptySubtitle}>Projects assigned to you will be listed here.</Text>
                            </View>
                        ) : (
                            <ScrollView
                                style={styles.projectsScroll}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={true}
                                persistentScrollbar={true}
                                contentContainerStyle={{ paddingBottom: 4 }}
                            >
                                {projects.map((p, index) => (
                                    <View key={`project-${index}`} style={styles.projectRow}>
                                        <View style={styles.projectNameRow}>
                                            <View style={styles.projectNameWrap}>
                                                <Text style={styles.projectName} numberOfLines={2}>{p.name}</Text>
                                            </View>
                                            <View style={styles.expBadge}>
                                                <Text style={styles.expBadgeText}>{p.expenses} Expenses</Text>
                                            </View>
                                        </View>
                                        <View style={styles.rowBetween}>
                                            <View>
                                                <Text style={styles.projMeta}>Total Spent</Text>
                                                <Text style={[styles.projValue, { color: '#ea580c' }]}>{refundAmount(p.spent)}</Text>
                                            </View>
                                            <View>
                                                <Text style={styles.projMeta}>Last Expense</Text>
                                                <Text style={styles.projValue}>{formatRelativeTime(p.lastExpense)}</Text>
                                            </View>
                                        </View>
                                    </View>
                                ))}
                            </ScrollView>
                        )}
                    </View>
                );

            case 'transactions':
                return (
                    <View style={styles.card}>
                        <View style={styles.rowBetween}>
                            <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>Recent Transactions</Text>
                            <View style={styles.countBadge}>
                                <Text style={styles.countBadgeText}>{recentTransactions.length}</Text>
                            </View>
                        </View>
                        {recentTransactions.length === 0 ? (
                            <View style={styles.emptyCardState}>
                                <View style={[styles.emptyIconCircle, { backgroundColor: '#ffedd5' }]}>
                                    <TrendingUpIcon width={20} height={20} color="#ea580c" />
                                </View>
                                <Text style={styles.emptyTitle}>No recent transactions</Text>
                                <Text style={styles.emptySubtitle}>Your latest expenses and reimbursements will appear here.</Text>
                            </View>
                        ) : (
                            <ScrollView
                                style={styles.transactionsScroll}
                                nestedScrollEnabled={true}
                                showsVerticalScrollIndicator={true}
                                persistentScrollbar={true}
                                contentContainerStyle={{ paddingBottom: 4 }}
                            >
                                {recentTransactions.map((txn) => {
                                    const amountStr = String((txn as any)?.amount ?? '');
                                    const isPlus = amountStr.startsWith('+');
                                    return (
                                        <View key={txn.id} style={styles.txnRow}>
                                            <View style={[styles.txnIcon, { backgroundColor: isPlus ? '#dcfce7' : '#ffedd5' }]}>
                                                <Text style={{ fontSize: 16, color: isPlus ? '#16a34a' : '#ea580c' }}>₹</Text>
                                            </View>
                                            <View style={styles.txnContent}>
                                                <View style={styles.txnDescRow}>
                                                    <Text style={styles.txnDesc} numberOfLines={2}>{txn.description}</Text>
                                                    <Text style={[styles.txnAmount, { color: isPlus ? '#16a34a' : '#111827' }]}>
                                                        ₹{refundAmount(amountStr)}
                                                    </Text>
                                                </View>
                                                <View style={styles.rowBetween}>
                                                    <Text style={styles.txnDate}>{txn.date}</Text>
                                                    <View style={[styles.txnStatusBadge, txn.status === 'pending' ? styles.txnStatusPending : styles.txnStatusCompleted]}>
                                                        <Text style={[styles.txnStatusText, txn.status === 'pending' ? { color: '#854d0e' } : { color: '#166534' }]}>
                                                            {txn.status === 'pending' ? 'Pending' : 'Completed'}
                                                        </Text>
                                                    </View>
                                                </View>
                                            </View>
                                        </View>
                                    );
                                })}
                            </ScrollView>
                        )}
                    </View>
                );

            case 'actions':
                return (
                    <View style={styles.actionsRow}>
                        <SafeTouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#2563eb' }]}
                            onPress={() => router.navigate({ pathname: '/(site-expense)/(expenses)/ExpenseSubmission' })}
                        >
                            <View style={styles.actionIcon}><PlusIcon width={20} height={20} color="#ffffff" /></View>
                            <Text style={styles.actionLabel} numberOfLines={1}>Submit Expense</Text>
                        </SafeTouchableOpacity>
                        <SafeTouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#374151' }]}
                            onPress={() => router.navigate({ pathname: '/(site-expense)/(daybook)/Daybook' })}
                        >
                            <View style={styles.actionIcon}><BookOpenIcon width={20} height={20} color="#ffffff" /></View>
                            <Text style={styles.actionLabel}>Day Book</Text>
                        </SafeTouchableOpacity>
                        <SafeTouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#9333ea' }]}
                            onPress={() => router.navigate({ pathname: '/(site-expense)/(analytics)/Analytics' })}
                        >
                            <View style={styles.actionIcon}><TrendingUpIcon width={20} height={20} color="#ffffff" /></View>
                            <Text style={styles.actionLabel}>Reports</Text>
                        </SafeTouchableOpacity>
                    </View>
                );

            case 'erp':
                return (
                    <View style={[styles.card, { backgroundColor: '#f0fdf4', flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
                        <View style={[styles.iconCircle, { backgroundColor: '#16a34a' }]}>
                            <TrendingUpIcon width={20} height={20} color="#ffffff" />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.cardTitle2}>ERP Integration Active</Text>
                            <Text style={styles.cardSub}>Last synced: 2 mins ago</Text>
                        </View>
                        <View style={styles.greenDot} />
                    </View>
                );

            default:
                return null;
        }
    }, [expenseApprovalStats, pendingExpenses, statsCounts, statsCountsHappay, budgetApprovalCardCount, projects, recentTransactions, router, renderProjectItem]);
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
                {/* )} */}
                <FlatList
                    style={styles.container}
                    data={LIST_SECTIONS}
                    keyExtractor={(item) => item.id}
                    renderItem={renderSection}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    ListHeaderComponent={
                        <View style={{ gap: 10, marginTop: 10 }}>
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
                        </View>
                    }
                />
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
                                params: { status: 'all', userrole: 'PM ROLE' },
                            })
                        }
                    >
                        <View style={styles.badgeContainer}>
                            <Text style={styles.navIcon}>
                                <CheckSquareIcon width={20} height={20} color={newCurrentTab === 'expenseSubmission' ? '#2563eb' : '#6b7280'} />
                            </Text>
                            {/* <View style={styles.badge}><Text style={styles.badgeText}>3</Text></View> */}
                        </View>
                        <Text style={styles.navLabel}>Approvals</Text>
                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                        style={styles.navItem}
                        onPress={() =>
                            router.navigate('/(site-expense)/(wallet)/HappayWallet' as any)
                        }
                    >
                        <Text style={styles.navIcon}>
                            <WalletIcon width={20} height={20} color={newCurrentTab === 'happayWallet' ? '#2563eb' : '#6b7280'} />
                        </Text>
                        <Text style={styles.navLabel}>Happay</Text>
                    </SafeTouchableOpacity>
                </View>
                {/* 
                {selectedExpenseId && (
                    <Modal
                        visible={!!selectedExpenseId}
                        animationType="slide"
                        onRequestClose={() => setSelectedExpenseId(null)}
                    >
                        <ExpenseApprovalDetail
                            expenseId={selectedExpenseId}
                            userRole={newRole || user?.rolename || ''}
                            userName={user?.firstname || ''}
                            onClose={() => setSelectedExpenseId(null)}
                        />
                    </Modal>
                )} */}
            </View>
            <AssignTaskDialog
                open={showAssignTask}
                onClose={() => setShowAssignTask(false)}
                moduleType="PM ROLE"
            />
        </>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    listContent: { paddingBottom: 0 },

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
    miniStat: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 10 },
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
    pendingIcon: { width: 40, height: 40, backgroundColor: '#f0b100', borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    pendingCategory: { fontSize: 13, fontWeight: '500', color: '#111827' },
    pendingMeta: { fontSize: 11, color: '#6b7280', marginTop: 1 },
    pendingAmount: { fontSize: 13, fontWeight: '500', color: '#111827' },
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
    statsGrid: { marginHorizontal: 8, marginBottom: 8 },
    statsRow2: { flexDirection: 'row', gap: 10, marginBottom: 10 },
    statCard: {
        flex: 1, borderRadius: 12, padding: 14, minHeight: 72,
        elevation: 0.5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 2,
    },
    statBoxLabel: { fontSize: 11, color: '#6b7280', marginBottom: 4 },
    statBoxValue: { fontSize: 20, fontWeight: '500' },
    // ── Projects ─────────────────────────────────────────────────────────────
    projectsScroll: {
        minHeight: 100,   // always shows at least one row
        maxHeight: 280,   // ~2.5 rows; scrollable beyond this
    },
    transactionsScroll: {
        minHeight: 100,
        maxHeight: 280,
    },
    projectRow: { backgroundColor: '#eff6ff', borderRadius: 12, padding: 12, marginBottom: 8 },
    projectNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    projectNameWrap: { flex: 1, marginRight: 8, minWidth: 0 },
    projectName: { fontSize: 13, fontWeight: '500', color: '#111827' },
    expBadge: { flexShrink: 0, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
    expBadgeText: { fontSize: 11, color: '#1d4ed8', fontWeight: '600' },
    projMeta: { fontSize: 11, color: '#9ca3af' },
    projValue: { fontSize: 14, fontWeight: '500', color: '#374151' },
    txnRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginBottom: 6 },
    txnIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    txnContent: { flex: 1, minWidth: 0 },
    txnDescRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
    txnDesc: { flex: 1, minWidth: 0, fontSize: 13, color: '#111827', fontWeight: '500', marginRight: 8 },
    txnDate: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
    txnAmount: { fontSize: 13, fontWeight: '500', flexShrink: 0 },
    txnStatusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, minWidth: 70, alignItems: 'center', justifyContent: 'center' },
    txnStatusPending: { backgroundColor: '#fef3c7' },
    txnStatusCompleted: { backgroundColor: '#dcfce7' },
    txnStatusText: { fontSize: 11, fontWeight: '500' },
    actionsRow: { flexDirection: 'row', gap: 10, marginHorizontal: 8, marginBottom: 8 },
    actionBtn: { flex: 1, alignItems: 'center', padding: 14, borderRadius: 14 },
    actionIcon: { marginBottom: 4 },
    actionLabel: { color: '#fff', fontSize: 10, fontWeight: '600', textAlign: 'center' },
    greenDot: { width: 10, height: 10, backgroundColor: '#4ade80', borderRadius: 5 },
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
});