import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ListTodoIcon,
  PackageIcon,
  RefreshCwIcon,
  SearchIcon,
  SendIcon,
  XIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, FlatList, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useRolePermissions } from "@/hooks/useRolePermissions";

interface StoreManagementProps {
  onNavigateToIssueRequests?: () => void;
  onNavigateToStockReturn?: () => void;
  onNavigateToIssueRequest?: () => void;
}

interface InventoryItem {
  id: string;
  item: string;
  received: number;
  lastStock: number;
  closing: number;
  isLowStock?: boolean;
}

interface Project {
  projectmastid: string;
  projid: string;
  branchid: string;
}

interface Location {
  locdetailsid: string;
  locid: string;
}

const formatThreeDecimalValue = (value: number | string | null | undefined) => {
  const numericValue = Number(value ?? 0);
  return Number.isFinite(numericValue) ? numericValue.toFixed(3) : '0.000';
};

const mergeInventoryById = (existing: InventoryItem[], incoming: InventoryItem[]) => {
  const byId = new Map<string, InventoryItem>();
  for (const item of [...existing, ...incoming]) {
    byId.set(String(item.id), item);
  }
  return Array.from(byId.values());
};

export default function StoreManagement({ onNavigateToIssueRequests, onNavigateToStockReturn, onNavigateToIssueRequest }: StoreManagementProps) {
  const router = useRouter();
  const { user } = useUserContext();
  const insets = useSafeAreaInsets();

  // Filter states
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Inventory data and pagination
  const [currentInventory, setCurrentInventory] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 10;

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
  }, []);

  // Skeleton animation
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isLoading) {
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
    }
  }, [isLoading, shimmerAnim]);

  const projects: Project[] = selectByKey('select_store_management_projid_filter', [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid
  ]) as Project[];

  const locations: Location[] = selectByKey('select_store_management_locid_filter', [
    selectedProjectId
  ]) as Location[];

  // Clear location when project changes
  useEffect(() => {
    if (selectedProjectId) {
      setSelectedLocationId('');
    }
  }, [selectedProjectId]);

  // Load inventory data when filters change
  useEffect(() => {
    if (selectedProjectId && selectedLocationId && user?.mailid && user?.rolename) {
      loadInventoryData(1, true);
    } else {
      setCurrentInventory([]);
      setPage(1);
      setHasMore(true);
    }
  }, [selectedProjectId, selectedLocationId, user?.mailid, user?.rolename, searchQuery]);

  const loadInventoryData = (currentPage: number, reset: boolean = false) => {
    if (!user?.mailid || !user?.rolename || !selectedProjectId || !selectedLocationId) {
      return;
    }

    if (reset) {
      setIsLoading(true);
      setPage(1);
    } else {
      setIsLoadingMore(true);
    }

    setTimeout(() => {
      try {
        const offset = (currentPage - 1) * PAGE_SIZE;
        const searchPattern = searchQuery.trim() ? `%${searchQuery.trim()}%` : '%%';
        const useSearchQuery = searchQuery.trim().length > 0;

        const queryKey = useSearchQuery ? 'select_store_management_list_search' : 'select_store_management_list';
        const params = useSearchQuery
          ? [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
            selectedProjectId,
            selectedLocationId,
            searchPattern,
            PAGE_SIZE,
            offset
          ]
          : [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
            selectedProjectId,
            selectedLocationId,
            PAGE_SIZE,
            offset
          ];

        const items = selectByKey(queryKey, params) as InventoryItem[];

        // console.log('Inventory Items:', selectedProjectId, selectedLocationId, items);

        if (reset) {
          setCurrentInventory(items || []);
        } else {
          setCurrentInventory(prev => mergeInventoryById(prev, items || []));
        }

        setHasMore((items || []).length === PAGE_SIZE);
        setPage(currentPage);
      } catch (error) {
        console.error('Error loading inventory:', error);
        if (reset) {
          setCurrentInventory([]);
        }
        setHasMore(false);
      } finally {
        if (reset) {
          setIsLoading(false);
          setRefreshing(false);
        } else {
          setIsLoadingMore(false);
        }
      }
    }, 0);
  };

  const loadMore = () => {
    if (!hasMore || isLoadingMore || isLoading || !selectedProjectId || !selectedLocationId) {
      return;
    }
    loadInventoryData(page + 1, false);
  };

  const onRefresh = () => {
    if (!selectedProjectId || !selectedLocationId || !user?.mailid || !user?.rolename) {
      return;
    }
    setRefreshing(true);
    loadInventoryData(1, true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Store Management</Text>
            <Text style={styles.headerSubtitle}>Inventory & Stock Control</Text>
          </View>
        </View>

        {/* Quick Actions - Inside Header */}
        <View style={styles.actionsContainer}>
          {hasPermission('STORESMGM', 'H-ISTORESRE') && (
          <TouchableOpacity onPress={() => router.push('/(inventory)/(stock)/StockIssueRequest')} style={styles.actionButton}>
            <SendIcon color="#FFFFFF" width={20} height={20} />
            <Text style={styles.actionButtonText}>Request Issue</Text>
          </TouchableOpacity>
          )}

          {hasPermission('STORESMGM', 'H-ISTORESAPP') && (
          <TouchableOpacity onPress={() => router.push('/(inventory)/(stock)/StockIssueApprovalQueue')} style={styles.actionButton}>
            <ListTodoIcon color="#FFFFFF" width={20} height={20} />
            <Text style={styles.actionButtonText}>Approvals</Text>
          </TouchableOpacity>
          )}
          {/* <TouchableOpacity onPress={() => router.push('/(inventory)/(stock)/StockReturn')} style={[styles.actionButton, styles.actionButtonReturn]}>
            <RefreshCwIcon color="#FFFFFF" width={20} height={20} />
            <Text style={[styles.actionButtonText, styles.actionButtonTextReturn]}>Return Stock</Text>
          </TouchableOpacity> */}
        </View>
      </View>

      {/* Filters - Above Current Inventory */}
      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowProjectPicker(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.filterButtonText} numberOfLines={1}>
            {projects.find(p => p.projectmastid === selectedProjectId)?.projid || 'Select Project'}
          </Text>
          {selectedProjectId ? (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                setSelectedProjectId('');
                setSelectedBranchId('');
                setSelectedLocationId('');
              }}
              style={styles.filterClearButton}
              activeOpacity={0.7}
            >
              <XIcon width={16} height={16} color="#6B7280" />
            </TouchableOpacity>
          ) : (
            <ChevronDownIcon width={16} height={16} color="#6B7280" />
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterButton, !selectedProjectId && styles.filterButtonDisabled]}
          onPress={() => selectedProjectId && setShowLocationPicker(true)}
          activeOpacity={0.7}
          disabled={!selectedProjectId}
        >
          <Text style={[styles.filterButtonText, !selectedProjectId && styles.filterButtonTextDisabled]} numberOfLines={1}>
            {locations.find(l => l.locdetailsid === selectedLocationId)?.locid || 'Select Location'}
          </Text>
          {selectedLocationId && locations.some(l => l.locdetailsid === selectedLocationId) ? (
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                setSelectedLocationId('');
              }}
              style={styles.filterClearButton}
              activeOpacity={0.7}
            >
              <XIcon width={16} height={16} color="#6B7280" />
            </TouchableOpacity>
          ) : (
            <ChevronDownIcon width={16} height={16} color="#6B7280" />
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      {selectedProjectId && selectedLocationId && (
        <View style={styles.searchContainer}>
          <View style={styles.searchIcon}>
            <SearchIcon color="#9CA3AF" width={20} height={20} />
          </View>
          <TextInput
            placeholder="Search by item name..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor="#9CA3AF"
          />
          {searchQuery.trim() ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              style={styles.searchClearButton}
              activeOpacity={0.7}
            >
              <XIcon width={16} height={16} color="#9CA3AF" />
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      <View style={styles.contentContainer}>
        {/* Current Inventory - FlatList */}
        <View style={styles.inventorySection}>
          <View style={styles.inventoryHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.inventoryTitle}>Current Inventory</Text>
          </View>

          {!selectedProjectId || !selectedLocationId ? (
            <View style={styles.emptyContainer}>
              <AlertCircleIcon color="#004080" width={48} height={48} />
              <Text style={styles.emptyText}>
                {!selectedProjectId ? 'Please select a project' : 'Please select a location'}
              </Text>
            </View>
          ) : (
            <FlatList
              style={styles.inventoryList}
              showsVerticalScrollIndicator={true}
              data={isLoading ? Array(5).fill(null) : currentInventory}
              keyExtractor={(item, index) => item?.id || `skeleton-${index}`}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  colors={['#004080']}
                  tintColor="#004080"
                />
              }
              renderItem={({ item, index }) => {
                if (isLoading) {
                  const opacity = shimmerAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 0.7],
                  });

                  return (
                    <Card style={styles.inventoryItemCard}>
                      <View style={styles.inventoryCardContent}>
                        <View style={styles.inventoryCardLeft}>
                          <View style={styles.inventoryNameRow}>
                            <Animated.View style={[styles.skeletonText, { opacity }]} />
                          </View>
                          <View style={styles.inventoryStats}>
                            <Animated.View style={[styles.skeletonStat, { opacity }]} />
                            <Animated.View style={[styles.skeletonStat, { opacity }]} />
                            <Animated.View style={[styles.skeletonStat, { opacity }]} />
                          </View>
                        </View>
                        <Animated.View style={[styles.skeletonIcon, { opacity }]} />
                      </View>
                    </Card>
                  );
                }

                return (
                  <TouchableOpacity
                    onPress={() =>
                      router.push({
                        pathname: '/(inventory)/(store)/InventoryItemDetail',
                        params: {
                          itemName: item.item,
                          itemId: item.id,
                          closing: item.closing,
                          received: item.received,
                          issued: item.lastStock,
                          projectId: selectedProjectId,
                          locationId: selectedLocationId,
                          branchId: selectedBranchId,
                        }
                      })
                    }
                    activeOpacity={0.7}
                  >
                    <Card style={styles.inventoryItemCard}>
                      <View style={styles.inventoryCardContent}>
                        <View style={styles.inventoryCardLeft}>
                          <View style={styles.inventoryNameRow}>
                            <Text style={styles.inventoryName}>{item.item}</Text>
                          </View>
                          <View style={styles.inventoryStats}>
                            <Text style={styles.inventoryStat}>
                              Cl: <Text style={styles.inventoryStatValue}>{formatThreeDecimalValue(item.closing)}</Text>
                            </Text>
                            <Text style={styles.inventoryStat}>
                              Rec: <Text style={styles.inventoryStatValue}>{formatThreeDecimalValue(item.received)}</Text>
                            </Text>
                            <Text style={styles.inventoryStat}>
                              Iss: <Text style={styles.inventoryStatValue}>{formatThreeDecimalValue(item.lastStock)}</Text>
                            </Text>
                          </View>
                        </View>
                        <ChevronRightIcon color="#6B7280" width={20} height={20} />
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              }}
              ListEmptyComponent={
                !isLoading ? (
                  <View style={styles.emptyContainer}>
                    <PackageIcon color="#004080" width={48} height={48} />
                    <Text style={styles.emptyText}>No items found</Text>
                  </View>
                ) : null
              }
              ListFooterComponent={
                isLoadingMore ? (
                  <View style={styles.loadingMoreContainer}>
                    <ActivityIndicator size="small" color="#004080" />
                    <Text style={styles.loadingMoreText}>Loading more items...</Text>
                  </View>
                ) : null
              }
              onEndReached={() => {
                if (!isLoadingMore && hasMore && selectedProjectId && selectedLocationId) {
                  loadMore();
                }
              }}
              onEndReachedThreshold={0.5}
              contentContainerStyle={[
                styles.inventoryListContent,
                { paddingBottom: Math.max(insets.bottom, 12) + 32 },
              ]}
            />
          )}
        </View>
      </View>

      {/* Dropdown Modals */}
      <DropdownModal
        visible={showProjectPicker}
        onClose={() => setShowProjectPicker(false)}
        items={projects.map(proj => ({
          id: proj.projectmastid,
          label: proj.projid,
          branchid: proj.branchid, // Ensure branchid is part of the item object
        }))}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setSelectedProjectId(item);
            setSelectedBranchId(''); // Clear branchId if string is selected (shouldn't happen with current items)
          } else if (item && typeof item === 'object' && 'id' in item) {
            setSelectedProjectId(item.id);
            setSelectedBranchId(item.branchid);
          }
          setShowProjectPicker(false);
        }}
        selectedValue={selectedProjectId}
        title="Select Project"
      />

      <DropdownModal
        visible={showLocationPicker}
        onClose={() => setShowLocationPicker(false)}
        items={locations.map(loc => ({
          id: loc.locdetailsid,
          label: loc.locid
        }))}
        onSelect={(item) => {
          if (typeof item === 'string') {
            setSelectedLocationId(item);
          } else if (item && typeof item === 'object' && 'id' in item) {
            setSelectedLocationId(item.id);
          }
          setShowLocationPicker(false);
        }}
        selectedValue={selectedLocationId}
        title="Select Location"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 8 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  contentContainer: { flex: 1, minHeight: 0 },
  actionsContainer: { flexDirection: 'row', gap: 8 },
  actionButton: { flex: 1, flexDirection: 'column', alignItems: 'center', gap: 4, paddingVertical: 10, borderWidth: 1, borderColor: '#FFFFFF', borderRadius: 8, backgroundColor: 'rgba(255, 255, 255, 0.1)' },
  actionButtonReturn: { borderColor: '#FFFFFF' },
  actionButtonText: { fontSize: 11, color: '#FFFFFF', fontWeight: '500' },
  actionButtonTextReturn: { color: '#FFFFFF' },
  inventorySection: { flex: 1, marginBottom: 8, padding: 8, minHeight: 0 },
  inventoryList: { flex: 1 },
  inventoryListContent: { gap: 8, flexGrow: 1 },
  inventoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  inventoryTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  inventoryItemCard: { padding: 8 },
  inventoryCardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  inventoryCardLeft: { flex: 1 },
  inventoryNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  inventoryName: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  inventoryStats: { flexDirection: 'row', gap: 12 },
  inventoryStat: { fontSize: 14, color: '#6B7280' },
  inventoryStatValue: { fontWeight: '500', color: '#1F2937' },
  filtersContainer: {
    gap: 8,
    padding: 8,
  },
  searchContainer: {
    position: 'relative',
    paddingHorizontal: 8,
    paddingBottom: 8,
  },
  searchIcon: {
    position: 'absolute',
    left: 20,
    top: 12,
    zIndex: 1,
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 40,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  searchClearButton: {
    position: 'absolute',
    right: 20,
    top: 12,
    zIndex: 1,
    padding: 4,
  },
  filterButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  filterButtonDisabled: {
    backgroundColor: '#F3F4F6',
    opacity: 0.6,
  },
  filterButtonText: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
    fontWeight: '500',
  },
  filterButtonTextDisabled: {
    color: '#9CA3AF',
  },
  filterClearButton: {
    padding: 2,
    marginLeft: 8,
  },
  loadingMoreContainer: {
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMoreText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    // flex: 0.5,
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 16,
    textAlign: 'center',
  },
  skeletonText: {
    height: 16,
    width: '70%',
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    marginBottom: 8,
  },
  skeletonStat: {
    height: 14,
    width: 60,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonIcon: {
    width: 20,
    height: 20,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
  },
});