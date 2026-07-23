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
import { formatDate } from '@/utils/date';


export default function PendingTransferDrillDown() {
    const router = useRouter();
    const { user } = useUserContext();
    const params = useLocalSearchParams<{ expensedetails?: any }>();
    const expense = JSON.parse(params.expensedetails as string);
    console.log('expensedetails', expense);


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
                    <Text style={styles.headerTitle}>Expense Details
                    </Text>
                    <Text style={styles.headerSubtitle}>
                        Process fund transfer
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
                    {/* <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => router.back()}
                        style={styles.backRow}
                    >
                        <ArrowLeftIcon width={16} height={16} color="#2563eb" />
                        <Text style={styles.backText}>Back to Pending Transfers</Text>
                    </TouchableOpacity> */}
            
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