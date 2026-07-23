import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import CheckIcon from '@/components/svg/CheckIcon';
import ClipboardListIcon from '@/components/svg/ClipboardListIcon';
import EyeIcon from '@/components/svg/EyeIcon';
import FileTextIcon from '@/components/svg/FileTextIcon';
import SearchIcon from '@/components/svg/SearchIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Dropdown } from 'react-native-element-dropdown';

/* ===========================
   TYPES
=========================== */
type TabStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface Sites {
  projectmastid: string;
  PROJID: string;
  projectdesc: string;
  pending: number;
  display: string;
}

interface GRNApproval {
  id: string;
  grnNumber: string;
  vendor: string;
  poNumber: string;
  submittedBy: string;
  date: string;
  items: number;
  pos: number;
}


/* ===========================
   CONSTANTS
=========================== */
const PAGE_SIZE = 20;

/* ===========================
   COMPONENT
=========================== */
export default function ApprovalQueue() {
  const router = useRouter();
  const syncCounter = useSyncListener();
  const { user } = useUserContext();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<TabStatus>('PENDING');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [grnApprovals, setGrnApprovals] = useState<GRNApproval[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSite, setSelectedSite] = useState('');
  const [siteAutoScroll, setSiteAutoScroll] = useState(true);
  const siteScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sites, setSites] = useState<Sites[]>([]);

  /* ===========================
     DB DATA
  =========================== */
  const [approvalCount, setApprovalCount] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [countLoading, setCountLoading] = useState(true);

  /* ===========================
     SITES
  =========================== */
  useEffect(() => {
    if (!user?.mailid) {
      setSites([]);
      setSelectedSite('');
      return;
    }

    try {
      const rawSiteList: any[] = selectByKey('select_Approval_Queue_inventory_allsite', [user.mailid,user.rolename,user.rolename,user.mailid]) || [];
      const siteList: Sites[] = rawSiteList.map((site: any) => {
        const projId = site.PROJID ?? site.projid ?? '';
        const pendingCount = Number(site.pending ?? site.PENDING ?? 0) || 0;

        return {
          projectmastid: site.projectmastid ?? site.PROJECTMASTID ?? '',
          PROJID: projId,
          projectdesc: site.projectdesc ?? site.PROJECTDESC ?? '',
          pending: pendingCount,
          display: `${projId}`,
        };
      });

      setSites(siteList);
      // No "All Sites" option; user must pick a project
    } catch (error) {
      console.error('Error fetching sites for approval queue:', error);
      setSites([]);
    }
  }, [user?.mailid]);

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
    if (!user?.mailid || !user?.rolename || !selectedSite) {
      setApprovalCount({ pending: 0, approved: 0, rejected: 0 });
      setCountLoading(false);
      return;
    }

    setCountLoading(true);
    const isSearchMode = searchQuery.trim().length > 0;
    const searchPattern = isSearchMode ? `%${searchQuery.trim()}%` : '';

    // Use setTimeout to ensure loading state is visible even for synchronous queries
    setTimeout(() => {
      try {
        let raw: { pending?: number | null; approved?: number | null; rejected?: number | null } | undefined;
        if (isSearchMode) {
          raw = selectByKey('select_approval_queue_count_search', [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
            searchPattern, // GRN (docid)
            searchPattern, // Vendor (partyid)
            searchPattern, // Submitted by (firstname)
            selectedSite,
          ])?.[0];
        } else {
          raw = selectByKey('select_approval_queue_count', [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
            selectedSite,
          ])?.[0];
        }
        // Normalize so null/undefined from DB (e.g. no rows => SUM returns null) show as 0 in stats
        const count = {
          pending: Number(raw?.pending) || 0,
          approved: Number(raw?.approved) || 0,
          rejected: Number(raw?.rejected) || 0,
        };
        setApprovalCount(count);
      } catch (error) {
        console.error('Error fetching approval count:', error);
        setApprovalCount({ pending: 0, approved: 0, rejected: 0 });
      } finally {
        setCountLoading(false);
      }
    }, 0);
  }, [user?.mailid, user?.rolename, selectedSite, searchQuery]);

  const onChangeSite = (item: any) => {
    setSelectedSite(item.PROJID);
    // Reset pagination and data when project changes
    setPage(1);
    setHasMore(true);
    setGrnApprovals([]);
    setSearchQuery('');
  };

  

  /* ===========================
     FETCH DATA
  =========================== */
  useEffect(() => {
    if (!user?.mailid || !user?.rolename || !selectedSite) {
      setInitialLoading(false);
      setLoading(false);
      return;
    }

    const isInitialLoad = page === 1;
    const isSearchMode = searchQuery.trim().length > 0;
    
    // Clear any existing loading states before starting new fetch
    if (isInitialLoad) {
      setInitialLoading(true);
      setLoading(false); // Ensure pagination loading is cleared
    } else {
      setLoading(true);
      // Don't set initialLoading to false here, it should already be false
    }

    // Use setTimeout to ensure loading state is visible even for synchronous queries
    setTimeout(() => {
      try {
        let results: GRNApproval[] = [];

        if (isSearchMode) {
          // When searching, fetch all matching results without pagination
          const searchPattern = `%${searchQuery.trim()}%`;
          results = selectByKey('select_approval_queue_search', [
            user.mailid,
            activeTab,
            user.rolename,
            user.rolename,
            user.mailid,
            searchPattern, // GRN number
            searchPattern, // Vendor
            searchPattern, // Submitted by
            selectedSite,
          ]) || [];
          setGrnApprovals(results);
          // console.log('GRN 1 results', results);
          setHasMore(false); // No pagination in search mode
        } else {
          // Normal paginated query
          const offset = (page - 1) * PAGE_SIZE;
          results = selectByKey('select_approval_queue', [
            user.mailid,
            activeTab,
            user.rolename,
            user.rolename,
            user.mailid,
            selectedSite,
            PAGE_SIZE,
            offset,
          ]) || [];

          if (page === 1) {
            setGrnApprovals(results);
            // console.log('GRN results', results);
          } else {
            setGrnApprovals(prev => [...prev, ...results]);
          }

          setHasMore(results.length === PAGE_SIZE);
        }
      } catch (error) {
        console.error('Error fetching GRN approvals:', error);
        if (page === 1 || isSearchMode) {
          setGrnApprovals([]);
        }
        setHasMore(false);
      } finally {
        if (isInitialLoad) {
          setInitialLoading(false);
          setLoading(false); // Ensure it's cleared
        } else {
          setLoading(false);
        }
      }
    }, 0);
  }, [page, activeTab, user?.mailid, user?.rolename, searchQuery, selectedSite]);

  /* ===========================
     EFFECTS
  =========================== */
  useEffect(() => {
    // Reset pagination/list when tab changes (keep search value)
    setPage(1);
    setHasMore(true);
    setGrnApprovals([]);
    setLoading(false); // Reset pagination loading
    setInitialLoading(true); // Will be set by the fetch effect
  }, [activeTab, user?.mailid, user?.rolename]);

  /* ===========================
     RESET PAGINATION WHEN SEARCH CHANGES
  =========================== */
  useEffect(() => {
    // When search query changes, reset to page 1
    if (searchQuery.trim()) {
      setPage(1);
    }
  }, [searchQuery]);

  /* ===========================
     SEARCH FILTER
  =========================== */
  // When using search query, results are already filtered by the database query
  // So we just return the results as-is
  const filteredGrnApprovals = useMemo(() => {
    return grnApprovals;
  }, [grnApprovals]);

  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) {
      setPage(prev => prev + 1);
    }
  }, [loading, hasMore]);

  /* ===========================
     HELPERS
  =========================== */
  const getTabIndicatorColor = (status: TabStatus) => {
    const map = {
      PENDING: '#D97706',
      APPROVED: '#059669',
      REJECTED: '#DC2626',
    };
    return map[status];
  };

  const getLoadingMessage = () => {
    switch (activeTab) {
      case 'PENDING':
        return 'Loading pending GRN approvals...';
      case 'APPROVED':
        return 'Loading approved GRNs...';
      case 'REJECTED':
        return 'Loading rejected GRNs...';
      default:
        return 'Loading GRN approvals...';
    }
  };

  /* ===========================
     RENDER ITEM
  =========================== */
  const renderItem = useCallback(
    ({ item }: { item: GRNApproval }) => {
      return (
        <View style={styles.grnCard}>
          <View style={styles.grnHeader}>
            <View style={styles.row}>
              <FileTextIcon width={16} height={16} color="#6B7280" />
              <Text style={styles.grnNumber}>{item.grnNumber}</Text>
            </View>
          </View>

          <Text style={styles.vendor}>{item.vendor}</Text>

          <View style={styles.details}>
            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Total Items: {item.items}</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Total PO's: {item.pos}</Text>
              </View>
            </View>
            <Detail label="Submitted By" value={item.submittedBy} />
            <Detail label="GRN Date" value={formatDate(item.date)} />
          </View>

          <TouchableOpacity
            // onPress={() => onNavigateToGRNApprovalDetail(item.id)}
            onPress={() => {
              router.push({
                pathname: '/(inventory)/(approvals)/GRNApprovalDetail',
                params: {
                  grnId: item.id,
                }
              })
            }}
            style={styles.actionBtn}
          >
            <EyeIcon width={16} height={16} color="#FFFFFF" />
            <Text style={styles.actionText}>
              {activeTab === 'PENDING' ? 'Review & Approve' : 'View Details'}
            </Text>
          </TouchableOpacity>
        </View>
      );
    },
    [activeTab]
  );

  const renderFooter = useCallback(() => {
    // Only show footer loader when pagination is loading AND we have data
    if (!loading || grnApprovals.length === 0) return null;
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#004080" />
        <Text style={styles.footerLoadingText}>Loading more {activeTab.toLowerCase()} GRNs...</Text>
      </View>
    );
  }, [loading, grnApprovals.length, activeTab]);

  const renderSkeletonItem = useCallback(({ index }: { index: number }) => {
    return <SkeletonCard key={index} />;
  }, []);

  const renderSkeletonList = useCallback(() => {
    return (
      <FlatList
        data={Array(5).fill(null)}
        keyExtractor={(_, index) => `skeleton-${index}`}
        renderItem={({ index }) => renderSkeletonItem({ index })}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom }]}
        showsVerticalScrollIndicator={false}
      />
    );
  }, [renderSkeletonItem, insets.bottom]);

  /* ===========================
     UI
  =========================== */
  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeftIcon width={24} height={24} color="#FFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Approval Queue</Text>
            <Text style={styles.headerSubtitle}>Supervisor Review</Text>
          </View>
        </View>

        <View style={styles.dateRow}>
          <View style={styles.dateInput}>
            <Dropdown
              style={styles.dropdown}
              containerStyle={styles.dropdownContainer}
              selectedTextStyle={styles.selectedText}
              data={sites}
              autoScroll={siteAutoScroll}
              labelField="display"
              valueField="PROJID"
              value={selectedSite}
              placeholder="Select Sites"
              searchField="display"
              search
              searchPlaceholder="Search site..."
              // onChange={(item) => setSelectedSite(item.PROJID)}
              onChange={(item) => { onChangeSite(item) }}
              onFocus={() => {
                if (siteScrollTimeoutRef.current) clearTimeout(siteScrollTimeoutRef.current);
                setSiteAutoScroll(true);
                siteScrollTimeoutRef.current = setTimeout(() => {
                  setSiteAutoScroll(false);
                  siteScrollTimeoutRef.current = null;
                }, 400);
              }}
              onBlur={() => {
                if (siteScrollTimeoutRef.current) {
                  clearTimeout(siteScrollTimeoutRef.current);
                  siteScrollTimeoutRef.current = null;
                }
                setSiteAutoScroll(true);
              }}
              maxHeight={350}
              dropdownPosition="bottom"
              showsVerticalScrollIndicator={true}
              flatListProps={{ showsVerticalScrollIndicator: true }}
              renderRightIcon={() => (
                <Ionicons name="chevron-down" size={18} color="#888" />
              )}
              renderItem={(item) => {
                if (typeof item === 'string') return null;

                const isSelected = item.PROJID === selectedSite;
                const pendingCount = Number(item.pending) || 0;

                return (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 12,
                      paddingHorizontal: 16,
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 14,
                        color: isSelected ? '#1D4ED8' : '#374151',
                        fontWeight: isSelected ? '600' : '400',
                      }}
                    >
                      {item.display || item.PROJID}
                    </Text>
                    <View
                      style={{
                        backgroundColor:
                          pendingCount > 0 ? '#DC2626' : '#E5E7EB',
                        minWidth: 32,
                        height: 24,
                        borderRadius: 12,
                        justifyContent: 'center',
                        alignItems: 'center',
                        marginRight: 12,
                      }}
                    >
                      <Text
                        style={{
                          color: pendingCount > 0 ? '#FFFFFF' : '#6B7280',
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        {pendingCount}
                      </Text>
                    </View>
                  </View>
                );
              }} />
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchIconContainer}>
            <SearchIcon color="#9CA3AF" width={20} height={20} />
          </View>
          <TextInput
            placeholder="Search GRN, Vendor, PO Number..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor="#9CA3AF"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.clearButton}
            >
              <Text style={styles.clearButtonText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Tabs
         <View style={styles.headerParentFilters}>
          <View style={styles.filterRow}>
            {(['PENDING', 'APPROVED', 'REJECTED'] as TabStatus[]).map(tab => (
              <TouchableOpacity
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[
                  styles.parentFilterButton,
                  activeTab === tab && styles.parentFilterButtonActive,
                ]}
                activeOpacity={0.7}
              >
                <View style={styles.filterButtonContent}>
                  {activeTab === tab && (
                    <CheckIcon width={14} height={14} color="#FFFFFF" />
                  )}
                  <Text style={[
                    styles.parentFilterButtonText,
                    activeTab === tab && styles.parentFilterButtonTextActive,
                  ]}>
                    {tab}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>  */}
      </View>

      

      {/* Quick Stats (below header, above list) */}
      <View style={styles.statsRow}>
        <TouchableOpacity
          style={styles.statCard}
          activeOpacity={0.7}
          onPress={() => setActiveTab('PENDING')}
        >
          {countLoading ? (
            <ActivityIndicator size="small" color="#DC2626" style={styles.statLoader} />
          ) : (
            <Text style={[styles.statValue, styles.statValuePending]}>
              {approvalCount.pending}
            </Text>
          )}
          <Text style={styles.statLabel}>Pending</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.statCard}
          activeOpacity={0.7}
          onPress={() => setActiveTab('APPROVED')}
        >
          {countLoading ? (
            <ActivityIndicator size="small" color="#00A63E" style={styles.statLoader} />
          ) : (
            <Text style={[styles.statValue, styles.statValueApproved]}>
              {approvalCount.approved}
            </Text>
          )}
          <Text style={styles.statLabel}>Approved</Text>
        </TouchableOpacity>

        {/* <TouchableOpacity
          style={styles.statCard}
          activeOpacity={0.7}
          onPress={() => setActiveTab('REJECTED')}
        >
          {countLoading ? (
            <ActivityIndicator size="small" color="#D97706" style={styles.statLoader} />
          ) : (
            <Text style={[styles.statValue, styles.statValueRejected]}>
              {approvalCount.rejected}
            </Text>
          )}
          <Text style={styles.statLabel}>Rejected</Text>
        </TouchableOpacity> */}
      </View>

      <View style={styles.content}>
        {!selectedSite ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <ClipboardListIcon width={64} height={64} color="#9CA3AF" />
            </View>
            <Text style={styles.emptyTitle}>No entries found</Text>
          </View>
        ) : initialLoading ? (
          renderSkeletonList()
        ) : filteredGrnApprovals.length === 0 && !loading ? (
          <View style={styles.emptyContainer}>
            <EmptyState status={activeTab} searchQuery={searchQuery} />
          </View>
        ) : (
          <FlatList
            data={filteredGrnApprovals}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: insets.bottom }
            ]}
            ListFooterComponent={renderFooter}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
            updateCellsBatchingPeriod={50}
            initialNumToRender={10}
            windowSize={10}
          />
        )}
      </View>
    </View>
  );
}

/* ===========================
   SMALL COMPONENTS
=========================== */
const Detail = ({ label, value }: { label: string; value: any }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const SkeletonCard = () => {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    shimmer.start();
    return () => shimmer.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  return (
    <View style={styles.grnCard}>
      <View style={styles.grnHeader}>
        <View style={styles.row}>
          <Animated.View style={[styles.skeletonIcon, { opacity }]} />
          <Animated.View style={[styles.skeletonText, { width: 120, height: 16, opacity }]} />
        </View>
      </View>
      <Animated.View style={[styles.skeletonText, { width: 180, height: 18, marginVertical: 8, opacity }]} />
      <View style={styles.details}>
        <View style={styles.badgeRow}>
          <Animated.View style={[styles.skeletonBadge, { width: 100, opacity }]} />
          <Animated.View style={[styles.skeletonBadge, { width: 100, opacity }]} />
        </View>
        <View style={styles.detailRow}>
          <Animated.View style={[styles.skeletonText, { width: 80, height: 14, opacity }]} />
          <Animated.View style={[styles.skeletonText, { width: 100, height: 14, opacity }]} />
        </View>
        <View style={styles.detailRow}>
          <Animated.View style={[styles.skeletonText, { width: 70, height: 14, opacity }]} />
          <Animated.View style={[styles.skeletonText, { width: 90, height: 14, opacity }]} />
        </View>
      </View>
      <Animated.View style={[styles.skeletonButton, { height: 44, marginTop: 12, opacity }]} />
    </View>
  );
};

const EmptyState = ({ status, searchQuery }: { status: TabStatus; searchQuery?: string }) => {
  const getMessage = () => {
    if (searchQuery?.trim()) {
      return 'No matching GRNs found';
    }
    switch (status) {
      case 'PENDING':
        return 'No pending GRN approvals';
      case 'APPROVED':
        return 'No approved GRNs found';
      case 'REJECTED':
        return 'No rejected GRNs found';
      default:
        return 'No GRNs found';
    }
  };

  const getSubMessage = () => {
    if (searchQuery?.trim()) {
      return `No GRNs match "${searchQuery}"`;
    }
    switch (status) {
      case 'PENDING':
        return 'All GRN approvals have been processed';
      case 'APPROVED':
        return 'Approved GRNs will appear here';
      case 'REJECTED':
        return 'Rejected GRNs will appear here';
      default:
        return '';
    }
  };

  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIconContainer}>
        <ClipboardListIcon width={64} height={64} color="#9CA3AF" />
      </View>
      <Text style={styles.emptyTitle}>{getMessage()}</Text>
      <Text style={styles.emptySubtitle}>{getSubMessage()}</Text>
    </View>
  );
};

const NoEntriesPlaceholder = () => {
  return (
    <View style={styles.noEntriesContainer}>
      <PackageIcon color="#D1D5DB" width={48} height={48} />
      <Text style={styles.noEntriesText}>No entries found</Text>
    </View>
  );
};


/* ===========================
   STYLES
=========================== */
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    padding: 12,
    paddingLeft: 16,
    paddingBottom: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  headerTitle: { 
    color: '#FFF', 
    fontSize: 24, 
    fontWeight: '700',
    marginBottom: 4,
  },
  headerSubtitle: { 
    color: 'rgba(255,255,255,0.8)', 
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 7,
    paddingHorizontal: 10,
    gap: 5,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  statValuePending: {
    color: '#DC2626', // red
  },
  statValueApproved: {
    color: '#00A63E', // green (similar to MaterialInward)
  },
  statValueRejected: {
    color: '#D97706', // orange
  },
  statLabel: {
    fontSize: 11,
    color: '#6B7280',
  },
  statLoader: {
    marginVertical: 4,
  },
  headerParentFilters: {
    marginTop: 8,
  },
  searchContainer: {
    position: 'relative',
  },
  searchIconContainer: {
    position: 'absolute',
    left: 12,
    top: 14,
    zIndex: 1,
  },
  searchInput: {
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 16,
    fontSize: 14,
    color: '#1F2937',
  },
  clearButton: {
    position: 'absolute',
    right: 12,
    top: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#D1D5DB',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  clearButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
    width: '100%',
  },
  filterButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  parentFilterButton: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  parentFilterButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderColor: 'rgba(255,255,255,0.5)',
  },
  parentFilterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
  },
  parentFilterButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  grnCard: {
    backgroundColor: '#FFF',
    margin: 3,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  grnHeader: { flexDirection: 'row', justifyContent: 'flex-start' },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  grnNumber: { fontWeight: '600', fontSize: 15 },

  vendor: { marginVertical: 8, color: '#003366', fontWeight: '500' },
  details: { gap: 6 },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 4,
  },
  badge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between' },
  detailLabel: { color: '#6B7280' },
  detailValue: { fontWeight: '600' },

  actionBtn: {
    height: 44,
    marginTop: 12,
    borderRadius: 8,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#004080',
  },
  actionText: { 
    fontWeight: '600',
    color: '#FFFFFF',
  },
  listContent: {
    paddingBottom: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 200,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  noEntriesContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  noEntriesText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  emptyLoader: {
    marginTop: 40,
  },
  footerLoader: {
    paddingVertical: 20,
    alignItems: 'center',
    gap: 8,
  },
  footerLoadingText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  fullLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 300,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  skeletonIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  skeletonText: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonBadge: {
    height: 24,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  skeletonButton: {
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
  },
  dateRow: { flexDirection: "row", gap: 8, position: "relative", zIndex: 1000, paddingVertical: 8 },
  dateInput: { flex: 1, position: 'relative', overflow: 'visible', zIndex: 1000 },
  dropdown: {
    borderWidth: 1,
    borderColor: "#d9d9d9",
    borderRadius: 8,
    minHeight: 44,        // not fixed height
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  dropdownContainer: {
    width: "100%",        // ✅ IMPORTANT
    borderRadius: 10,
    marginTop: 6,
    paddingVertical: 6,
    maxHeight: 550,
    left: 0,
    right: 0,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  selectedText: {
    fontSize: 14,
    color: "#1F2937",
    flexWrap: "wrap",     // 👈 allow wrapping
    flexShrink: 1,
    lineHeight: 18,
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemLabel: {
    fontSize: 14,
    color: "#1F2937",
  },
  pendingCountText: {
    //fontSize: 14, 
    // fontWeight: 'bold',
  },
  pendingSiteText: {
    color: '#DC2626', // red when pending > 0
    fontWeight: 'bold',
  },
  zeroPendingSiteText: {
    color: '#059669', // green when pending == 0
    fontWeight: 'bold',
  },
});
