import { router } from 'expo-router';
import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, TextInput, ActivityIndicator, FlatList } from 'react-native';
import { useUserContext } from '@/context/UserContext';
import { CalendarIcon, CheckCircleIcon, ClockIcon, XCircleIcon } from '@/components/svg';
import { Dropdown } from 'react-native-element-dropdown';
import { Ionicons } from '@expo/vector-icons';
import { DatePickerModal } from '../../../components/ui/date-picker-modal';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { refundAmount } from '@/utils/currency';

interface AllExpensesListProps {
  onClose: () => void;
  onOpenExpenseDetail: (expenseId: string) => void;
}

interface ExpenseProject {
  projectmastid: string | number;
  projid: string;
}

interface expenseList {
  // db columns from SELECT_MY_EXPENSE_ALL_LIST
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
  created_on: string;
  created_by: string;
  firstname: string;
}


const getCurrentDate = () => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const year = today.getFullYear();
  return `${day}-${month}-${year}`;
};

const getYearStartDate = () => {
  const today = new Date();
  const yearStart = new Date(today.getFullYear(), 0, 1);
  const dd = String(yearStart.getDate()).padStart(2, '0');
  const mm = String(yearStart.getMonth() + 1).padStart(2, '0');
  const yyyy = yearStart.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

export default function AllExpensesModal({ onClose, onOpenExpenseDetail }: AllExpensesListProps) {
  const { user } = useUserContext();

  const listRef = useRef<FlatList<any> | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [filterProject, setFilterProject] = useState<string | null>('all');
  const [startDate, setStartDate] = useState<string>(getYearStartDate());
  const [endDate, setEndDate] = useState<string>(getCurrentDate());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activePickerField, setActivePickerField] = useState<'start' | 'end' | null>(null);
  const [projectOptions, setProjectOptions] = useState<ExpenseProject[]>([]);
  const [isFiltering, setIsFiltering] = useState(false);
  const [allExpenses, setAllExpenses] = useState<expenseList[]>([]);
  const [displayCount, setDisplayCount] = useState(15);

  useEffect(() => {
    if (!user?.rolename || !user?.mailid) return;
    try {
      const projects = selectSiteExpenseByKey(
        'SELECT_MY_EXPENSE_PROJECTS' as any,
        [user.mailid, user.rolename, user.rolename, user.mailid]
      ) as ExpenseProject[];
      setProjectOptions(projects ?? []);
      setFilterProject('All Projects');
    } catch (e) {
      console.log('Error loading expense projects', e);
    }
  }, [user?.rolename, user?.mailid]);

  const toYYYYMMDD = (dateStr: string) => {
    if (!dateStr) return "";
    const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
    const [dd, mm, yyyy] = parts;
    if (!dd || !mm || !yyyy) return "";
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatDateDDMMYYYY = (dateStr: string) => {
    if (!dateStr) return "-";
    const onlyDate = dateStr.split(" ")[0];
    const [year, month, day] = onlyDate.split("-");
    if (!year || !month || !day) return dateStr;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dayNum = Number(day);
    const monthIndex = Number(month) - 1;
    const yearNum = Number(year);

    if (Number.isNaN(dayNum) || monthIndex < 0 || monthIndex > 11 || Number.isNaN(yearNum)) {
      return dateStr;
    }

    return `${dayNum} ${monthNames[monthIndex]} ${yearNum}`;
  };

  const onCallFilterFunction = () => {
    const newErrors: Record<string, string> = {};

    if (!filterProject || filterProject === "") {
      newErrors.project = "Please select a project";
    }
    if (!startDate) {
      newErrors.startDate = "Please select start date";
    }
    if (!endDate) {
      newErrors.endDate = "Please select end date";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...newErrors }));
      return;
    }

    try {
      setIsFiltering(true);

      const projectParam =
        !filterProject ||
          filterProject === "all" ||
          filterProject === "All Projects"
          ? "All Projects"
          : filterProject;

      const params = [
        user?.mailid,
        projectParam,
        projectParam,
        toYYYYMMDD(startDate),
        toYYYYMMDD(endDate),
        user?.rolename,
        user?.rolename,
        user?.mailid,
      ];

      // const limit = EXPENSE_PAGE_SIZE;
      // const offset = 0; // first page

      const listParams = [
        user?.mailid,
        projectParam,
        projectParam,
        toYYYYMMDD(startDate),
        toYYYYMMDD(endDate),
        user?.rolename,
        user?.rolename,
        user?.mailid,
        // limit,
        // offset,
      ];

      // Always load the full list for the selected project/date range.
      // Status tabs (All/Pending/Approved/Rejected) are applied on the client side
      // so that switching between them does not require re-querying the DB.
      const listResult = selectSiteExpenseByKey(
        "SELECT_MY_EXPENSE_ALL_LIST" as any,
        listParams
      ) as expenseList[];

      const list = listResult ?? [];
      setAllExpenses(list);
      setDisplayCount(15);
    } catch (e) {
      console.log("Error applying expense filters", e);
    } finally {
      setIsFiltering(false);
    }
  };

  useEffect(() => {
    setDisplayCount(15);
  }, [filterStatus, searchQuery, filterProject, startDate, endDate]);

  useEffect(() => {
    // FlatList preserves scroll position across data changes; force top when status tab changes.
    const t = setTimeout(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, 0);

    return () => clearTimeout(t);
  }, [filterStatus]);

  const formatDatePickerDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const [dd, mm, yyyy] = parts;
    return `${dd}/${mm}/${yyyy}`;
  };

  const parseDDMMYYYY = (dateStr: string) => {
    const parts = dateStr.includes('/') ? dateStr.split('/') : dateStr.split('-');
    const [dd, mm, yyyy] = parts;
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  };

  const getTodayDate = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  };

  const openDatePicker = (field: 'start' | 'end') => {
    setActivePickerField(field);
    setShowDatePicker(true);
  };

  const getCurrentDateValue = (): string | undefined => {
    const dateStr =
      activePickerField === 'start' ? startDate :
        activePickerField === 'end' ? endDate :
          undefined;

    if (!dateStr) return undefined;
    const parts = dateStr.includes('/') ? dateStr.split('/') : dateStr.split('-');
    const [dd, mm, yyyy] = parts;
    if (!dd || !mm || !yyyy) return undefined;
    return `${yyyy}-${mm}-${dd}`;
  };

  // Base expenses list (will be replaced with real data source)
  // First apply search + project filters (these should control the stats cards)
  const baseFilteredExpenses = allExpenses.filter((expense: expenseList) => {
    const normalize = (value: any) =>
      (value ?? '').toString().toLowerCase();

    const search = (searchQuery ?? '').toString().toLowerCase();

    const matchesSearch =
      !search ||
      normalize(expense.subcategory).includes(search) ||
      normalize(expense.eitemid).includes(search) ||
      normalize(expense.docid).includes(search);

    // Treat "all", null/undefined, or "All Projects" from the dropdown label as "no project filter"
    const isAllProject =
      !filterProject ||
      filterProject === 'all' ||
      filterProject === 'All Projects' ||
      filterProject === 'All Projects';

    const matchesProject = isAllProject || expense.projid === filterProject;

    let matchesDate = true;
    const expenseDate = new Date(expense.docdate);

    if (startDate) {
      const start = parseDDMMYYYY(startDate);
      if (!isNaN(start.getTime())) {
        matchesDate = matchesDate && expenseDate >= start;
      }
    }

    if (endDate) {
      const end = parseDDMMYYYY(endDate);
      if (!isNaN(end.getTime())) {
        matchesDate = matchesDate && expenseDate <= end;
      }
    }

    return matchesSearch && matchesProject && matchesDate;
  });

  const handleDateSelect = (date: string) => {
    const [year, month, day] = date.split('-');
    const formattedDate = `${day}-${month}-${year}`;

    if (activePickerField === 'start') {
      if (endDate) {
        const newStart = parseDDMMYYYY(formattedDate);
        const existingEnd = parseDDMMYYYY(endDate);
        if (newStart > existingEnd) {
          setErrors(prev => ({ ...prev, startDate: 'Start date cannot be after end date' }));
          return;
        }
      }
      setErrors(prev => ({ ...prev, startDate: '' }));
      setStartDate(formattedDate);
    }

    if (activePickerField === 'end') {
      if (startDate) {
        const newEnd = parseDDMMYYYY(formattedDate);
        const existingStart = parseDDMMYYYY(startDate);
        if (newEnd < existingStart) {
          setErrors(prev => ({ ...prev, endDate: 'End date cannot be before start date' }));
          return;
        }
      }
      setErrors(prev => ({ ...prev, endDate: '' }));
      setEndDate(formattedDate);
    }

    setShowDatePicker(false);
    setActivePickerField(null);
  };

  // Then apply status filter only for the list (normalize status from DB which is uppercase)
  // const filteredExpenses = baseFilteredExpenses.filter((expense: any) => {
  //   const normalizedStatus = (expense.status ?? '').toString().toLowerCase();
  //   const matchesStatus = filterStatus === 'all' || normalizedStatus === filterStatus;
  //   return matchesStatus;
  // });


  const filteredExpenses = useMemo(() => {
    return baseFilteredExpenses.filter(entry => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        entry.subcategory?.toLowerCase().includes(q) ||
        entry.eitemid?.toLowerCase().includes(q) ||
        entry.docid?.toLowerCase().includes(q);

      if (filterStatus === 'all') return matchesSearch;

      const normalizedStatus = (entry.status ?? '').toString().toUpperCase();
      const normalizedFilter = (filterStatus ?? '').toString().toUpperCase();
      return matchesSearch && normalizedStatus === normalizedFilter;
    });
  }, [baseFilteredExpenses, searchQuery, filterStatus]);

  const paginatedExpenses = useMemo(
    () => filteredExpenses.slice(0, displayCount),
    [filteredExpenses, displayCount]
  );

  const hasMore = filteredExpenses.length > displayCount;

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
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  // Stats should always reflect the current filters.
  // We intentionally compute counts from the locally filtered list so typing in `searchQuery`
  // updates the counts immediately (no extra DB query needed).
  const stats = {
    total: baseFilteredExpenses.length,
    pending: baseFilteredExpenses.filter(
      (e: any) => (e.status ?? '').toString().toLowerCase() === 'pending'
    ).length,
    approved: baseFilteredExpenses.filter(
      (e: any) => (e.status ?? '').toString().toLowerCase() === 'approved'
    ).length,
    rejected: baseFilteredExpenses.filter(
      (e: any) => (e.status ?? '').toString().toLowerCase() === 'rejected'
    ).length,
    // totalAmount: Math.round(baseFilteredExpenses.reduce((sum: number, e: any) => {
    //   const rawAmount = e.amount ?? 0;
    //   const amt =
    //     typeof rawAmount === 'number'
    //       ? rawAmount
    //       : parseFloat(rawAmount.toString().replace(/[^0-9.]/g, '')) || 0;
    //   return sum + amt;
    // }, 0)),


    totalAmount: Math.trunc(
      baseFilteredExpenses.reduce((sum: number, e: any) => {
        const rawAmount = e.amount ?? 0;
        const amt =
          typeof rawAmount === 'number'
            ? rawAmount
            : parseFloat(rawAmount.toString().replace(/[^0-9.]/g, '')) || 0;
        return sum + amt;
      }, 0)
    )
  };

  const FooterComponent = useCallback(
    () =>
      hasMore ? (
        <View style={styles.loadingMoreContainer}>
          <Text style={styles.loadingMoreText}>
            Loading more... ({paginatedExpenses.length} of {filteredExpenses.length})
          </Text>
        </View>
      ) : null,
    [hasMore, paginatedExpenses.length, filteredExpenses.length]
  );

  return (
    <>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={router.back} style={styles.iconButton}>
              <Text style={styles.iconText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.headerTitle}>All Expenses</Text>
            <TouchableOpacity style={styles.iconButton}>
              <Text style={styles.iconText}>↓</Text>
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Subcategory, Item, or Docid..."
              placeholderTextColor="#bfdbfe"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>



        {/* Filters */}
        <View style={styles.filtersContainer}>

          {/* Project Filter - Dropdown like InventoryReports (FIRST row) */}
          <View>
            <Dropdown
              style={styles.dropdown}
              containerStyle={styles.dropdownContainer}
              selectedTextStyle={styles.selectedText}
              data={projectOptions}
              labelField="projid"
              valueField="projid"
              // Dropdown internal value tracks the internal key (project code or ALL PROJECTS)
              value={filterProject ?? 'ALL PROJECTS'}
              placeholder="All Projects"
              searchField="projid"
              search
              searchQuery={(keyword: string, labelValue: string) => {
                const k = (keyword ?? '').toString().toLowerCase();
                const v = (labelValue ?? '').toString().toLowerCase();
                if (!k) return true;
                return v.includes(k);
              }}
              searchPlaceholder="Search project..."
              renderRightIcon={() => (
                <Ionicons name="chevron-down" size={18} color="#888" />
              )}
              renderItem={(item: any) => (
                <View style={styles.item}>
                  <Text style={styles.itemLabel}>
                    {item.projid === 'ALL PROJECTS' ? 'All Projects' : item.projid}
                  </Text>
                  {(filterProject ?? 'ALL PROJECTS') === item.projid ? (
                    <Ionicons name="checkmark" size={18} color="#000" />
                  ) : null}
                </View>
              )}
              onChange={(item: any) => {
                setFilterProject(item.projid);
              }}
            />
          </View>

          {/* Date range (Start/End) - SECOND row below project */}
          <View style={[styles.dateRow, { marginTop: 10 }]}>
            <View style={styles.dateInput}>
              <TouchableOpacity
                onPress={() => openDatePicker('start')}
                style={[styles.dateInputTouch, errors.startDate && styles.inputError]}
              >
                <Text style={[styles.dateText, !startDate && styles.datePlaceholder]}>
                  {formatDatePickerDisplay(startDate) || 'Start Date'}
                </Text>
                <CalendarIcon width={18} height={18} color="#6B7280" />
              </TouchableOpacity>
              {errors.startDate ? (
                <Text style={styles.errorText}>{errors.startDate}</Text>
              ) : null}
            </View>
            <View style={styles.dateInput}>
              <TouchableOpacity
                onPress={() => openDatePicker('end')}
                style={[styles.dateInputTouch, errors.endDate && styles.inputError]}
              >
                <Text style={[styles.dateText, !endDate && styles.datePlaceholder]}>
                  {formatDatePickerDisplay(endDate) || 'End Date'}
                </Text>
                <CalendarIcon width={18} height={18} color="#6B7280" />
              </TouchableOpacity>
              {errors.endDate ? (
                <Text style={styles.errorText}>{errors.endDate}</Text>
              ) : null}
            </View>
          </View>
          {/* Apply Filters button - full width below date range */}
          <View style={{ marginTop: 10 }}>
            <TouchableOpacity
              style={[
                styles.applyButton,
                { opacity: isFiltering ? 0.6 : 1 },
              ]}
              onPress={onCallFilterFunction}
              disabled={isFiltering}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                {isFiltering && <ActivityIndicator size="small" color="#374151" />}
                <Text style={styles.applyButtonText}>
                  {isFiltering ? 'Applying...' : 'Apply Filters'}
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Status Filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusFilterScroll}>
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'PENDING', label: 'Pending', count: stats.pending },
              { key: 'APPROVED', label: 'Approved', count: stats.approved },
              { key: 'REJECTED', label: 'Rejected', count: stats.rejected },
            ].map((status) => (
              <TouchableOpacity
                key={status.key}
                // onPress={() => setFilterStatus(status.key as any)}
                onPress={() => {
                  setFilterStatus(status.key as any);
                }}
                style={[
                  styles.filterChip,
                  filterStatus === status.key ? styles.filterChipActive : styles.filterChipInactive
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    filterStatus === status.key ? styles.filterChipTextActive : styles.filterChipTextInactive
                  ]}
                >
                  {status.label} ({status.count})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

        </View>

        {/* Stats Summary */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statValue}>{stats.total}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Pending</Text>
            <Text style={[styles.statValue, { color: '#ea580c' }]}>{stats.pending}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Approved</Text>
            <Text style={[styles.statValue, { color: '#16a34a' }]}>{stats.approved}</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Value</Text>
            <Text style={[styles.statValue, { color: '#2563eb' }]}>₹{(stats.totalAmount)}</Text>
          </View>
        </View>

        {/* Expenses List */}
        <FlatList
          ref={listRef}
          style={styles.listContainer}
          data={paginatedExpenses}
          keyExtractor={(item: any, index: number) => item?.id ?? item?.dpbasicid ?? item?.docid ?? String(index)}
          showsVerticalScrollIndicator={false}
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount(prev =>
                Math.min(prev + 15, filteredExpenses.length)
              );
            }
          }}
          onEndReachedThreshold={0.3}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No expenses found</Text>
              <Text style={styles.emptyDesc}>Try adjusting your filters</Text>
            </View>
          }
          ListFooterComponent={FooterComponent}
          renderItem={({ item: expense }: { item: any }) => {
            const statusConfig = getStatusConfig(expense.status);
            const StatusIcon = statusConfig.Icon;
            return (
              <TouchableOpacity
                onPress={() => {
                  router.push({
                    pathname: '/(site-expense)/(expenses)/ExpenseDetailView',
                    params: { expenseId: expense.id ?? expense.dpbasicid ?? expense.docid },
                  } as any);
                }}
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
                      <Text style={styles.expensePurpose}>{expense.eitemid?.replace(/\s*,\s*/g, '\n') ?? expense.eitemid}</Text>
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
                      <Text style={styles.cardDateText}>{formatDateDDMMYYYY(expense.docdate)}</Text>
                    </View>
                    <View style={styles.projectBadge}>
                      <Text style={styles.projectText} numberOfLines={1} ellipsizeMode="tail">{expense.projid}</Text>
                    </View>
                  </View>

                  <Text style={styles.submittedByText}>By: {expense.firstname ?? 'N/A'}</Text>

                  {(expense.status ?? '').toString().toLowerCase() === 'approved' && (
                    <View style={styles.approverRemarksBox}>
                      <Text style={styles.approverRemarksTitle}>💬 Approver Remarks ({expense.firstname?.trim() ? expense.firstname : 'Not Available'})</Text>
                      <Text style={styles.approverRemarksText}>{expense.reason?.trim() ? expense.reason : 'Not Available'}</Text>
                    </View>
                  )}

                  {(expense.status ?? '').toString().toLowerCase() === 'rejected' && (
                    <View style={styles.rejectionBox}>
                      <Text style={styles.rejectionTitle}>💬 Rejection Reason ({expense.firstname?.trim() ? expense.firstname : 'Not Available'})</Text>
                      <Text style={styles.rejectionText}>{expense.reason?.trim() ? expense.reason : 'Not Available'}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />

        {/* Results Count */}
        {/* <View style={styles.resultsCountBox}>
        <Text style={styles.resultsCountText}>Showing {filteredExpenses.length} of {stats.total} expenses</Text>
      </View> */}
      </View>
      <DatePickerModal
        visible={showDatePicker}
        onClose={() => {
          setShowDatePicker(false);
          setActivePickerField(null);
        }}
        onSelect={handleDateSelect}
        selectedDate={getCurrentDateValue()}
        maximumDate={getTodayDate()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#2563eb', // blue-600
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 20,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '500',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.5)', // blue-500/50
    borderColor: '#60a5fa', // blue-400
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  searchIcon: {
    fontSize: 14,
    color: '#9ca3af', // gray-400
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    color: '#ffffff',
    fontSize: 14,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
  },
  filtersContainer: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  statusFilterScroll: {
    flexDirection: 'row',
    marginTop: 12,
    marginBottom: 0,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#2563eb',
  },
  filterChipInactive: {
    backgroundColor: '#f3f4f6',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  filterChipTextInactive: {
    color: '#374151',
  },
  dropdownsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dropdownSimulate: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  dateInput: {
    flex: 1,
  },
  dateInputTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dateText: {
    fontSize: 14,
    color: '#374151',
  },
  datePlaceholder: {
    color: '#9ca3af',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  errorText: {
    marginTop: 4,
    fontSize: 11,
    color: '#ef4444',
  },
  dropdown: {
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  dropdownContainer: {
    borderRadius: 8,
  },
  selectedText: {
    fontSize: 14,
    color: '#374151',
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  itemLabel: {
    fontSize: 14,
    color: '#111827',
  },
  dropdownIcon: {
    fontSize: 14,
    color: '#9ca3af',
    marginRight: 6,
  },
  dropdownText: {
    fontSize: 14,
    color: '#374151',
  },
  listContainer: {
    flex: 1,
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    color: '#9ca3af',
    fontSize: 14,
    marginBottom: 8,
  },
  emptyDesc: {
    color: '#6b7280',
    fontSize: 12,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardContent: {
    padding: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardMainInfo: {
    flex: 1,
    marginRight: 12,
  },
  idStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  expenseId: {
    fontSize: 12,
    color: '#6b7280',
    marginRight: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  statusIconBadge: {
    fontSize: 10,
    marginRight: 4,
  },
  statusTextBadge: {
    fontSize: 12,
    fontWeight: '500',
  },
  expenseType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  expensePurpose: {
    fontSize: 12,
    color: '#4b5563',
    marginTop: 2,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  regularAmount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
    marginTop: 2,
  },
  strikethroughAmount: {
    fontSize: 12,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  approvedAmount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#16a34a',
  },
  modifiedText: {
    fontSize: 12,
    color: '#d97706',
    marginTop: 2,
  },
  chevron: {
    fontSize: 18,
    color: '#9ca3af',
    marginLeft: 8,
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  // small calendar icon in cards
  iconSmall: {
    fontSize: 12,
    marginRight: 4,
  },
  cardDateText: {
    fontSize: 12,
    color: '#6b7280',
  },
  projectBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    flexShrink: 1,
    maxWidth: '55%',
  },
  projectText: {
    fontSize: 12,
    color: '#1d4ed8',
  },
  submittedByText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  approverRemarksBox: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
    borderWidth: 1,
    borderRadius: 8,
  },
  approverRemarksTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1e3a8a',
    marginBottom: 2,
  },
  approverRemarksText: {
    fontSize: 12,
    color: '#1d4ed8',
  },
  rejectionBox: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 8,
  },
  rejectionTitle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#7f1d1d',
    marginBottom: 2,
  },
  rejectionText: {
    fontSize: 12,
    color: '#b91c1c',
  },
  resultsCountBox: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    padding: 12,
    alignItems: 'center',
  },
  resultsCountText: {
    fontSize: 12,
    color: '#6b7280',
  },
  applyButton: {
    height: 40,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: { fontSize: 14, color: '#374151' },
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
