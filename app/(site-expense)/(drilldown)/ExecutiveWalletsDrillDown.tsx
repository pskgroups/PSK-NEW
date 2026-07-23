import { useState, useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';

import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  XIcon,
  CalendarIcon,
  DollarIcon,
  ClockIcon,
  ArrowLeftIcon,
} from '@/components/svg';
import { initDB, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';


type TransferType = 'full' | 'partial';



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

/** Payload from HO wallet list navigation */
interface ExecutiveWalletNav {
  firstname: string;
  projid: string;
  balance: number;
  balanceStatus: 'healthy' | 'low' | 'critical';
}




const EXECUTIVE_TRANSACTIONS_PAGE_SIZE = 20;

const INR_LOCALE = 'en-IN';

/** SQLite / native bridges sometimes return aggregates as strings on device builds */
function asRupeeNumber(value: unknown): number {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '') {
        const n = Number(value.replace(/,/g, ''));
        if (Number.isFinite(n)) return n;
    }
    return 0;
}

function formatRupeeValue(value: unknown): string {
    const num = asRupeeNumber(value);
    try {
        return num.toLocaleString(INR_LOCALE);
    } catch {
        const sign = num < 0 ? '-' : '';
        const abs = Math.abs(num);
        const [intPart, decPart] = abs.toString().split('.');
        if (!intPart) return `${sign}0`;
        if (intPart.length <= 3) {
            return `${sign}${intPart}${decPart ? `.${decPart}` : ''}`;
        }
        const last3 = intPart.slice(-3);
        const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
        return `${sign}${rest},${last3}${decPart ? `.${decPart}` : ''}`;
    }
}

export default function HOAccountantDrillDown() {

    const router = useRouter();
    const { user } = useUserContext();
    const params = useLocalSearchParams<{
        ewFirstname?: string | string[];
        ewProjid?: string | string[];
        ewBalance?: string | string[];
        ewBalanceStatus?: string | string[];
        /** @deprecated Prefer ew* params — JSON in URLs breaks on some Android/release builds */
        executivewallets?: string | string[];
    }>();

    const paramToString = (v: string | string[] | undefined): string => {
        if (v == null) return '';
        return Array.isArray(v) ? String(v[0] ?? '') : String(v);
    };

    const executivewallets = useMemo((): ExecutiveWalletNav | null => {
        const fn = paramToString(params.ewFirstname).trim();
        const pid = paramToString(params.ewProjid).trim();
        const balRaw = paramToString(params.ewBalance).trim();
        const stRaw = paramToString(params.ewBalanceStatus).trim().toLowerCase();

        if (fn && pid && balRaw !== '') {
            const balance = Number(balRaw);
            const balanceStatus: ExecutiveWalletNav['balanceStatus'] =
                stRaw === 'critical' || stRaw === 'low' || stRaw === 'healthy' ? stRaw : 'healthy';
            return {
                firstname: fn,
                projid: pid,
                balance: Number.isFinite(balance) ? balance : 0,
                balanceStatus,
            };
        }

        try {
            const raw = params.executivewallets;
            const json = Array.isArray(raw) ? raw[0] : raw;
            if (!json || typeof json !== 'string') return null;
            return JSON.parse(json) as ExecutiveWalletNav;
        } catch {
            return null;
        }
    }, [
        params.ewFirstname,
        params.ewProjid,
        params.ewBalance,
        params.ewBalanceStatus,
        params.executivewallets,
    ]);

    const [monthlyAmount, setMonthlyAmount] = useState<{ received: number; spent: number }>({
        received: 0,
        spent: 0,
    });
    const [executiveTransactions, setExecutiveTransactions] = useState<ExecutiveWalletDetailRow[]>([]);
    const [executiveTransactionsLimit, setExecutiveTransactionsLimit] = useState<number>(EXECUTIVE_TRANSACTIONS_PAGE_SIZE);
    const [executiveFundCards, setExecutiveFundCards] = useState<ExecutiveWalletFundCard[]>([]);
    const [executiveTransactionsLoadingMore, setExecutiveTransactionsLoadingMore] = useState<boolean>(false);
    const [executiveDetailLoading, setExecutiveDetailLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        const run = async () => {
            if (!executivewallets || !user?.mailid) {
                setExecutiveDetailLoading(false);
                return;
            }

            const firstname = String(executivewallets.firstname ?? '').trim();
            const projid = String(executivewallets.projid ?? '').trim();
            const mail = user.mailid;
            const role = user?.rolename ?? '';

            setExecutiveDetailLoading(true);
            try {
                await initDB();
                if (cancelled) return;

                const amountParams = [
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
                const amountRows = selectSiteExpenseByKey(
                    'Select_Executive_Wallet_Detail_Page_Amount_Card',
                    amountParams,
                ) as {
                    MONTHLYTOTAL?: number;
                    monthlytotal?: number;
                    MONTHLYUTILIZEDTOTAL?: number;
                    monthlyutilizedtotal?: number;
                }[];
                const amountFirst = amountRows?.[0];
                if (!cancelled) {
                    if (amountFirst) {
                        setMonthlyAmount({
                            received: asRupeeNumber(
                                amountFirst.MONTHLYTOTAL ?? amountFirst.monthlytotal,
                            ),
                            spent: asRupeeNumber(
                                amountFirst.MONTHLYUTILIZEDTOTAL ??
                                    amountFirst.monthlyutilizedtotal,
                            ),
                        });
                    } else {
                        setMonthlyAmount({ received: 0, spent: 0 });
                    }
                }

                const detailParams = [mail, firstname, projid];
                const rows = selectSiteExpenseByKey(
                    'Select_Executive_Wallet_Detail_Page_List',
                    detailParams,
                ) as ExecutiveWalletDetailRow[];
                if (!cancelled) setExecutiveTransactions(rows);

                const fundCardParams = [firstname, mail, projid, role, role, mail];
                const fundCardRows = selectSiteExpenseByKey(
                    'Select_Executive_Wallet_Detail_Page_Fund_Card',
                    fundCardParams,
                ) as ExecutiveWalletFundCardRow[];
                const normalizedFundCards: ExecutiveWalletFundCard[] = fundCardRows.map((row) => ({
                    unplanexpbasicid: String(row.UNPLANEXPBASICID ?? row.unplanexpbasicid ?? ''),
                    docid: String(row.DOCID ?? row.docid ?? ''),
                    expdate: String(row.EXPDATE ?? row.expdate ?? ''),
                    approvedamt: Number(row.APPROVEDAMT ?? row.approvedamt ?? 0),
                    transferamt: Number(row.TRANSFERAMT ?? row.transferamt ?? 0),
                    bcategory: String(row.BCATEGORY ?? row.bcategory ?? ''),
                    status: String(row.STATUS ?? row.status ?? ''),
                }));
                if (!cancelled) setExecutiveFundCards(normalizedFundCards);
            } finally {
                if (!cancelled) setExecutiveDetailLoading(false);
            }
        };

        void run();
        return () => {
            cancelled = true;
        };
    }, [executivewallets, user?.mailid, user?.rolename]);

    // const executive = executiveWallets.find(e => e.id === selectedExecutive);
    if (!executivewallets) return null;

    const paginatedExecutiveTransactions = executiveTransactions.slice(0, executiveTransactionsLimit);
    const hasMoreExecutiveTransactions = executiveTransactionsLimit < executiveTransactions.length;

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
    return (
        <View style={styles.overlay}>
            <View style={styles.sheet}>
                <LinearGradient
                    style={styles.header}
                    colors={['#7c3aed', '#4f46e5']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                <View style={styles.headerLeft}>
                    <DollarIcon width={24} height={24} color="#ffffff" />
                    <View>
                    <Text style={styles.headerTitle}>Executive Wallets
                    </Text>
                    <Text style={styles.headerSubtitle}>
                        View and manage executive wallets
                    </Text>
                    </View>
                </View>
                <TouchableOpacity onPress={() => router.back()} hitSlop={8}>
                    <XIcon width={22} height={22} color="#e5e7eb" />
                </TouchableOpacity>
                </LinearGradient>
                <ScrollView
                style={styles.content}
                contentContainerStyle={styles.contentInner}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
                >
                    <View style={styles.section}>
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            // setSelectedExecutive(null);
            // setCurrentView('wallets');
            router.back();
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
            executivewallets.balanceStatus === 'critical'
              ? styles.execHeaderCritical
              : executivewallets.balanceStatus === 'low'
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
                <Text style={styles.execHeaderName}>{executivewallets.firstname}</Text>
                <Text style={styles.execHeaderMeta}>
                  {/* {executive.docid} • */}
                  {executivewallets.projid}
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
                executivewallets.balanceStatus === 'critical'
                  ? styles.walletBalanceCritical
                  : executivewallets.balanceStatus === 'low'
                    ? styles.walletBalanceLow
                    : styles.walletBalanceHealthy,
              ]}
            >
              ₹{formatRupeeValue(executivewallets.balance)}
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
                ₹{formatRupeeValue(monthlyAmount.received)}
              </Text>
            </View>
            <View>
              <Text style={styles.summaryLabel}>Month Spent</Text>
              <Text style={styles.summaryValueRed}>
                ₹{formatRupeeValue(monthlyAmount.spent)}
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
          {executiveDetailLoading ? (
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
              scrollEventThrottle={16}
            >
              {paginatedExecutiveTransactions.map((txn, index) => {
                const id = String(txn.ID ?? txn.id ?? '');
                const docid = String(txn.DOCID ?? txn.docid ?? '');
                const projid = String(txn.PROJID ?? txn.projid ?? executivewallets.projid ?? '');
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
                          -₹{formatRupeeValue(amount)}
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
          <ScrollView
            style={styles.recentTxnScroll}
            contentContainerStyle={styles.listStack}
            nestedScrollEnabled
            showsVerticalScrollIndicator
            scrollEventThrottle={16}
          >
              {executiveFundCards.map((fund, index) => {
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
                          +₹{formatRupeeValue(fund.transferamt ?? 0)}
                        </Text>
                        {transferType === 'partial' && fund.approvedamt != null && (
                          <Text style={styles.paymentApproved}>
                            of ₹{formatRupeeValue(fund.approvedamt)}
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
          </ScrollView>
        </View>
      </View>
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