import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FileTextIcon, IndianRupeeIcon, ChevronRightIcon, ClockIcon, CheckCircleIcon, XCircleIcon } from '@/components/svg';

import { initializeApprovalSteps } from '@/utils/approvalWorkflows';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { formatExpenseDate } from '@/utils/date';

type ApprovalStep = { role: string; title: string;
  status: 'pending' | 'approved' | 'rejected' | 'not_reached';
  approvedBy?: string;
  approvedAt?: string;
  remarks?: string;
  modifiedAmount?: number;
  isMainApprover?: boolean; // Indicates if this is the main/key approver
  canSkipWithRemarks?: boolean; // Indicates if this role can skip approval with remarks
  selfieData?: string; // Base64 selfie image for approval/rejection verification
};

type Quotation = {
  vendorName: string;
  amount: string;
  file: string | null;
};
type BudgetRequest = {
    id: string;
  executiveId: string;
  executiveName: string;
  category: string;
  subCategory: string;
  project: string;
  purpose: string;
  justification: string;
  estimatedAmount: number;
  finalAmount: number; // After modifications by approvers
  startDate: string;
  endDate?: string;
  duration?: string;
  paymentMode: 'cash' | 'happayCard' | 'rtgs';
  quotations: Quotation[];
  approvalSteps: ApprovalStep[];
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
};
type FilterStatus = 'all' | 'PENDING' | 'APPROVED' | 'REJECTED';

interface BudgetApprovalListData {
    BCATEGORY: string;
    bcategory: string;
    PROJID: string;
    TOTREQAMT: number;
    UNPLANEXPBASICID: string;
    currentstep: string;
    exppurpose: string;
    quotations: number;
    reqamt: number;
    status: string;
    submitted: string;
    FIRSTNAME: string;
    workflow: BudgetApprovalWorkflowData[];
    DOCID: string;
  }

  interface BudgetApprovalWorkflowData {
    UNEXPAPPDETAILID: string;
    UNPLANEXPBASICID: string;
    VSTATUS: string;
    AROLENAME: string;
    APPSEQUENCE: number;
  }

/** Deduplicate comma-separated category labels from DB (e.g. repeated "ESTABLISHMENT EXP"). */
function uniqueCategoriesDisplay(value: string | undefined | null): string {
  if (value == null || String(value).trim() === '') return '—';
  const parts = String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const p of parts) {
    if (!seen.has(p)) {
      seen.add(p);
      unique.push(p);
    }
  }
  return unique.join(', ');
}

//   inteface

function getCurrentStepForDisplay(request: BudgetApprovalListData): string {
    const current = request.workflow.find(s => s.VSTATUS === 'NO');
    if (current) return current.AROLENAME;
    if (request.status === 'APPROVED') return 'APPROVED';
    if (request.status === 'REJECTED') return 'REJECTED';
    return '—';
}

export default function BudgetApprovalsModal() {
    const router = useRouter();
    const { user, newRole } = useUserContext();
    console.log('newRole', newRole);
    const { status, userrole } = useLocalSearchParams<{
        status?: 'all' | 'PENDING' | 'APPROVED' | 'REJECTED';
        userrole?: string | string[];
    }>();

    const normalizedUserrole = Array.isArray(userrole) ? userrole[0] : userrole;
    /** Role for list SQL: must match executive stats (`rolename` ?? `rolename`) unless overridden by route param. */
    const queueRole =
        typeof normalizedUserrole === 'string' && normalizedUserrole.trim() !== ''
            ? normalizedUserrole.trim()
            : user?.rolename?.trim()
              ? user.rolename.trim()
              : (user?.rolename ?? '');

    const [filter, setFilter] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>(
        (Array.isArray(status) ? status[0] : status) || 'all'
    );
    const listScrollRef = useRef<ScrollView>(null);
    const [selected, setSelected] = useState<BudgetRequest | null>(null);
    const [budgetApprovalList, setBudgetApprovalList] = useState<BudgetApprovalListData[]>([]);

    const filtered = filter === 'all' ? budgetApprovalList : budgetApprovalList.filter(b => b.status === filter);


    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'PENDING':
                return( <View style={[styles.statusBadge, { backgroundColor: '#fef9c3' }]}>
                <ClockIcon width={12} height={12} color="#a16207" />
                <Text style={[styles.statusBadgeText, { color: '#a16207' }]}>PENDING</Text>
              </View>
                );
            case 'APPROVED':
                return ( <View style={[styles.statusBadge, { backgroundColor: '#dcfce7' }]}>
                    <CheckCircleIcon width={12} height={12} color="#15803d" />
                    <Text style={[styles.statusBadgeText, { color: '#15803d' }]}>APPROVED</Text>
                  </View>
                    );
            case 'REJECTED':
                return ( <View style={[styles.statusBadge, { backgroundColor: '#fee2e2' }]}>
                    <XCircleIcon width={12} height={12} color="#b91c1c" />
                    <Text style={[styles.statusBadgeText, { color: '#b91c1c' }]}>REJECTED</Text>
                  </View>
                    );
            default:
                return( <View style={[styles.statusBadge, { backgroundColor: '#fee2e2' }]}>
                    <XCircleIcon width={12} height={12} color="#b91c1c" />
                    <Text style={[styles.statusBadgeText, { color: '#b91c1c' }]}>REJECTED</Text>
                  </View>
                    );
        }
    }

    const emptyMessage = filter === 'PENDING' ? 'No pending approvals at the moment' : filter === 'APPROVED' ? 'No approved requests yet' : filter === 'REJECTED' ? 'No rejected requests' : 'No budget requests available';

    const filterTabs: { value: FilterStatus; label: string; count: number }[] = [
        { value: 'all', label: 'All', count: budgetApprovalList.length },
        { value: 'PENDING', label: 'Pending', count: budgetApprovalList.filter(b => b.status === 'PENDING').length },
        { value: 'APPROVED', label: 'Approved', count: budgetApprovalList.filter(b => b.status === 'APPROVED').length },
        { value: 'REJECTED', label: 'Rejected', count: budgetApprovalList.filter(b => b.status === 'REJECTED').length },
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

    const BudgetApprovalList = (data: unknown[]) => {
        const resultCardCount: BudgetApprovalListData[] = selectSiteExpenseByKey(
            'Select_BudgetApprovalList',
            data
        ) as BudgetApprovalListData[];
        console.log(resultCardCount, '++++++++++++++++++++>>>>>>>>>>>>>>>>');

        setBudgetApprovalList(resultCardCount);
        for (let i = 0; i < resultCardCount.length; i++) {
            const dataList = [resultCardCount[i].UNPLANEXPBASICID];
            const workflowResult = BudgetApprovalWorkflow(dataList);
            setBudgetApprovalList((prev) =>
                prev.map((item) =>
                    item.UNPLANEXPBASICID === resultCardCount[i].UNPLANEXPBASICID
                        ? { ...item, workflow: workflowResult ?? [] }
                        : item
                )
            );
        }
    };

    useEffect(() => {
        if (!user?.mailid || !user?.rolename) return;
        BudgetApprovalList([
            queueRole,
            queueRole,
            queueRole,
            user.mailid,
            queueRole,
            user.rolename,
            user.rolename,
            user.mailid,
            queueRole,
        ]);
    }, [user?.mailid, user?.rolename, queueRole]);

    useEffect(() => {
        const s = Array.isArray(status) ? status[0] : status;
        if (s === 'all' || s === 'PENDING' || s === 'APPROVED' || s === 'REJECTED') {
            setFilter(s);
        }
    }, [status]);

    useEffect(() => {
        listScrollRef.current?.scrollTo({ y: 0, animated: false });
    }, [filter]);

    const BudgetApprovalWorkflow = (data:any): BudgetApprovalWorkflowData[] => {
        const resultCardCount = selectSiteExpenseByKey(
            "Select_BudgetList_Approval_workflow",
            data
        ) as BudgetApprovalWorkflowData[];
        return resultCardCount;
    }

  

// console.log('budgetApprovalList', budgetApprovalList);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View>
                        <Text style={styles.headerTitle}>Budget Approvals</Text>
                        <Text style={styles.headerSub}>Review and approve budget requests</Text>
                    </View>
                    <TouchableOpacity style={styles.closeBtn} onPress={() => router.back()}>
                        <Text style={styles.closeBtnText}>✕</Text>
                    </TouchableOpacity>
                </View>
                {/* Status filter tabs - under app bar title */}
                <View style={styles.filterTabsWrap}>
                    {filterTabs.map((tab) => (
                        <TouchableOpacity
                            key={tab.value}
                            style={[styles.filterTabBtn, filter === tab.value && styles.filterTabBtnActive]}
                            onPress={() => setFilter(tab.value)}
                            activeOpacity={0.8}
                        >
                            <Text style={[styles.filterTabText, filter === tab.value && styles.filterTabTextActive]}>
                                {tab.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            <ScrollView
                ref={listScrollRef}
                style={styles.content}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.contentContainer}
            >
                {filtered.length === 0 ? (
                    <View style={styles.empty}>
                        <FileTextIcon width={48} height={48} color="#d1d5db" />
                        <Text style={styles.emptyTitle}>No budget requests found</Text>
                        <Text style={styles.emptySub}>{emptyMessage}</Text>
                    </View>
                ) : (
                    <View style={styles.cardList}>
                        {filtered.map((request,index) => (
                            <TouchableOpacity
                              key={index}
                              style={styles.budgetCard}
                              onPress={() =>
                                router.navigate(
                                  {
                                    pathname: '/(site-expense)/(budget)/BudgetApprovalDetail',
                                    params: { UNPLANEXPBASICID:request.UNPLANEXPBASICID ,
                                        DOCID:request.DOCID,
                                        Status:request.status,
                                        FIRSTNAME:request.FIRSTNAME,
                                        userrole:userrole,
                                    },
                                  } as any,
                                )
                              }
                              activeOpacity={0.9}>
                                {/* Header */}
                                <View style={styles.cardHeader}>
                                    <View style={styles.cardHeaderLeft}>
                                        <View style={styles.cardIdRow}>
                                            <Text style={styles.reqId}>{request.DOCID}</Text>
                                            {getStatusBadge(request.status)}
                                        </View>
                                        <Text style={styles.cardPurpose} numberOfLines={2}>{request.exppurpose}</Text>
                                    </View>
                                    <ChevronRightIcon width={20} height={20} color="#9ca3af" />
                                </View>

                                {/* Amount */}
                                <View style={styles.amountBox}>
                                    <View style={styles.amountRow}>
                                        <IndianRupeeIcon width={20} height={20} color="#2563eb" />
                                        <View style={styles.amountContent}>
                                            <Text style={styles.amountLabel}>Requested Amount</Text>
                                            <Text style={styles.amountValue}>{request.reqamt.toLocaleString('en-IN')}</Text>
                                        </View>
                                    </View>
                                    {/* {request.finalAmount != null && request.finalAmount !== request.estimatedAmount && (
                                        <Text style={styles.modifiedAmount}>Modified: ₹{request.finalAmount.toLocaleString('en-IN')}</Text>
                                    )} */}
                                </View>

                                {/* Details Grid */}
                                <View style={styles.detailsGrid}>
                                    <View style={styles.detailCell}>
                                        <Text style={styles.detailCellLabel}>Category</Text>
                                        <Text style={styles.detailCellValue} numberOfLines={5}>{uniqueCategoriesDisplay(request.bcategory)}</Text>
                                    </View>
                                    <View style={styles.detailCell}>
                                        <Text style={styles.detailCellLabel}>Project</Text>
                                        <Text style={styles.detailCellValue}>{request.PROJID}</Text>
                                    </View>
                                    <View style={styles.detailCell}>
                                        <Text style={styles.detailCellLabel}>Executive</Text>
                                        <Text style={styles.detailCellValue} numberOfLines={1}>{request.FIRSTNAME || '—'}</Text>
                                    </View>
                                    <View style={styles.detailCell}>
                                        <Text style={styles.detailCellLabel}>Submitted</Text>
                                        <Text style={styles.detailCellValue}>
                                            {formatExpenseDate(request.submitted)}
                                        </Text>
                                    </View>
                                </View>

                                {/* Approval Progress */}
                                <View style={styles.progressSection}>
                                    <View style={styles.progressHeader}>
                                        <Text style={styles.progressLabel}>Current Step:</Text>
                                        <Text style={styles.progressStep}>{getCurrentStepForDisplay(request)}</Text>
                                    </View>
                                    <View style={styles.progressBarBg}>
                                        <View
                                            style={[
                                                styles.progressBarFill,
                                                {
                                                    width: `${(request.workflow.filter(s => s.VSTATUS === 'YES').length / request.workflow.length) * 100}%`,
                                                    backgroundColor: request.status === 'approved' ? '#22c55e' : request.status === 'rejected' ? '#ef4444' : '#2563eb',
                                                },
                                            ]}
                                        />
                                    </View>
                                    <Text style={styles.progressCount}>
                                        {request.workflow.filter(s => s.VSTATUS === 'YES').length} of {request.workflow.length} approvals
                                    </Text>
                                </View>

                                {/* Quotations */}
                                {/* {request.quotations.filter(q => q.vendorName || q.amount != null).length > 0 && (
                                    <View style={styles.quotationsRow}>
                                        <Text style={styles.quotationsText}>
                                            📋 {request.quotations.filter(q => q.vendorName || q.amount != null).length} vendor quotation(s) attached
                                        </Text>
                                    </View>
                                )} */}
                                {request.quotations > 0 && (
                                    <View style={styles.quotationsRow}>
                                        <Text style={styles.quotationsText}>
                                            📋 {request.quotations} vendor quotation(s) attached
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>

            {selected && (
                <View style={styles.sheet}>
                    <View style={styles.sheetHeader}>
                        <Text style={styles.sheetTitle}>{selected.id} - {selected.category}</Text>
                        <TouchableOpacity onPress={() => setSelected(null)}><Text style={{ color: '#6b7280', fontSize: 18 }}>✕</Text></TouchableOpacity>
                    </View>
                    <ScrollView>
                        {[
                            ['Amount', `₹${selected.estimatedAmount.toLocaleString('en-IN')}`],
                            ['Category', selected.category],
                            ['Sub-Category', selected.subCategory],
                            ['Project', selected.project],
                            ['Vendor', selected.quotations[0]?.vendorName ?? (selected.quotations.length > 1 ? 'Multiple' : '—')],
                            ['Date', selected.submittedAt ? new Date(selected.submittedAt).toLocaleDateString('en-IN') : '—'],
                            ['Purpose', selected.purpose],
                        ].map(([label, val]) => (
                            <View key={label} style={styles.detailRow}>
                                <Text style={styles.detailLabel}>{label}</Text>
                                <Text style={styles.detailValue}>{val}</Text>
                            </View>
                        ))}
                        {selected.status === 'rejected' && (() => {
                            const reason = selected.approvalSteps.find(s => s.status === 'rejected')?.remarks;
                            return reason ? (
                                <View style={styles.rejectionBox}>
                                    <Text style={styles.rejectionText}>❌ {reason}</Text>
                                </View>
                            ) : null;
                        })()}
                        {selected.status === 'pending' && (
                            <View style={styles.actionRow}>
                                <TouchableOpacity style={styles.rejectBtn} onPress={() => { Alert.alert('Rejected', `Budget ${selected.id} rejected.`); setSelected(null); }}>
                                    <Text style={styles.rejectBtnText}>❌ Reject</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={styles.approveBtn} onPress={() => { Alert.alert('Approved', `Budget ${selected.id} approved!`); setSelected(null); }}>
                                    <Text style={styles.approveBtnText}>✅ Approve</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    header: { backgroundColor: '#2563eb', padding: 16 },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
    headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
    closeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    closeBtnText: { color: '#fff', fontSize: 16 },
    filterTabsWrap: {
        flexDirection: 'row',
        gap: 4,
        backgroundColor: 'rgba(255,255,255,0.1)',
        padding: 4,
        borderRadius: 8,
        marginTop: 12,
    },
    filterTabBtn: { flex: 1, paddingVertical: 8, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 6 },
    filterTabBtnActive: { backgroundColor: '#fff' },
    filterTabText: { fontSize: 12, fontWeight: '500', color: '#fff' },
    filterTabTextActive: { color: '#1d4ed8' },
    content: { flex: 1 },
    contentContainer: { padding: 8, flexGrow: 1 },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    emptyTitle: { fontSize: 14, color: '#6b7280', marginTop: 12, textAlign: 'center' },
    emptySub: { fontSize: 12, color: '#9ca3af', marginTop: 4, textAlign: 'center' },
    cardList: { gap: 0 },
    budgetCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 12,
        marginBottom: 8,
        borderWidth: 2,
        borderColor: '#e5e7eb',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
        elevation: 2,
    },
    cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
    cardHeaderLeft: { flex: 1, marginRight: 8 },
    cardIdRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
    cardPurpose: { fontSize: 14, fontWeight: '600', color: '#111827' },
    reqId: { fontSize: 12, color: '#6b7280', fontWeight: '600' },
    amountBox: { backgroundColor: '#eff6ff', borderRadius: 10, padding: 12, marginBottom: 12 },
    amountRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    amountContent: { flex: 1 },
    amountLabel: { fontSize: 11, color: '#1d4ed8', marginBottom: 2 },
    amountValue: { fontSize: 18, fontWeight: '700', color: '#1e3a8a' },
    modifiedAmount: { fontSize: 11, color: '#ea580c', marginTop: 6 },
    detailsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
    detailCell: { flex: 1, minWidth: '45%', backgroundColor: '#f9fafb', borderRadius: 8, padding: 8 },
    detailCellLabel: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
    detailCellValue: { fontSize: 12, fontWeight: '600', color: '#111827' },
    progressSection: { paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
    progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    progressLabel: { fontSize: 11, color: '#6b7280' },
    progressStep: { fontSize: 11, fontWeight: '600', color: '#2563eb' },
    progressBarBg: { height: 6, backgroundColor: '#e5e7eb', borderRadius: 3, overflow: 'hidden', marginBottom: 4 },
    progressBarFill: { height: '100%', borderRadius: 3 },
    progressCount: { fontSize: 11, color: '#9ca3af' },
    quotationsRow: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
    quotationsText: { fontSize: 11, color: '#6b7280' },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
    reqAmt: { fontSize: 14, fontWeight: '700', color: '#2563eb' },
    reqCat: { fontSize: 13, fontWeight: '700', color: '#111827', marginBottom: 4 },
    reqPurpose: { fontSize: 11, color: '#6b7280', marginBottom: 6 },
    reqMeta: { fontSize: 11, color: '#9ca3af' },
    statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
    statusBadgeText: { fontSize: 11, fontWeight: '600' },
    sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '70%', shadowColor: '#000', elevation: 20 },
    sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    sheetTitle: { fontSize: 14, fontWeight: '700', color: '#111827', flex: 1, marginRight: 8 },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
    detailLabel: { fontSize: 12, color: '#6b7280' },
    detailValue: { fontSize: 12, color: '#111827', fontWeight: '600', flex: 1, textAlign: 'right' },
    rejectionBox: { backgroundColor: '#fee2e2', borderRadius: 10, padding: 12, marginTop: 10 },
    rejectionText: { color: '#991b1b', fontSize: 12, fontWeight: '600' },
    actionRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
    rejectBtn: { flex: 1, backgroundColor: '#dc2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    rejectBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
    approveBtn: { flex: 1, backgroundColor: '#16a34a', borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
    approveBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
});
