import {
  ArrowLeftIcon,
  ChevronRightIcon,
  PackageIcon,
  SearchIcon,
  TrendingDownIcon,
  XIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, BackHandler, FlatList, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';

interface InventoryItemDetailProps {
  onBack: () => void;
  onIssueStock?: () => void;
  onTransferStock?: () => void;
  itemName?: string;
  itemId?: string;
  closing?: number;
  received?: number;
  issued?: number;
  projectId?: string;
  locationId?: string;
  branchId?: string;
}

interface Transaction {
  id: string;
  docid: string;
  docdate: string;
  doctime?: string;
  quantity: number;
  rate: number;
  stockvalue: number;
  stocktype: string;
  plusorminus: string;
  narration: string;
  createdBy?: string;
}

export default function InventoryItemDetail({
  onBack,
  onIssueStock,
  onTransferStock,
  // itemName, 
  // itemId,
  // closing,
  // received,
  // issued,
  // projectId,
  // locationId
}: InventoryItemDetailProps) {
  const { itemName, itemId, closing, received, issued, projectId, locationId, branchId } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();

  // Use itemName if provided, otherwise use itemId, or default
  const displayName = itemName || itemId || 'Inventory Item';

  // Pagination state
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const PAGE_SIZE = 10;
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Skeleton animation
  const shimmerAnim = useRef(new Animated.Value(0)).current;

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

  // Load transactions data
  useEffect(() => {
    if (projectId && locationId && itemId && user?.mailid && user?.rolename) {
      loadTransactions(1, true);
    }
  }, [projectId, locationId, itemId, user?.mailid, user?.rolename, searchQuery]);

  const loadTransactions = (currentPage: number, reset: boolean = false) => {
    if (!user?.mailid || !user?.rolename || !projectId || !locationId || !itemId) {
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

        const queryKey = useSearchQuery ? 'select_store_management_detail_list_search' : 'select_store_management_detail_list';
        const params = useSearchQuery
          ? [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
            projectId,
            locationId,
            itemId,
            searchPattern,
            searchPattern,
            searchPattern,
            PAGE_SIZE,
            offset
          ]
          : [
            user.mailid,
            user.rolename,
            user.rolename,
            user.mailid,
            projectId,
            locationId,
            itemId,
            PAGE_SIZE,
            offset
          ];

        const items = selectByKey(queryKey, params) as Transaction[];

        // console.log('Transactions:', projectId, locationId, itemId);
        // console.log('Items:', items);

        if (reset) {
          setTransactions(items || []);
        } else {
          setTransactions(prev => [...prev, ...(items || [])]);
        }

        setHasMore((items || []).length === PAGE_SIZE);
        setPage(currentPage);
      } catch (error) {
        console.error('Error loading transactions:', error);
        if (reset) {
          setTransactions([]);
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
    if (!hasMore || isLoadingMore || isLoading || !projectId || !locationId || !itemId) {
      return;
    }
    loadTransactions(page + 1, false);
  };

  const onRefresh = () => {
    if (!projectId || !locationId || !itemId || !user?.mailid || !user?.rolename) {
      return;
    }
    setRefreshing(true);
    loadTransactions(1, true);
  };

  const handleIssueStock = () => {
    router.push({
      pathname: '/(inventory)/(stock)/StockIssueForm',
      params: {
        itemName: itemName,
        itemId: itemId,
        closing: closing,
        received: received,
        issued: issued,
        projectId: projectId,
        locationId: locationId,
        branchId: branchId,
      }
    });
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header]}>
        <View style={styles.headerTop}>
          {/* <TouchableOpacity onPress={onBack} style={styles.backButton}> */}
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>{displayName}</Text>
            {/* <Text style={styles.headerSubtitle}>Inventory Details</Text> */}
          </View>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Closing</Text>
            <Text style={styles.summaryValue}>{closing?.toString()}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Received</Text>
            <Text style={styles.summaryValue}>{received?.toString()}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Issued</Text>
            <Text style={styles.summaryValue}>{issued?.toString()}</Text>
          </View>
        </View>

        {/* Issue Stock Button */}
        <TouchableOpacity onPress={handleIssueStock} style={styles.issueButton}>
          <TrendingDownIcon color="#FFFFFF" width={20} height={20} />
          <Text style={styles.issueButtonText}>Issue Stock</Text>
        </TouchableOpacity>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchIcon}>
            <SearchIcon color="#9CA3AF" width={20} height={20} />
          </View>
          <TextInput
            placeholder="Search..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            textAlignVertical="center"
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
      </View>

      <View style={styles.content}>
        <FlatList
          data={isLoading ? Array(5).fill(null) : transactions}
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
                      {/* Row 1: Stock Type Skeleton */}
                      <View style={styles.transactionRow}>
                        <Animated.View style={[styles.skeletonBadge, { opacity }]} />
                      </View>

                      {/* Row 2: Doc ID and Date Skeleton */}
                      <View style={styles.transactionRow}>
                        <Animated.View style={[styles.skeletonText, { width: 100, opacity }]} />
                        <Animated.View style={[styles.skeletonText, { width: 120, opacity }]} />
                      </View>

                      {/* Row 3: Qty, Rate, Value Skeleton */}
                      <View style={styles.transactionRow}>
                        <Animated.View style={[styles.skeletonText, { width: 80, opacity }]} />
                        <Animated.View style={[styles.skeletonText, { width: 80, opacity }]} />
                        <Animated.View style={[styles.skeletonText, { width: 80, opacity }]} />
                      </View>

                      {/* Row 4: Narration Skeleton */}
                      <View style={styles.transactionRow}>
                        <Animated.View style={[styles.skeletonText, { width: '100%', opacity }]} />
                      </View>
                    </View>
                  </View>
                </Card>
              );
            }

            return (
              <Card style={styles.inventoryItemCard}>
                <View style={styles.inventoryCardContent}>
                  <View style={styles.inventoryCardLeft}>
                    {/* Row 1: Stock Type */}
                    {item.stocktype && (
                      <View style={styles.transactionRow}>
                        <View style={styles.stockTypeBadge}>
                          <Text style={styles.stockTypeBadgeText}>{item.stocktype}</Text>
                        </View>
                      </View>
                    )}

                    {/* Row 2: Doc ID and Date */}
                    <View style={styles.transactionRow}>
                      <Text style={styles.inventoryStat}>
                        <Text style={styles.inventoryStatValue}>{item.docid || 'N/A'}</Text>
                      </Text>
                      <Text style={styles.inventoryStat}>
                        <Text style={styles.inventoryStatValue}>{formatDate(item.docdate)}</Text>
                      </Text>
                    </View>

                    {/* Row 3: Qty, Rate, Value */}
                    <View style={styles.transactionRow}>
                      <Text style={styles.inventoryStat}>
                        Qty: <Text style={styles.inventoryStatValue}>{item.quantity || '0.00'}</Text>
                      </Text>
                      <Text style={styles.inventoryStat}>
                        Rate: <Text style={styles.inventoryStatValue}>{(Number(item.rate) || 0).toFixed(2)}</Text>
                      </Text>
                      <Text style={styles.inventoryStat}>
                        Value: <Text style={styles.inventoryStatValue}>{(Number(item.stockvalue) || 0).toFixed(2)}</Text>
                      </Text>
                    </View>

                    {/* Row 4: Narration */}
                    {item.narration && (
                      <View style={styles.transactionRow}>
                        <Text style={styles.transactionNarration} numberOfLines={5}>{item.narration}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </Card>
            );
          }}
          ListEmptyComponent={
            !isLoading ? (
              <View style={styles.emptyContainer}>
                <PackageIcon color="#9CA3AF" width={48} height={48} />
                <Text style={styles.emptyText}>No transactions found</Text>
              </View>
            ) : null
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.loadingMoreContainer}>
                <ActivityIndicator size="small" color="#004080" />
                <Text style={styles.loadingMoreText}>Loading more transactions...</Text>
              </View>
            ) : null
          }
          onEndReached={() => {
            if (!isLoadingMore && hasMore && projectId && locationId && itemId) {
              loadMore();
            }
          }}
          onEndReachedThreshold={0.5}
          contentContainerStyle={{ paddingBottom: insets.bottom, gap: 8, padding: 8 }}
          showsVerticalScrollIndicator={false}
        />
      </View>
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
    gap: 8,
    marginBottom: 8,
  },
  backButton: {
    padding: 4,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  summaryUnit: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  content: {
    flex: 1,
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
    flex: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#9CA3AF',
    fontWeight: '500',
    marginTop: 16,
    textAlign: 'center',
  },
  issueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 8,
  },
  issueButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  searchContainer: {
    position: 'relative',
    marginTop: 8,
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    height: 44,
    width: 20,
  },
  searchInput: {
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 40,
    paddingTop: 12,
    paddingBottom: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
    includeFontPadding: false,
  },
  searchClearButton: {
    position: 'absolute',
    right: 12,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
    height: 44,
    width: 24,
  },
  inventoryItemCard: {
    padding: 8,
  },
  inventoryCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inventoryCardLeft: {
    flex: 1,
    gap: 8,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  inventoryNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  inventoryName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  inventoryStats: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  inventoryStat: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '600',
  },
  inventoryStatValue: {
    fontWeight: '600',
    color: '#1F2937',
  },
  stockTypeBadge: {
    backgroundColor: '#004080',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  stockTypeBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  transactionNarration: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  skeletonBadge: {
    height: 24,
    width: 80,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
  skeletonText: {
    height: 16,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
  },
});