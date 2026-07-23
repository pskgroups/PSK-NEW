import { View, Text, BackHandler, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';


import { router, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { CheckCircleIcon, ClockIcon, XCircleIcon, XIcon } from '@/components/svg';

import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { useUserContext } from '@/context/UserContext';


interface FrequentSupplierData {
    branchid: string;
    frequency: number;
    itemid: string;
    partyid: string;
    partymastid: string;
    partyname: string;
    rn: number;
    total_grn_qty: number;
  }

  interface CompletedBoqData {
    PROJID: string;
    balanceqty: number;
    boqun: string;
    outturnwdqty: number;
    status: string;
    tqty: number;
  }

  interface LastPurchaseRateData  {
    ITEMID: string;
    ITEMMASTERID: string;
    PARTYMASTID: string;
    PARTYNAME: string;
    PROJECTMASTID: string;
    PROJID: string;
    docdate: string;
    latest_rate: number;
  }

  interface PaymentStatusData {
    advancepaid: number;
    balanceamount: number;
    billamount: number;
    mname: string;
    outstanding: number;
    paidamount1: number;
    projid: string;
    unadjamount: number;
  }

  interface QualityOfSupplierData {
    itemid: string;
    ordqty: number; 
    partyid: string;
    qty: number;
    rejcount: number;
    rejqty: number;
  }
  interface CompletedItemBoqUnwise {
    LMMREQUIREMENTID: string;
    BOQQTY: number;
    BOQUN: string;
    BOQUNIT: string;
    LMMUNIT: string;
    PROJID: string;
    balqty: number;
    category: string;
    completeqty: number;
  }
export default function BudgetApprovalDetailScreen() {
    const { budgetApprovalListDetails, vendor, userrole, UNPLANEXPBASICID, DOCID, Status, FIRSTNAME } = useLocalSearchParams();
    console.log('budgetApprovalListDetails', budgetApprovalListDetails);
    const budgetApprovalListDetailsData = JSON.parse(budgetApprovalListDetails as string);
    console.log('budgetApprovalListDetailsData', budgetApprovalListDetailsData);
    console.log('vendor', vendor);

    const { user } = useUserContext();

    const [frequentSupplier, setFrequentSupplier] = useState<FrequentSupplierData[]>([]);
    const [completedBoq, setCompletedBoq] = useState<CompletedBoqData[]>([]);
    const [lastPurchaseRate, setLastPurchaseRate] = useState<LastPurchaseRateData[]>([]);
    const [paymentStatus, setPaymentStatus] = useState<PaymentStatusData[]>([]);
    const [qualityOfSupplier, setQualityOfSupplier] = useState<QualityOfSupplierData[]>([]);
    const [completedItemBoqUnwise, setCompletedItemBoqUnwise] = useState<CompletedItemBoqUnwise[]>([]);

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

    const getCurrentDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, "0");
        const month = String(today.getMonth() + 1).padStart(2, "0");
        const year = today.getFullYear();
        return `${year}-${month}-${day}`;
      };

    const datalist1 =[
        budgetApprovalListDetailsData[0].BRANCHID,
        budgetApprovalListDetailsData[0].exppurpose,
    ]
    const datalist2 = [
        budgetApprovalListDetailsData[0].PROJID,
        // 'Kallakurichi Collectorate',
    ]

    const datalist3 = [
        // 'Kallakurichi Collectorate',
        // 'LPG CYLINDER',
        // 'AJITH GAS AGENCY',
        // 'AJITH GAS AGENCY',
        budgetApprovalListDetailsData[0].PROJID,
        budgetApprovalListDetailsData[0].exppurpose,
        vendor,
        vendor,
    ];

    const datalist4 = [
        // 'Kallakurichi Collectorate',
        // 'M - SAND',
        budgetApprovalListDetailsData[0].PROJID,
        budgetApprovalListDetailsData[0].exppurpose,
    ];

    const datalist5 = [
        getCurrentDate(),
        getCurrentDate(),
        budgetApprovalListDetailsData[0].PROJID,
        vendor,
        getCurrentDate(),
        getCurrentDate(),
        budgetApprovalListDetailsData[0].PROJID,
        vendor,

        // '2026-03-28',
        // '2026-03-28',
        // 'Kallakurichi Collectorate',
        // // 'M.M. ENTERPRISES',
        // 'INDIAN K',
        // '2026-03-28',
        // '2026-03-28',
        // 'Kallakurichi Collectorate',
        // // 'M.M. ENTERPRISES',
        // 'INDIAN K',
      ];

    const datalist6 = [
        user?.mailid,
        vendor,
        // 'VASI GLASS AND PLYWOODS',
        user?.rolename,
        user?.rolename,
        user?.mailid,
    ];

    useEffect(() => {
        FrequentSupplierfunc(datalist1);
        CompletedBoqfunc(datalist2);
        LastPurchaseRatefunc(datalist3);
        CompletedItemBoqUnwisefunc(datalist4);
        PaymentStatusfunc(datalist5);
        QualityOfSupplierfunc(datalist6);
    }, []);

    const FrequentSupplierfunc = (data: any) => {
        const resultFrequentSupplier: FrequentSupplierData[] =selectSiteExpenseByKey("Select_Budget_Frequent_Supplier", data) as FrequentSupplierData[];
        setFrequentSupplier(resultFrequentSupplier);
    }

    const CompletedBoqfunc = (data: any) => { 
        const resultCompleteBoq: CompletedBoqData[] =selectSiteExpenseByKey("Select_Budget_Completed_Boq",data) as CompletedBoqData[];
        setCompletedBoq(resultCompleteBoq);
        //   console.log('Select_Budget_Completed_Boq', resultCompleteBoq);
    }

    const LastPurchaseRatefunc = (data: any) => {
        const resultLastPurchaseRate: LastPurchaseRateData[] =selectSiteExpenseByKey("Select_Last_Purchase_Rate",data) as LastPurchaseRateData[];
        setLastPurchaseRate(resultLastPurchaseRate);
        // console.log('Select_Last_Purchase_Rate', resultLastPurchaseRate);
    }

    const CompletedItemBoqUnwisefunc = (data: any) => {
        const resultCompletedItemBoqUnwise: CompletedItemBoqUnwise[] =selectSiteExpenseByKey("Select_Completed_Item_BOQUNWISE",data) as CompletedItemBoqUnwise[];
        setCompletedItemBoqUnwise(resultCompletedItemBoqUnwise);
        console.log('Select_Completed_Item_BOQUNWISE', resultCompletedItemBoqUnwise);
    }

    const PaymentStatusfunc = (data: any) => {
        const resultPaymentStatus: PaymentStatusData[] =selectSiteExpenseByKey("Select_Budget_Verification_Payment_Status",data) as PaymentStatusData[];
        setPaymentStatus(resultPaymentStatus);
        console.log('Select_Budget_Verification_Payment_Status', resultPaymentStatus);
    }

    const QualityOfSupplierfunc = (data: any) => {
        const resultQualityOfSupplier: QualityOfSupplierData[] =selectSiteExpenseByKey("Select_Budget_Quality_Of_Supplier",data) as QualityOfSupplierData[];
        setQualityOfSupplier(resultQualityOfSupplier);
    }

    const formatAmountINR = (val: unknown): string => {
        if (val === null || val === undefined) return '0';
        const raw = typeof val === 'string' ? val : String(val);
        const n = parseInt(raw, 10);
        if (Number.isNaN(n)) return '0';
        return n.toLocaleString('en-IN');
    };

    return (
        <>
        <View style={styles.overlay}>
      <View style={styles.sheet}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>Budget Verification Details</Text>
              <Text style={styles.headerSub}>ID: {DOCID}</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.closeBtn}
              accessibilityLabel="Close"
              accessibilityRole="button"
            >
              <XIcon width={20} height={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <View style={styles.statusRow}>
            {Status === 'APPROVED' && (
              <View style={styles.badgeApproved}>
                <CheckCircleIcon width={12} height={12} color="#fff" />
                <Text style={styles.badgeText}>Approved</Text>
              </View>
            )}
            {Status === 'REJECTED' && (
              <View style={styles.badgeRejected}>
                <XCircleIcon width={12} height={12} color="#fff" />
                <Text style={styles.badgeText}>Rejected</Text>
              </View>
            )}
            {Status === 'PENDING' && (
              <View style={styles.badgePending}>
                <ClockIcon width={12} height={12} color="#fff" />
                <Text style={styles.badgeText}>In Progress</Text>
              </View>
            )}
          </View>
        </View>
            <ScrollView
            style={styles.listWithScrollBar}
            scrollEnabled={true}
            showsVerticalScrollIndicator={true}
            contentContainerStyle={styles.scrollContent}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            >
                {frequentSupplier.length > 0 ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Frequent Supplier</Text>
                        {frequentSupplier.map((row, index) => (
                            <View key={index}>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>PARTYNAME</Text>
                                        <Text style={styles.detailValue}>{row.partyid}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Qty</Text>
                                        <Text style={styles.detailValue}>{formatAmountINR(row.total_grn_qty)}</Text>
                                    </View>
                                </View>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Item</Text>
                                        <Text style={styles.detailValue}>{row.itemid}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Frequency</Text>
                                        <Text style={styles.detailValue}>{row.frequency}</Text>
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                ) : null}
                {completedBoq.length > 0 ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Completed BOQ : {budgetApprovalListDetailsData[0].PROJID}</Text>
                        <ScrollView
                            style={styles.boqNestedScroll}
                            contentContainerStyle={styles.boqNestedScrollContent}
                            nestedScrollEnabled
                            showsVerticalScrollIndicator
                            keyboardShouldPersistTaps="handled"
                        >
                            {completedBoq.map((row, index) => (
                                <View key={`${row.boqun}-${index}`} style={styles.boqRow}>
                                    <Text style={styles.boqUnTitle} numberOfLines={2}>
                                        BOQ : {row.boqun}
                                    </Text>
                                    <View style={styles.boqRowMeta}>
                                        <Text style={styles.boqMetaText}>Status: {row.status}</Text>
                                        <Text style={styles.boqMetaText}>
                                            Balance qty: {formatAmountINR(row.balanceqty)}
                                        </Text>
                                        <Text style={styles.boqMetaText}>
                                            Out Turn qty: {formatAmountINR(row.outturnwdqty)}
                                        </Text>
                                        <Text style={styles.boqMetaText}>
                                            Total qty: {formatAmountINR(row.tqty)}
                                        </Text>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                ) : null}
                {lastPurchaseRate.length > 0 ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Last Purchase Rate</Text>
                        {lastPurchaseRate.map((row, index) => (
                            <View key={index}>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Item</Text>
                                        <Text style={styles.detailValue}>{row.ITEMID}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Vendor</Text>
                                        <Text style={styles.detailValue}>{row.PARTYNAME}</Text>
                                    </View>
                                </View>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Rate</Text>
                                        <Text style={styles.detailValue}>{formatAmountINR(row.latest_rate)}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Date</Text>
                                        <Text style={styles.detailValue}>{formatDate(row.docdate)}</Text>
                                    </View>
                                </View>
                            </View>
                        ))}
                    </View>
                ) : null}
                {paymentStatus.length > 0 ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Payment Status : {budgetApprovalListDetailsData[0].PROJID}</Text>
                        {paymentStatus.map((row, index) => (
                            <View key={index}>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Item</Text>
                                        <Text style={styles.detailValue}>{row.mname}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Bill Amount</Text>
                                        <Text style={styles.detailValue}>{formatAmountINR(row.billamount)}</Text>
                                    </View>
                                </View>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Paid Amount</Text>
                                        <Text style={styles.detailValue}>{formatAmountINR(row.paidamount1)}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Outstanding Amount</Text>
                                        <Text style={styles.detailValue}>{formatAmountINR(row.outstanding < 0 ? 0 : row.outstanding)}</Text>
                                    </View>
                                </View>
                                <View style={styles.detailRowdetails}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.detailLabel}>Advance Paid Amount</Text>
                                        <Text style={styles.detailValue}>{formatAmountINR(row.unadjamount)}</Text>
                                    </View>
                                    
                                </View>
                            </View>
                        ))}
                    </View>
                ) : null}
                {qualityOfSupplier.length > 0 ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Quality of Supplier : {vendor}</Text>
                        <ScrollView
                            style={styles.boqNestedScroll}
                            contentContainerStyle={styles.boqNestedScrollContent}
                            nestedScrollEnabled
                            showsVerticalScrollIndicator
                            keyboardShouldPersistTaps="handled"
                        >
                            {qualityOfSupplier.map((row, index) => (
                                <View key={`${row.itemid}-${index}`} style={styles.boqRow}>
                                    <Text style={styles.boqUnTitle} numberOfLines={2}>
                                        Item : {row.itemid}
                                    </Text>
                                    <View style={styles.boqRowMeta}>
                                        <Text style={styles.boqMetaText}>Order Quantity: {row.ordqty}</Text>
                                        <Text style={styles.boqMetaText}>Quantity: {row.qty}</Text>
                                        <Text style={styles.boqMetaText}>Rejected Count: {row.rejcount}</Text>
                                        <Text style={styles.boqMetaText}>Rejected Quantity: {row.rejqty}</Text>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                ) : null}
                {completedItemBoqUnwise.length > 0 ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Completed BOQ : {budgetApprovalListDetailsData[0].PROJID} : {budgetApprovalListDetailsData[0].exppurpose}</Text>
                        <ScrollView
                            style={styles.boqNestedScroll}
                            contentContainerStyle={styles.boqNestedScrollContent}
                            nestedScrollEnabled
                            showsVerticalScrollIndicator
                            keyboardShouldPersistTaps="handled"
                        >
                            {completedItemBoqUnwise.map((row, index) => (
                                <View key={`${row.LMMREQUIREMENTID}-${index}`} style={styles.boqRow}>
                                    <Text style={styles.boqUnTitle} numberOfLines={2}>
                                        BOQ : {row.BOQUN}
                                    </Text>
                                    <View style={styles.boqRowMeta}>
                                        <Text style={styles.boqMetaText}>Quantity: {row.BOQQTY}</Text>
                                        <Text style={styles.boqMetaText}>
                                            Unit: {row.BOQUNIT}
                                        </Text>
                                        {/* <Text style={styles.boqMetaText}>
                                           Lmm Unit: {row.LMMUNIT}
                                        </Text> */}
                                        <Text style={styles.boqMetaText}>
                                            Balance Qty: {formatAmountINR(row.balqty)}
                                        </Text>
                                        <Text style={styles.boqMetaText}>Complete Qty: {formatAmountINR(row.completeqty)}</Text>
                                    </View>
                                </View>
                            ))}
                        </ScrollView>
                    </View>
                ) : null}
                {frequentSupplier.length === 0 && completedBoq.length === 0 && lastPurchaseRate.length === 0 && paymentStatus.length === 0 && qualityOfSupplier.length === 0 && completedItemBoqUnwise.length === 0 ? (
                    <View style={styles.empty}>
                        <Text style={styles.emptyTitle}>No data found</Text>
                        <Text style={styles.emptySub}>Please try again later</Text>
                    </View>
                ) : null}
            </ScrollView>
      </View>
    </View>
        </>
    )
}

const styles = StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.5)',
    },
    sheet: {
      backgroundColor: '#fff',
      flex: 1,
      width: '100%',
      maxWidth: 448,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 20,
    },
    emptySub:{
        fontSize: 14,
        color: '#6b7280',
        textAlign: 'center',
        marginTop: 8,
    },

    header: {
      backgroundColor: '#28A745',
      padding: 16,
    },
    listWithScrollBar: {
        flex: 1,
        position: 'relative',
        padding: 16,
      },
    scrollContent: {
        paddingBottom: 24,
      },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
    headerTitle: { fontSize: 18, fontWeight: '600', color: '#fff' },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
    closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    badgeApproved: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#16a34a', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
    badgeRejected: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#dc2626', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
    badgePending: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#eab308', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999 },
    badgeText: { fontSize: 12, color: '#fff', fontWeight: '600' },
    card: {
      backgroundColor: '#fff',
      borderWidth: 1,
      borderColor: '#e5e7eb',
      borderRadius: 12,
      padding: 16,
      marginBottom: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    },
    amountCardInner: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    amountIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#dbeafe', alignItems: 'center', justifyContent: 'center' },
    amountContent: { flex: 1 },
    amountLabel: { fontSize: 12, color: '#6b7280', marginBottom: 2 },
    amountValue: { fontSize: 24, fontWeight: '700', color: '#111827' },
    modifiedText: { fontSize: 14, color: '#ea580c', marginTop: 4 },
    gridRow: { flexDirection: 'row', gap: 8 },
    gridCell: { flex: 1, backgroundColor: '#f9fafb', borderRadius: 8, padding: 8 },
    gridLabel: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
    gridValue: { fontSize: 14, fontWeight: '600', color: '#111827' },
    cardTitle: { fontSize: 14, color: '#6b7280', marginBottom: 12, fontWeight: '600' },
    boqNestedScroll: {
      maxHeight: 320,
    },
    boqNestedScrollContent: {
      paddingBottom: 4,
    },
    boqRow: {
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: '#f3f4f6',
      maxHeight: 100,
    },
    boqUnTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: '#111827',
      marginBottom: 4,
    },
    boqRowMeta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    boqMetaText: {
      fontSize: 12,
      color: '#6b7280',
    },
    detailRow: {paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
    detailRowdetails:{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6},
    detailRowLast: { borderBottomWidth: 0 },
    detailLabel: { fontSize: 12, color: '#6b7280', marginBottom: 2 },
    detailValue: { fontSize: 14, fontWeight: '600', color: '#111827', alignItems: 'center' },
    subCategoryText: { color: '#2563eb' },
    block: { marginBottom: 8 },
    blockBorder: { paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
    bodyText: { fontSize: 14, color: '#111827' },
    timelineBox: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#eff6ff', borderRadius: 12 },
    timelineContent: { flex: 1 },
    durationText: { fontSize: 12, color: '#6b7280', marginTop: 4 },
    quotationBox: { borderWidth: 2, borderColor: '#bfdbfe', backgroundColor: 'rgba(239,246,255,0.5)', borderRadius: 12, padding: 12, marginBottom: 12 },
    quotationTitle: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 8 },
    quotationGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
    quotationCell: { flex: 1, backgroundColor: '#fff', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#e5e7eb' },
    amountCellValue: { fontSize: 14, fontWeight: '600', color: '#2563eb' },
    quotationImageWrap: { height: 96, backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#e5e7eb' },
    quotationImage: { width: '100%', height: '100%' },
    workflowCard: { borderWidth: 2, borderColor: '#93c5fd', borderRadius: 12, marginBottom: 16, overflow: 'hidden' },
    workflowHeader: { backgroundColor: '#eff6ff', padding: 12 },
    workflowTitle: { fontSize: 14, fontWeight: '600', color: '#1e3a8a' },
    workflowSub: { fontSize: 12, color: '#1d4ed8', marginTop: 4 },
    stepList: {},
    stepRow: { flexDirection: 'row', padding: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
    stepApproved: { backgroundColor: '#dcfce7' },
    stepRejected: { backgroundColor: '#fee2e2' },
    stepPending: { backgroundColor: '#dbeafe' },
    stepNotReached: { backgroundColor: '#f9fafb' },
    stepIconWrap: { marginRight: 12, marginTop: 2 },
    stepDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#d1d5db', backgroundColor: '#fff' },
    stepBody: { flex: 1 },
    stepHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    stepTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
    stepStatusText: { fontSize: 12, color: '#6b7280' },
    stepMeta: { fontSize: 12, color: '#6b7280', marginBottom: 2 },
    stepDate: { fontSize: 12, color: '#9ca3af' },
    remarksBox: {
      marginTop: 8,
      padding: 8,
      backgroundColor: 'rgba(255,255,255,0.6)',
      borderRadius: 8,
      borderWidth: 1,
      borderColor: '#e5e7eb',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    remarksText: { fontSize: 12, color: '#374151', flex: 1 },
    modifiedRow: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 4 },
    modifiedLabel: { fontSize: 12, color: '#ea580c' },
    actionBar: { paddingTop: 16, paddingBottom: 8, borderTopWidth: 1, borderTopColor: '#e5e7eb', gap: 8 },
    approveBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#16a34a', paddingVertical: 16, borderRadius: 12 },
    rejectBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#dc2626', paddingVertical: 12, borderRadius: 12 },
    primaryBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
    rejectBtnText: { fontSize: 16, fontWeight: '600', color: '#fff' },
    modalOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.7)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 16,
      zIndex: 50,
    },
    dialogCard: { width: '100%', maxWidth: 448, backgroundColor: '#fff', borderRadius: 16, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 20 },
    dialogCenter: { alignItems: 'center', marginBottom: 16 },
    dialogIconWrap: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#dcfce7', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
    dialogIconRed: { backgroundColor: '#fee2e2' },
    dialogTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 },
    dialogSub: { fontSize: 14, color: '#6b7280' },
    dialogFields: { marginBottom: 24 },
    inputLabel: { fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 6 },
    input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827' },
    textArea: { minHeight: 80, textAlignVertical: 'top' },
    inputHint: { fontSize: 12, color: '#9ca3af', marginTop: 4 },
    required: { color: '#dc2626' },
    dialogActions: { flexDirection: 'row', gap: 8 },
    cancelBtn: { flex: 1, paddingVertical: 12, backgroundColor: 'red', borderRadius: 12, alignItems: 'center' },
    cancelBtnText: { fontSize: 14, fontWeight: '500', color: '#ffffff' },
    confirmBtn: { flex: 1, paddingVertical: 12, backgroundColor: '#16a34a', borderRadius: 12, alignItems: 'center' },
    confirmBtnReject: { flex: 1, paddingVertical: 12, backgroundColor: '#dc2626', borderRadius: 12, alignItems: 'center' },
    confirmBtnText: { fontSize: 14, fontWeight: '500', color: '#fff' },
    empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
    emptyTitle: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 },
    // emptySub: { fontSize: 14, color: '#6b7280' },
    pmStatusRow: { width: '100%', backgroundColor: '#f9fafb', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12, marginBottom: 10 },
    pmStatusTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 },
    pmPartyText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#111827' },
    pmRateText: { fontSize: 13, fontWeight: '700', color: '#2563eb' },
    pmMetaText: { fontSize: 12, color: '#6b7280' },
    modalCard: {
      width: '100%',
      maxWidth: 448,
      height: '80%',
      maxHeight: '80%',
      flexDirection: 'column',
      backgroundColor: '#fff',
      borderRadius: 16,
      padding: 16,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 20
    },
    pmScrollContainer: {
      width: '100%',
      flex: 1,
      minHeight: 200,
      marginBottom: 12,
    },
    pmScroll: {
      flex: 1,
    },
    pmScrollContent: {
      paddingBottom: 10,
      flexGrow: 1,
    },
    pmLoaderWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 8 },
    pmLoaderText: { fontSize: 13, color: '#6b7280' },
  });