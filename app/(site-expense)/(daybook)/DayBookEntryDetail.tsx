import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Modal, Image, Platform } from 'react-native';
import { 
    XIcon, 
    CalendarIcon, 
    ClockIcon, 
    UserIcon, 
    MapPinIcon, 
    FileTextIcon, 
    ImageIcon, 
    CheckCircleIcon, 
    IndianRupeeIcon, 
    TagIcon,
    XCircleIcon,
    ClipboardListIcon,
} from '@/components/svg';
import { Card, CardContent } from '@/components/ui/card';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useUserContext } from '@/context/UserContext';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';

interface ExpenseListItem {
  dpbasicid: string | number;
  docid: string;
  docdate: string;
  status: string;
  projid: string;
  amount: number | string;
  approvedby: string;
  reason: string;
  subcategory: string;
  eitemid: string;
  arolename: string;
  firstname: string;
}

const getStatusConfig = (status: string) => {
  const normalized = (status ?? '').toString().toLowerCase();
  switch (normalized) {
    case 'approved':
      return { bg: '#dcfce7', text: '#15803d', Icon: CheckCircleIcon };
    case 'rejected':
      return { bg: '#fee2e2', text: '#b91c1c', Icon: XCircleIcon };
    default:
      return { bg: '#ffedd5', text: '#c2410c', Icon: ClockIcon };
  }
};

const getStatusCapitalized = (status: string) => {
  return (status ?? '').charAt(0).toUpperCase() + (status ?? '').slice(1).toLowerCase();
};

export default function DayBookEntryDetail() {
  const params = useLocalSearchParams<{ id?: string; docid?: string; docdate?: string; category?: string; subcategory?: string; amount?: string; addedBy?: string; time?: string; project?: string; status?: string }>();
  const id = params.id ?? '';
  const docid = params.docid ?? '';
  const docdate = params.docdate ?? '';
  const category = params.category ?? '';
  const subcategory = params.subcategory ?? '';
  const amount = Number(params.amount) || 0;
  const addedBy = params.addedBy ?? '';
  const time = params.time ?? '';
  const project = params.project ?? '';
  const status = params.status ?? '';
  const router = useRouter();
  const { user } = useUserContext();
  const [expenseList, setExpenseList] = useState<ExpenseListItem[]>([]);

  useEffect(() => {
    if (!user?.mailid || !user?.rolename || !id) {
      setExpenseList([]);
      return;
    }
    const list = selectSiteExpenseByKey('select_pm_role_daybook_entry_detail_list', [id]) as ExpenseListItem[];
    setExpenseList(list);
  }, [user?.mailid, user?.rolename, id]);

  console.log('id', id);
  console.log('expenseList', expenseList);

  const entryStatus = status;
  const entryStatusConfig = getStatusConfig(entryStatus);
  const EntryStatusIcon = entryStatusConfig.Icon;

  const handleItemPress = (expense: ExpenseListItem) => {
    const id = expense.dpbasicid ?? expense.docid;
    if (id != null) {
      router.push({
        pathname: '/(site-expense)/(expenses)/ExpenseDetailView',
        params: { expenseId: String(id) },
      } as any);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View style={styles.headerTitleContainer}>
                        <Text style={styles.headerTitle}>Day Book Entry</Text>
                        <Text style={styles.headerSubtitle}>ID: {docid}</Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => router.back()}
                        style={styles.closeButton}
                    >
                        <XIcon color="#fff" width={20} height={20} />
                    </TouchableOpacity>
                </View>

                {/* Category Badge */}
                <View style={styles.categoryContainer}>
                    <View style={[styles.categoryIconCircle, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                        <FileTextIcon color="#fff" width={20} height={20} />
                    </View>
                    <View>
                        <Text style={styles.categoryLabel}>{category}</Text>
                        <Text style={styles.headerDescription}>{subcategory}</Text>
                    </View>
                </View>
            </View>

            {/* Content - no ScrollView; only expense list scrolls */}
            <View style={styles.contentWrap}>
                {/* Status & Amount Card - UI based on status (approved / rejected / pending) */}
                <View style={[styles.amountCard, { backgroundColor: entryStatusConfig.bg, borderColor: entryStatusConfig.text }]}>
                    <View style={styles.amountCardContent}>
                        <View>
                            <Text style={[styles.amountLabel, { color: entryStatusConfig.text }]}>Total Amount</Text>
                            {amount > 0 ? (
                                <View style={styles.amountValueContainer}>
                                    <IndianRupeeIcon color={entryStatusConfig.text} width={20} height={20} />
                                    <Text style={[styles.amountValue, { color: entryStatusConfig.text }]}>{expenseList.reduce((acc, expense) => acc + (Number(expense.amount) || 0), 0).toFixed(2)}</Text>
                                </View>
                            ) : (
                                <Text style={[styles.noCostText, { color: entryStatusConfig.text }]}>No Cost</Text>
                            )}
                        </View>
                        <View style={[styles.statusBadge]}>
                            <EntryStatusIcon width={20} height={20} color={entryStatusConfig.text} />
                            <Text style={[styles.statusText, { color: entryStatusConfig.text }]}>
                                {getStatusCapitalized(entryStatus)}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Basic Information */}
                <Card style={styles.infoCard}>
                    <CardContent style={styles.infoCardContent}>
                        <View style={styles.infoRow}>
                            <CalendarIcon color="#2563eb" width={20} height={20} />
                            <View style={styles.infoTextContainer}>
                                <Text style={styles.infoLabel}>Date</Text>
                                <Text style={styles.infoValue}>{formatDate(docdate)}</Text>
                            </View>
                        </View>

                        <View style={styles.infoRow}>
                            <ClockIcon color="#2563eb" width={20} height={20} />
                            <View style={styles.infoTextContainer}>
                                <Text style={styles.infoLabel}>Time</Text>
                                <Text style={styles.infoValue}>{time}</Text>
                            </View>
                        </View>

                        <View style={styles.infoRow}>
                            <MapPinIcon color="#2563eb" width={20} height={20} />
                            <View style={styles.infoTextContainer}>
                                <Text style={styles.infoLabel}>Project</Text>
                                <Text style={styles.infoValue}>{project}</Text>
                            </View>
                        </View>

                        <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                            <UserIcon color="#2563eb" width={20} height={20} />
                            <View style={styles.infoTextContainer}>
                                <Text style={styles.infoLabel}>Added By</Text>
                                <Text style={styles.infoValue}>{addedBy}</Text>
                            </View>
                        </View>
                    </CardContent>
                </Card>

                {/* Expenses list - only this section scrolls */}
                <ScrollView style={styles.expenseListScroll} showsVerticalScrollIndicator={true} contentContainerStyle={styles.expenseListScrollContent} keyboardShouldPersistTaps="handled"  persistentScrollbar={true}>
                    <Text style={styles.expenseListSectionTitle}>Expenses List</Text>
                    {expenseList.length === 0 ? (
                        <View style={styles.emptyState}>
                            <View style={styles.emptyStateIconWrap}>
                                <ClipboardListIcon color="#94a3b8" width={56} height={56} />
                            </View>
                            <Text style={styles.emptyTitle}>No data found</Text>
                            <Text style={styles.emptyDesc}>
                                No day book entries for this date and project.
                            </Text>
                        </View>
                    ) : (
                        expenseList.map((expense, index) => {
                            const statusConfig = getStatusConfig(expense.status);
                            const StatusIcon = statusConfig.Icon;
                            return (
                                <TouchableOpacity
                                    key={String(expense?.dpbasicid ?? expense?.docid ?? index)}
                                    onPress={() => handleItemPress(expense)}
                                    style={styles.expenseCard}
                                    activeOpacity={0.7}
                                >
                                    <View style={styles.expenseCardContent}>
                                        <View style={styles.cardTopRow}>
                                            <View style={styles.cardMainInfo}>
                                                <View style={styles.idStatusRow}>
                                                    <Text style={styles.expenseId}>{expense.docid}</Text>
                                                    <View style={[styles.listStatusBadge, { backgroundColor: statusConfig.bg }]}>
                                                        <View style={styles.statusIconBadge}>
                                                            <StatusIcon width={14} height={14} color={statusConfig.text} />
                                                        </View>
                                                        <Text style={[styles.statusTextBadge, { color: statusConfig.text }]}>
                                                            {getStatusCapitalized(expense.status)}
                                                        </Text>
                                                    </View>
                                                </View>
                                                <Text style={styles.expenseType}>{expense.subcategory}</Text>
                                                <Text style={styles.expensePurpose}>{expense.eitemid?.replace(/\s*,\s*/g, '\n') ?? expense.eitemid ?? ''}</Text>
                                            </View>
                                            <View style={styles.amountContainer}>
                                                <Text style={styles.regularAmount}>
                                                    ₹{typeof expense.amount === 'number' ? expense.amount.toLocaleString() : (expense.amount ?? '').toString().replace('₹', '')}
                                                </Text>
                                                <Text style={styles.chevron}>›</Text>
                                            </View>
                                        </View>

                                        <View style={styles.cardFooter}>
                                            <View style={styles.dateRow}>
                                                <CalendarIcon color="#6B7280" width={12} height={12} />
                                                <Text style={styles.cardDateText}>{formatDate(expense.docdate)}</Text>
                                            </View>
                                            <View style={styles.projectBadge}>
                                                <Text style={styles.projectText} numberOfLines={1} ellipsizeMode="tail">{expense.projid}</Text>
                                            </View>
                                        </View>

                                        <Text style={styles.submittedByText}>By: {expense.firstname ?? 'N/A'}</Text>

                                        {(expense.status ?? '').toString().toLowerCase() === 'approved' && (
                                            <View style={styles.approverRemarksBox}>
                                                <Text style={styles.approverRemarksTitle}>💬 Approver Remarks ({expense.approvedby?.trim() ? expense.arolename : 'Not Available'})</Text>
                                                <Text style={styles.approverRemarksText}>{expense.reason?.trim() ? expense.reason : 'Not Available'}</Text>
                                            </View>
                                        )}

                                        {(expense.status ?? '').toString().toLowerCase() === 'rejected' && (
                                            <View style={styles.rejectionBox}>
                                                <Text style={styles.rejectionTitle}>💬 Rejection Reason ({expense.approvedby?.trim() ? expense.arolename : 'Not Available'})</Text>
                                                <Text style={styles.rejectionText}>{expense.reason?.trim() ? expense.reason : 'Not Available'}</Text>
                                            </View>
                                        )}
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    )}
                </ScrollView>
            </View>

            {/* Bottom Actions */}
            {/* <View style={styles.footer}>
                <View style={styles.actionGrid}>
                    <TouchableOpacity 
                        onPress={() => router.back()}
                        style={styles.secondaryButton}
                    >
                        <Text style={styles.secondaryButtonText}>Close</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.primaryButton}>
                        <Text style={styles.primaryButtonText}>Edit Entry</Text>
                    </TouchableOpacity>
                </View>
            </View> */}
        </View>
    </View>
  );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        backgroundColor: '#2563eb', // Fallback for gradient
        padding: 12,
    },
    headerTop: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    headerTitleContainer: {
        flex: 1,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    headerSubtitle: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 14,
        marginTop: 2,
    },
    closeButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    categoryIconCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryLabel: {
        color: 'rgba(255,255,255,0.8)',
        fontSize: 12,
    },
    headerDescription: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '500',
    },
    contentWrap: {
        flex: 1,
        padding: 8,
        gap: 8,
    },
    expenseListScroll: {
        flex: 1,
    },
    expenseListScrollContent: {
        paddingBottom: 8,
        gap: 8,
    },
    amountCard: {
        borderRadius: 12,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: '#dcfce7',
    },
    amountCardContent: {
        padding: 12,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    amountLabel: {
        fontSize: 12,
        color: '#4b5563',
        marginBottom: 4,
    },
    amountValueContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    amountValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#15803d',
    },
    noCostText: {
        fontSize: 18,
        color: '#374151',
        fontWeight: '500',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    statusText: {
        fontSize: 12,
        color: '#15803d',
        fontWeight: '500',
    },
    infoCard: {
        borderWidth: 0,
        elevation: 0.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },
    infoCardContent: {
        paddingVertical: 0,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
    },
    infoTextContainer: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: '#6b7280',
    },
    infoValue: {
        fontSize: 14,
        color: '#111827',
        fontWeight: '500',
    },
    expenseListSectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#111827', marginBottom: 12, marginTop: 4 },
    emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
    emptyStateIconWrap: { marginBottom: 16 },
    emptyTitle: { color: '#475569', fontSize: 17, fontWeight: '600', marginBottom: 8, textAlign: 'center' },
    emptyDesc: { color: '#64748b', fontSize: 14, textAlign: 'center' },
    expenseCard: {
        backgroundColor: '#ffffff',
        borderRadius: 8,
        marginBottom: 8,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 0.5,
    },
    expenseCardContent: { padding: 12 },
    cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    cardMainInfo: { flex: 1, marginRight: 12 },
    idStatusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
    expenseId: { fontSize: 12, color: '#6b7280', marginRight: 8 },
    listStatusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
    statusIconBadge: { marginRight: 4 },
    statusTextBadge: { fontSize: 12, fontWeight: '500' },
    expenseType: { fontSize: 14, fontWeight: '500', color: '#111827' },
    expensePurpose: { fontSize: 12, color: '#4b5563', marginTop: 2 },
    amountContainer: { flexDirection: 'row', alignItems: 'flex-start' },
    regularAmount: { fontSize: 14, fontWeight: '500', color: '#111827', marginTop: 2 },
    chevron: { fontSize: 18, color: '#9ca3af', marginLeft: 8, marginTop: 2 },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: '#f3f4f6',
    },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    cardDateText: { fontSize: 12, color: '#6b7280' },
    projectBadge: {
        backgroundColor: '#eff6ff',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        flexShrink: 1,
        maxWidth: '55%',
    },
    projectText: { fontSize: 12, color: '#1d4ed8' },
    submittedByText: { fontSize: 12, color: '#6b7280', marginTop: 4 },
    approverRemarksBox: {
        marginTop: 8,
        padding: 8,
        backgroundColor: '#eff6ff',
        borderColor: '#bfdbfe',
        borderWidth: 1,
        borderRadius: 8,
    },
    approverRemarksTitle: { fontSize: 12, fontWeight: '500', color: '#1e3a8a', marginBottom: 2 },
    approverRemarksText: { fontSize: 12, color: '#1d4ed8' },
    rejectionBox: {
        marginTop: 8,
        padding: 8,
        backgroundColor: '#fef2f2',
        borderColor: '#fecaca',
        borderWidth: 1,
        borderRadius: 8,
    },
    rejectionTitle: { fontSize: 12, fontWeight: '500', color: '#7f1d1d', marginBottom: 2 },
    rejectionText: { fontSize: 12, color: '#b91c1c' },
    detailCard: {
        borderWidth: 0,
        elevation: 0.5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    detailCardContent: {
        paddingVertical: 16,
    },
    detailCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 12,
    },
    detailCardHeaderText: {
        fontSize: 14,
        color: '#374151',
        fontWeight: '500',
    },
    listContainer: {
        gap: 8,
    },
    listItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#f9fafb',
        borderRadius: 8,
    },
    listItemTitle: {
        fontSize: 14,
        color: '#111827',
        fontWeight: '500',
    },
    listItemSubtitle: {
        fontSize: 12,
        color: '#6b7280',
    },
    listItemRight: {
        alignItems: 'flex-end',
    },
    listItemValue: {
        fontSize: 14,
        color: '#111827',
        fontWeight: '600',
    },
    listItemValueSub: {
        fontSize: 10,
        color: '#6b7280',
    },
    materialCost: {
        fontSize: 14,
        color: '#16a34a',
        fontWeight: 'bold',
    },
    simpleCard: {
        borderWidth: 0,
        elevation: 1,
    },
    simpleCardContent: {
        paddingVertical: 12,
    },
    simpleCardLabel: {
        fontSize: 12,
        color: '#6b7280',
        marginBottom: 4,
    },
    simpleCardValue: {
        fontSize: 14,
        color: '#111827',
    },
    noteHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 4,
    },
    attachmentsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    attachmentWrapper: {
        width: '48%',
        aspectRatio: 1,
        backgroundColor: '#f3f4f6',
        borderRadius: 8,
        overflow: 'hidden',
    },
    attachmentImage: {
        width: '100%',
        height: '100%',
    },
    approvalInfo: {
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
    },
    flex1: {
        flex: 1,
    },
    approvalByText: {
        fontSize: 14,
        color: '#15803d',
        fontWeight: '500',
    },
    approvalTimestamp: {
        fontSize: 11,
        color: '#16a34a',
    },
    footer: {
        padding: 12,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e5e7eb',
    },
    actionGrid: {
        flexDirection: 'row',
        gap: 8,
    },
    secondaryButton: {
        flex: 1,
        backgroundColor: '#f3f4f6',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    secondaryButtonText: {
        color: '#374151',
        fontSize: 14,
        fontWeight: '500',
    },
    primaryButton: {
        flex: 1,
        backgroundColor: '#2563eb',
        paddingVertical: 14,
        borderRadius: 10,
        alignItems: 'center',
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '500',
    },
});

