
/* eslint-disable react-hooks/exhaustive-deps */
import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ClockIcon,
  EyeIcon,
  MailIcon,
  PackageIcon,
  SearchIcon,
  TruckIcon,
  BikeIcon,
  UserIcon
} from '@/components/svg';
import RickshawIcon from '@/components/svg/RickShawIcon';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, FlatList, PanResponder, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import { useRouter } from 'expo-router';



interface InitialLoadList {
  GRNBASICID: string;
  PROJID: string;
  GRNDETAILID: string;
  grnno: string;
  grndate: string;
  vendornmae: string;
  vendadd: string;
  item: string;
  QTY: string;
  ACCQTY: string;
  RATE: string;
  AMOUNT: string;
  GROSS: string;
  pono: string;
  PODATE: string;
  REFNO: string;
  REFDATE: string;
  vehicleno: string;
  MODEOFTRANSPORTS: string;
  DRIVERNAME: string;
  DRIVERMOBILE: string;
  OWNER_NAME: string;
  REGISTRATION_DATE: string;
  VSTATUS: string;
  UNITID: string;
  UPLOADEDBY: string;
  storageLocation: string;
  entrytime: string;
  refdetailid: string;
}

interface Sites {
  projectmastid: string;
  PROJID: string;
  projectdesc: string;
}

export default function MaterialInward() {
  const router = useRouter();
  const scrollOffsetRef = useRef(0);
  const flatListRef = useRef<FlatList>(null);
  const navigatingToDetailRef = useRef(false);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  const [layoutHeight, setLayoutHeight] = useState(0);
  const scrollBarLayoutRef = useRef({ y: 0, height: 0 });
  const scrollBarTrackRef = useRef<View>(null);
  const scrollBarRafRef = useRef<number | null>(null);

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

  const scrollBarPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => { },
        onPanResponderMove: (_, gestureState) => {
          const { y: trackY, height: trackHeight } = scrollBarLayoutRef.current;
          const maxOffset = Math.max(0, contentHeight - layoutHeight);
          if (maxOffset <= 0 || trackHeight <= 0) return;
          const thumbMinHeight = 40;
          const thumbHeight = Math.max(thumbMinHeight, (layoutHeight * layoutHeight) / contentHeight);
          const trackThumbRange = trackHeight - thumbHeight;
          if (trackThumbRange <= 0) return;
          const moveY = gestureState.moveY - trackY;
          const ratio = Math.max(0, Math.min(1, moveY / trackThumbRange));
          const offset = ratio * maxOffset;
          scrollOffsetRef.current = offset;
          flatListRef.current?.scrollToOffset({ offset, animated: false });
          if (scrollBarRafRef.current == null) {
            scrollBarRafRef.current = requestAnimationFrame(() => {
              setScrollOffset(scrollOffsetRef.current);
              scrollBarRafRef.current = null;
            });
          }
        },
      }),
    [contentHeight, layoutHeight]
  );

  const { user } = useUserContext();
  const [activeTab, setActiveTab] = useState<'all' | 'NO' | 'YES' | 'stored'>('all');
  const [selectedSite, setSelectedSite] = useState('All Sites');

  const [searchQuery, setSearchQuery] = useState('');
  const [displayCount, setDisplayCount] = useState(15);
  const [localstate, setLocalstate] = useState<InitialLoadList[]>([]);
  const [loading, setLoading] = useState(false);
  const [siteAutoScroll, setSiteAutoScroll] = useState(true);
  const siteScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initiallist = {
    total: 0,
    qualityPassed: 0,
    pending: 0,
    stored: 0,
  };
  const [countarray, setCountarray] = useState<typeof initiallist>(initiallist);


  useEffect(() => () => {
    if (siteScrollTimeoutRef.current) clearTimeout(siteScrollTimeoutRef.current);
  }, []);

  const sites: Sites[] = selectByKey('select_Material_Inward_inventory_allsite', [user?.mailid]);


  const filteredEntries = useMemo(() => {
    return localstate.filter(entry => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        entry.grnno?.toLowerCase().includes(q) ||
        entry.pono?.toLowerCase().includes(q) ||
        entry.item?.toLowerCase().includes(q) ||
        entry.vendornmae?.toLowerCase().includes(q);

      if (activeTab === 'all') return matchesSearch;
      return matchesSearch && entry.VSTATUS === activeTab;
    });
  }, [localstate, searchQuery, activeTab]);

  const entriesForCounts = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return localstate.filter(entry =>
      entry.grnno?.toLowerCase().includes(q) ||
      entry.pono?.toLowerCase().includes(q) ||
      entry.item?.toLowerCase().includes(q) ||
      entry.vendornmae?.toLowerCase().includes(q)
    );
  }, [localstate, searchQuery]);

  const paginatedEntries = useMemo(
    () => filteredEntries.slice(0, displayCount),
    [filteredEntries, displayCount]
  );

  useEffect(() => {
    const total = entriesForCounts.length;
    const qualityPassedCount = entriesForCounts.filter(e => e.VSTATUS === 'YES').length;
    const PendingCount = entriesForCounts.filter(e => e.VSTATUS === 'NO').length;
    const storedCount = entriesForCounts.filter(e => e.VSTATUS === 'stored').length;
    setCountarray({
      total,
      qualityPassed: qualityPassedCount,
      pending: PendingCount,
      stored: storedCount,
    });
  }, [entriesForCounts]);

  const hasMore = filteredEntries.length > displayCount;
  useFocusEffect(
    useCallback(() => {
      if (scrollOffsetRef.current > 0 && paginatedEntries.length > 0) {
        requestAnimationFrame(() => {
          flatListRef.current?.scrollToOffset({
            offset: scrollOffsetRef.current,
            animated: false,
          });
        });
      }
    }, [paginatedEntries.length])
  );

  const prevActiveTabRef = useRef(activeTab);
  useEffect(() => {
    setDisplayCount(15);
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab;
      scrollOffsetRef.current = 0;
      setScrollOffset(0);
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 0);
    }
  }, [activeTab, searchQuery]);

  const handleViewDetail = useCallback((grnId: string, item: string, GRNBASICID: string, refdetailid: string) => {
    navigatingToDetailRef.current = true;
    router.push({
      pathname: '/(inventory)/(material-inward)/MaterialInwardDetail',
      params: { grnId, item, GRNBASICID, refdetailid }
    });
  }, []);

  const onChangeSite = (item: any) => {
    setSelectedSite(item.PROJID);
    setActiveTab('all');
    setDisplayCount(15);
    scrollOffsetRef.current = 0;
    setScrollOffset(0);
    const initialparams = [
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      item.PROJECTMASTID,
    ];

    const totalCountParams = [
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      item.PROJECTMASTID,
    ];

    setLoading(true);
    setTimeout(() => {
      InitialLoadFnc(initialparams);
      setLoading(false);
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 0);
    }, 0);
  }

  const InitialLoadFnc = (data: any) => {
    const InitialDataList: InitialLoadList[] = selectByKey("select_Material_Inward_List", data) as InitialLoadList[];
    setLocalstate(InitialDataList);
    // console.log("🔍 [MATERIAL INWARD] InitialDataList:", InitialDataList);
    const total = InitialDataList.length;
    const qualityPassedCount = InitialDataList.filter(e => e.VSTATUS === 'YES').length;
    const PendingCount = InitialDataList.filter(e => e.VSTATUS === 'NO').length;
    const storedCount = InitialDataList.filter(e => e.VSTATUS === 'stored').length;
    setCountarray({
      total: total,
      qualityPassed: qualityPassedCount,
      pending: PendingCount,
      stored: storedCount,
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NO':
        return (
          <View style={styles.statusBadgePending}>
            <ClockIcon color="#B45309" width={12} height={12} />
            <Text style={styles.statusBadgeTextPending}>PENDING APPROVAL</Text>
          </View>
        );
      case 'YES':
        return (
          <View style={styles.statusBadgePassed}>
            <CheckCircle2Icon color="#047857" width={12} height={12} />
            <Text style={styles.statusBadgeTextPassed}>APPROVED</Text>
          </View>
        );
      case 'quality-failed':
        return (
          <View style={styles.statusBadgeFailed}>
            <Text style={styles.statusBadgeTextFailed}>QUALITY FAILED</Text>
          </View>
        );
      case 'stored':
        return (
          <View style={styles.statusBadgeStored}>
            <PackageIcon color="#1D4ED8" width={12} height={12} />
            <Text style={styles.statusBadgeTextStored}>STORED</Text>
          </View>
        );
      default:
        return null;
    }
  };

  const getReceiptModeBadge = (mode: string) => {
    switch (mode) {
      case 'VEHICLE':
        return (
          <View style={styles.receiptBadgeVehicle}>
            <TruckIcon color="#374151" width={12} height={12} />
            <Text style={styles.receiptBadgeTextVehicle}>Vehicle</Text>
          </View>
        );
      case 'COURIER':
        return (
          <View style={styles.receiptBadgeCourier}>
            <MailIcon color="#7C3AED" width={12} height={12} />
            <Text style={styles.receiptBadgeTextCourier}>Courier</Text>
          </View>
        );
      case 'RICKSHAW':
        return (
          <View style={styles.receiptBadgeNonVehicle}>
            <RickshawIcon color="#0F766E" width={12} height={12} />
            <Text style={styles.receiptBadgeTextNonVehicle}>RickShaw</Text>
          </View>
        );
      case 'BIKE':
        return (
          <View style={styles.receiptBadgeBike}>
            <BikeIcon color="#C2410C" width={12} height={12} />
            <Text style={styles.receiptBadgeTextBike}>Bike Pickup</Text>
          </View>
        );
      case 'WALKIN':
        return (
          <View style={styles.receiptBadgeBike}>
            <UserIcon color="#0D9488" width={12} height={12} />
            <Text style={styles.receiptBadgeTextBike}>Walk-in</Text>
          </View>
        );
      default:
        return null;
    }
  };

  const formatDateDDMMYYYY = (dateStr: string) => {
    if (!dateStr) return "-";

    // "2023-11-07 00:00:00.0" -> "2023-11-07"
    const onlyDate = dateStr.split(" ")[0];

    const [year, month, day] = onlyDate.split("-");
    return `${day}/${month}/${year}`;
  };

  const renderItem = useCallback(
    ({ item: entry }: { item: InitialLoadList }) => (
      <Card style={styles.entryCard}>
        <View style={styles.entryHeader}>
          <View style={styles.entryHeaderLeft}>
            <View style={styles.entryTitleRow}>
              <Text style={styles.entryGrnNumber}>{entry.grnno}</Text>
            </View>
            <Text style={styles.entryVendor}>{entry.vendornmae}</Text>
            <View style={styles.receiptModeBadgeContainer}>
              {getReceiptModeBadge(entry.MODEOFTRANSPORTS)}
            </View>
          </View>
          <View style={styles.entryHeaderRight}>
            {getStatusBadge(entry.VSTATUS)}
            <View style={styles.entryDateRow}>
              <CalendarIcon color="#6B7280" width={12} height={12} />
              <Text style={styles.entryDate}>
                {formatDateDDMMYYYY(entry.grndate)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.materialInfo}>
          <View style={styles.materialInfoContent}>
            <View style={styles.materialNameRow}>
              <PackageIcon color="#2563EB" width={20} height={20} />
              <Text style={styles.materialName} numberOfLines={1}>{entry.item}</Text>
            </View>
            <View style={styles.materialQuantityRow}>
              <View style={styles.materialIconSpacer} />
              <Text style={styles.materialQuantity}>
                Quantity:{" "}
                <Text style={styles.materialQuantityBold}>
                  {parseFloat(entry.ACCQTY)} {entry.UNITID}
                </Text>
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.detailsGrid}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>PO Number</Text>
            <Text style={styles.detailValue}>{entry.pono ? entry.pono : 'Not Available'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Challan Number</Text>
            <Text style={styles.detailValue}>{entry.REFNO ? entry.REFNO : 'Not Available'}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Vehicle Number</Text>
            <View style={styles.detailValueRow}>
              <TruckIcon color="#374151" width={12} height={12} />
              <Text style={styles.detailValue}>{entry.vehicleno ? entry.vehicleno : 'Not Available'}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Received By</Text>
            <Text style={styles.detailValue}>{entry.UPLOADEDBY ? entry.UPLOADEDBY : 'Not Available'}</Text>
          </View>

          {entry.storageLocation && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Storage Location</Text>
              <Text style={styles.detailValueStorage}>{entry.storageLocation ? entry.storageLocation : 'Not Available'}</Text>
            </View>
          )}
        </View>

        <Button
          onPress={() => handleViewDetail(entry.grnno, entry.item, entry.GRNBASICID, entry.refdetailid)}
          variant="default"
          style={styles.viewButton}
        >
          <View style={styles.viewButtonContent}>
            <EyeIcon color="#FFFFFF" width={16} height={16} />
            <Text style={styles.viewButtonText}>View Full Details</Text>
          </View>
        </Button>
      </Card>
    ),
    []
  );

  const handleLoadMore = () => {
    if (hasMore) {
      setDisplayCount(prev =>
        Math.min(prev + 15, filteredEntries.length)
      );
    }
  };


  const EmptyComponent = useCallback(
    () => (
      <Card style={styles.emptyCard}>
        <PackageIcon color="#D1D5DB" width={48} height={48} />
        <Text style={styles.emptyText}>No entries found</Text>
      </Card>
    ),
    []
  );

  const FooterComponent = useCallback(
    () =>
      hasMore ? (
        <View style={styles.loadingMoreContainer}>
          <Text style={styles.loadingMoreText}>
            Loading more... ({paginatedEntries.length} of {filteredEntries.length})
          </Text>
        </View>
      ) : null,
    [hasMore, paginatedEntries.length, filteredEntries.length]
  );

  const ListSkeleton = useCallback(() => (
    <View style={styles.skeletonList}>
      {[1, 2, 3, 4, 5].map((i) => (
        <View key={i} style={styles.skeletonCard}>
          <View style={styles.skeletonHeader}>
            <View style={[styles.skeletonLine, styles.skeletonGrn]} />
            <View style={[styles.skeletonLine, styles.skeletonVendor]} />
          </View>
          <View style={[styles.skeletonLine, styles.skeletonMaterial]} />
          <View style={styles.skeletonDetails}>
            <View style={[styles.skeletonLine, styles.skeletonDetailRow]} />
            <View style={[styles.skeletonLine, styles.skeletonDetailRow]} />
            <View style={[styles.skeletonLine, styles.skeletonDetailRow]} />
            <View style={[styles.skeletonLine, styles.skeletonDetailRow]} />
          </View>
          <View style={styles.skeletonButton} />
        </View>
      ))}
    </View>
  ), []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>GRN Register</Text>
            <Text style={styles.headerSubtitle}>All Received Materials</Text>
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
              labelField="PROJID"
              valueField="PROJID"
              value={selectedSite}
              placeholder="Select Sites"
              searchField="PROJID"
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
              renderItem={(item) => (
                <View style={styles.item}>
                  <Text style={styles.itemLabel}>{item.PROJID}</Text>
                  {item.PROJID === selectedSite ? (
                    <Ionicons name="checkmark" size={18} color="#000" />
                  ) : null}
                </View>
              )} />
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchIconContainer}>
            <SearchIcon color="#9CA3AF" width={20} height={20} />
          </View>
          <TextInput
            placeholder="Search GRN, Material, Vendor..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
            placeholderTextColor="#9CA3AF"
          />
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <Card onPress={() => setActiveTab('all')} style={[styles.summaryCard, styles.filterTab, activeTab === 'all' && styles.filterTabActive]}>
            {loading ? (
              <ActivityIndicator size="small" color={activeTab === 'all' ? '#FFFFFF' : '#1F2937'} style={styles.cardLoader} />
            ) : (
              <Text style={[styles.summaryNumber, styles.filterTabText, activeTab === 'all' && styles.filterTabTextActive]}>{countarray.total}</Text>
            )}
            <Text style={[styles.summaryLabel, activeTab === 'all' && styles.filterTabTextActive]}>Total</Text>
          </Card>

          <Card onPress={() => setActiveTab('NO')} style={[styles.summaryCard, styles.filterTab, activeTab === 'NO' && styles.filterTabActive]}>
            {loading ? (
              <ActivityIndicator size="small" color={activeTab === 'NO' ? '#FFFFFF' : '#B45309'} style={styles.cardLoader} />
            ) : (
              <Text style={[styles.summaryNumberPending, styles.filterTabText, activeTab === 'NO' && styles.filterTabTextActive]}>
                {countarray.pending}
              </Text>
            )}
            <Text style={[styles.summaryLabel, activeTab === 'NO' && styles.filterTabTextActive]}>Pending</Text>
          </Card>

          <Card onPress={() => setActiveTab('YES')}
            style={[styles.summaryCard, styles.filterTab, activeTab === 'YES' && styles.filterTabActive]}>
            {loading ? (
              <ActivityIndicator size="small" color={activeTab === 'YES' ? '#FFFFFF' : '#047857'} style={styles.cardLoader} />
            ) : (
              <Text style={[styles.summaryNumberPassed, styles.filterTabText, activeTab === 'YES' && styles.filterTabTextActive]}>
                {countarray.qualityPassed}
              </Text>
            )}
            <Text style={[styles.summaryLabel, activeTab === 'YES' && styles.filterTabTextActive]}>Passed</Text>
          </Card>

          <Card onPress={() => setActiveTab('stored')}
            style={[styles.summaryCard, styles.filterTab, activeTab === 'stored' && styles.filterTabActive]}>
            {loading ? (
              <ActivityIndicator size="small" color={activeTab === 'stored' ? '#FFFFFF' : '#1D4ED8'} style={styles.cardLoader} />
            ) : (
              <Text style={[styles.summaryNumberStored, styles.filterTabText, activeTab === 'stored' && styles.filterTabTextActive]}>
                {countarray.stored}
              </Text>
            )}
            <Text style={[styles.summaryLabel, activeTab === 'stored' && styles.filterTabTextActive]}>Stored</Text>
          </Card>
        </View>
        {/* Inward Entries List */}
        <View
          style={styles.entriesList}
          onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
        >
          {loading ? (
            <ListSkeleton />
          ) : (
            <View style={styles.listWithScrollBar}>
              <FlatList
                data={paginatedEntries}
                keyExtractor={(item) => `${item.GRNBASICID}-${item.GRNDETAILID}`}
                renderItem={renderItem}
                onScroll={(e) => {
                  const y = e.nativeEvent.contentOffset.y;
                  scrollOffsetRef.current = y;
                  if (scrollBarRafRef.current == null) {
                    scrollBarRafRef.current = requestAnimationFrame(() => {
                      setScrollOffset(scrollOffsetRef.current);
                      scrollBarRafRef.current = null;
                    });
                  }
                }}
                onScrollEndDrag={() => {
                  if (scrollBarRafRef.current != null) {
                    cancelAnimationFrame(scrollBarRafRef.current);
                    scrollBarRafRef.current = null;
                  }
                  setScrollOffset(scrollOffsetRef.current);
                }}
                onMomentumScrollEnd={() => {
                  if (scrollBarRafRef.current != null) {
                    cancelAnimationFrame(scrollBarRafRef.current);
                    scrollBarRafRef.current = null;
                  }
                  setScrollOffset(scrollOffsetRef.current);
                }}
                scrollEventThrottle={16}
                ref={flatListRef}
                onContentSizeChange={(_, h) => setContentHeight(h)}
                contentContainerStyle={{ paddingBottom: 50 }}
                initialNumToRender={8}
                maxToRenderPerBatch={8}
                windowSize={9}
                removeClippedSubviews={false}
                updateCellsBatchingPeriod={100}
                decelerationRate="normal"
                showsVerticalScrollIndicator={false}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.6}
                ListEmptyComponent={EmptyComponent}
                ListFooterComponent={FooterComponent}
              />
              {contentHeight > layoutHeight && layoutHeight > 0 && (
                <View
                  ref={scrollBarTrackRef}
                  style={styles.scrollBarTrack}
                  onLayout={() => {
                    scrollBarTrackRef.current?.measureInWindow((x, y, w, h) => {
                      scrollBarLayoutRef.current = { y, height: h };
                    });
                  }}
                  {...scrollBarPanResponder.panHandlers}
                >
                  <View
                    style={[
                      styles.scrollBarThumb,
                      {
                        height: Math.max(40, (layoutHeight * layoutHeight) / contentHeight),
                        top: (scrollOffset / Math.max(1, contentHeight - layoutHeight)) *
                          (layoutHeight - Math.max(40, (layoutHeight * layoutHeight) / contentHeight)),
                      },
                    ]}
                  />
                </View>
              )}
            </View>
          )}
        </View>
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
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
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
  content: {
    flex: 1,
    padding: 8,
  },

  summaryGrid: {
    flexDirection: 'row',
    width: '100%',
    marginBottom: 8,
  },

  summaryCard: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 2,
    paddingVertical: 6,
    paddingHorizontal: 2,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
  },

  summaryNumber: {
    fontSize: 18,
    fontWeight: '700',
  },

  cardLoader: {
    marginVertical: 2,
  },

  summaryLabel: {
    fontSize: 10,
    color: '#6B7280',
  },

  summaryNumberPending: {
    color: '#d08700',
  },
  summaryNumberPassed: {
    color: '#00a63e',
  },
  summaryNumberStored: {
    color: '#2563EB',
  },

  filterTab: {
    flex: 1,
    minWidth: 0,
    marginHorizontal: 2,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },

  filterTabText: {
    fontSize: 14,
    fontWeight: '600',
    // color: '#6B7280',
    flexShrink: 1,
  },
  filterTabActive: {
    backgroundColor: '#003366',
    borderColor: '#003366',
  },

  filterTabTextActive: {
    color: '#FFFFFF',
  },

  entriesList: {
    gap: 8,
    flex: 1,
  },
  listWithScrollBar: {
    flex: 1,
    position: 'relative',
  },
  scrollBarTrack: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 14,
    zIndex: 10,
    alignItems: 'center',
  },
  scrollBarThumb: {
    position: 'absolute',
    right: 2,
    width: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 8,
  },
  entryCard: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8
  },
  entryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  entryGrnNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  entryDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  entryDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  entryVendor: {
    fontSize: 14,
    color: '#003366',
    fontWeight: '500',
    marginBottom: 8,
  },
  receiptModeBadgeContainer: {
    marginBottom: 8,
  },
  statusBadgePending: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeTextPending: {
    fontSize: 10,
    fontWeight: '600',
    color: '#B45309',
  },
  statusBadgePassed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeTextPassed: {
    fontSize: 10,
    fontWeight: '600',
    color: '#047857',
  },
  statusBadgeFailed: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeTextFailed: {
    fontSize: 10,
    fontWeight: '600',
    color: '#B91C1C',
  },
  statusBadgeStored: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusBadgeTextStored: {
    fontSize: 10,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  receiptBadgeVehicle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  receiptBadgeTextVehicle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  receiptBadgeCourier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  receiptBadgeTextCourier: {
    fontSize: 12,
    fontWeight: '500',
    color: '#7C3AED',
  },
  receiptBadgeNonVehicle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#CCFBF1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  receiptBadgeTextNonVehicle: {
    fontSize: 12,
    fontWeight: '500',
    color: '#0F766E',
  },
  receiptBadgeBike: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  receiptBadgeTextBike: {
    fontSize: 12,
    fontWeight: '500',
    color: '#C2410C',
  },
  materialInfo: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
    // marginBottom: 8,
  },
  materialInfoContent: {
    flexDirection: 'column',
    gap: 4,
  },
  materialNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  materialQuantityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  materialIconSpacer: {
    width: 20,
  },
  materialName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  materialQuantity: {
    flex: 1,
    fontSize: 14,
    color: '#6B7280',
  },
  materialQuantityBold: {
    fontWeight: '600',
    color: '#1F2937',
  },
  detailsGrid: {
    gap: 8,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  detailValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailValueStorage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#047857',
  },
  viewButton: {
    width: '100%',
  },
  viewButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  viewButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },

  entryHeaderRight: {
    alignItems: 'flex-end',
    gap: 4,
  },

  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },

  entryHeaderLeft: {
    flex: 1,
  },

  skeletonList: {
    flex: 1,
    paddingBottom: 24,
  },
  skeletonCard: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 8,
    borderRadius: 8,
  },
  skeletonHeader: {
    marginBottom: 8,
  },
  skeletonLine: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    height: 14,
  },
  skeletonGrn: {
    width: '40%',
    height: 16,
    marginBottom: 6,
  },
  skeletonVendor: {
    width: '70%',
    height: 14,
  },
  skeletonMaterial: {
    width: '85%',
    height: 18,
    marginBottom: 12,
  },
  skeletonDetails: {
    gap: 8,
    marginBottom: 12,
  },
  skeletonDetailRow: {
    width: '60%',
    height: 12,
  },
  skeletonButton: {
    height: 40,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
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

});