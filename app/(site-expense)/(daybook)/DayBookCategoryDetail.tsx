import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Platform, BackHandler, FlatList } from 'react-native';
import {
  CalendarIcon,
  DownloadIcon,
  XIcon,
  ChevronDownIcon,
  FilterIcon,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  ClipboardListIcon,
} from '@/components/svg';
import { router, useLocalSearchParams } from 'expo-router';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { Dropdown } from 'react-native-element-dropdown';

interface Project {
  id: string;
  name: string;
}

interface ExpenseListItem {
  dpbasicid: string | number;
  docid: string;
  docdate: string;
  status: string;
  apptype: string;
  projid: string;
  amount: number;
  approvedby: string;
  reason: string;
  subcategory: string;
  eitemid: string;
  arolename: string;
}

const formatDateDisplay = (isoDate: string) => {
  const parts = isoDate.split(/[-/]/);
  if (parts.length >= 3) {
    const isYearFirst = parts[0].length === 4;
    const day = (isYearFirst ? parts[2] : parts[0]).padStart(2, '0');
    const month = (isYearFirst ? parts[1] : parts[1]).padStart(2, '0');
    const year = isYearFirst ? parts[0] : parts[2];
    return `${day}/${month}/${year}`;
  }
  return isoDate;
};

const formatDateDDMMYYYY = (dateStr: string) => {
  if (!dateStr) return '-';
  const onlyDate = dateStr.split(' ')[0];
  const [year, month, day] = onlyDate.split('-');
  if (!year || !month || !day) return dateStr;
  return `${day}/${month}/${year}`;
};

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

export default function DayBookCategoryDetail() {
  const params = useLocalSearchParams<{ category?: string; date?: string; project?: string }>();
  const category = params.category ?? '';
  const date = params.date ?? '';
  const project = params.project ?? 'All Projects';  
  const { user } = useUserContext();
  const [expenseList, setExpenseList] = useState<ExpenseListItem[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedDate, setSelectedDate] = useState(date);
  const [selectedProject, setSelectedProject] = useState(project ?? 'All Projects');
  const [showDatePicker, setShowDatePicker] = useState(false);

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
    if (!user?.mailid || !user?.rolename) return;
    const projectsData = [user.mailid, user.rolename, user.rolename, user.mailid];
    const projRows = selectSiteExpenseByKey('select_pm_role_daybook_projid_filter', projectsData) as { projectmastid: string; projid: string }[];
    setProjects((Array.isArray(projRows) ? projRows : []).map((r) => ({ id: r.projectmastid, name: r.projid })));
  }, [user?.mailid, user?.rolename]);

  useEffect(() => {
    if (!user?.mailid || !user?.rolename) return;
    const projectParam = selectedProject === 'All Projects' ? 'All Projects' : selectedProject;
    const params = [user.mailid, projectParam, projectParam, user.rolename, user.rolename, user.mailid, selectedDate, category];
    const list = selectSiteExpenseByKey('select_pm_role_daybook_category_detail_list', params) as ExpenseListItem[];
    setExpenseList(Array.isArray(list) ? list : []);
  }, [user?.mailid, user?.rolename, selectedDate, selectedProject, category]);


  useEffect(() => {
    if (date) setSelectedDate(date);
  }, [date]);

  useEffect(() => {
    if (project != null) setSelectedProject(project);
  }, [project]);

  const handleClearProject = useCallback((e: any) => {
    e?.stopPropagation?.();
    setSelectedProject('All Projects');
  }, []);

  const projectDropdownData = useMemo(
    () => [
      { label: 'All Projects', value: 'All Projects' },
      ...projects.map((p) => ({ label: p.name, value: p.name })),
    ],
    [projects]
  );

  // useEffect(() => {
  //   const backAction = () => {
  //     if (router.canGoBack()) {
  //       router.back();
  //       return true;
  //     }
  //     return false;
  //   };
  //   const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
  //   return () => backHandler.remove();
  // }, []);

  const handleItemPress = (expense: ExpenseListItem) => {
    const id = expense.dpbasicid ?? expense.docid;
    if (id != null) {
      router.push({
        pathname: '/(site-expense)/(expenses)/ExpenseDetailView',
        params: { expenseId: String(id) },
      } as any);
    } else {
      router.push({
        pathname: '/(site-expense)/(daybook)/DayBookEntryDetail',
        params: { entryId: expense.docid },
      } as any);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <View style={styles.container}>
        {/* Header - same layout as Daybook.tsx */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerTitleRow}>
              <CalendarIcon color="#fff" width={20} height={20} />
              <Text style={styles.headerTitle}>{category}</Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity onPress={router.back} style={styles.iconBtn}>
                <XIcon color="#fff" width={20} height={20} />
              </TouchableOpacity>
              {/* <TouchableOpacity style={styles.iconBtn}>
                <DownloadIcon color="#fff" width={20} height={20} />
              </TouchableOpacity> */}
            </View>
          </View>

          {/* Project filter - first */}
          <View style={styles.headerFilterRow}>
            <Dropdown
              style={styles.dropdownFilterHeader}
              placeholderStyle={styles.placeholderStyleHeader}
              selectedTextStyle={styles.selectedTextStyleHeader}
              inputSearchStyle={styles.inputSearchStyle}
              data={projectDropdownData}
              value={selectedProject}
              labelField="label"
              valueField="value"
              placeholder="Select Project"
              search
              searchPlaceholder="Search..."
              maxHeight={300}
              onChange={(item) => setSelectedProject(item.value)}
              renderLeftIcon={() => (
                <View style={styles.filterIconWrap}>
                  <FilterIcon color="rgba(255,255,255,0.9)" width={16} height={16} />
                </View>
              )}
              renderRightIcon={(visible) =>
                selectedProject !== 'All Projects' ? (
                  <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                    <XIcon width={16} height={16} color="rgba(255,255,255,0.9)" />
                  </TouchableOpacity>
                ) : (
                  <View style={{ transform: [{ rotate: visible ? '180deg' : '0deg' }] }}>
                    <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.9)" />
                  </View>
                )
              }
            />
          </View>

          {/* Date selector - second */}
          <TouchableOpacity style={styles.dateSelector} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.dateText}>{formatDateDisplay(selectedDate)}</Text>
            <CalendarIcon color="#fff" width={16} height={16} />
          </TouchableOpacity>
        </View>

        {/* List - AllExpenses-style cards */}
        <FlatList
          style={styles.listContainer}
          contentContainerStyle={expenseList.length === 0 ? styles.listEmptyContent : undefined}
          data={expenseList}
          keyExtractor={(item, index) => String(item?.dpbasicid ?? item?.docid ?? index)}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyStateIconWrap}>
                <ClipboardListIcon color="#94a3b8" width={56} height={56} />
              </View>
              <Text style={styles.emptyTitle}>No data found</Text>
              <Text style={styles.emptyDesc}>
                No day book entries for the selected date and project.{'\n'}Try selecting a different date or project.
              </Text>
            </View>
          }
          renderItem={({ item: expense }: { item: ExpenseListItem }) => {
            const statusConfig = getStatusConfig(expense.status);
            const StatusIcon = statusConfig.Icon;
            return (
              <TouchableOpacity
                onPress={() => handleItemPress(expense)}
                style={styles.card}
                activeOpacity={0.7}
              >
                <View style={styles.cardContent}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.cardMainInfo}>
                      <View style={styles.idStatusRow}>
                        <Text style={styles.expenseId}>{expense.docid}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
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
                        ₹{typeof expense.amount === 'number' ? expense.amount.toLocaleString() : String(expense.amount ?? '').replace('₹', '')}
                      </Text>
                      <Text style={styles.chevron}>›</Text>
                    </View>
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.dateRow}>
                      <CalendarIcon color="#6B7280" width={12} height={12} />
                      <Text style={styles.cardDateText}>{formatDateDDMMYYYY(expense.docdate)}</Text>
                    </View>
                    <View style={styles.projectBadge}>
                      <Text style={styles.projectText} numberOfLines={1} ellipsizeMode="tail">{expense.projid}</Text>
                    </View>
                  </View>

                  <Text style={styles.submittedByText}>By: {expense.approvedby ?? 'N/A'}</Text>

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
          }}
        />
      </View>

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={(d) => {
          setSelectedDate(d);
          setShowDatePicker(false);
        }}
        selectedDate={selectedDate}
        maximumDate={new Date()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    backgroundColor: '#2563eb',
    padding: 12,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBtn: { padding: 4 },
  dateSelector: {
    marginTop: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  dateText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  headerFilterRow: { marginTop: 10, flexDirection: 'row', alignItems: 'center' },
  dropdownFilterHeader: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    height: 44,
  },
  placeholderStyleHeader: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  selectedTextStyleHeader: { color: '#fff', fontSize: 14, fontWeight: '500' },
  inputSearchStyle: { color: '#111827' },
  filterIconWrap: { marginRight: 8, justifyContent: 'center', alignItems: 'center' },
  clearButton: { padding: 2, marginLeft: 8 },
  listContainer: { flex: 1, padding: 8 },
  listEmptyContent: { flexGrow: 1 },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateIconWrap: { marginBottom: 16 },
  emptyTitle: { color: '#475569', fontSize: 17, fontWeight: '600', marginBottom: 8, textAlign: 'center' },
  emptyDesc: { color: '#64748b', fontSize: 14, textAlign: 'center', marginBottom: 4 },
  emptyDescHint: { color: '#94a3b8', fontSize: 13, textAlign: 'center', paddingHorizontal: 24 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 0.5,
  },
  cardContent: { padding: 12 },
  cardTopRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  cardMainInfo: { flex: 1, marginRight: 12 },
  idStatusRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  expenseId: { fontSize: 12, color: '#6b7280', marginRight: 8 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  statusIconBadge: { fontSize: 10, marginRight: 4 },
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
});
