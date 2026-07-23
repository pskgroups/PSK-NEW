import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  BackHandler,
  InteractionManager
} from 'react-native';
import { useRouter } from 'expo-router';
import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { refundAmount } from '@/utils/currency';
import {
  CheckCircleIcon,
  ClockIcon,
  IndianRupeeIcon,
  UserIcon,
  CalendarIcon,
  ChevronRightIcon,
  DollarIcon,
  ArrowUpCircleIcon,
  AlertCircleIcon,
  RefreshCwIcon,
  HomeIcon,
  BellIcon,
  BarChart3Icon,
} from '@/components/svg';
import { DashboardStats } from '@/types';
import { formatDate, formatTime12h } from '@/utils/date';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';
import { useRolePermissions } from '@/hooks/useRolePermissions';


interface HOAccountantDashboardProps {
  currentTab: string;
}

interface executiveWallets {
  firstname: string;
  transferamt: number;
}

interface executiveWalletTotal {
  total: number;
  tottransferamt: number;
}

interface pendingtransfercurrentbalance {
  firstname: string;
  projid: string;
  pendingtransfer: number;
  balanceamt: number;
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

export default function HOAccountantDashboard() {
  const router = useRouter();
  const { user } = useUserContext();
  const { hasPermission } = useRolePermissions();

  const formatDateTime = (value: any) => {
    if (value === null || value === undefined) return '';

    const normalized = typeof value === 'string' ? value.trim() : value;

    if (typeof normalized === 'string') {
      const lower = normalized.toLowerCase();
      if (lower === '' || lower === 'null' || lower === 'undefined' || lower === 'nan') return '';
      if (lower.startsWith('0000-')) return '';
    }

    // If backend uses 0/negative to represent "no date"
    if (typeof normalized === 'number' && normalized <= 0) return '';

    let dateObj: Date;
    if (normalized instanceof Date) {
      dateObj = normalized;
    } else if (typeof normalized === 'string') {
      const normalizedStr = normalized;

      // Backend sometimes stores datetime as `DD-MM-YYYY HH:mm:ss` (char/TEXT column).
      // Normalize it to ISO-like `YYYY-MM-DDTHH:mm:ss` for consistent JS parsing.
      const dmyDateTimeMatch = /^(\d{2})[-/](\d{2})[-/](\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(normalizedStr);
      if (dmyDateTimeMatch) {
        const [, dd, mm, yyyy, hh, min, secRaw] = dmyDateTimeMatch;
        const sec = secRaw ?? '00';
        dateObj = new Date(`${yyyy}-${mm}-${dd}T${hh}:${min}:${sec}`);
      } else {
        // SQLite often returns `YYYY-MM-DD HH:mm:ss` (space instead of `T`), which
        // may not parse reliably in JS runtimes. Normalize to ISO-like format.
        const looksLikeSqliteDateTime = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(normalizedStr);
        const isoLike = looksLikeSqliteDateTime ? normalizedStr.replace(' ', 'T') : normalizedStr;

        const looksLikeSqliteDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(normalizedStr);
        dateObj = new Date(looksLikeSqliteDateOnly ? `${normalizedStr}T00:00:00` : isoLike);
      }

      // Handle `DD-MM-YYYY` date-only (no time).
      if (!dateObj || Number.isNaN(dateObj.getTime())) {
        const dmyDateOnlyMatch = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(normalizedStr);
        if (dmyDateOnlyMatch) {
          const [, dd, mm, yyyy] = dmyDateOnlyMatch;
          dateObj = new Date(`${yyyy}-${mm}-${dd}T00:00:00`);
        }
      }
    } else {
      dateObj = new Date(normalized);
    }
    if (Number.isNaN(dateObj.getTime())) {
      // Keep whatever the backend already returned (e.g. if it's already formatted).
      return typeof normalized === 'string' ? normalized : '';
    }

    const day = dateObj.getDate().toString(); // no leading zero (e.g. "9")
    const month = dateObj.toLocaleString('en-IN', { month: 'short' }); // e.g. "Feb"

    const hours24 = dateObj.getHours();
    const ampm = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 || 12;
    const minutes = dateObj.getMinutes().toString().padStart(2, '0');

    // Example: "9 Feb, 10:30 AM"
    return `${day} ${month}, ${hours12}:${minutes} ${ampm}`;
  };

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<any>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferType, setTransferType] = useState<'full' | 'partial'>('full');
  const [remarks, setRemarks] = useState('');
  const [executiveWallets, setExecutiveWallets] = useState<executiveWallets[]>([]);
  const [walletSummary, setWalletSummary] = useState<{ total: number; totTransferAmt: number }>({ total: 0, totTransferAmt: 0 });
  const [pendingCount, setPendingCount] = useState(0);
  const [todayTransfer, setTodayTransfer] = useState(0);
  const [amount, setAmount] = useState(0);
  const [transferSummary, setTransferSummary] = useState({
    fullTransfers: 0,
    fullAmount: 0,
    partialTransfers: 0,
    partialAmount: 0,
    totalTransfers: 0,
    pendingAmount: 0,
  });
  const [pendingTransfers, setPendingTransfers] = useState<any[]>([]);
  const [recentTransfers, setRecentTransfers] = useState<any[]>([]);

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
    if (!user?.mailid) return;

    InteractionManager.runAfterInteractions(async () => {
      try {
        // 1. Wallet Data
        const params = [user.mailid, user.rolename ?? '', user.rolename ?? '', user.mailid];
        const rows = selectSiteExpenseByKey('Select_Executive_Wallet_Data', params) as { REQUESTBY?: string; requestby?: string; TRANSFERAMT?: number; transferamt?: number }[];
        setExecutiveWallets((rows ?? []).map((r) => ({
          firstname: (r.REQUESTBY ?? r.requestby ?? '') as string,
          transferamt: Number(r.TRANSFERAMT ?? r.transferamt ?? 0),
        })));

        const totalRows = selectSiteExpenseByKey('Select_Executive_Wallet_Total', params) as { TOTAL?: number; total?: number; TOTTRANSFERAMT?: number; tottransferamt?: number }[];
        if (totalRows?.[0]) {
          setWalletSummary({
            total: Number(totalRows[0].TOTAL ?? totalRows[0].total ?? 0),
            totTransferAmt: Number(totalRows[0].TOTTRANSFERAMT ?? totalRows[0].tottransferamt ?? 0),
          });
        }

        // 2. Pending Count
        const pendingRows = selectSiteExpenseByKey('select_HO_Acc_pending_transfers', [
          user.mailid,     // 1️⃣ LOWER(pu.usercreid)
          user.rolename,   // 2️⃣ role check
          user.rolename,   // 3️⃣ role check again
          user.mailid      // 4️⃣ LOWER(pu.usercreid)
        ]) as { pendingtransfer?: number }[];
        setPendingCount(pendingRows?.[0]?.pendingtransfer ?? 0);
        console.log(pendingRows, '?????????????????///')

        // 3. Pending Transfers Detailed
        const detailedRows = selectSiteExpenseByKey('select_pending_fund_transfer_ho', [user.mailid, user.rolename, user.rolename, user.mailid]);
        console.log(detailedRows, "bbbbbbbbbbbbbbb")

        const mail = user.mailid ?? '';
        const role = user.rolename ?? '';
        const execProjectHpyKey = (firstname: string, projid: string) =>
          `${String(firstname).toLowerCase()}\t${String(projid)}`;

        const uniqueExecProject = new Map<string, { firstname: string; projid: string }>();
        for (const r of detailedRows ?? []) {
          const fn = String(r.FIRSTNAME ?? r.firstname ?? '');
          const pid = String(r.PROJID ?? r.projid ?? '');
          const k = execProjectHpyKey(fn, pid);
          if (!uniqueExecProject.has(k)) {
            uniqueExecProject.set(k, { firstname: fn, projid: pid });
          }
        }

        const hpyBalanceByExecProject = new Map<string, number>();
        for (const { firstname, projid } of uniqueExecProject.values()) {
          const balRows = selectSiteExpenseByKey('select_pending_fund_transfer_current_hpy_balance_ho', [
           // mail,
            firstname,
           // projid,
           // role,
           // mail,
          ]) as { balanceamt?: number; BALANCEAMT?: number }[];
          const bal = Number(balRows?.[0]?.balanceamt ?? balRows?.[0]?.BALANCEAMT ?? 0);
          hpyBalanceByExecProject.set(execProjectHpyKey(firstname, projid), bal);
        }

        setPendingTransfers((detailedRows ?? []).map((r: any) => {
          const fn = String(r.FIRSTNAME ?? r.firstname ?? '');
          const pid = String(r.PROJID ?? r.projid ?? '');
          const currentHpyBalance = hpyBalanceByExecProject.get(execProjectHpyKey(fn, pid)) ?? 0;
          return {
            id: r.UNPLANEXPBASICID,
            subcategory: (r.subcategory ?? '').split(',').join(', '),
            purpose: (r.exppurpose ?? '').split(',').join(', '),
            approvedAmount: `₹ ${Number(r.balanceamt ?? 0).toLocaleString('en-IN')}`,
            amountNum: Number(r.balanceamt ?? 0),
            totalApproved: `₹ ${Number(r.TOTAPPAMT ?? 0).toLocaleString('en-IN')}`,
            balanceamt: `₹ ${Number(currentHpyBalance).toLocaleString('en-IN')}`,
            executive: r.FIRSTNAME,
            executiveId: '',
            roleName: r.AROLENAME,
            project: r.PROJID,
            approvedBy: r.AROLENAME,
            docid: r.DOCID,
            approvedon: formatDateTime(r.approvedon ?? r.APPROVEDON),
            createdon: formatDateTime(r.createdon ?? r.CREATEDON),
            approvedAt: r.EXPDATE ? new Date(r.EXPDATE).toLocaleString('en-IN') : '',
            happayCardBalance: `₹ ${Number(currentHpyBalance).toLocaleString('en-IN')}`,
          };
        }));

        // 4. Today Transfers
        const todayStr = new Date().toISOString().slice(0, 10);
        const todayRows = selectSiteExpenseByKey("select_HO_Acc_Today_Trasfers", [todayStr]);
        setTodayTransfer(Number(todayRows?.[0]?.todaytransfer ?? 0));

        // 5. Monthly Stats
        const monthRows = selectSiteExpenseByKey("select_HO_Acc_This_Month", [user.id]);
        setAmount(Number(monthRows?.[0]?.thismonthtransfer ?? 0));

        // 6. Recent Transfers
        const recentRows = selectSiteExpenseByKey('select_HO_Acc_Recent_transfer', [
          user.mailid,
          user.rolename,
          user.rolename,
          user.mailid,
        ]);
        setRecentTransfers((recentRows ?? []).map((r: any) => {
          const transferAmt = Number(r.TRANSFERAMT ?? r.transferamt ?? 0);
          const appAmt = Number(r.APPAMT ?? r.appamt ?? 0);
          const createdOn =  r.TRANSFERDATE ?? r.transferdate;
          return {
            id: r.UNPLANHAPTRANSBASICID ?? r.unplanhaptransbasicid,
            projid: r.DOCID,
            executive: r.FIRSTNAME ?? r.firstname ?? '',
            transferredAmount: `₹ ${transferAmt.toLocaleString('en-IN')}`,
            approvedAmount: appAmt,
            type: appAmt === transferAmt ? 'Full' : transferAmt === 0 ? 'Pending' : 'Partial',
            date: formatDate(createdOn) + ' ' + formatTime12h(createdOn),
            status: appAmt === transferAmt ? 'Transferred' : transferAmt === 0 ? 'Pending' : 'Partial',
          };
        }));

        // 7. Overall Stats
        const statsParams = [user.mailid, user.rolename, user.rolename, user.mailid, user.mailid, user.rolename, user.rolename, user.mailid, user.mailid];
        const statRows = selectSiteExpenseByKey('select_transfer_statistics_Ho', statsParams);
        const stat = statRows?.[0] || {};
        setTransferSummary({
          fullTransfers: Number(stat.fullcount ?? 0),
          fullAmount: Number(stat.fvalue ?? 0),
          partialTransfers: Number(stat.partialcount ?? 0),
          partialAmount: Number(stat.pvalue ?? 0),
          totalTransfers: Number(stat.completedcount ?? 0),
          pendingAmount: Number(stat.pendingamount ?? 0),
        });

      } catch (err) {
        console.error('HO Dashboard consolidation fetch error:', err);
      }
    });
  }, [user?.mailid, user?.rolename]);

  const handleTransferClick = (expense: any) => {
    setSelectedExpense(expense);
    setTransferAmount(expense.amountNum.toString());
    setTransferType('full');
    setRemarks('');
    router.navigate({
      pathname: '/(site-expense)/(drilldown)/FundTransfer',
      params: { expenseId: expense.id },
    } as any);
  };

  const handleTransfer = () => {
    if (transferType === 'partial' && !transferAmount) {
      Alert.alert('Transfer Error', 'Please enter transfer amount');
      return;
    }

    if (transferType === 'partial' && !remarks) {
      Alert.alert('Transfer Error', 'Remarks are required for partial transfers');
      return;
    }

    const finalAmount = transferType === 'full' ? selectedExpense.amountNum : parseInt(transferAmount);
    const transferTypeLabel = transferType === 'full' ? 'Full' : 'Partial';

    // Simulate transfer - In real app, this would update the backend and notify all users
    let message = `Expense ID: ${selectedExpense.id}\nTransfer Type: ${transferTypeLabel}\nAmount Transferred: ₹${finalAmount.toLocaleString('en-IN')}\nExecutive: ${selectedExpense.executive}`;

    if (transferType === 'partial') {
      const remaining = selectedExpense.amountNum - finalAmount;
      message += `\n\nApproved Amount: ₹${selectedExpense.amountNum.toLocaleString('en-IN')}\nRemaining: ₹${remaining.toLocaleString('en-IN')}\nReason: ${remarks}`;
      message += '\n\nAll approvers and the executive will be notified of this partial transfer.';
    } else {
      message += '\n\nExecutive will be notified of successful fund transfer.';
    }

    Alert.alert('Transfer Successful', message);
    setShowTransferModal(false);
  };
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
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
          {/* Header Info */}
          <View style={styles.banner}>
            <View style={styles.bannerSubRow}>
              <IndianRupeeIcon width={20} height={20} color="#ffffff" />
              <Text style={styles.bannerSub}>H.O. Accountant Dashboard</Text>
            </View>
            <Text style={styles.bannerTitle}>Fund Transfers</Text>
            <Text style={styles.bannerDesc}>Transfer approved funds to Happay Cards</Text>
          </View>

          {/* Adhoc Tasks - MD only */}
          {hasPermission('EXPENSE', 'H-ADC TASK') && (
            <View style={[styles.card, styles.mdCard, { borderWidth: 2, marginHorizontal: 8, marginBottom: 8 }]}>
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
                onPress={() => router.push({ pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList', params: { moduleType: 'ACCOUNTS ROLE' } })}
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
            {/* Pending Transfers */}
            <SafeTouchableOpacity
              style={{ flex: 1 }}
              activeOpacity={0.8}
              onPress={() =>
                router.navigate({
                  pathname: '/(site-expense)/(drilldown)/HOAccountantDrillDown',
                  params: { view: 'pending' },
                } as any)
              }
            >
              <View style={[styles.miniStat, { backgroundColor: '#fff7ed', padding: 12, borderRadius: 8 }]}>

                {/* Icon on top + Label below */}
                <View style={{ alignItems: 'center', marginBottom: 8 }}>
                  <ClockIcon width={24} height={24} color="#ea580c" />
                  <Text style={{ marginTop: 4, fontSize: 14, fontWeight: '500', color: '#ea580c', textAlign: 'center' }}>
                    Pending Transfers
                  </Text>
                </View>

                {/* Number */}
                <Text style={{ fontSize: 20, fontWeight: '700', color: '#ea580c', textAlign: 'center' }}>
                  {pendingCount}
                </Text>
              </View>
            </SafeTouchableOpacity>

            {/* Today's Transfers */}
            <SafeTouchableOpacity
              style={{ flex: 1 }}
              activeOpacity={0.8}
              onPress={() =>
                router.navigate({
                  pathname: '/(site-expense)/(drilldown)/HOAccountantDrillDown',
                  params: { view: 'history', period: 'TODAY' },
                } as any)
              }
            >
              <View style={[styles.miniStat]}>
                <View style={styles.miniStatIconRow}>
                  <CheckCircleIcon width={16} height={16} color="#16a34a" />
                  <Text style={styles.miniStatLabel}>Today's Transfers</Text>
                </View>
                <Text style={[styles.miniStatVal, { color: '#16a34a' }]}>
                  ₹ {Number(todayTransfer).toLocaleString('en-IN')}
                </Text>
              </View>
            </SafeTouchableOpacity>

            {/* This Month */}
            <SafeTouchableOpacity
              style={{ flex: 1 }}
              activeOpacity={0.8}
              onPress={() =>
                router.navigate({
                  pathname: '/(site-expense)/(drilldown)/HOAccountantDrillDown',
                  params: { view: 'history', period: 'MONTH' },
                } as any)
              }
            >
              <View style={[styles.miniStat]}>
                <View style={styles.miniStatIconRow}>
                  <DollarIcon width={16} height={16} color="#2563eb" />
                  <Text style={styles.miniStatLabel}>This Month</Text>
                </View>
                <Text style={[styles.miniStatVal, { color: '#2563eb' }]}>
                  {/* ₹ {todayTransfer} */}
                  ₹ {Number(amount).toLocaleString('en-IN')}
                </Text>
              </View>
            </SafeTouchableOpacity>
          </View>

          {/* Info Card */}
          <View style={[styles.card, styles.infoCard]}>
            <Text style={styles.infoTitle}>Your Responsibility</Text>
            <View style={styles.infoList}>
              <Text style={styles.infoItem}>• Review expenses approved by HO Admin</Text>
              <Text style={styles.infoItem}>• Transfer full or partial amount to Executive&apos;s Happay Card</Text>
              <Text style={styles.infoItem}>• Update transfer status and maintain records</Text>
            </View>
          </View>

          {/* Executive Wallets Overview Button */}
          <SafeTouchableOpacity
            activeOpacity={0.9}
            onPress={() =>
              router.navigate({
                pathname: '/(site-expense)/(drilldown)/HOAccountantDrillDown',
                params: { view: 'wallets' },
              } as any)
            }
          >
            <View style={styles.walletCard}>
              <View style={styles.walletHeaderRow}>
                <View style={styles.walletHeaderLeft}>
                  <View style={styles.walletAvatar}>
                    <UserIcon width={24} height={24} color="#ffffff" />
                  </View>
                  <View>
                    <Text style={styles.walletTitle}>Executive Wallets</Text>
                    <Text style={styles.walletSubtitle}>{executiveWallets.length} executives • Tap to view details</Text>
                  </View>
                </View>
                <ChevronRightIcon width={24} height={24} color="#e0f2fe" />
              </View>

              {/* Executive Names List (top 5 by transfer amount from Select_Executive_Wallet_Data) */}
              <View style={styles.walletList}>
                {executiveWallets.slice(0, 5).map((exec, index) => (
                  <View
                    key={`${exec.firstname}-${index}`}
                    style={[styles.walletRow, styles.walletRowNormal]}
                  >
                    <View style={styles.walletRowLeft}>
                      <Text style={styles.walletExecName}>{exec.firstname}</Text>
                    </View>
                    <Text style={styles.walletExecBalance}>
                      ₹{exec.transferamt >= 1000 ? `${(exec.transferamt / 1000).toFixed(1)}K` : exec.transferamt.toLocaleString('en-IN')}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Summary Statistics */}
              <View style={[styles.walletSummaryRow,]}>
                <View style={styles.walletSummaryCard}>
                  <Text style={styles.walletSummaryValue}>{walletSummary.total}</Text>
                  <Text style={styles.walletSummaryLabel}>Total</Text>
                </View>
                <View style={[styles.walletSummaryCard, styles.walletSummaryLow]}>
                  <Text style={styles.walletSummaryValue}>
                    ₹{refundAmount(walletSummary.totTransferAmt)}
                  </Text>
                  <Text style={styles.walletSummaryLabel}>Total transferred</Text>
                </View>
                <View style={[styles.walletSummaryCard, styles.walletSummaryHealthy]}>
                  <Text style={styles.walletSummaryValue}>Top 5</Text>
                  <Text style={styles.walletSummaryLabel}>Top 5 by transfer amount</Text>
                </View>
              </View>
            </View>
          </SafeTouchableOpacity>

          {/* Transfer Summary Dashboard */}
          <SafeTouchableOpacity
            activeOpacity={0.9}
            onPress={() =>
              router.navigate({
                pathname: '/(site-expense)/(drilldown)/HOAccountantDrillDown',
                params: { view: 'history' },
              } as any)
            }
          >
            <View style={[styles.transferSummaryCard,]}>
              <View style={styles.transferSummaryHeader}>
                <View style={styles.transferSummaryAvatar}>
                  <DollarIcon width={24} height={24} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.transferSummaryTitle}>Transfer Statistics</Text>
                  <Text style={styles.transferSummarySubtitle}>This month overview • Tap to view details</Text>
                </View>
              </View>

              <View style={styles.transferSummaryGrid}>
                {/* Full Transfers Box */}
                <View style={styles.transferSummaryBox}>
                  <View style={styles.transferSummaryBoxHeader}>
                    <CheckCircleIcon width={16} height={16} color="#ffffff" />
                    <Text style={styles.transferSummaryBoxTitle}>Full Transfers</Text>
                  </View>
                  <Text style={styles.transferSummaryBoxValue}>
                    {transferSummary.fullTransfers}
                  </Text>
                  <Text style={styles.transferSummaryBoxAmount}>
                    ₹{transferSummary.fullAmount.toLocaleString('en-IN')}
                  </Text>
                </View>

                {/* Partial Transfers Box */}
                <View style={[styles.transferSummaryBox, styles.transferSummaryBoxPartial]}>
                  <View style={styles.transferSummaryBoxHeader}>
                    <AlertCircleIcon width={16} height={16} color="#ffffff" />
                    <Text style={styles.transferSummaryBoxTitle}>Partial Transfers</Text>
                  </View>
                  <Text style={styles.transferSummaryBoxValue}>
                    {transferSummary.partialTransfers}
                  </Text>
                  <Text style={styles.transferSummaryBoxAmount}>
                    ₹{transferSummary.partialAmount.toLocaleString('en-IN')}
                  </Text>
                </View>
              </View>
              <View style={styles.transferSummaryGrid}>
                <View style={styles.transferSummaryStat}>
                  <Text style={styles.transferSummaryStatLabel}>Total Completed</Text>
                  <Text style={styles.transferSummaryStatValue}>{transferSummary.totalTransfers}</Text>
                </View>
                <View style={[styles.transferSummaryStat, styles.transferSummaryStatPending]}>
                  <Text style={styles.transferSummaryStatLabel}>Pending</Text>
                  <Text style={styles.transferSummaryStatValue}>{transferSummary.pendingAmount}</Text>
                </View>
              </View>
            </View>
          </SafeTouchableOpacity>

          {/* Pending Transfers */}
          <View style={styles.card}>
            <View style={styles.pendingHeaderRow}>
              <View style={styles.pendingHeaderLeft}>
                <ClockIcon width={20} height={20} color="#ea580c" />
                <Text style={styles.pendingTitle}>Pending Fund Transfers</Text>
              </View>
              <Text style={styles.pendingBadge}>{pendingTransfers.length} pending</Text>
            </View>

            {pendingTransfers.length === 0 ? (
              <Text style={styles.pendingNoRecordsText}>No records found</Text>
            ) : (
              <ScrollView
                style={styles.pendingListScroll}
                nestedScrollEnabled={true}
                showsVerticalScrollIndicator={true}
                persistentScrollbar={true}
                contentContainerStyle={styles.pendingList}
              >
                {pendingTransfers.map((expense) => (
                  <View key={expense.id} style={styles.pendingItem}>
                    <View style={styles.pendingTopRow}>
                      <View style={styles.pendingTopLeft}>
                        <Text style={styles.pendingCategory}>{expense.subcategory}</Text>
                        <Text style={styles.pendingPurpose}>{expense.purpose}</Text>
                      </View>
                      <View style={styles.pendingTopRight}>
                        <Text style={styles.pendingAmount}>{expense.totalApproved}</Text>
                        <Text style={styles.pendingApprovedLabel}>Approved</Text>
                      </View>
                    </View>

                    <View style={styles.pendingMeta}>
                      <View style={styles.metaRow}>
                        <UserIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.metaText}>
                          Site Accountant: {' '}
                          <Text style={styles.metaStrong}>
                            {expense.executive} ({expense.docid})
                          </Text>
                        </Text>
                      </View>
                      <View style={styles.metaRow}>
                        <CalendarIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.metaText}>
                          Project: <Text style={styles.metaStrong}>{expense.project}</Text>
                        </Text>
                      </View>
                      <View style={styles.metaBalanceRow}>
                        <Text style={styles.metaBalanceText}>
                          Current Happay Balance:{' '}
                          <Text style={styles.metaBalanceStrong}>{expense.balanceamt}</Text>
                        </Text>
                      </View>
                      <View style={styles.metaUpdatedRow}>
                        <ClockIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.metaUpdatedText}>
                          Wallet updated:{' '}
                          <Text style={styles.metaStrong}>{expense.createdon}</Text>
                        </Text>
                      </View>
                    </View>

                    <View style={styles.approvedByBlock}>
                      <Text style={styles.approvedByText}>✓ Approved by {expense.approvedBy}</Text>
                      <Text style={styles.approvedAtText}>{expense.approvedon}</Text>
                    </View>
                    {/* <SafeTouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => handleTransferClick(expense)}
                      style={styles.transferButton}
                    >
                      <ArrowUpCircleIcon width={18} height={18} color="#ffffff" />
                      <Text style={styles.transferButtonText}>Transfer to Happay Card</Text>
                    </SafeTouchableOpacity> */}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Recent Transfers */}
          <View style={styles.card}>
            <Text style={styles.recentTitle}>Recent Transfers</Text>
            {recentTransfers.length === 0 ? (
              <Text style={styles.recentNoRecordsText}>No records found</Text>
            ) : (
              <ScrollView
                style={styles.recentListScroll}
                nestedScrollEnabled={true}
                showsVerticalScrollIndicator={true}
                persistentScrollbar={true}
                contentContainerStyle={styles.recentList}
              >
                {recentTransfers.map((transfer) => (
                  <View key={transfer.id} style={styles.recentItem}>
                    <View style={styles.recentTopRow}>
                      <View style={styles.recentTopLeft}>
                        <Text style={styles.recentId}>{transfer.projid}</Text>
                        <Text style={styles.recentExec}>Executive: {transfer.executive}</Text>
                      </View>
                      <View style={styles.recentTopRight}>
                        <Text style={styles.recentAmount}>{transfer.transferredAmount}</Text>
                        <Text style={styles.recentType}>{transfer.type} Transfer</Text>
                      </View>
                    </View>
                    <View style={styles.recentBottomRow}>
                      <Text style={styles.recentDate}>{transfer.date}</Text>
                      <View style={styles.recentStatusRow}>
                        <CheckCircleIcon width={12} height={12} color="#16a34a" />
                        <Text style={styles.recentStatus}>{transfer.status}</Text>
                      </View>
                    </View>
                    {transfer.type === 'Partial' && (
                      <View style={styles.recentPartial}>
                        <AlertCircleIcon width={12} height={12} color="#b45309" />
                        <Text style={styles.recentPartialText}>
                          Approved: ₹ {transfer.approvedAmount.toLocaleString('en-IN')},
                          Transferred: {transfer.transferredAmount}
                        </Text>
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Transfer Modal */}
          {showTransferModal && selectedExpense && (
            <View style={styles.modalOverlay}>
              <View style={styles.modalSheet}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Fund Transfer</Text>
                  <Text style={styles.modalSubtitle}>Expense ID: {selectedExpense.id}</Text>
                </View>

                <ScrollView style={styles.modalContent} contentContainerStyle={styles.modalContentContainer}>
                  {/* Expense Details */}
                  <View style={[styles.card, styles.modalSectionCard]}>
                    <Text style={styles.modalSectionTitle}>Expense Details</Text>
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Executive:</Text>
                      <Text style={styles.modalValue}>{selectedExpense.executive}</Text>
                    </View>
                    <View style={styles.modalRow}>
                      <Text style={styles.modalLabel}>Project:</Text>
                      <Text style={styles.modalValue}>{selectedExpense.project}</Text>
                    </View>
                  </View>

                  {/* Amount Breakdown */}
                  <View style={styles.amountCard}>
                    <Text style={styles.amountTitle}>Amount Breakdown</Text>

                    <View style={styles.amountGrid}>
                      <View style={styles.amountBox}>
                        <Text style={styles.amountBoxLabel}>Requested Amount</Text>
                        <Text style={styles.amountBoxValue}>{selectedExpense.requestedAmount}</Text>
                      </View>
                      <View style={[styles.amountBox, styles.amountBoxApproved]}>
                        <Text style={styles.amountBoxApprovedLabel}>✓ Approved Amount</Text>
                        <Text style={styles.amountBoxApprovedValue}>{selectedExpense.approvedAmount}</Text>
                      </View>
                    </View>

                    {selectedExpense.requestedAmount !== selectedExpense.approvedAmount && (
                      <View style={styles.partialInfo}>
                        <AlertCircleIcon width={16} height={16} color="#b45309" />
                        <View style={styles.partialInfoTextBlock}>
                          <Text style={styles.partialInfoTitle}>Partial Approval</Text>
                          <Text style={styles.partialInfoText}>
                            Approver reduced the amount by{' '}
                            {`₹${(
                              parseFloat(selectedExpense.requestedAmount.replace(/[₹,]/g, '')) -
                              parseFloat(selectedExpense.approvedAmount.replace(/[₹,]/g, ''))
                            ).toLocaleString('en-IN')}`}
                          </Text>
                        </View>
                      </View>
                    )}

                    <View style={styles.balanceRow}>
                      <Text style={styles.balanceLabel}>Current Happay Balance:</Text>
                      <Text style={styles.balanceValue}>{selectedExpense.happayCardBalance}</Text>
                    </View>
                  </View>

                  {/* Transfer Type */}
                  <View style={styles.formSection}>
                    <Text style={styles.formLabel}>Transfer Type</Text>
                    <View style={styles.transferTypeRow}>
                      <SafeTouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => {
                          setTransferType('full');
                          setTransferAmount(selectedExpense.amountNum.toString());
                        }}
                        style={[
                          styles.transferTypeButton,
                          transferType === 'full' && styles.transferTypeButtonFull,
                        ]}
                      >
                        <Text style={styles.transferTypeTitle}>Full Amount</Text>
                        <Text style={styles.transferTypeSubtitle}>{selectedExpense.approvedAmount}</Text>
                      </SafeTouchableOpacity>
                      <SafeTouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => {
                          setTransferType('partial');
                          setTransferAmount('');
                        }}
                        style={[
                          styles.transferTypeButton,
                          transferType === 'partial' && styles.transferTypeButtonPartial,
                        ]}
                      >
                        <Text style={styles.transferTypeTitle}>Partial Amount</Text>
                        <Text style={styles.transferTypeSubtitle}>Custom amount</Text>
                      </SafeTouchableOpacity>
                    </View>
                  </View>

                  {/* Transfer Amount (for partial) */}
                  {transferType === 'partial' && (
                    <View style={styles.formSection}>
                      <Text style={styles.formLabel}>Transfer Amount</Text>
                      <View style={styles.amountInputWrapper}>
                        <IndianRupeeIcon width={16} height={16} color="#9ca3af" />
                        <TextInput
                          style={styles.amountInput}
                          keyboardType="numeric"
                          value={transferAmount}
                          onChangeText={setTransferAmount}
                          placeholder="Enter amount"
                        />
                      </View>
                      <Text style={styles.maxText}>
                        Maximum: ₹{selectedExpense.amountNum.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  )}

                  {/* Remarks */}
                  <View style={styles.formSection}>
                    <View style={styles.remarksLabelRow}>
                      <Text style={styles.formLabel}>Remarks</Text>
                      {transferType === 'partial' && <Text style={styles.requiredMark}>*</Text>}
                    </View>
                    <TextInput
                      style={styles.remarksInput}
                      multiline
                      numberOfLines={3}
                      value={remarks}
                      onChangeText={setRemarks}
                      placeholder={
                        transferType === 'partial'
                          ? 'Required for partial transfer...'
                          : 'Optional remarks...'
                      }
                      textAlignVertical="top"
                    />
                  </View>

                  {/* Summary */}
                  <View style={[styles.card, styles.summaryCard]}>
                    <Text style={styles.summaryTitle}>Transfer Summary</Text>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>Transfer Amount:</Text>
                      <Text style={styles.summaryValue}>
                        ₹
                        {transferType === 'full'
                          ? selectedExpense.amountNum.toLocaleString('en-IN')
                          : transferAmount || '0'}
                      </Text>
                    </View>
                    <View style={styles.summaryRow}>
                      <Text style={styles.summaryLabel}>New Balance:</Text>
                      <Text style={styles.summaryValueBlue}>
                        ₹
                        {(
                          parseFloat(selectedExpense.happayCardBalance.replace(/[₹,]/g, '')) +
                          (transferType === 'full'
                            ? selectedExpense.amountNum
                            : parseFloat(transferAmount || '0'))
                        ).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>
                </ScrollView>

                {/* Action Buttons */}
                <View style={styles.modalActions}>
                  <SafeTouchableOpacity
                    activeOpacity={0.9}
                    onPress={handleTransfer}
                    disabled={transferType === 'partial' && (!transferAmount || !remarks)}
                    style={[
                      styles.confirmButton,
                      transferType === 'partial' && (!transferAmount || !remarks) && styles.confirmButtonDisabled,
                    ]}
                  >
                    <Text style={styles.confirmButtonText}>Confirm Transfer</Text>
                  </SafeTouchableOpacity>
                  <SafeTouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => setShowTransferModal(false)}
                    style={styles.cancelButton}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </SafeTouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 24,
    gap: 12,
  },
  banner: {
    margin: 8,
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#059669',
  },
  bannerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 6,
  },
  bannerSub: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
  },
  bannerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 4,
  },
  bannerDesc: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 8,
    marginBottom: 8,
    // marginHorizontal: 16,
    gap: 1,
    // marginBottom: 10,
    // justifyContent: 'space-between',
    // gap: 2,
  },
  miniStat: {
    flex: 1,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    alignItems: 'center',
    borderColor: '#e5e7eb',
    justifyContent: 'center'
  },
  miniStatIconRow: {
    // flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  miniStatLabel: {
    fontSize: 11,
    color: '#6b7280',
  },
  miniStatVal: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    marginHorizontal: 8,
    marginBottom: 8,
  },
  infoCard: {
    borderWidth: 2,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 6,
  },
  infoList: {
    gap: 2,
  },
  infoItem: {
    fontSize: 12,
    color: '#374151',
  },
  walletCard: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#0f766e',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 8,
    marginBottom: 8,
  },
  walletHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  walletHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  walletAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  walletSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
  },
  walletList: {
    marginBottom: 12,
    gap: 6,
  },
  walletRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  walletRowNormal: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  walletRowLow: {
    backgroundColor: 'rgba(245,158,11,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(245,158,11,0.4)',
  },
  walletRowCritical: {
    backgroundColor: 'rgba(239,68,68,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  walletRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  walletExecName: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  walletBadgeCritical: {
    fontSize: 11,
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  walletBadgeLow: {
    fontSize: 11,
    color: '#92400e',
    backgroundColor: '#fffbeb',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  walletExecBalance: {
    fontSize: 13,
    fontWeight: '500',
    color: '#f9fafb',
  },
  walletSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.3)',
  },
  walletSummaryCard: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
  },
  walletSummaryLow: {
    backgroundColor: 'rgba(248,113,113,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(252,165,165,0.7)',
  },
  walletSummaryHealthy: {
    backgroundColor: 'rgba(34,197,94,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(134,239,172,0.7)',
  },
  walletSummaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  walletSummaryLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.9)',
    textAlign: 'center',
  },
  transferSummaryCard: {
    borderRadius: 16,
    padding: 16,
    backgroundColor: '#6d28d9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    marginHorizontal: 8,
    marginBottom: 8,
  },
  transferSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  transferSummaryAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  transferSummaryTitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.95)',
    fontWeight: '500',
  },
  transferSummarySubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  transferSummaryGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  transferSummaryBox: {
    flex: 1,
    borderRadius: 12,
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  transferSummaryBoxPartial: {
    backgroundColor: 'rgba(251,191,36,0.35)',
    borderWidth: 2,
    borderColor: 'rgba(252,211,77,0.9)',
  },
  transferSummaryBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  transferSummaryBoxTitle: {
    fontSize: 12,
    color: '#fefce8',
    fontWeight: '500',
  },
  transferSummaryBoxValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 2,
  },
  transferSummaryBoxAmount: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
  },
  transferSummaryStat: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  transferSummaryStatPending: {
    backgroundColor: 'rgba(249,115,22,0.4)',
    borderColor: 'rgba(253,186,116,0.9)',
  },
  transferSummaryStatLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 2,
  },
  transferSummaryStatValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  pendingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  pendingHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pendingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  pendingBadge: {
    fontSize: 11,
    color: '#c2410c',
    backgroundColor: '#ffedd5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pendingList: {
    gap: 10,
    paddingBottom: 2,
  },
  pendingListScroll: {
    maxHeight: 390,
  },
  pendingNoRecordsText: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    paddingVertical: 12,
  },
  pendingItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#fff7ed',
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  pendingTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  pendingTopLeft: {
    flex: 1,
    paddingRight: 8,
  },
  pendingCategory: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  pendingPurpose: {
    fontSize: 11,
    color: '#4b5563',
    marginTop: 2,
  },
  pendingTopRight: {
    alignItems: 'flex-end',
  },
  pendingAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: '#16a34a',
  },
  pendingApprovedLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  pendingMeta: {
    marginBottom: 8,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    color: '#4b5563',
  },
  metaStrong: {
    fontWeight: '600',
    color: '#111827',
  },
  metaBalanceRow: {
    marginTop: 2,
  },
  metaBalanceText: {
    fontSize: 11,
    color: '#4b5563',
  },
  metaBalanceStrong: {
    fontWeight: '600',
    color: '#2563eb',
  },
  metaUpdatedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#f3f4f6',
    alignSelf: 'flex-start',
  },
  metaUpdatedText: {
    fontSize: 11,
    color: '#4b5563',
  },
  approvedByBlock: {
    paddingTop: 8,
    marginBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#fed7aa',
    gap: 2,
  },
  approvedByText: {
    fontSize: 11,
    color: '#15803d',
    fontWeight: '600',
  },
  approvedAtText: {
    fontSize: 11,
    color: '#6b7280',
  },
  transferButton: {
    marginTop: 4,
    borderRadius: 999,
    paddingVertical: 10,
    backgroundColor: '#16a34a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  transferButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
  recentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  recentList: {
    gap: 8,
    paddingBottom: 2,
  },
  recentListScroll: {
    maxHeight: 320,
  },
  recentNoRecordsText: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
    paddingVertical: 12,
  },
  recentItem: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  recentTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  recentTopLeft: {
    flex: 1,
    paddingRight: 8,
  },
  recentId: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  recentExec: {
    fontSize: 11,
    color: '#4b5563',
    marginTop: 2,
  },
  recentTopRight: {
    alignItems: 'flex-end',
  },
  recentAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#16a34a',
  },
  recentType: {
    fontSize: 11,
    color: '#6b7280',
  },
  recentBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  recentDate: {
    fontSize: 11,
    color: '#4b5563',
  },
  recentStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recentStatus: {
    fontSize: 11,
    color: '#15803d',
    fontWeight: '500',
  },
  recentPartial: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#bbf7d0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  recentPartialText: {
    fontSize: 11,
    color: '#92400e',
  },
  modalOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    // justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalSheet: {
    width: '100%',
    maxHeight: '100%',
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  modalSubtitle: {
    marginTop: 2,
    fontSize: 12,
    color: '#6b7280',
  },
  modalContent: {
    paddingHorizontal: 16,
  },
  modalContentContainer: {
    paddingVertical: 12,
    paddingBottom: 24,
    gap: 12,
  },
  modalSectionCard: {
    backgroundColor: '#eff6ff',
  },
  modalSectionTitle: {
    fontSize: 12,
    color: '#4b5563',
    marginBottom: 6,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  modalLabel: {
    fontSize: 13,
    color: '#4b5563',
  },
  modalValue: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '500',
  },
  amountCard: {
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#fff7ed',
    borderWidth: 2,
    borderColor: '#fed7aa',
  },
  amountTitle: {
    fontSize: 12,
    color: '#4b5563',
    fontWeight: '500',
    marginBottom: 8,
  },
  amountGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  amountBox: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  amountBoxLabel: {
    fontSize: 11,
    color: '#4b5563',
    marginBottom: 4,
  },
  amountBoxValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  amountBoxApproved: {
    backgroundColor: '#dcfce7',
    borderColor: '#22c55e',
    borderWidth: 2,
  },
  amountBoxApprovedLabel: {
    fontSize: 11,
    color: '#166534',
    marginBottom: 4,
    fontWeight: '600',
  },
  amountBoxApprovedValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#166534',
  },
  partialInfo: {
    marginTop: 4,
    borderRadius: 10,
    padding: 8,
    backgroundColor: '#fef3c7',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  partialInfoTextBlock: {
    flex: 1,
  },
  partialInfoTitle: {
    fontSize: 11,
    color: '#92400e',
    fontWeight: '600',
  },
  partialInfoText: {
    fontSize: 11,
    color: '#92400e',
    marginTop: 2,
  },
  balanceRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#fed7aa',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 11,
    color: '#4b5563',
  },
  balanceValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563eb',
  },
  formSection: {
    gap: 6,
  },
  formLabel: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
  },
  transferTypeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  transferTypeButton: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  transferTypeButtonFull: {
    borderColor: '#22c55e',
    backgroundColor: '#ecfdf5',
  },
  transferTypeButtonPartial: {
    borderColor: '#f97316',
    backgroundColor: '#fff7ed',
  },
  transferTypeTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  transferTypeSubtitle: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  amountInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  amountInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  maxText: {
    marginTop: 4,
    fontSize: 11,
    color: '#6b7280',
  },
  remarksLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  requiredMark: {
    fontSize: 13,
    color: '#ef4444',
  },
  remarksInput: {
    marginTop: 2,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#111827',
  },
  summaryCard: {
    backgroundColor: '#ecfdf5',
  },
  summaryTitle: {
    fontSize: 12,
    color: '#4b5563',
    marginBottom: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#4b5563',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#16a34a',
  },
  summaryValueBlue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  modalActions: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 8,
  },
  confirmButton: {
    borderRadius: 10,
    paddingVertical: 12,
    backgroundColor: '#16a34a',
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#86efac',
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  cancelButton: {
    borderRadius: 10,
    paddingVertical: 11,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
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