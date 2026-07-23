import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ClockIcon,
  MapPinIcon,
  PackageIcon,
  SearchIcon,
  UserIcon,
  XCircleIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useUserContext } from '@/context/UserContext';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { selectByKey } from '@/services/sqlitedb/db';
import { getStockIssueDisplayStatus } from '@/utils/stockIssueApprovalStatus';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface StockIssueApprovalQueueProps {
  onBack: () => void;
  onNavigateToDetail: (requestId: string) => void;
  onNavigateToNotifications: () => void;
}

interface InitialLoadList {
  APPSTATUS: string;
  PENDINGQTY?: string | number | null;
  pendingqty?: string | number | null;
  CREATED_BY: string;
  CREATED_ON: string;
  DEPARTMENT: string;
  DESIGNATION: string;
  DOCDATE: string;
  DOCID: string;
  ISSUINGTO: string;
  ITEMCOUNT: string;
  OMISSUEBASICID: string;
  PROJID: string;
  RECEIVINGFROM: string;
  REQUESTEDBY: string;
  REQUESTQTY: string;
  REQUIREDDATE: string;
}

export default function StockIssueApprovalQueue({ onBack, onNavigateToDetail, onNavigateToNotifications }: StockIssueApprovalQueueProps) {
  const router = useRouter();
  const { user, loading: userLoading } = useUserContext();
  const navigatingToDetailRef = useRef(false);

  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [localstate, setLocalstate] = useState<InitialLoadList[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    urgent: 0,
  });

  const filteredRequests = localstate.filter(request => {
    const displayStatus = getStockIssueDisplayStatus(request.APPSTATUS, [request]);
    const matchesStatus = filterStatus === 'all' || displayStatus === filterStatus;
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      (request.DOCID?.toLowerCase() || '').includes(searchLower) ||
      (request.REQUESTEDBY?.toLowerCase() || '').includes(searchLower) ||
      (request.PROJID?.toLowerCase() || '').includes(searchLower) ||
      (request.RECEIVINGFROM?.toLowerCase() || '').includes(searchLower);
    return matchesStatus && matchesSearch;
  });

  const { hasPermission } = useRolePermissions();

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
  }, [router]);

  useEffect(() => {
    if (userLoading || !user?.mailid || !user?.rolename) return;
    const mailid = user.mailid;
    const rolename = user.rolename;
    // select_Stock_Managemant_List: UPPER(?) then ? IN (roles) OR (? NOT IN (roles) AND LOWER(?)) — four placeholders
    const listParams = [mailid, rolename, rolename, mailid];
    const countParams = [
      mailid,
      rolename,
      rolename,
      mailid,
      mailid,
      rolename,
      rolename,
      mailid,
      mailid,
      rolename,
      rolename,
      mailid,
      mailid,
      rolename,
      rolename,
      mailid,
    ];
    FilteredListFuc(listParams, countParams);
  }, [userLoading, user?.mailid, user?.rolename]);


  const FilteredListFuc = (data: any, countData: any) => {
    const resultListCount: InitialLoadList[] = selectByKey("select_Stock_Managemant_List", data) as InitialLoadList[];
    setLocalstate(resultListCount);

    const resultCounts: any[] = selectByKey("select_Stock_Managemant_List_Count", countData) as any[];
    if (resultCounts && resultCounts.length > 0) {
      const row: any = resultCounts[0];
      setStats({
        total: row.TOTALCOUNT ?? 0,
        approved: row.APPROVEDCOUNT ?? 0,
        pending: row.PENDINGCOUNT ?? 0,
        urgent: row.REJECTEDGCOUNT ?? 0,
      });
    } else {
      setStats({
        total: 0,
        approved: 0,
        pending: 0,
        urgent: 0,
      });
    }
  }

  // Unified color system for filters and status badges
  const getStatusColors = (status: string) => {
    switch (status) {
      case 'PENDING':
        return {
          backgroundColor: '#FFF7ED',
          borderColor: '#FED7AA',
          textColor: '#C2410C',
          iconColor: '#C2410C',
        };
      case 'APPROVED':
        return {
          backgroundColor: '#F0FDF4',
          borderColor: '#BBF7D0',
          textColor: '#15803D',
          iconColor: '#15803D',
        };
      case 'REJECTED':
        return {
          backgroundColor: '#FEF2F2',
          borderColor: '#FECACA',
          textColor: '#B91C1C',
          iconColor: '#B91C1C',
        };
      // case 'ISSUED':
      //   return {
      //     backgroundColor: '#EFF6FF',
      //     borderColor: '#BFDBFE',
      //     textColor: '#1D4ED8',
      //     iconColor: '#1D4ED8',
      //   };
      default: // 'all'
        return {
          backgroundColor: '#E6F0FF',
          borderColor: '#004080',
          textColor: '#004080',
          iconColor: '#004080',
        };
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    const colors = getStatusColors(status);
    return {
      backgroundColor: colors.backgroundColor,
      borderWidth: 1,
      borderColor: colors.borderColor,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
    };
  };

  const getStatusBadgeTextStyle = (status: string) => {
    const colors = getStatusColors(status);
    return {
      color: colors.textColor,
      fontSize: 10,
      fontWeight: '600' as const,
    };
  };

  const getFilterChipStyle = (value: string, isActive: boolean) => {
    if (!isActive) {
      return {
        backgroundColor: '#FFFFFF',
        borderColor: '#D1D5DB',
      };
    }

    const colors = getStatusColors(value);
    return {
      backgroundColor: colors.backgroundColor,
      borderColor: colors.borderColor,
    };
  };

  const getFilterChipTextStyle = (value: string, isActive: boolean) => {
    if (!isActive) {
      return { color: '#374151' };
    }

    const colors = getStatusColors(value);
    return { color: colors.textColor };
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatDateShort = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short'
    });
  };

  const canViewStockIssueDetail = useCallback((activeFilter: string) => {
    switch (activeFilter) {
      case 'all':
        return hasPermission('STORES-OMR-APPROVAL', 'ST-OMRALL-DETAIL');
      case 'PENDING':
        return hasPermission('STORES-OMR-APPROVAL', 'ST-OMRPENDING-DETAIL');
      case 'APPROVED':
        return hasPermission('STORES-OMR-APPROVAL', 'ST-OMRAPPRO-DETAIL');
      case 'REJECTED':
        return hasPermission('STORES-OMR-APPROVAL', 'ST-OMRREJ-DETAIL');
      default:
        return false;
    }
  }, [hasPermission]);

  const handleViewDetail = useCallback((Id: string) => {
    if (!canViewStockIssueDetail(filterStatus)) return;
    navigatingToDetailRef.current = true;
    router.push({
      pathname: '/(inventory)/(stock)/StockIssueApprovalDetail',
      params: { requestId: Id }
    });
  }, [router, filterStatus, canViewStockIssueDetail]);

  const renderRequestItem = ({ item: request }: { item: InitialLoadList }) => {
    const displayStatus = getStockIssueDisplayStatus(request.APPSTATUS, [request]);
    return (
    <TouchableOpacity
      activeOpacity={canViewStockIssueDetail(filterStatus) ? 0.7 : 1}
      onPress={() => handleViewDetail(request.OMISSUEBASICID)}
    >
      <Card style={styles.requestCard}>
        {/* Header */}
        <View style={styles.requestHeader}>
          <View style={styles.requestHeaderLeft}>
            <View style={styles.requestTitleRow}>
              <Text style={styles.requestNo}>{request.DOCID}</Text>
              {/* {request.priority === 'urgent' && (
                <View style={styles.urgentBadge}>
                  <Text style={styles.urgentBadgeText}>URGENT</Text>
                </View>
              )} */}
            </View>
            <Text style={styles.projectName}>{request.PROJID}</Text>
          </View>
          <View style={getStatusBadgeStyle(displayStatus)}>
            <View style={styles.statusBadgeContent}>
              {displayStatus === 'PENDING' && <ClockIcon width={16} height={16} color={getStatusColors(displayStatus).iconColor} />}
              {displayStatus === 'APPROVED' && <CheckCircle2Icon width={16} height={16} color={getStatusColors(displayStatus).iconColor} />}
              {displayStatus === 'REJECTED' && <XCircleIcon width={16} height={16} color={getStatusColors(displayStatus).iconColor} />}
              {/* {displayStatus === 'ISSUED' && <PackageIcon width={16} height={16} color={getStatusColors(displayStatus).iconColor} />} */}
              <Text style={getStatusBadgeTextStyle(displayStatus)}>{displayStatus.toUpperCase()}</Text>
            </View>
          </View>
        </View>

        {/* Requester Info */}
        <View style={styles.requesterInfo}>
          <UserIcon width={16} height={16} color="#6B7280" />
          <View style={styles.requesterTextContainer}>
            <Text style={styles.requesterName}>{request.REQUESTEDBY ? request.REQUESTEDBY : 'NOT AVAILABLE'}</Text>
            <Text style={styles.requesterRole}>{request.DESIGNATION ? request.DESIGNATION : 'NOT AVAILABLE'}</Text>
          </View>
        </View>

        {/* Location & Purpose */}
        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <MapPinIcon width={16} height={16} color="#9CA3AF" />
            <Text style={styles.detailText}>{request.RECEIVINGFROM}</Text>
          </View>
          <View style={styles.detailRow}>
            <PackageIcon width={16} height={16} color="#9CA3AF" />
            <Text style={styles.detailText}>{request.ISSUINGTO}</Text>
          </View>
        </View>

        {/* Items & Value */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statItemLabel}>Items</Text>
            <Text style={styles.statItemValue}>{request.ITEMCOUNT} items</Text>
          </View>
          {/* <View style={styles.statItem}>
            <Text style={styles.statItemRightLabel}>Total Value</Text>
            <Text style={styles.statItemRightValue}>
              {Number(request.REQUESTQTY) > 0 ? request.REQUESTQTY : `-`}
            </Text>
          </View> */}
        </View>

        {/* Dates */}
        <View style={styles.datesRow}>
          <View style={styles.dateItem}>
            <CalendarIcon width={16} height={16} color="#2563EB" />
            <View>
              <Text style={styles.dateLabel}>Required Date</Text>
              <Text style={styles.dateValue}>
                {request.REQUIREDDATE ? formatDate(request.REQUIREDDATE) : 'Not Available'}
              </Text>
            </View>
          </View>
          <View style={styles.dateItemRight}>
            <Text style={styles.dateLabel}>Requested Date</Text>
            <Text style={styles.dateValueSmall}>{formatDateShort(request.DOCDATE)}</Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Stock Issue Approvals</Text>
              <Text style={styles.headerSubtitle}>Pending requests from field</Text>
            </View>
          </View>
          {/* <View style={styles.headerRight}>
            <TouchableOpacity
              onPress={onNavigateToNotifications}
              style={styles.iconButton}
            >
              <BellIcon width={24} height={24} color="#FFFFFF" />
              {stats.pending > 0 && (
                <View style={styles.notificationDot} />
              )}
            </TouchableOpacity>
          </View> */}
        </View>

        {/* Stats Cards */}
        <View style={styles.statsGrid}>
          {hasPermission('STORES-OMR-APPROVAL', 'ST-OMRALL') && (
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </Card>
          )}
          {hasPermission('STORES-OMR-APPROVAL', 'ST-OMRPENDING') && (
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats.pending}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </Card>
          )}
          {hasPermission('STORES-OMR-APPROVAL', 'ST-OMRAPPRO') && (
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats.approved}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </Card>
          )}
          {hasPermission('STORES-OMR-APPROVAL', 'ST-OMRREJ') && (
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{stats.urgent}</Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </Card>
          )}
        </View>
      </View>
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <View style={styles.searchIconWrapper}>
            <SearchIcon width={20} height={20} color="#9CA3AF" />
          </View>
          <Input
            placeholder="Search by request no, requester, project..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.filterRow}>
          <View style={styles.filterChipsRow}>
            {[
              ...(hasPermission('STORES-OMR-APPROVAL', 'ST-OMRALL')
                ? [{ label: 'All Requests', value: 'all' }]
                : []),
              ...(hasPermission('STORES-OMR-APPROVAL', 'ST-OMRPENDING')
                ? [{ label: 'Pending', value: 'PENDING' }]
                : []),
              ...(hasPermission('STORES-OMR-APPROVAL', 'ST-OMRAPPRO')
                ? [{ label: 'Approved', value: 'APPROVED' }]
                : []),
              ...(hasPermission('STORES-OMR-APPROVAL', 'ST-OMRREJ')
                ? [{ label: 'Rejected', value: 'REJECTED' }]
                : []),
            ].map(option => {
              const isActive = filterStatus === option.value;
              const chipStyle = getFilterChipStyle(option.value, isActive);
              const textStyle = getFilterChipTextStyle(option.value, isActive);

              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.filterChip, chipStyle]}
                  activeOpacity={0.7}
                  onPress={() => setFilterStatus(option.value)}
                >
                  <Text style={[styles.filterChipText, textStyle]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>

      <FlatList
        data={filteredRequests}
        keyExtractor={(request) => request.DOCID}
        renderItem={renderRequestItem}
        style={styles.list}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ ...styles.contentContainer, paddingBottom: insets.bottom }}
        ItemSeparatorComponent={() => <View style={styles.listItemSeparator} />}
        ListEmptyComponent={(
          <Card style={styles.emptyCard}>
            <PackageIcon width={48} height={48} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No requests found</Text>
            <Text style={styles.emptyDescription}>Try adjusting your filters or search query</Text>
          </Card>
        )}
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
    backgroundColor: '#004080',
    padding: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    padding: 8,
    position: 'relative',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    backgroundColor: '#EF4444',
    borderRadius: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    padding: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  list: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
  },
  searchSection: {
    gap: 8,
  },
  searchContainer: {
    position: 'relative',
  },
  searchIconWrapper: {
    position: 'absolute',
    left: 12,
    top: '50%',
    marginTop: -10,
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInput: {
    paddingLeft: 40,
    height: 44,
    backgroundColor: '#FFFFFF',
  },
  filterRow: {
    paddingHorizontal: 8,
    paddingBottom: 4,
  },
  filterChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '500',
  },
  listItemSeparator: {
    height: 8,
  },
  requestCard: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  requestHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  requestHeaderLeft: {
    flex: 1,
  },
  requestTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  requestNo: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  urgentBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  urgentBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  projectName: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  statusBadgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  requesterInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  requesterTextContainer: {
    flex: 1,
  },
  requesterName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  requesterRole: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  detailsSection: {
    gap: 8,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    marginBottom: 8,
  },
  statItem: {
    flex: 1,
  },
  statItemLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
    // textAlign: 'center',
  },
  statItemRightLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginBottom: 4,
    textAlign: 'right',
  },
  statItemValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#003366',
    // textAlign: 'center',
  },
  statItemRightValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#003366',
    textAlign: 'right',
  },
  datesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  dateValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  dateItemRight: {
    alignItems: 'flex-end',
  },
  dateValueSmall: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
  },
});