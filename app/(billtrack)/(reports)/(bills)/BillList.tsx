import { ArrowLeftIcon, PhoneIcon } from '@/components/svg';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatIndianAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import { formatMobileNumber, getCallableNumber } from '@/utils/phone';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, FlatList, Image, InteractionManager, Linking, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import DepartmentContactSheet from '../../(bills)/(dialogue)/DepartmentContactSheet';
import CheckIcon from '../../../../components/svg/CheckIcon';
import IndianRupeeIcon from '../../../../components/svg/IndianRupeeIcon';
import SearchIcon from '../../../../components/svg/SearchIcon';
import UsersIcon from '../../../../components/svg/UsersIcon';
import XIcon from '../../../../components/svg/XIcon';
import { Badge } from '../../../../components/ui/badge';
import { Card } from '../../../../components/ui/card';
import { DropdownModal } from '../../../../components/ui/dropdown-modal';
import { Bill, BillStatus } from '../../../../types';
import { useLocalSearchParams, useRouter } from 'expo-router';

interface ReportsBillListProps {
  onFilterSet?: () => void;
}

export default function ReportsBillList({ onFilterSet }: ReportsBillListProps) {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  const params = useLocalSearchParams();
  // const { projectId, departmentId } = useLocalSearchParams<{ projectId: string, departmentId: string }>();
  const projectId = params.projectId as string | undefined;
  const departmentId = params.departmentId as string | undefined;
  const initialStatusFilter = params.initialStatusFilter as BillStatus | 'all' | undefined;
  const initialOverdueFilter = params.initialOverdueFilter === 'true';
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<BillStatus | 'all'>(initialStatusFilter !== undefined ? initialStatusFilter : 'all');
  const [overdueFilter, setOverdueFilter] = useState<boolean>(initialOverdueFilter || false);
  const [selectedBillId, setSelectedBillId] = useState<string | null>(null);
  const [showContactSheet, setShowContactSheet] = useState(false);
  const [displayCount, setDisplayCount] = useState(10);

  const [showAssignedModal, setShowAssignedModal] = useState(false);
  const filterScrollViewRef = useRef<ScrollView>(null);

  console.log('params', params);

  // Get user data from context
  const { user } = useUserContext();
  // Memoize database queries to prevent re-running on every render
  // Only refresh when sync completes (syncCounter changes) or when departmentId/projectId changes
  // const bills = useMemo(() => 
  //   selectByKey('select_bills', [user?.mobilenumber, user?.mobilenumber, user?.mobilenumber, user?.mobilenumber, user?.mobilenumber, user?.mailid, user?.rolename, user?.rolename, user?.mailid]),
  //   [ user?.mailid, user?.rolename, user?.rolename, user?.mailid, departmentId, projectId, syncCounter]
  // );

  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]) || [];


  // console.log('bills', bills.filter(b => b.status.includes('PAYMENT')));
  
  // Memoize selected bill lookup
  const selectedBill = useMemo(() => 
    bills.find(b => b.id === selectedBillId),
    [bills, selectedBillId]
  );

  // Get bill assigned to data when selectedBill changes
  // const billAssignedTo: { name: string; mobileNumber: string }[] = useMemo(() => {
    // if (!selectedBill?.billNumber || !selectedBill?.projectName) {
  //     return [];
  //   }
  //   return selectByKey('select_billassignedto', [user?.mailid, selectedBill.billNumber, selectedBill.projectName, user?.rolename, user?.rolename, user?.mailid]) || [];
  // }, [user?.mailid, selectedBill?.billNumber, selectedBill?.projectName, user?.rolename, user?.rolename, user?.mailid]);

  const billAssignedTo: { name: string, mobileNumber: string }[] = selectByKey('select_billassignedto', [
    selectedBill?.billNumber, selectedBill?.projectName]) as { name: string, mobileNumber: string }[];

  // Transform assignees to DropdownModal format (same as BillList)
  const assigneeItems = useMemo(() => {
    return billAssignedTo.map((assignee, index) => ({
      id: `${assignee.name}-${index}`,
      label: assignee.name || 'Unknown',
      value: assignee.name || 'Unknown',
      assignee: assignee,
    }));
  }, [billAssignedTo]);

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


  // Apply initial filter when component mounts with initialStatusFilter or initialOverdueFilter
  useEffect(() => {
    if (initialStatusFilter !== undefined) {
      setStatusFilter(initialStatusFilter);
    }
    if (initialOverdueFilter !== undefined) {
      setOverdueFilter(initialOverdueFilter);
    }
    // Notify parent that filter has been set (clear it so it doesn't persist)
    if (onFilterSet && (initialStatusFilter !== undefined || initialOverdueFilter !== undefined)) {
      // Use setTimeout to avoid calling during render
      setTimeout(() => onFilterSet(), 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialStatusFilter, initialOverdueFilter]); // Run when initial filters change

  // Reset display count when filter or search changes
  useEffect(() => {
    setDisplayCount(10);
  }, [statusFilter, overdueFilter, searchQuery]);

  // Scroll to show selected filter when it changes
  useEffect(() => {
    if (filterScrollViewRef.current) {
      // Use InteractionManager for smooth animation after interactions complete
      InteractionManager.runAfterInteractions(() => {
        requestAnimationFrame(() => {
          filterScrollViewRef.current?.scrollTo({ x: 0, animated: true });
        });
      });
    }
  }, [statusFilter]);

  // Filter bills by projectId, departmentId, search and overdue (for count calculation - excludes status filter)
  const searchFilteredBills = bills.filter(bill => {
    // Filter by projectId if provided
    const matchesProject = !projectId || bill.projectName === projectId;
    
    // Filter by departmentId if provided
    const matchesDepartment = !departmentId || bill.department === departmentId;
    
    const matchesSearch =
      bill.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bill.billNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bill.department.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesOverdue = !overdueFilter || bill.isOverdue === 'TRUE';

    return matchesProject && matchesDepartment && matchesSearch && matchesOverdue;
  });

  const statusConfig: Record<string, { bgColor: string; textColor: string; borderColor: string }> = {
    'INITIATED': { bgColor: '#CFFAFE', textColor: '#164E63', borderColor: '#67E8F9' },
    'BILL PREPARATION': { bgColor: '#FEF3C7', textColor: '#92400E', borderColor: '#FCD34D' },
    'BILL SUBMISSION & PASSING': { bgColor: '#DBEAFE', textColor: '#1E40AF', borderColor: '#93C5FD' },
    'BILL REALISATION': { bgColor: '#EDE9FE', textColor: '#6B21A8', borderColor: '#C4B5FD' },
    // 'PAYMENT': { bgColor: '#D1FAE5', textColor: '#065F46', borderColor: '#6EE7B7' },
  };

  // Calculate status counts from search-filtered bills
  const statusCounts = {
    all: searchFilteredBills.length,
    initiated: searchFilteredBills.filter(b => b.status === 'INITIATED').length,
    preparation: searchFilteredBills.filter(b => b.status === 'BILL PREPARATION').length,
    submission: searchFilteredBills.filter(b => b.status === 'BILL SUBMISSION & PASSING').length,
    realisation: searchFilteredBills.filter(b => b.status === 'BILL REALISATION').length,
    // payment: searchFilteredBills.filter(b => b.status === 'PAYMENT').length,
  };

  // Filter bills by search, status, and overdue (for display)
  const filteredBills = searchFilteredBills
    .filter(bill => {
      const matchesStatus = statusFilter === 'all' || bill.status === statusFilter;
      return matchesStatus;
    })
    .sort((a, b) => {
      // Prioritize overdue bills (overdueDays > 0) first, then sort by overdueDays ascending
      const aIsOverdue = a.overdueDays > 0;
      const bIsOverdue = b.overdueDays > 0;

      if (aIsOverdue !== bIsOverdue) {
        // Overdue bills come first
        return aIsOverdue ? -1 : 1;
      }

      // Within same category (both overdue or both not overdue), sort by overdueDays ascending
      if (a.overdueDays !== b.overdueDays) {
        return a.overdueDays - b.overdueDays;
      }

      // Secondary sort by bill ID for consistency
      return a.id.localeCompare(b.id);
    });

  // Get paginated bills
  const paginatedBills = filteredBills.slice(0, displayCount);
  const hasMore = filteredBills.length > displayCount;

  // Base filter buttons (excluding 'all') - using colors from statusConfig
  const baseFilterButtons = [
    { key: 'INITIATED', label: 'Initiated', count: statusCounts.initiated, color: statusConfig['INITIATED'].bgColor },
    { key: 'BILL PREPARATION', label: 'Preparation', count: statusCounts.preparation, color: statusConfig['BILL PREPARATION'].bgColor },
    { key: 'BILL SUBMISSION & PASSING', label: 'Submission', count: statusCounts.submission, color: statusConfig['BILL SUBMISSION & PASSING'].bgColor },
    { key: 'BILL REALISATION', label: 'Realisation', count: statusCounts.realisation, color: statusConfig['BILL REALISATION'].bgColor },
    // { key: 'PAYMENT', label: 'Payment', count: statusCounts.payment, color: statusConfig['PAYMENT'].bgColor },
  ];

  // Reorder: All first, then selected filter (if not 'all'), then remaining filters
  const selectedFilterButton = statusFilter !== 'all'
    ? baseFilterButtons.find(btn => btn.key === statusFilter)
    : null;

  const filterButtons = [
    { key: 'all', label: 'All', count: statusCounts.all, color: '#003366' },
    ...(selectedFilterButton ? [selectedFilterButton] : []),
    ...baseFilterButtons.filter(btn => btn.key !== statusFilter),
  ];

  // Get the subtitle text based on selected filter
  const getSubtitleText = () => {
    if (statusFilter === 'all') {
      return `${filteredBills.length} Total Bills`;
    }
    const selectedFilter = baseFilterButtons.find(btn => btn.key === statusFilter);
    const filterLabel = selectedFilter?.label || statusFilter;
    return `${filteredBills.length} ${filterLabel} Bills`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>          
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon
              width={24}
              height={24}
              color="rgba(255,255,255,0.9)"
            />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>Bills</Text>
            <Text style={styles.headerSubtitle}>{getSubtitleText()}</Text>
          </View>
          <TouchableOpacity
            onPress={()=>router.push({ pathname: '/(modules)/billtrack'})}
            activeOpacity={0.7}
          >
            <Image
              source={require('../../../../assets/images/psk_logo.png')}
              style={styles.icon}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        {/* Search */}
        <View style={styles.searchContainer}>
          <SearchIcon width={20} height={20} color="#9CA3AF" />
          <TextInput
            placeholder="Search bills, projects, departments..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        {/* Status Filter Tabs */}
        <Card style={styles.filterCard}>
          <ScrollView 
            ref={filterScrollViewRef}
            horizontal 
            showsHorizontalScrollIndicator={false}
          >
            <View style={styles.filterRow}>
              {filterButtons.map((btn) => {
                const config = btn.key === 'all' ? null : statusConfig[btn.key];
                const isActive = statusFilter === btn.key;
                return (
                  <TouchableOpacity
                    key={btn.key}
                    onPress={() => setStatusFilter(btn.key as BillStatus | 'all')}
                    style={[
                      styles.filterButton,
                      isActive && { 
                        backgroundColor: btn.color,
                        borderColor: btn.key === 'all' ? '#003366' : (config?.borderColor || '#D1D5DB'),
                      },
                    ]}
                    activeOpacity={0.7}
                  >
                    <View style={styles.filterButtonContent}>
                      {isActive && (
                        <CheckIcon width={14} height={14} color={config?.textColor || '#FFFFFF'} />
                      )}
                      <Text style={[
                        styles.filterButtonText,
                        isActive && {
                          color: btn.key === 'all' ? '#FFFFFF' : (config?.textColor || '#FFFFFF'),
                        },
                      ]}>
                        {btn.label} ({btn.count})
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </Card>

        {/* Bill List */}
        <FlatList
          data={paginatedBills}
          keyExtractor={(item) => item.id}
          renderItem={({ item: bill }) => {
            const config = statusConfig[bill.status] || statusConfig['INITIATED'];
            // Convert assignedTo to array - it comes from DB as string (GROUP_CONCAT) or could be array
            const assignedToValue = (bill as any).assignedTo;
            const assignedToArray = assignedToValue
              ? (Array.isArray(assignedToValue)
                  ? assignedToValue
                  : typeof assignedToValue === 'string'
                    ? assignedToValue.split(',').map((s: string) => s.trim()).filter(Boolean)
                    : [])
              : [];

            return (
              <TouchableOpacity
                onPress={() => router.push({
                  pathname: '/(billtrack)/(bills)/BillDetail',
                  params: { billId: bill.id }
                })}
                activeOpacity={0.7}
                disabled={bill.status === 'INITIATED'}
              >
                <Card style={styles.billCard}>
                  {/* Header - Project Name and Badge */}
                  <View style={styles.billCardHeader}>
                    <View style={styles.flex1}>
                      <Text style={styles.billName}>{bill.projectName}</Text>
                    </View>

                    {bill.isOverdue === 'TRUE' && bill.status !== 'PAYMENT' && (
                      <Badge variant="destructive" style={styles.overdueBadge}>Overdue {bill.overdueDays} days</Badge>
                    )}
                    {bill.isOverdue === 'FALSE' && bill.status !== 'INITIATED' && bill.status !== 'PAYMENT' && (
                      <Badge variant="green" style={styles.overdueBadge}>{bill.dueDate ? Math.ceil((new Date(bill.dueDate).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)) : 0} days to go</Badge>
                    )}
                  </View>

                  {/* Bill Number */}
                  <View style={styles.billNumberRow}>
                    <Text style={styles.billNumber}>{bill.billNumber}</Text>
                  </View>

                  {/* Department and Hindrance Badge */}
                  <View style={styles.departmentRow}>
                    <Text style={styles.departmentText}>Department: {bill.department}</Text>
                    {bill.hindrances > 0 && (
                      <Badge variant="destructive" style={styles.hindranceBadge}>
                        Hindrance ({bill.hindrances})
                      </Badge>
                    )}
                  </View>

                  {/* Status and Amount */}
                  <View style={styles.statusAmountRow}>
                    <TouchableOpacity
                      onPress={() => {
                        setSelectedBillId(bill.id);
                        setShowContactSheet(true);
                      }}
                      disabled={bill.status === 'INITIATED'}
                      style={[
                        styles.statusPill,
                        { backgroundColor: config.bgColor, borderColor: config.borderColor },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text style={[styles.statusText, { color: config.textColor }]}>
                        {bill.status.charAt(0).toUpperCase() + bill.status.slice(1)}
                      </Text>
                      <Text style={[styles.statusInfo, { color: config.textColor }]}>ⓘ</Text>
                    </TouchableOpacity>

                    <View style={styles.amountContainer}>
                      <IndianRupeeIcon width={16} height={16} color="#6B7280" />
                      <Text style={styles.amountText}>{formatIndianAmount(bill.amount)}</Text>
                    </View>
                  </View>

                  {/* Meta Info - Separate Section */}
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedBillId(bill.id);
                      setShowAssignedModal(true);
                    }}
                    activeOpacity={0.7}
                    style={styles.metaRowTouchable}
                  >
                    <View style={styles.metaRow}>
                    {/*{bill.submittedDate && <View style={styles.metaItem}>
                      <CalendarIcon width={12} height={12} color="#6B7280" />
                      <Text style={styles.metaText}>
                        Updated {bill.submittedDate}
                      </Text>
                    </View>}*/}



                    <View style={styles.billCardHeader}>
                      <View style={styles.metaItem}>
                        <UsersIcon width={12} height={12} color="#004080" />
                        <Text style={[styles.metaText, { color: '#004080', fontWeight: '700' }]}>{bill.assignedTocnt} assigned</Text>
                      </View>

                      <View style={styles.flex1} />
                      
                      <View style={styles.assignedToContainer}>
                        {bill.dueDate ? (
                          <Badge variant="secondary" style={styles.dueDateBadge}>
                            <Text style={[
                              styles.dueDateBadgeText,
                              bill.isOverdue === 'TRUE' ? styles.dueDateBadgeTextRed : styles.dueDateBadgeTextGreen
                            ]}>
                              Due Date: {formatDate(bill.dueDate)}
                            </Text>
                          </Badge>
                        ) : (
                          assignedToArray.length > 0 ? (
                            <View style={styles.avatarRow}>
                              {assignedToArray.slice(0, 3).map((name, index) => (
                                <View
                                  key={index}
                                  style={[
                                    styles.billCardAvatar,
                                    index > 0 && { marginLeft: -8 },
                                  ]}
                                >
                                  <Text style={styles.billCardAvatarText}>
                                    {name?.[0]?.toUpperCase() || 'U'}
                                  </Text>
                                </View>
                              ))}
                              {assignedToArray.length > 3 && (
                                <View style={[styles.billCardAvatar, styles.billCardAvatarMore, { marginLeft: -8 }]}>
                                  <Text style={styles.billCardAvatarText}>
                                    +{assignedToArray.length - 3}
                                  </Text>
                                </View>
                              )}
                            </View>
                          ) : (
                            <Text style={styles.unassignedText}>Unassigned</Text>
                          )
                        )}
                      </View>
                    </View>
                  </View>
                  </TouchableOpacity>
                </Card>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.billListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount(prev =>
                Math.min(prev + 10, filteredBills.length)
              );
            }
          }}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No bills found</Text>
              <Text style={styles.emptySubtitle}>Try adjusting your search or filters</Text>
            </Card>
          }
          ListFooterComponent={
            hasMore ? (
              <View style={styles.loadingMoreContainer}>
                <Text style={styles.loadingMoreText}>
                  Loading more... ({paginatedBills.length} of {filteredBills.length})
                </Text>
              </View>
            ) : null
          }
        />
      </View>

      {selectedBillId && (
        <DepartmentContactSheet
          open={showContactSheet}
          onClose={() => {
            setShowContactSheet(false);
            setSelectedBillId(null);
          }}
          billNumber={bills.find(b => b.id === selectedBillId)?.billNumber || ''}
          projectName={bills.find(b => b.id === selectedBillId)?.projectName || ''}
          currentStatus={bills.find(b => b.id === selectedBillId)?.status || 'INITIATED'}
          stages={bills.find(b => b.id === selectedBillId)?.stages}
        />
      )}

      {/* Assignee Dropdown Modal - same as BillList */}
      <DropdownModal
        visible={showAssignedModal}
        onClose={() => setShowAssignedModal(false)}
        items={assigneeItems}
        title="Assigned To"
        onSelect={(item) => {
          if (item && typeof item !== 'string') {
            const selectedItem = item as any;
            const assignee = selectedItem.assignee;
            if (assignee && assignee.mobileNumber) {
              const callableNumber = getCallableNumber(assignee.mobileNumber);
              if (callableNumber) {
                Linking.openURL(`tel:${callableNumber}`);
              }
            }
          }
          setShowAssignedModal(false);
        }}
        allowUnselect={false}
        renderItem={(item, isSelected) => {
          const dropdownItem = item as any;
          const assignee = dropdownItem.assignee;
          return (
            <View
              style={[styles.userItem, isSelected && styles.userItemSelected]}
            >
              <View style={styles.userItemContent}>
                <View style={styles.userAvatar}>
                  <Text style={styles.userAvatarText}>
                    {assignee.name?.[0]?.toUpperCase() || 'U'}
                  </Text>
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{assignee.name || 'Unknown'}</Text>
                  {assignee.mobileNumber && (
                    <Text style={styles.userMobile}>{formatMobileNumber(assignee.mobileNumber)}</Text>
                  )}
                </View>
              </View>
              {assignee.mobileNumber && (
                <View style={styles.callButtonContainer}>
                  <PhoneIcon width={20} height={20} color="#2563EB" />
                </View>
              )}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    paddingBottom: 15,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  icon: {
    width: 90,
    height: 90,
  },
  content: {
    flex: 1,
    padding: 8,
  },
  billListContent: {
    paddingBottom: 52,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
  },
  filterCard: {
    padding: 8,
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  billCard: {
    padding: 16,
    marginBottom: 8,
  },
  billCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  flex1: {
    flex: 1,
  },
  billName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  billNumber: {
    fontSize: 12,
    color: '#6B7280',
  },
  overdueBadge: {
    marginLeft: 8,
  },
  billNumberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dueDateBadge: {
    marginLeft: 8,
  },
  dueDateBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  dueDateBadgeTextRed: {
    color: '#DC2626',
    fontWeight: '600',
  },
  dueDateBadgeTextGreen: {
    color: '#078439',
    fontWeight: '600',
  },
  departmentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  departmentText: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  hindranceBadge: {
    marginLeft: 8,
  },
  statusAmountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusInfo: {
    fontSize: 10,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  amountText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  metaRowTouchable: {
    marginTop: 12,
    marginHorizontal: -16,
    marginBottom: -16,
    paddingTop: 12,
    paddingBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  assignedToContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  billCardAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#004080',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  billCardAvatarMore: {
    backgroundColor: '#6B7280',
  },
  billCardAvatarText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  unassignedText: {
    fontSize: 12,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  loadingMoreContainer: {
    padding: 16,
    alignItems: 'center',
  },
  loadingMoreText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  // Assignee DropdownModal item styles (same as BillList)
  userItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F9FAFB',
  },
  userItemSelected: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  userItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#004080',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  userAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 2,
  },
  userMobile: {
    fontSize: 12,
    color: '#6B7280',
  },
  // Bottom Modal Styles (kept for reference, unused after DropdownModal)
  bottomModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  bottomModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  bottomModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 10,
  },
  bottomModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  bottomModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  closeButton: {
    padding: 4,
  },
  assigneeListContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  assigneeSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    marginTop: 8,
    height: 44,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  assigneeSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    padding: 0,
  },
  assigneeSearchClear: {
    padding: 4,
  },
  assigneeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  assigneeItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  assigneeAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#004080',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  assigneeAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  assigneeInfo: {
    flex: 1,
    marginRight: 12,
  },
  assigneeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  assigneeSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  callButtonContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAssigneeContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAssigneeText: {
    fontSize: 14,
    color: '#6B7280',
  },
});
