import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  BackHandler,
  InteractionManager,
} from 'react-native';

/** Defer sync SQLite until after interactions + paint. */
function runAfterInteractionsAndPaint(fn: () => void): () => void {
  let cancelled = false;
  let raf1 = 0;
  let raf2 = 0;
  InteractionManager.runAfterInteractions(() => {
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (!cancelled) fn();
      });
    });
  });
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf1);
    cancelAnimationFrame(raf2);
  };
}
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  XIcon,
  SearchIcon,
  CalendarIcon,
  DollarIcon,
  UserIcon,
  FileTextIcon,
  ClockIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  ChevronRightIcon,
  ArrowLeftIcon,
  TrendingUpIcon,
  WalletIcon,
  Building2Icon,
  BuildingIcon,
} from '@/components/svg';
import { refundAmount } from '@/utils/currency';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { formatDate, formatTime12h } from '@/utils/date';

type ViewKey = 'pending' | 'history' | 'detail' | 'wallets';

interface executiveWalletTotal {
  total: number;
  tottransferamt: number;
}

// Raw row coming from SQLite – aliases can be upper or lower case
interface ExecutiveWalletRow {
  UNPLANEXPBASICID?: string;
  unplanexpbasicid?: string;
  FIRSTNAME?: string;
  firstname?: string;
  DOCID?: string;
  docid?: string;
  EXPDATE?: string;
  expdate?: string;
  PROJID?: string;
  projid?: string;
  TRANSFERAMT?: number;
  transferamt?: number;
  CURBALAMT?: number;
  curbalamt?: number;
  CREATED_BY?: string;
  created_by?: string;
  MONTHLYTOTAL?: number;
  monthlytotal?: number;
  MONTHLYUTILIZEDTOTAL?: number;
  monthlyutilizedtotal?: number;
}

interface ExecutiveWalletCurrentBalanceRow {
  BALANCEAMT?: number;
  balanceamt?: number;
}

type BalanceStatus = 'healthy' | 'low' | 'critical';
type TransferType = 'full' | 'partial';

// View model used by the UI
interface ExecutiveWalletItem {
  id: string; // we use DOCID as the stable id
  unplanexpbasicid: string;
  docid: string;
  firstname: string;
  projid: string;
  created_by: string;
  expdate: string;
  transferamt: number;
  balance: number;
  balanceStatus: BalanceStatus;
  lastTransfer: {
    amount: number;
    date: string;
    type: TransferType;
  };
  recentTransactions: {
    id: string;
    type: 'purchase' | 'atm';
    vendor?: string;
    location?: string;
    amount: number;
    date: string;
    time: string;
    category: string;
    balance: number;
  }[];
  recentPayments: {
    id: string;
    amount: number;
    date: string;
    type: TransferType;
    category: string;
    approvedAmount?: number;
  }[];
  monthlyTotal: number;
  monthlySpent: number;
}

interface ExecutiveWalletDetailRow {
  ID?: string;
  id?: string;
  DOCID?: string;
  docid?: string;
  DOCDATE?: string;
  docdate?: string;
  PROJID?: string;
  projid?: string;
  AMOUNT?: number;
  amount?: number;
  DESCRIPTION?: string;
  description?: string;
  ADDEDBY?: string;
  addedby?: string;
  CASUPPLIERNAME?: string;
  casuppliername?: string;
  CREATED_ON?: string;
  created_on?: string;
}

interface ExecutiveWalletMonthlyAmount {
  received: number;
  spent: number;
}

interface ExecutiveWalletFundCardRow {
  UNPLANEXPBASICID?: string;
  unplanexpbasicid?: string;
  DOCID?: string;
  docid?: string;
  EXPDATE?: string;
  expdate?: string;
  APPROVEDAMT?: number;
  approvedamt?: number;
  TRANSFERAMT?: number;
  transferamt?: number;
  BCATEGORY?: string;
  bcategory?: string;
  STATUS?: string;
  status?: string;
}

interface ExecutiveWalletFundCard {
  unplanexpbasicid: string;
  docid: string;
  expdate: string;
  approvedamt: number;
  transferamt: number;
  bcategory: string;
  status: string;
}

interface PendingTransfer {
  uniqueid: number;
  unplanexpbasicid: string;
  id: string;
  executive: string;
  project: string;
  approvedDate: string;
  category: string;
  subcategory: string;
  description: string;
  amount: number;
  approvedBy: string;
}

interface TransfersHistoryStats {
  fullamt: number;
  partialamt: number;
  fvalue: number;
  pvalue: number;
  transamt: number;
}

interface TransfersHistoryList {
  id: string;
  transferredAmount: number;
  dappamt: number;
  category: string;
  project: string;
  transferDate: string;
  transferTime: string;
  transferredBy: string;
  executive: string;
  transferType: string;
  status: string;
  approvedAmount?: number;
  pendingAmount?: number;
  remarks?: string;
}

const EXECUTIVE_TRANSACTIONS_PAGE_SIZE = 20;
const EXECUTIVE_FUND_CARDS_PAGE_SIZE = 3;

export default function HOAccountantDrillDown() {
  const router = useRouter();
  const { user } = useUserContext();
  const params = useLocalSearchParams<{ view?: string; expenseId?: string; period?: string }>();
  // console.log('params', params);


  const formatDateDDMMYYYY = (dateStr: string) => {
    if (!dateStr) return '-';
    const onlyDate = dateStr.split(' ')[0];
    const [year, month, day] = onlyDate.split('-');

    if (!year || !month || !day) {
      return dateStr;
    }

    const monthIndex = Number(month) - 1;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = monthNames[monthIndex] ?? month;
    const dayNumber = Number(day);

    return `${Number.isNaN(dayNumber) ? day : dayNumber} ${monthName} ${year}`;
  };

  const formatTimeFromDateTime = (dateTimeStr: string) => {
    if (!dateTimeStr) return '-';

    // Try native Date parsing first
    const parsed = new Date(dateTimeStr);
    if (!Number.isNaN(parsed.getTime())) {
      let hours = parsed.getHours();
      const minutes = parsed.getMinutes();
      const ampm = hours >= 12 ? 'PM' : 'AM';
      const hour12 = hours % 12 || 12;
      return `${String(hour12).padStart(2, '0')}:${String(minutes).padStart(2, '0')} ${ampm}`;
    }

    // Fallback for strings like "09/19/2023 1:54:53 PM"
    const parts = dateTimeStr.split(' ');
    if (parts.length < 2) return dateTimeStr;

    const timePart = parts[1]; // "1:54:53"
    const ampmPart = parts[2] ?? ''; // "PM"
    const [hhStr, mmStr] = timePart.split(':');

    const hh = Number(hhStr);
    const mm = Number(mmStr);

    if (Number.isNaN(hh) || Number.isNaN(mm)) return dateTimeStr;

    const ampm = ampmPart || (hh >= 12 ? 'PM' : 'AM');
    const hour12 = hh % 12 || 12;

    return `${String(hour12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ampm}`;
  };

  const getUniqueCommaSeparatedValue = (value?: string) => {
    const parts = String(value ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    return Array.from(new Set(parts)).join(', ');
  };

  const initialView = (params.view as ViewKey) || 'pending';

  const [currentView, setCurrentView] = useState<ViewKey>(initialView);
  // console.log('currentView', currentView);

  const [selectedExpense, setSelectedExpense] = useState<string | null>((params.expenseId as string) || null);
  const [selectedExecutive, setSelectedExecutive] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPeriod, setFilterPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'ALL'>((params.period as any) || 'MONTH');
  const [executiveWallets, setExecutiveWallets] = useState<ExecutiveWalletItem[]>([]);
  const [executiveTransactions, setExecutiveTransactions] = useState<ExecutiveWalletDetailRow[]>([]);
  const [executiveTransactionsLimit, setExecutiveTransactionsLimit] = useState<number>(EXECUTIVE_TRANSACTIONS_PAGE_SIZE);
  const [executiveTransactionsLoadingMore, setExecutiveTransactionsLoadingMore] = useState<boolean>(false);
  const [executiveTransactionsLoading, setExecutiveTransactionsLoading] = useState<boolean>(false);
  const [executiveDetailLoading, setExecutiveDetailLoading] = useState<boolean>(false);
  const [walletsLoading, setWalletsLoading] = useState<boolean>(false);
  const [executiveMonthlyAmount, setExecutiveMonthlyAmount] = useState<ExecutiveWalletMonthlyAmount>({
    received: 0,
    spent: 0,
  });
  const [executiveFundCards, setExecutiveFundCards] = useState<ExecutiveWalletFundCard[]>([]);
  const [executiveFundCardsLimit, setExecutiveFundCardsLimit] = useState<number>(EXECUTIVE_FUND_CARDS_PAGE_SIZE);
  const [executiveFundCardsLoadingMore, setExecutiveFundCardsLoadingMore] = useState<boolean>(false);
  const [executiveFundCardsLoading, setExecutiveFundCardsLoading] = useState<boolean>(false);
  const [executiveDetailLoaded, setExecutiveDetailLoaded] = useState<boolean>(false);
  const [pendingTransfers, setPendingTransfers] = useState<PendingTransfer[]>([]);
  const [transfersHistoryStats, setTransfersHistoryStats] = useState<TransfersHistoryStats>({
    fullamt: 0,
    partialamt: 0,
    fvalue: 0,
    pvalue: 0,
    transamt: 0,
  });
  const [transfersHistoryList, setTransfersHistoryList] = useState<TransfersHistoryList[]>([]);
  const [pendingLoading, setPendingLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(true);
  const lastFilterPeriod = useRef<string>(filterPeriod);
  const isInitialMount = useRef(true);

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

  // Fetch pending transfers to show counts on tabs
  useEffect(() => {
    // Only fetch if we don't have data yet
    if (pendingTransfers.length > 0) {
      setPendingLoading(false);
      return;
    }
    setPendingLoading(true);
    const queryParams = [
      user?.mailid ?? '',
      user?.rolename ?? '',
      user?.rolename ?? '',
      user?.mailid ?? '',
    ];

    let cancelled = false;
    const cancel = () => { cancelled = true; };

    InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;
      try {
        const pendingTransfersRows = selectSiteExpenseByKey('select_ho_accountant_drilldown_pending_transfers', queryParams) as PendingTransfer[];
        if (cancelled) return;
        setPendingTransfers(pendingTransfersRows);
      } finally {
        if (!cancelled) setPendingLoading(false);
      }
    });

    return cancel;
  }, [user?.mailid, user?.rolename]);

  // Fetch transfer history to show counts on tabs
  useEffect(() => {
    // If we already have data AND the filter period hasn't changed, skip fetching
    if (transfersHistoryList.length > 0 && lastFilterPeriod.current === filterPeriod && !isInitialMount.current) {
      setHistoryLoading(false);
      return;
    }

    setHistoryLoading(true);
    // Clear the list so the loader is triggered and stale data is hidden
    setTransfersHistoryList([]);
    setTransfersHistoryStats({ fullamt: 0, partialamt: 0, fvalue: 0, pvalue: 0, transamt: 0 });

    lastFilterPeriod.current = filterPeriod;
    isInitialMount.current = false;

    const transfersHistoryStatsParams = [
      user?.mailid ?? '', user?.rolename ?? '', user?.rolename ?? '', user?.mailid ?? '',
      filterPeriod, filterPeriod, filterPeriod, filterPeriod,
      user?.mailid ?? '', user?.rolename ?? '', user?.rolename ?? '', user?.mailid ?? '',
      filterPeriod, filterPeriod, filterPeriod, filterPeriod,
    ];
    const transfersHistoryListParams = [
      user?.mailid ?? '', user?.rolename ?? '', user?.rolename ?? '', user?.mailid ?? '',
      filterPeriod, filterPeriod, filterPeriod, filterPeriod,
      user?.mailid ?? '', user?.rolename ?? '', user?.rolename ?? '', user?.mailid ?? '',
      filterPeriod, filterPeriod, filterPeriod, filterPeriod,
    ];

    let cancelled = false;
    const cancel = () => { cancelled = true; };

    // Optimize: removed double requestAnimationFrame from runAfterInteractionsAndPaint
    // for direct filter changes to make it feel more responsive.
    InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;

      try {
        const statsRows = selectSiteExpenseByKey(
          'select_ho_accountant_drilldown_transfers_history_stats',
          transfersHistoryStatsParams
        ) as TransfersHistoryStats[];

        if (cancelled) return;
        setTransfersHistoryStats(statsRows?.[0] ?? { fullamt: 0, partialamt: 0, fvalue: 0, pvalue: 0, transamt: 0 });

        const listRows = selectSiteExpenseByKey(
          'select_ho_accountant_drilldown_transfers_history_list',
          transfersHistoryListParams
        ) as TransfersHistoryList[];

        if (cancelled) return;
        setTransfersHistoryList(listRows);
      } catch (error) {
        console.error('Error fetching history:', error);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    });

    return cancel;
  }, [user?.mailid, user?.rolename, filterPeriod]);

  useEffect(() => {
    setWalletsLoading(true);
    const queryParams = [
      user?.mailid ?? '',
      user?.rolename ?? '',
      user?.rolename ?? '',
      user?.mailid ?? '',
    ];

    let cancelled = false;
    const cancel = () => { cancelled = true; };

    InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;

      try {
        const rows = selectSiteExpenseByKey(
          'Select_Executive_Wallet_List_Page_Card',
          queryParams,
        ) as ExecutiveWalletRow[];

        const mapBalanceStatus = (balance: number): BalanceStatus => {
          if (balance <= 20000) return 'critical';
          if (balance <= 50000) return 'low';
          return 'healthy';
        };

        const mapped: ExecutiveWalletItem[] = rows.map((row) => {
          const unplanexpbasicid = String(row.UNPLANEXPBASICID ?? row.unplanexpbasicid ?? '');
          const docid = String(row.DOCID ?? row.docid ?? '');
          const firstname = String(row.FIRSTNAME ?? row.firstname ?? '');
          const projid = String(row.PROJID ?? row.projid ?? '');
          const createdBy = String(row.CREATED_BY ?? row.created_by ?? '');
          const expdate = String(row.EXPDATE ?? row.expdate ?? '');
          const transferAmt = Number(row.TRANSFERAMT ?? row.transferamt ?? 0);
          const balanceRows = selectSiteExpenseByKey(
            'Select_Executive_Wallet_Current_Balance',
            [firstname, projid],
          ) as ExecutiveWalletCurrentBalanceRow[];
          const br0 = balanceRows[0];
          const balance = Number(br0?.BALANCEAMT ?? br0?.balanceamt ?? 0);

          const balanceStatus = mapBalanceStatus(balance);
          const role = user?.rolename ?? '';
          const mail = user?.mailid ?? '';
          const monthlyParams = [
            firstname,
            mail,
            projid,
            role,
            role,
            mail,
            mail,
            firstname,
            projid,
          ];
          const monthlyRows = selectSiteExpenseByKey(
            'Select_Executive_Wallet_List_Page_Monthly_Total',
            monthlyParams,
          ) as ExecutiveWalletRow[];
          const monthlyRow =
            monthlyRows.find(
              (r) =>
                String(r.CREATED_BY ?? r.created_by ?? '').toLowerCase() === createdBy.toLowerCase(),
            ) ?? monthlyRows[0];
          const monthlyTotal = Number(monthlyRow?.MONTHLYTOTAL ?? monthlyRow?.monthlytotal ?? 0);
          const monthlySpent = Number(
            monthlyRow?.MONTHLYUTILIZEDTOTAL ?? monthlyRow?.monthlyutilizedtotal ?? 0,
          );

          return {
            id: docid || unplanexpbasicid || `${firstname}|${projid}|${createdBy}`,
            unplanexpbasicid,
            docid,
            firstname,
            projid,
            created_by: createdBy,
            expdate,
            transferamt: transferAmt,
            balance,
            balanceStatus,
            lastTransfer: {
              amount: transferAmt,
              date: expdate,
              type: balance === 0 ? 'full' : 'partial',
            },
            recentTransactions: [],
            recentPayments: [],
            monthlyTotal,
            monthlySpent,
          };
        });

        if (cancelled) return;
        setExecutiveWallets(mapped);
      } finally {
        if (!cancelled) setWalletsLoading(false);
      }
    });

    return cancel;
  }, [user?.mailid, user?.rolename]);

  useEffect(() => {
    if (!selectedExecutive) {
      setExecutiveDetailLoading(false);
      setExecutiveTransactionsLoading(false);
      setExecutiveFundCardsLoading(false);
      setExecutiveDetailLoaded(false);
      setExecutiveTransactions([]);
      setExecutiveTransactionsLimit(EXECUTIVE_TRANSACTIONS_PAGE_SIZE);
      setExecutiveMonthlyAmount({ received: 0, spent: 0 });
      setExecutiveFundCards([]);
      setExecutiveFundCardsLimit(EXECUTIVE_FUND_CARDS_PAGE_SIZE);
      setExecutiveFundCardsLoadingMore(false);
      return;
    }

    const executive = executiveWallets.find((e) => e.id === selectedExecutive);
    if (!executive) return;
    setExecutiveDetailLoading(true);
    setExecutiveTransactionsLoading(true);
    setExecutiveFundCardsLoading(true);
    setExecutiveDetailLoaded(false);
    // Clear previous executive detail values so loaders are shown
    // instead of stale/null-looking content during sync SQLite reads.
    setExecutiveTransactions([]);
    setExecutiveFundCards([]);
    setExecutiveTransactionsLimit(EXECUTIVE_TRANSACTIONS_PAGE_SIZE);
    setExecutiveFundCardsLimit(EXECUTIVE_FUND_CARDS_PAGE_SIZE);
    setExecutiveFundCardsLoadingMore(false);

    let cancelled = false;
    const cancel = () => { cancelled = true; };

    InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;
      try {
        const detailParams = [
          user?.mailid ?? '',
          executive.firstname,
          executive.projid,
        ];

        const rows = selectSiteExpenseByKey(
          'Select_Executive_Wallet_Detail_Page_List',
          detailParams,
        ) as ExecutiveWalletDetailRow[];

        if (cancelled) return;
        setExecutiveTransactions(rows);
        setExecutiveTransactionsLimit(EXECUTIVE_TRANSACTIONS_PAGE_SIZE);
        setExecutiveTransactionsLoading(false);

        const fundCardParams = [
          executive.firstname,
          user?.mailid ?? '',
          executive.projid,
          user?.rolename ?? '',
          user?.rolename ?? '',
          user?.mailid ?? '',
        ];

        const fundCardRows = selectSiteExpenseByKey(
          'Select_Executive_Wallet_Detail_Page_Fund_Card',
          fundCardParams,
        ) as ExecutiveWalletFundCardRow[];

        if (cancelled) return;
        const normalizedFundCards: ExecutiveWalletFundCard[] = fundCardRows.map((row) => ({
          unplanexpbasicid: String(row.UNPLANEXPBASICID ?? row.unplanexpbasicid ?? ''),
          docid: String(row.DOCID ?? row.docid ?? ''),
          expdate: String(row.EXPDATE ?? row.expdate ?? ''),
          approvedamt: Number(row.APPROVEDAMT ?? row.approvedamt ?? 0),
          transferamt: Number(row.TRANSFERAMT ?? row.transferamt ?? 0),
          bcategory: String(row.BCATEGORY ?? row.bcategory ?? ''),
          status: String(row.STATUS ?? row.status ?? ''),
        }));

        setExecutiveFundCards(normalizedFundCards);
        setExecutiveFundCardsLimit(EXECUTIVE_FUND_CARDS_PAGE_SIZE);
        setExecutiveFundCardsLoadingMore(false);
        setExecutiveFundCardsLoading(false);

        const role = user?.rolename ?? '';
        const mail = user?.mailid ?? '';
        const amountParams = [
          executive.firstname,
          mail,
          executive.projid,
          role,
          role,
          mail,
          mail,
          executive.firstname,
          executive.projid,
        ];

        const amountRows = selectSiteExpenseByKey(
          'Select_Executive_Wallet_Detail_Page_Amount_Card',
          amountParams,
        ) as {
          MONTHLYTOTAL?: number;
          MONTHLYUTILIZEDTOTAL?: number;
        }[];

        if (cancelled) return;
        const amountFirst = amountRows?.[0];
        if (amountFirst) {
          setExecutiveMonthlyAmount({
            received: Number(amountFirst.MONTHLYTOTAL ?? 0),
            spent: Number(amountFirst.MONTHLYUTILIZEDTOTAL ?? 0),
          });
        }
      } finally {
        if (!cancelled) {
          setExecutiveDetailLoading(false);
          setExecutiveTransactionsLoading(false);
          setExecutiveFundCardsLoading(false);
          setExecutiveDetailLoaded(true);
        }
      }
    });

    return cancel;
  }, [selectedExecutive, executiveWallets, user?.mailid, user?.rolename]);

  const filteredPendingTransfers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pendingTransfers;
    return pendingTransfers.filter(
      (e) =>
        (e.id?.toLowerCase() ?? '').includes(q) ||
        (e.executive?.toLowerCase() ?? '').includes(q) ||
        (e.project?.toLowerCase() ?? '').includes(q) ||
        (e.description?.toLowerCase() ?? '').includes(q) ||
        (e.category?.toLowerCase() ?? '').includes(q) ||
        (e.approvedBy?.toLowerCase() ?? '').includes(q)
    );
  }, [pendingTransfers, searchQuery]);

  const renderPendingTransfers = () => {
    if (pendingLoading && pendingTransfers.length === 0) {
      return (
        <View style={[styles.section, styles.sectionFlex]}>
          <View style={[styles.emptyState, styles.emptyStateCenter]}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.emptyStateTitle}>Loading pending transfers...</Text>
          </View>
        </View>
      );
    }
    return (
      <View style={[styles.section, styles.sectionFlex]}>
        {/* Search */}
        <View style={styles.searchBarContainer}>
          <View style={styles.searchBar}>
            <SearchIcon width={16} height={16} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Expense ID, Executive, Project..."
              placeholderTextColor="#9ca3af"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <XIcon width={14} height={14} color="#9ca3af" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Pending List */}
        <View style={[styles.listStack, filteredPendingTransfers.length === 0 && styles.listStackFlex]}>
          {filteredPendingTransfers.length === 0 ? (
            <View style={styles.emptyState}>
              <ClockIcon width={48} height={48} color="#9ca3af" />
              <Text style={styles.emptyStateTitle}>No data found</Text>
              <Text style={styles.emptyStateSubtitle}>
                {searchQuery.trim() ? 'No matching pending transfers' : 'No pending transfers at the moment'}
              </Text>
            </View>
          ) : (
            <View style={styles.listStack}>
              {filteredPendingTransfers.map((expense, index) => (
                <TouchableOpacity
                  key={`${String(expense.uniqueid ?? expense.id ?? 'pending')}-${index}`}
                  activeOpacity={0.9}
                  style={styles.card}
                  onPress={() => {
                    // Use the record's primary id so each selected card opens its own detail.
                    setSelectedExpense(expense.id);
                    // setCurrentView('detail');
                    router.navigate({
                      pathname: '/(site-expense)/(drilldown)/PendingTransferDrillDown',
                      params: { expensedetails: JSON.stringify(expense) as any },
                    } as any)
                  }}
                >
                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <View style={styles.flex1}>
                        <Text style={styles.expenseId} numberOfLines={5} ellipsizeMode="tail">
                          {expense.id}
                        </Text>
                        <Text style={styles.expenseDesc} numberOfLines={5} ellipsizeMode="tail">
                          {expense.description}
                        </Text>
                      </View>
                      <View style={styles.amountColumn}>
                        <Text style={styles.amountBlue}>₹{expense.amount?.toLocaleString()}</Text>
                        <Text style={styles.amountSub}>Approved</Text>
                      </View>
                    </View>

                    <View style={styles.metaGridRows}>
                      <View style={styles.metaRow}>
                        <View style={[styles.iconRow, styles.metaRowCell]}>
                          <UserIcon width={14} height={14} color="#9ca3af" />
                          <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                            {expense.executive}
                          </Text>
                        </View>
                        <View style={[styles.iconRow, styles.metaRowCell]}>
                          <BuildingIcon width={14} height={14} color="#9ca3af" />
                          <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                            {expense.project}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.metaRow}>
                        <View style={[styles.iconRow, styles.metaRowCell]}>
                          <FileTextIcon width={14} height={14} color="#9ca3af" />
                          <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                            {expense.category}
                          </Text>
                        </View>
                        <View style={[styles.iconRow, styles.metaRowCell]}>
                          <CalendarIcon width={14} height={14} color="#9ca3af" />
                          <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                            {formatDate(expense.approvedDate)}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.footerRow}>
                      <View style={styles.footerTextWrap}>
                        <Text style={styles.footerText} numberOfLines={5} ellipsizeMode="tail">
                          Approved by: {expense.approvedBy}
                        </Text>
                      </View>
                      <ChevronRightIcon width={16} height={16} color="#9ca3af" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderTransferHistory = () => {
    return (
      <View style={styles.section}>
        {/* Period Filter */}
        <View style={styles.filterRow}>
          {[
            { key: 'TODAY', label: 'Today' },
            { key: 'WEEK', label: 'This Week' },
            { key: 'MONTH', label: 'This Month' },
            { key: 'ALL', label: 'All Time' },
          ].map((period) => (
            <TouchableOpacity
              key={period.key}
              activeOpacity={0.8}
              onPress={() => setFilterPeriod(period.key as any)}
              style={[
                styles.filterChip,
                filterPeriod === period.key && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  filterPeriod === period.key && styles.filterChipTextActive,
                ]}
              >
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Statistics Summary */}
        <View style={styles.historyStatsRow}>
          <View style={[styles.card, styles.historyStatCardGreen]}>
            <View style={styles.iconRow}>
              <CheckCircleIcon width={16} height={16} color="#16a34a" />
              <Text style={styles.historyStatLabel}>Full Transfers</Text>
            </View>
            {historyLoading ? (
              <ActivityIndicator size="small" color="#16a34a" style={{ marginVertical: 4 }} />
            ) : (
              <>
                <Text style={styles.historyStatValue}>{transfersHistoryStats.fullamt}</Text>
                <Text style={styles.historyStatSub}>₹{refundAmount(transfersHistoryStats.fvalue).toLocaleString()}</Text>
              </>
            )}
          </View>
          <View style={[styles.card, styles.historyStatCardAmber]}>
            <View style={styles.iconRow}>
              <AlertCircleIcon width={16} height={16} color="#e17100" />
              <Text style={styles.historyStatLabel}>Partial Transfers</Text>
            </View>
            {historyLoading ? (
              <ActivityIndicator size="small" color="#e17100" style={{ marginVertical: 4 }} />
            ) : (
              <>
                <Text style={styles.historyStatValuePartial}>{transfersHistoryStats.partialamt}</Text>
                <Text style={styles.historyStatSub}>₹{refundAmount(transfersHistoryStats.transamt).toLocaleString()} of ₹{refundAmount(transfersHistoryStats.pvalue)}</Text>
              </>
            )}
          </View>
        </View>

        {/* Transfer History List */}
        <View style={[styles.listStack, (historyLoading || transfersHistoryList.length === 0) && styles.listStackFlex]}>
          {historyLoading ? (
            <View style={[styles.emptyState, styles.emptyStateCenter, { paddingVertical: 48 }]}>
              <ActivityIndicator size="large" color="#7c3aed" />
              <Text style={styles.emptyStateTitle}>Updating history...</Text>
              <Text style={styles.emptyStateSubtitle}>Please wait while we fetch the latest transfers.</Text>
            </View>
          ) : transfersHistoryList.length === 0 ? (
            <View style={[styles.emptyState, styles.emptyStateCenter, { paddingVertical: 32 }]}>
              <WalletIcon width={48} height={48} color="#9ca3af" />
              <Text style={styles.emptyStateTitle}>No transfer history</Text>
              <Text style={styles.emptyStateSubtitle}>
                Completed full or partial transfers will appear here for the selected period.
              </Text>
            </View>
          ) : (
            transfersHistoryList.map((transfer, index) => (
              <View
                key={`${String(transfer.id ?? 'history')}-${index}`}
                style={[
                  styles.card,
                  transfer.transferType === 'partial' && styles.partialHistoryCard,
                ]}
              >
                <View style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flex1}>
                      <View style={styles.idBadgeRow}>
                        <Text style={styles.expenseId}>{transfer.id ? transfer.id : 'N/A'}</Text>
                        <Text
                          style={[
                            styles.transferTypeBadge,
                            transfer.transferType === 'full'
                              ? styles.transferTypeBadgeFull
                              : styles.transferTypeBadgePartial,
                          ]}
                        >
                          {transfer.transferType === 'full' ? '💰 Full' : '⚡ Partial'}
                        </Text>
                      </View>
                      <Text style={styles.categoryText}>{transfer.category}</Text>
                    </View>
                    <View style={styles.amountColumn}>
                      <Text
                        style={[
                          styles.historyAmount,
                          transfer.transferType === 'full'
                            ? styles.historyAmountFull
                            : styles.historyAmountPartial,
                        ]}
                      >
                        ₹{transfer.transferredAmount}
                      </Text>
                      {transfer.transferType === 'partial' && (
                        <Text style={styles.historyApprovedText}>
                          of ₹{transfer.approvedAmount?.toLocaleString() ?? 0}
                        </Text>
                      )}
                    </View>
                  </View>

                  {transfer.transferType === 'partial' && Number(transfer.pendingAmount) > 0 && (
                    <View style={styles.pendingStrip}>
                      <Text style={styles.pendingStripTitle}>
                        ⚠️ Remaining: ₹{transfer.pendingAmount?.toLocaleString()}
                      </Text>
                      <Text style={styles.pendingStripText}>Budget constraints - remaining ₹{transfer.pendingAmount} pending next month</Text>
                    </View>
                  )}

                  <View style={styles.metaGridRows}>
                    <View style={styles.metaRow}>
                      <View style={[styles.iconRow, styles.metaRowCell]}>
                        <UserIcon width={14} height={14} color="#9ca3af" />
                        <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                          {transfer.executive}
                        </Text>
                      </View>
                      <View style={[styles.iconRow, styles.metaRowCell]}>
                        <Building2Icon width={14} height={14} color="#9ca3af" />
                        <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                          {transfer.project}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.metaRow}>
                      <View style={[styles.iconRow, styles.metaRowCell]}>
                        <CalendarIcon width={14} height={14} color="#9ca3af" />
                        <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                          {formatDate(transfer.transferDate)}
                        </Text>
                      </View>
                      <View style={[styles.iconRow, styles.metaRowCell]}>
                        <ClockIcon width={14} height={14} color="#9ca3af" />
                        <Text style={[styles.metaText, styles.metaTextCell]} numberOfLines={5} ellipsizeMode="tail">
                          {formatTime12h(transfer.transferTime)}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.footerDivider}>
                    <Text style={styles.footerText}>Transferred by: {transfer.transferredBy}</Text>
                  </View>
                </View>
              </View>
            )))}
        </View>
      </View>
    );
  };

  const renderExpenseDetail = () => {
    const expense =
      pendingTransfers.find((e) => e.id === selectedExpense) ??
      pendingTransfers.find((e) => e.unplanexpbasicid === selectedExpense) ??
      pendingTransfers.find((e) => String(e.uniqueid) === selectedExpense);
    if (!expense) return null;

    return (
      <View style={styles.section}>
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setCurrentView('pending')}
          style={styles.backRow}
        >
          <ArrowLeftIcon width={16} height={16} color="#2563eb" />
          <Text style={styles.backText}>Back to Pending Transfers</Text>
        </TouchableOpacity>

        {/* Expense Header */}
        <View style={[styles.card, styles.expenseHeaderCard]}>
          <View style={styles.expenseHeaderTop}>
            <Text style={styles.expenseHeaderId}>{expense.id}</Text>
            <Text style={styles.expenseHeaderDesc}>{expense.description}</Text>
          </View>
          <Text style={styles.expenseHeaderAmount}>₹{expense.amount?.toLocaleString()}</Text>
          <Text style={styles.expenseHeaderLabel}>Approved Amount</Text>
        </View>

        {/* Expense Details */}
        <View style={styles.card}>
          <View style={styles.cardBody}>
            <Text style={[styles.sectionTitle, { paddingLeft: 0, paddingTop: 0 }]}>Expense Information</Text>
            <View style={[styles.infoGrid, { padding: 0 }]}>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Executive</Text>
                <Text style={styles.infoValue} numberOfLines={5} ellipsizeMode="tail">
                  {expense.executive}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Project</Text>
                <Text style={styles.infoValue} numberOfLines={5} ellipsizeMode="tail">
                  {expense.project}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Category</Text>
                <Text style={styles.infoValue} numberOfLines={5} ellipsizeMode="tail">
                  {expense.category}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Sub-Category</Text>
                <Text style={styles.infoValue}>{expense.subcategory}</Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Approved Date</Text>
                <Text style={styles.infoValue} numberOfLines={5} ellipsizeMode="tail">
                  {formatDate(expense.approvedDate)}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Text style={styles.infoLabel}>Approved By</Text>
                <Text style={styles.infoValue} numberOfLines={5} ellipsizeMode="tail">
                  {expense.approvedBy}
                </Text>
              </View>
            </View>
          </View>

          {/* {expense.billAttached && (
            <View style={styles.billRow}>
              <CheckCircleIcon width={16} height={16} color="#16a34a" />
              <Text style={styles.billText}>Bill/Photo Attached</Text>
            </View>
          )} */}
        </View>

        {/* Transfer Options */}
        {/* <View style={styles.card}>
            <Text style={styles.sectionTitle}>Process Transfer</Text>

            <TouchableOpacity activeOpacity={0.9} style={styles.fullTransferCard}>
              <View style={styles.rowBetween}>
                <View style={styles.iconRow}>
                  <CheckCircleIcon width={20} height={20} color="#16a34a" />
                  <Text style={styles.transferOptionTitle}>Full Transfer</Text>
                </View>
                <Text style={styles.fullTransferAmount}>₹{expense.amount.toLocaleString()}</Text>
              </View>
              <Text style={styles.transferOptionDesc}>
                Transfer complete approved amount to Executive&apos;s Happay Card
              </Text>
            </TouchableOpacity>

            <View style={styles.partialTransferCard}>
              <View style={styles.rowBetween}>
                <View style={styles.iconRow}>
                  <AlertCircleIcon width={20} height={20} color="#e17100" />
                  <Text style={styles.transferOptionTitle}>Partial Transfer</Text>
                </View>
                <ChevronRightIcon width={20} height={20} color="#e17100" />
              </View>
              <Text style={styles.transferOptionDesc}>
                Transfer partial amount (requires remarks)
              </Text>
              <View style={styles.partialInputs}>
                <TextInput
                  keyboardType="numeric"
                  style={styles.partialAmountInput}
                  placeholder="Enter amount to transfer"
                  placeholderTextColor="#9ca3af"
                />
                <TextInput
                  style={styles.partialRemarksInput}
                  placeholder="Mandatory remarks for partial transfer..."
                  placeholderTextColor="#9ca3af"
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </View> */}
      </View>
    );
  };

  const renderExecutiveWallets = () => {
    const query = searchQuery.trim().toLowerCase();
    const filteredWallets = query
      ? executiveWallets.filter((w) => {
        return (
          w.firstname.toLowerCase().includes(query) ||
          w.docid.toLowerCase().includes(query) ||
          w.projid.toLowerCase().includes(query)
        );
      })
      : executiveWallets;

    // Keep summary in sync with the current search results.
    const walletSummary = {
      // Count distinct wallet cards using the normalized non-empty wallet id.
      total: new Set(filteredWallets.map((w) => w.id)).size,
      // Matches DB logic: SUM(UD.TRANSFERAMT)
      tottransferamt: filteredWallets.reduce(
        (sum, w) => sum + (Number(w.transferamt) || 0),
        0,
      ),
    };

    return (
      <View style={styles.section}>
        {/* Search */}
        <View style={styles.searchBarContainer}>
          <View style={styles.searchBar}>
            <SearchIcon width={16} height={16} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search docid, project, requestby..."
              placeholderTextColor="#9ca3af"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <XIcon width={16} height={16} color="#9ca3af" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Summary Stats */}
        <View style={styles.walletSummaryGrid}>
          <View style={[styles.card, styles.walletSummaryBlue]}>
            <Text style={styles.walletSummaryLabel}>Total Wallets</Text>
            <Text style={styles.walletSummaryValue}>{walletSummary.total}</Text>
          </View>
          <View style={[styles.walletSummaryCard, styles.walletSummaryLow]}>
            <Text style={styles.walletSummaryLabel}>Total transferred</Text>
            <Text style={styles.walletSummaryValue}>
              ₹{refundAmount(walletSummary.tottransferamt)}
            </Text>
          </View>
          {/* <View style={[styles.card, styles.walletSummaryRed]}>
            <Text style={styles.walletSummaryLabel}>Low Balance</Text>
            <Text style={styles.walletSummaryValue}>
              {executiveWallets.filter((w) => w.balanceStatus === 'critical' || w.balanceStatus === 'low').length}
            </Text>
          </View>  */}
          {/* <View style={[styles.card, styles.walletSummaryGreen]}>
            <Text style={styles.walletSummaryLabel}>Healthy</Text>
            <Text style={styles.walletSummaryValue}>
              {executiveWallets.filter((w) => w.balanceStatus === 'healthy').length}
            </Text>
          </View>  */}
        </View>

        {/* Executive Wallets List */}
        {walletsLoading ? (
          <View style={[styles.emptyState, styles.emptyStateCenter, { paddingVertical: 48 }]}>
            <ActivityIndicator size="large" color="#7c3aed" />
            <Text style={styles.emptyStateTitle}>Loading wallets...</Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {filteredWallets.length === 0 ? (
              <View style={[styles.emptyState, styles.emptyStateCenter]}>
                <WalletIcon width={48} height={48} color="#9ca3af" />
                <Text style={styles.emptyStateTitle}>No wallets found</Text>
              </View>
            ) : (
              filteredWallets.map((executive, index) => (
                <TouchableOpacity
                  key={`${String(executive.docid ?? executive.id ?? 'wallet')}-${index}`}
                  activeOpacity={0.9}
                  style={[
                    styles.card,
                    executive.balanceStatus === 'critical'
                      ? styles.walletCardCritical
                      : executive.balanceStatus === 'low'
                        ? styles.walletCardLow
                        : null,
                  ]}
                  onPress={() => {
                    router.push({
                      pathname: '/(site-expense)/(drilldown)/ExecutiveWalletsDrillDown',
                      params: {
                        ewFirstname: executive.firstname,
                        ewProjid: executive.projid,
                        ewBalance: String(executive.balance),
                        ewBalanceStatus: executive.balanceStatus,
                      },
                    } as any)
                  }}
                >
                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <View style={styles.flex1}>
                        <View style={styles.idBadgeRow}>
                          <Text style={styles.execName}>{executive.firstname}</Text>
                        </View>
                        <Text style={styles.execMeta}>
                          {executive.docid} • {executive.projid}
                        </Text>
                      </View>
                      <View style={styles.amountColumn}>
                        <Text
                          style={[
                            styles.walletBalance,
                            executive.balanceStatus === 'critical'
                              ? styles.walletBalanceCritical
                              : executive.balanceStatus === 'low'
                                ? styles.walletBalanceLow
                                : styles.walletBalanceHealthy,
                          ]}
                        >
                          ₹{executive.balance.toLocaleString()}
                        </Text>
                        <Text style={styles.walletBalanceLabel}>Current Balance</Text>
                      </View>
                    </View>

                    <View style={styles.lastTransferCard}>
                      <View style={styles.rowBetween}>
                        <View style={styles.iconRow}>
                          <TrendingUpIcon width={14} height={14} color="#16a34a" />
                          <Text style={styles.lastTransferLabel}>Total Transfer</Text>
                        </View>
                        <View style={styles.amountColumn}>
                          <Text style={styles.lastTransferAmount}>
                            ₹{Number(executive.transferamt).toLocaleString('en-IN')}
                          </Text>
                          {/* <Text style={styles.lastTransferDate}>
                            {formatDateDDMMYYYY(executive.expdate)}
                          </Text> */}
                        </View>
                      </View>
                      {/* <View style={styles.lastTransferBadgeRow}>
                        <Text
                          style={[
                            styles.transferTypeBadge,
                            executive.lastTransfer.type === 'full'
                              ? styles.transferTypeBadgeFull
                              : styles.transferTypeBadgePartial,
                          ]}
                        >
                          {executive.lastTransfer.type === 'full'
                            ? '💰 Full Transfer'
                            : '⚡ Partial Transfer'}
                        </Text>
                      </View> */}
                    </View>

                    <View style={styles.monthTotalRow}>
                      <Text style={styles.monthTotalLabel}>This Month Total</Text>
                      <Text style={styles.monthTotalValue}>
                        ₹{executive.monthlyTotal.toLocaleString()}
                      </Text>
                    </View>

                    <View style={styles.expandRow}>
                      <Text style={styles.expandText}>Tap to view recent payments</Text>
                      <ChevronRightIcon width={14} height={14} color="#9ca3af" />
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}
      </View>
    );
  };

  const renderExecutiveDetail = () => {
    const executive = executiveWallets.find(e => e.id === selectedExecutive);
    if (!executive) return null;

    const paginatedExecutiveTransactions = executiveTransactions.slice(0, executiveTransactionsLimit);
    const hasMoreExecutiveTransactions = executiveTransactionsLimit < executiveTransactions.length;

    const paginatedExecutiveFundCards = executiveFundCards.slice(0, executiveFundCardsLimit);
    const hasMoreExecutiveFundCards = executiveFundCardsLimit < executiveFundCards.length;

    const handleLoadMoreExecutiveTransactions = () => {
      if (!hasMoreExecutiveTransactions || executiveTransactionsLoadingMore) {
        return;
      }
      setExecutiveTransactionsLoadingMore(true);
      requestAnimationFrame(() => {
        setExecutiveTransactionsLimit((prev) => prev + EXECUTIVE_TRANSACTIONS_PAGE_SIZE);
        setExecutiveTransactionsLoadingMore(false);
      });
    };

    const handleRecentTxnScroll = (event: any) => {
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      const paddingToBottom = 20;
      const isCloseToBottom =
        layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;

      if (isCloseToBottom) {
        handleLoadMoreExecutiveTransactions();
      }
    };

    const handleLoadMoreExecutiveFundCards = () => {
      if (!hasMoreExecutiveFundCards || executiveFundCardsLoadingMore) {
        return;
      }
      setExecutiveFundCardsLoadingMore(true);
      requestAnimationFrame(() => {
        setExecutiveFundCardsLimit((prev) => prev + EXECUTIVE_FUND_CARDS_PAGE_SIZE);
        setExecutiveFundCardsLoadingMore(false);
      });
    };

    const handleFundCardsScroll = (event: any) => {
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      const paddingToBottom = 20;
      const isCloseToBottom =
        layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;

      if (isCloseToBottom) {
        handleLoadMoreExecutiveFundCards();
      }
    };

    return (
      <View style={styles.section}>
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            setSelectedExecutive(null);
            setCurrentView('wallets');
          }}
          style={styles.backRow}
        >
          <ArrowLeftIcon width={16} height={16} color="#2563eb" />
          <Text style={styles.backText}>Back to All Executives</Text>
        </TouchableOpacity>

        {/* Executive Header */}
        <View
          style={[
            styles.card,
            styles.execHeaderCard,
            executive.balanceStatus === 'critical'
              ? styles.execHeaderCritical
              : executive.balanceStatus === 'low'
                ? styles.execHeaderLow
                : styles.execHeaderNormal,
          ]}
        >
          <View style={styles.cardBody}>
            <View style={styles.execHeaderRow}>
              {/* <WalletIcon
                width={24}
                height={24}
                color={
                  executive.balanceStatus === 'critical'
                    ? '#dc2626'
                    : executive.balanceStatus === 'low'
                    ? '#d97706'
                    : '#2563eb'
                }
              /> */}
              <View style={styles.flex1}>
                <Text style={styles.execHeaderName}>{executive.firstname}</Text>
                <Text style={styles.execHeaderMeta}>
                  {/* {executive.docid} • */}
                  {executive.projid}
                </Text>
              </View>
              {/* {executive.balanceStatus === 'critical' && (
                <Text style={styles.execStatusCritical}>⚠️ Critical</Text>
              )} */}
              {/* {executive.balanceStatus === 'low' && (
                <Text style={styles.execStatusLow}>⚡ Low Balance</Text>
              )} */}
            </View>
            <Text
              style={[
                styles.execHeaderBalance,
                executive.balanceStatus === 'critical'
                  ? styles.walletBalanceCritical
                  : executive.balanceStatus === 'low'
                    ? styles.walletBalanceLow
                    : styles.walletBalanceHealthy,
              ]}
            >
              ₹{executive.balance.toLocaleString()}
            </Text>
            <Text style={styles.execHeaderBalanceLabel}>Happay Card Balance</Text>
          </View>
        </View>

        {/* Monthly Summary */}
        <View style={styles.card}>
          <View style={styles.monthSummaryGrid}>
            <View>
              <Text style={styles.summaryLabel}>Month Received</Text>
              <Text style={styles.summaryValueGreen}>
                ₹{executiveMonthlyAmount.received.toLocaleString()}
              </Text>
            </View>
            <View>
              <Text style={styles.summaryLabel}>Month Spent</Text>
              <Text style={styles.summaryValueRed}>
                ₹{executiveMonthlyAmount.spent.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

        {/* Recent Transactions */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Recent Transactions</Text>
            <Text style={styles.transactionsCount}>
              {executiveTransactions.length} transactions
            </Text>
          </View>
          {(selectedExecutive && !executiveDetailLoaded) || executiveTransactionsLoading || executiveDetailLoading ? (
            <View style={styles.loadingMoreContainer}>
              <ActivityIndicator size="small" color="#7c3aed" />
              <Text style={styles.loadingMoreText}>Loading transactions...</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.recentTxnScroll}
              contentContainerStyle={styles.listStack}
              nestedScrollEnabled
              showsVerticalScrollIndicator
              onScroll={handleRecentTxnScroll}
              scrollEventThrottle={16}
            >
              {paginatedExecutiveTransactions.map((txn, index) => {
                const id = String(txn.ID ?? txn.id ?? '');
                const docid = String(txn.DOCID ?? txn.docid ?? '');
                const projid = String(txn.PROJID ?? txn.projid ?? executive.projid ?? '');
                const amount = Number(txn.AMOUNT ?? txn.amount ?? 0);
                const description = String(txn.DESCRIPTION ?? txn.description ?? '');
                const supplier = String(txn.CASUPPLIERNAME ?? txn.casuppliername ?? '').trim();
                const addedBy = String(txn.ADDEDBY ?? txn.addedby ?? '');
                const rawDate = String(txn.DOCDATE ?? txn.docdate ?? '');
                const createdOn = String(txn.CREATED_ON ?? txn.created_on ?? rawDate ?? '');


                return (
                  <View
                    key={`${id || `${projid}-${rawDate}-${amount}`}-${index}`}
                    style={[styles.transactionCard, styles.transactionCardSwipe]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.flex1}>
                        <View style={styles.idBadgeRow}>
                          <Text style={styles.txnId}>{docid || 'N/A'}</Text>
                        </View>
                        {!!supplier && (
                          <Text style={styles.txnLocation}>{supplier}</Text>
                        )}
                        <Text style={styles.txnCategory}>{description || 'No description'}</Text>
                      </View>
                      <View style={styles.amountColumn}>
                        <Text style={styles.txnAmount}>
                          -₹{amount.toLocaleString()}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.txnMetaRow}>
                      <View style={styles.iconRow}>
                        <CalendarIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.metaText}>{rawDate ? formatDateDDMMYYYY(rawDate) : 'N/A'}</Text>
                      </View>
                      <View style={styles.iconRow}>
                        <ClockIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.metaText}>{createdOn ? formatTimeFromDateTime(createdOn) : 'N/A'}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
              {(executiveTransactionsLoadingMore || hasMoreExecutiveTransactions) && (
                <View style={styles.loadingMoreContainer}>
                  {executiveTransactionsLoadingMore ? (
                    <>
                      <ActivityIndicator size="small" color="#7c3aed" />
                      <Text style={styles.loadingMoreText}>
                        Loading more... ({paginatedExecutiveTransactions.length} of {executiveTransactions.length})
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.loadingMoreText}>
                      Loading more... ({paginatedExecutiveTransactions.length} of {executiveTransactions.length})
                    </Text>
                  )}
                </View>
              )}
            </ScrollView>
          )}
        </View>

        {/* Fund Transfers Received */}
        <View style={[styles.card, styles.receivedCard]}>
          <Text style={styles.receivedTitle}>Fund Transfers Received</Text>
          {(selectedExecutive && !executiveDetailLoaded) || executiveFundCardsLoading || executiveDetailLoading ? (
            <View style={styles.loadingMoreContainer}>
              <ActivityIndicator size="small" color="#7c3aed" />
              <Text style={styles.loadingMoreText}>Loading fund transfers...</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.recentTxnScroll}
              contentContainerStyle={styles.listStack}
              nestedScrollEnabled
              showsVerticalScrollIndicator
              onScroll={handleFundCardsScroll}
              scrollEventThrottle={16}
            >
              {paginatedExecutiveFundCards.map((fund, index) => {
                const transferType: TransferType =
                  fund.status.toLowerCase() === 'full'
                    ? 'full'
                    : fund.status.toLowerCase() === 'partial'
                      ? 'partial'
                      : 'partial';

                return (
                  <View
                    key={`${String(fund.unplanexpbasicid ?? fund.docid ?? 'fund')}-${index}`}
                    style={[
                      styles.paymentCard,
                      transferType === 'partial'
                        ? styles.paymentCardPartial
                        : styles.paymentCardFull,
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <View style={styles.flex1}>
                        <View style={styles.idBadgeRow}>
                          <Text style={styles.paymentId}>{fund.docid}</Text>
                          <Text
                            style={[
                              styles.transferTypeBadge,
                              transferType === 'full'
                                ? styles.transferTypeBadgeFull
                                : styles.transferTypeBadgePartial,
                            ]}
                          >
                            {fund.status.toLowerCase() === 'full'
                              ? '💰 Full'
                              : fund.status.toLowerCase() === 'partial'
                                ? '⚡ Partial'
                                : '⏳ Pending'}
                          </Text>
                        </View>
                        <Text style={styles.paymentCategory}>
                          {getUniqueCommaSeparatedValue(fund.bcategory)}
                        </Text>
                      </View>
                      <View style={styles.amountColumn}>
                        <Text
                          style={[
                            styles.paymentAmount,
                            transferType === 'full'
                              ? styles.paymentAmountFull
                              : styles.paymentAmountPartial,
                          ]}
                        >
                          +₹{Number(fund.transferamt ?? 0).toLocaleString()}
                        </Text>
                        {transferType === 'partial' && fund.approvedamt != null && (
                          <Text style={styles.paymentApproved}>
                            of ₹{Number(fund.approvedamt).toLocaleString()}
                          </Text>
                        )}
                      </View>
                    </View>
                    <View style={styles.iconRow}>
                      <CalendarIcon width={12} height={12} color="#6b7280" />
                      <Text style={styles.metaText}>{formatDateDDMMYYYY(fund.expdate)}</Text>
                    </View>
                  </View>
                );
              })}
              {(executiveFundCardsLoadingMore || hasMoreExecutiveFundCards) && (
                <View style={styles.loadingMoreContainer}>
                  {executiveFundCardsLoadingMore ? (
                    <>
                      <ActivityIndicator size="small" color="#7c3aed" />
                      <Text style={styles.loadingMoreText}>
                        Loading more... ({paginatedExecutiveFundCards.length} of {executiveFundCards.length})
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.loadingMoreText}>
                      Scroll for more ({paginatedExecutiveFundCards.length} of {executiveFundCards.length})
                    </Text>
                  )}
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    );
  };



  return (
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        {/* Header */}
        <LinearGradient
          style={styles.header}
          colors={['#7c3aed', '#4f46e5']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerLeft}>
            <DollarIcon width={24} height={24} color="#ffffff" />
            <View>
              <Text style={styles.headerTitle}>
                {currentView === 'pending' && 'Pending Transfers'}
                {currentView === 'history' && 'Transfer History'}
                {/* {currentView === 'detail' && 'Expense Details'} */}
                {currentView === 'wallets' && 'Executive Wallets'}
              </Text>
              <Text style={styles.headerSubtitle}>
                {currentView === 'pending' &&
                  (pendingLoading ? 'Updating...' : `${pendingTransfers.length} expenses awaiting transfer`)}
                {currentView === 'history' &&
                  (historyLoading ? 'Updating...' : `${transfersHistoryStats.fullamt + transfersHistoryStats.partialamt} transfers completed`)}
                {/* {currentView === 'detail' && 'Process fund transfer'} */}
                {currentView === 'wallets' && (walletsLoading ? 'Updating...' : 'View and manage executive wallets')}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
            <XIcon width={22} height={22} color="#e5e7eb" />
          </TouchableOpacity>
        </LinearGradient>

        {/* View Tabs */}
        {currentView !== 'detail' && currentView !== 'wallets' && (
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabButton, currentView === 'pending' && styles.tabButtonActive]}
              activeOpacity={0.8}
              onPress={() => setCurrentView('pending')}
            >
              <Text
                style={[
                  styles.tabText,
                  currentView === 'pending' && styles.tabTextActive,
                ]}
              >
                Pending ({pendingTransfers.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabButton, currentView === 'history' && styles.tabButtonActive]}
              activeOpacity={0.8}
              onPress={() => {
                setCurrentView('history');
              }}
            >
              <Text
                style={[
                  styles.tabText,
                  currentView === 'history' && styles.tabTextActive,
                ]}
              >
                History ({transfersHistoryStats.fullamt + transfersHistoryStats.partialamt})
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Content */}
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >
          {/* <View style={styles.contentInner}> */}
          {currentView === 'pending' && renderPendingTransfers()}
          {currentView === 'history' && renderTransferHistory()}
          {/* {currentView === 'detail' && renderExpenseDetail()} */}
          {currentView === 'wallets' && !selectedExecutive && renderExecutiveWallets()}
          {/* {currentView === 'wallets' && selectedExecutive && renderExecutiveDetail()} */}
          {/* </View> */}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    // justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    flex: 1,
    width: '100%',
    // maxHeight: '90%',
    backgroundColor: '#ffffff',
    // borderTopLeftRadius: 24,
    // borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  headerSubtitle: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
  },
  tabRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabButtonActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#9810fa',
  },
  tabText: {
    fontSize: 13,
    color: '#6b7280',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#9810fa',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 8,
    flexGrow: 1,
    paddingBottom: 24,
  },
  section: {
    gap: 12,
  },
  sectionFlex: {
    flex: 1,
  },
  searchBarContainer: {
    marginBottom: 0,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 10,
    backgroundColor: '#f9fafb',
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#111827',
  },
  listStack: {
    gap: 8,
  },
  listStackFlex: {
    flex: 1,
    minHeight: 360,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  emptyStateCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  emptyStateTitle: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
  },
  recentTxnScroll: {
    maxHeight: 320,
    marginTop: 8,
  },
  card: {
    borderRadius: 12,
    backgroundColor: '#ffffff',
    borderWidth: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
    padding: 12,
  },
  cardBody: {
    padding: 0,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  flex1: {
    flex: 1,
    minWidth: 0,
  },
  expenseId: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  expenseDesc: {
    marginTop: 2,
    fontSize: 12,
    color: '#4b5563',
  },
  amountColumn: {
    alignItems: 'flex-end',
  },
  amountBlue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
  },
  amountSub: {
    marginTop: 2,
    fontSize: 12,
    color: '#6b7280',
  },
  grid2: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 4,
    columnGap: 8,
    marginTop: 8,
    marginBottom: 8,
  },
  metaGridRows: {
    flexDirection: 'column',
    gap: 4,
    marginTop: 8,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  metaRowCell: {
    flex: 1,
    minWidth: 0,
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#4b5563',
  },
  metaTextCell: {
    flex: 1,
    minWidth: 0,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 4,
  },
  footerText: {
    fontSize: 12,
    color: '#6b7280',
  },
  footerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#f3f4f6',
  },
  filterChipActive: {
    backgroundColor: '#9810fa',
  },
  filterChipText: {
    fontSize: 12,
    color: '#374151',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  historyStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  historyStatCardGreen: {
    flex: 1,
    backgroundColor: '#ecfdf5',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    padding: 10
  },
  historyStatCardAmber: {
    flex: 1,
    backgroundColor: '#fffbeb',
    borderColor: '#fed7aa',
    borderWidth: 1,
    padding: 10
  },
  historyStatLabel: {
    fontSize: 12,
    color: '#4b5563',
  },
  historyStatValue: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: '700',
    color: '#16a34a',
  },
  historyStatValuePartial: {
    marginTop: 4,
    fontSize: 20,
    fontWeight: '700',
    color: '#e17100',
  },
  historyStatSub: {
    fontSize: 12,
    color: '#4b5563',
  },
  partialHistoryCard: {
    backgroundColor: '#fffbeb',
    // borderWidth: 2,
    // borderColor: '#fed7aa',
  },
  idBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  transferTypeBadge: {
    fontSize: 10,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  transferTypeBadgeFull: {
    backgroundColor: '#dcfce7',
    color: '#166534',
  },
  transferTypeBadgePartial: {
    backgroundColor: '#fef3c7',
    color: '#bb4d00',
    fontWeight: '600',
  },
  categoryText: {
    fontSize: 12,
    color: '#4b5563',
  },
  historyAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  historyAmountFull: {
    color: '#16a34a',
  },
  historyAmountPartial: {
    color: '#e17100',
  },
  historyApprovedText: {
    marginTop: 2,
    fontSize: 11,
    color: '#e17100',
  },
  pendingStrip: {
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fcd34d',
  },
  pendingStripTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 2,
  },
  pendingStripText: {
    fontSize: 11,
    color: '#92400e',
  },
  footerDivider: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 4,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 6,
  },
  backText: {
    fontSize: 15,
    color: '#2563eb',
    fontWeight: '500',
  },
  expenseHeaderCard: {
    backgroundColor: '#eff6ff',
  },
  expenseHeaderTop: {
    marginBottom: 8,
  },
  expenseHeaderId: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  expenseHeaderDesc: {
    fontSize: 13,
    color: '#4b5563',
  },
  expenseHeaderAmount: {
    fontSize: 26,
    fontWeight: '700',
    color: '#2563eb',
  },
  expenseHeaderLabel: {
    marginTop: 2,
    fontSize: 12,
    color: '#4b5563',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
    paddingTop: 3,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    columnGap: 12,
    padding: 8,
  },
  infoCell: {
    width: '47%',
    minWidth: 0,
    flexShrink: 1,
  },
  infoLabel: {
    fontSize: 13,
    color: '#6b7280',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    color: '#111827',
    minWidth: 0,
    flexShrink: 1,
  },
  billRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  billText: {
    fontSize: 13,
    color: '#16a34a',
  },
  fullTransferCard: {
    borderRadius: 12,
    backgroundColor: '#ecfdf5',
    borderWidth: 2,
    borderColor: '#bbf7d0',
    padding: 12,
    marginBottom: 10,
  },
  fullTransferAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#16a34a',
  },
  transferOptionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  transferOptionDesc: {
    marginTop: 4,
    fontSize: 14,
    color: '#4b5563',
  },
  partialTransferCard: {
    borderRadius: 12,
    backgroundColor: '#fffbeb',
    borderWidth: 2,
    borderColor: '#fee685',
    padding: 12,
    gap: 6,
  },
  partialInputs: {
    gap: 6,
    marginTop: 4,
  },
  partialAmountInput: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fee685',
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff7ed',
    color: '#111827',
  },
  partialRemarksInput: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fee685',
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#fff7ed',
    color: '#111827',
  },
  walletSummaryGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  walletSummaryBlue: {
    flex: 1,
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    padding: 8,
  },
  walletSummaryCard: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  walletSummaryLow: {
    backgroundColor: 'rgba(93, 240, 115, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(93, 240, 115, 0.7)',
  },
  walletSummaryRed: {
    flex: 1,
    backgroundColor: '#fee2e2',
    borderColor: '#fecaca',
    borderWidth: 1,
    padding: 8,
  },
  walletSummaryGreen: {
    flex: 1,
    backgroundColor: '#dcfce7',
    borderColor: '#bbf7d0',
    borderWidth: 1,
    padding: 8,
  },
  walletSummaryLabel: {
    fontSize: 11,
    color: '#4b5563',
    marginBottom: 2,
  },
  walletSummaryValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  walletCardCritical: {
    backgroundColor: '#fee2e2',
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  walletCardLow: {
    backgroundColor: '#fffbeb',
    borderWidth: 2,
    borderColor: '#fed7aa',
  },
  execName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  execStatusCritical: {
    fontSize: 11,
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  execStatusLow: {
    fontSize: 11,
    color: '#92400e',
    backgroundColor: '#fffbeb',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  execMeta: {
    fontSize: 11,
    color: '#6b7280',
  },
  walletBalance: {
    fontSize: 18,
    fontWeight: '700',
  },
  walletBalanceCritical: {
    color: '#dc2626',
  },
  walletBalanceLow: {
    color: '#d97706',
  },
  walletBalanceHealthy: {
    color: '#16a34a',
  },
  walletBalanceLabel: {
    fontSize: 11,
    color: '#6b7280',
  },
  lastTransferCard: {
    marginTop: 10,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  lastTransferLabel: {
    fontSize: 11,
    color: '#4b5563',
  },
  lastTransferAmount: {
    fontSize: 13,
    fontWeight: '600',
    color: '#16a34a',
  },
  lastTransferDate: {
    fontSize: 11,
    color: '#6b7280',
  },
  lastTransferBadgeRow: {
    marginTop: 4,
  },
  monthTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 6,
  },
  monthTotalLabel: {
    fontSize: 11,
    color: '#6b7280',
  },
  monthTotalValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2563eb',
  },
  expandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 4,
  },
  expandText: {
    fontSize: 11,
    color: '#6b7280',
  },
  execHeaderCard: {
    borderWidth: 0,
  },
  execHeaderCritical: {
    backgroundColor: '#fee2e2',
  },
  execHeaderLow: {
    backgroundColor: '#fffbeb',
  },
  execHeaderNormal: {
    backgroundColor: '#eff6ff',
  },
  execHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  execHeaderName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  execHeaderMeta: {
    fontSize: 11,
    color: '#6b7280',
  },
  execHeaderBalance: {
    marginTop: 2,
    fontSize: 26,
    fontWeight: '700',
  },
  execHeaderBalanceLabel: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 2,
  },
  monthSummaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  summaryLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 2,
    paddingLeft: 8,
    paddingRight: 8,
  },
  summaryValueGreen: {
    fontSize: 18,
    fontWeight: '700',
    color: '#16a34a',
    paddingLeft: 8,
  },
  summaryValueRed: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ef4444',
    paddingRight: 8,
  },
  transactionsCount: {
    fontSize: 11,
    color: '#6b7280',
    paddingRight: 8,
    paddingTop: 3,
  },
  transactionCard: {
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
  },
  transactionCardAtm: {
    backgroundColor: '#fffbeb',
    borderColor: '#fed7aa',
  },
  transactionCardSwipe: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  txnId: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },
  txnTypeBadge: {
    fontSize: 10,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  txnTypeBadgeAtm: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
  },
  txnTypeBadgeSwipe: {
    backgroundColor: '#dbeafe',
    color: '#1d4ed8',
  },
  txnLocation: {
    fontSize: 11,
    color: '#4b5563',
  },
  txnCategory: {
    fontSize: 11,
    color: '#6b7280',
    marginTop: 2,
  },
  txnAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#b91c1c',
  },
  txnBalance: {
    fontSize: 11,
    color: '#6b7280',
  },
  txnMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    marginTop: 6,
    paddingTop: 4,
  },
  receivedCard: {
    backgroundColor: '#ecfdf5',
  },
  receivedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#166534',
    marginBottom: 8,
    paddingLeft: 8,
    paddingTop: 3,
  },
  paymentCard: {
    borderRadius: 10,
    padding: 10,
    borderWidth: 2,
  },
  paymentCardFull: {
    backgroundColor: '#ffffff',
    borderColor: '#6ee7b7',
  },
  paymentCardPartial: {
    backgroundColor: '#fffbeb',
    borderColor: '#fed7aa',
  },
  paymentId: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  paymentCategory: {
    fontSize: 11,
    color: '#4b5563',
    marginTop: 2,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  paymentAmountFull: {
    color: '#16a34a',
  },
  paymentAmountPartial: {
    color: '#b45309',
  },
  paymentApproved: {
    marginTop: 2,
    fontSize: 11,
    color: '#b45309',
  },
  loadingMoreContainer: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMoreText: {
    fontSize: 12,
    color: '#6b7280',
  },
});