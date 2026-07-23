import {
  ArrowLeftIcon,
  ChevronDownIcon,
  ClockIcon,
  PackageIcon,
  SearchIcon,
  XIcon
} from '@/components/svg';
import { Modal } from '@/components/ui/modal';
import { Card } from '@/components/ui/card';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { useEffect, useRef, useState, useMemo } from 'react';
import { ActivityIndicator, Animated, BackHandler, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View, ScrollView, StatusBar, SafeAreaView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { formatDate } from '@/utils/date';


interface Project {
  projectmastid: string;
  projid: string;
}

interface workType {
  worktypecount: string;
  PROJID: string;
  WOTYPE: string;
}

interface idleItem {
  id: string;
  itemid: string;
  partyid: string;
  sitecode: string;
  locid1: string;
  clqty: number;
  projid: string;
}


interface RentalItem {
  serpobasicid: string;
  docid: string;
  projid: string;
  supplier: string;
  sitecode: string;
  preby: string;
  activityid: string;
  unitid: string;
  servicedesc: string;
  discamount: string;
  serassvalue: string;
  rate: string;
  qty: string;
  amount: string;
  totalamount: string;
  ssgstamt: string;
  sigstamt: string;
  scgstamt: string;
  gross: string;
  net: string;
  taxamt: string;
  cessamount: string;
  totper: string;
  is_cancelled: string;
  dconsumption: string;
  fromdate: string;
  todate: string;
  wotype: string;

}

export default function RentalItems() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();

  // Filter states
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showProjectPicker, setShowProjectPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>('');

  // Data and pagination state
  const [items, setItems] = useState<RentalItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [workTypes, setWorkTypes] = useState<workType[]>([]);

  // Idle modal state
  const [showIdleModal, setShowIdleModal] = useState(false);
  const [selectedIdleProjectId, setSelectedIdleProjectId] = useState<string>('');
  const [showIdleProjectPicker, setShowIdleProjectPicker] = useState(false);
  const [idleItems, setIdleItems] = useState<idleItem[]>([]);
  const [idleItemCount, setIdleItemCount] = useState<number>(0);
  const [isIdleLoading, setIsIdleLoading] = useState(false);

  const PAGE_SIZE = 10;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  // Load projects for filter
  const projects: Project[] = selectByKey('select_rental_projid_filter', [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid
  ]) as Project[];

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
    return () => backHandler.remove();
  }, []);

  const loadWorkTypes = () => {
    if (!user?.mailid || !selectedProjectId) return;
    try {
      const workTypeData = selectByKey('select_rental_items_work_type', [
        user?.mailid,
        selectedProjectId,
        user?.rolename,
        user?.rolename,
        user?.mailid,
        user?.mailid,
        selectedProjectId,
        user?.rolename,
        user?.rolename,
        user?.mailid
      ]) as workType[];

      setWorkTypes(workTypeData || []);

      if (workTypeData && workTypeData.length > 0) {
        // If the current activeTab is not in the new workTypes, or if activeTab is empty, set default
        const tabExists = workTypeData.some(wt => wt.WOTYPE === activeTab);
        if (!activeTab || !tabExists) {
          setActiveTab(workTypeData[0].WOTYPE);
        }
      } else {
        setActiveTab('');
        setItems([]);
        // loadItems never runs without a tab; clear picker-initiated loading so UI does not spin forever
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error loading work types:', error);
      setIsLoading(false);
    }
  };

  const loadItems = (currentPage: number, reset: boolean = false) => {
    if (!user?.mailid || !selectedProjectId || !activeTab) return;

    if (reset) {
      setIsLoading(true);
      setPage(1);
    } else {
      setIsLoadingMore(true);
    }

    setTimeout(() => {
      try {
        const offset = (currentPage - 1) * PAGE_SIZE;

        const loadedItems = selectByKey('select_rental_items_list', [
          user.mailid,
          selectedProjectId,
          activeTab,
          user.rolename,
          user.rolename,
          user.mailid,
          user.mailid,
          selectedProjectId,
          activeTab,
          user.rolename,
          user.rolename,
          user.mailid,
          PAGE_SIZE,
          offset
        ]) as RentalItem[];

        if (reset) {
          setItems(loadedItems || []);
        } else {
          setItems(prev => [...prev, ...(loadedItems || [])]);
        }
        setHasMore((loadedItems || []).length === PAGE_SIZE);
        if (!reset) setPage(currentPage);
      } catch (error) {
        console.error('Error loading items:', error);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    }, 100);
  };

  // Effect for project change - Load work types (tabs)
  useEffect(() => {
    if (selectedProjectId) {
      loadWorkTypes();
    } else {
      setItems([]);
      setWorkTypes([]);
      setActiveTab('');
      setIsLoading(false);
    }
  }, [selectedProjectId, user?.mailid, user?.rolename]);

  // Effect for tab change or project change - Load item list
  useEffect(() => {
    if (selectedProjectId && activeTab) {
      loadItems(1, true);
    }
  }, [selectedProjectId, activeTab, user?.mailid, user?.rolename]);

  const filteredItems = useMemo(() => {
    let result = items;
    if (searchQuery.trim()) {
      const searchLower = searchQuery.toLowerCase();
      result = result.filter(item =>
        item.servicedesc?.toLowerCase().includes(searchLower) ||
        item.docid?.toLowerCase().includes(searchLower) ||
        item.supplier?.toLowerCase().includes(searchLower) ||
        item.activityid?.toLowerCase().includes(searchLower)
      );
    }
    return result;
  }, [searchQuery, items]);

  const rentalTypeCounts = useMemo(() => {
    return workTypes.map(wt => ({
      type: wt.WOTYPE,
      count: parseInt(wt.worktypecount) || 0
    }));
  }, [workTypes]);

  const loadIdleItems = (projId: string) => {
    if (!user?.mailid || !user?.rolename || !projId) return;
    setIsIdleLoading(true);
    try {
      const results = selectByKey('select_rental_idle_item', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
        projId
      ]) as idleItem[];
      setIdleItems(results || []);

      const countResult = selectByKey('select_rental_idle_itemcount', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
        projId
      ]) as any[];
      setIdleItemCount(countResult?.[0]?.itemcount || 0);
    } catch (error) {
      console.error("Error loading idle items:", error);
    } finally {
      setIsIdleLoading(false);
    }
  };

  useEffect(() => {
    if (showIdleModal && selectedIdleProjectId) {
      loadIdleItems(selectedIdleProjectId);
    }
  }, [showIdleModal, selectedIdleProjectId]);

  const handleOpenIdleModal = () => {
    const defaultIdleProjectId = selectedProjectId || '';
    setSelectedIdleProjectId(defaultIdleProjectId);
    if (!defaultIdleProjectId) {
      setIdleItems([]);
      setIdleItemCount(0);
    }
    setShowIdleModal(true);
  };

  const handleLoadMore = () => {
    if (!isLoadingMore && hasMore && selectedProjectId) {
      loadItems(page + 1);
    }
  };

  const renderItem = ({ item }: { item: RentalItem }) => (
    <Card style={styles.itemCard}>
      <View style={styles.itemCardContent}>
        <View style={styles.itemCardLeft}>
          <View style={styles.itemRow}>
            <Text style={styles.itemLabel}>Rental Type: </Text>
            <Text style={styles.itemValue}>{item.wotype || 'N/A'}</Text>
          </View>
          <View style={styles.itemRow}>
            <Text style={styles.itemLabel}>Item Name: </Text>
            <Text style={styles.itemValue}>{item.activityid}</Text>
          </View>
          <View style={styles.itemRow}>
            <Text style={styles.itemLabel}>Supplier: </Text>
            <Text style={styles.itemValue}>{item.supplier}</Text>
          </View>
          <View style={styles.itemRow}>
            <Text style={styles.itemLabel}>Site Code: </Text>
            <Text style={styles.itemValue}>{item.sitecode}</Text>
          </View>

          <View style={styles.quantityRow}>
            <View style={styles.quantityItem}>
              <Text style={styles.quantityLabel}>Order Qty</Text>
              <Text style={styles.quantityValue}>{parseFloat(item.qty || '0').toFixed(2) + ' ' + item.unitid}</Text>
            </View>
            <View style={styles.quantityItem}>
              <Text style={styles.quantityLabel}>From Date</Text>
              <Text style={styles.quantityValue}>{formatDate(item.fromdate)}</Text>
            </View>

            <View style={styles.quantityItem}>
              <Text style={styles.quantityLabel}>To Date</Text>
              <Text style={styles.quantityValue}>{formatDate(item.todate)}</Text>
            </View>

            {/* <View style={styles.quantityItem}>
              <Text style={styles.quantityLabel}>Amount</Text>
              <Text style={[styles.quantityValue, { color: '#059669' }]}>{item.amount || 0}</Text>
            </View> */}
          </View>
        </View>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#004080" />

      {/* Header - Navy Blue Theme */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Rental Items</Text>
            {/* <Text style={styles.headerSubtitle}>
              {selectedProjectId ? 'Project: ' + (projects.find(p => p.projectmastid === selectedProjectId)?.projid) : 'Select a project'}
            </Text> */}
          </View>
          <TouchableOpacity onPress={handleOpenIdleModal} style={styles.idleButton}>
            <Text style={styles.idleButtonText}>Idle Items</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity style={styles.filterButton} onPress={() => setShowProjectPicker(true)}>
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {projects.find(p => p.projectmastid === selectedProjectId)?.projid || 'Select Project'}
            </Text>
            <ChevronDownIcon color="rgba(255,255,255,0.8)" width={16} height={16} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchContainer}>
          <SearchIcon color="#9CA3AF" width={18} height={18} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by item, party..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <XIcon color="#9CA3AF" width={18} height={18} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.content}>
        {selectedProjectId && rentalTypeCounts.length > 0 && (
          <View style={styles.summarySection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.summaryGrid}>
              {rentalTypeCounts.map(({ type, count }, index) => {
                const colors = ['#004080', '#059669', '#D97706', '#DC2626', '#7C3AED'];
                const color = colors[index % colors.length];
                return (
                  <TouchableOpacity key={type} onPress={() => setActiveTab(type)}>
                    <Card style={[styles.summaryCard, activeTab === type && { borderColor: color, borderWidth: 1 }]}>
                      <Text style={[styles.summaryValue, { color }]}>{count}</Text>
                      <Text style={styles.summaryLabel}>{type}</Text>
                      {activeTab === type && <View style={[styles.tabIndicator, { backgroundColor: color }]} />}
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {isLoading && selectedProjectId ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#004080" />
            <Text style={styles.loadingText}>Loading project items...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredItems}
            renderItem={renderItem}
            keyExtractor={(item, index) => `${item.docid}-${index}`}
            contentContainerStyle={{ padding: 8, paddingBottom: insets.bottom }}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.listFooterLoader}>
                  <ActivityIndicator size="small" color="#004080" />
                </View>
              ) : null
            }
            ListEmptyComponent={
              !selectedProjectId ? (
                <View style={styles.emptyContainer}>
                  <PackageIcon color="#004080" width={64} height={64} />
                  <Text style={styles.emptyTitle}>No Project Selected</Text>
                  <Text style={styles.emptyText}>Please select a project to view rental items</Text>
                </View>
              ) : rentalTypeCounts.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <PackageIcon color="#9CA3AF" width={64} height={64} />
                  <Text style={styles.emptyTitle}>No rental data</Text>
                  <Text style={styles.emptyText}>
                    No rental types or items are available for this project
                  </Text>
                </View>
              ) : (
                <Text style={styles.emptyTextSimple}>No items found</Text>
              )
            }
          />
        )}
      </View>

      <DropdownModal
        visible={showProjectPicker}
        onClose={() => setShowProjectPicker(false)}
        title="Select Project"
        items={projects.map(p => ({ id: p.projectmastid, label: p.projid, value: p.projectmastid }))}
        selectedValue={selectedProjectId}
        onSelect={(item: any) => {
          if (item) {
            // Show immediate visual feedback while project-specific list loads.
            setIsLoading(true);
            setItems([]);
            setSelectedProjectId(item.value || item.id);
          }
          setShowProjectPicker(false);
        }}
      />

      <Modal visible={showIdleModal} onClose={() => setShowIdleModal(false)} title="Idle Rental Items">
        <View style={styles.modalContent}>
          <TouchableOpacity
            style={styles.modalProjectSelector}
            onPress={() => setShowIdleProjectPicker(true)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.modalProjectLabel}>Selected Project</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.modalProjectName, { flex: 1 }]} numberOfLines={1}>
                  {projects.find(p => p.projectmastid === selectedIdleProjectId)?.projid || 'Select Project'}
                </Text>
                {selectedIdleProjectId && !isIdleLoading && (
                  <View style={styles.countBadge}>
                    <Text style={styles.countBadgeText}>{idleItemCount} Items</Text>
                  </View>
                )}
              </View>
            </View>
            <ChevronDownIcon color="#6B7280" width={20} height={20} />
          </TouchableOpacity>

          {isIdleLoading ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
              <ActivityIndicator size="large" color="#004080" />
              <Text style={{ marginTop: 12, color: '#6B7280' }}>Loading idle items...</Text>
            </View>
          ) : (
            <FlatList
              data={idleItems}
              renderItem={({ item }) => (
                <View style={styles.idleItemCard}>
                  <View style={styles.idleItemHeader}>
                    <Text style={styles.idleItemName}>{item.itemid || item.itemid}</Text>
                    <View style={styles.idleBadge}><Text style={styles.idleBadgeText}>Qty: {Number(item.clqty || 0).toFixed(2)}</Text></View>
                  </View>
                  <Text style={styles.idleDetailText}>{item.partyid}</Text>
                </View>
              )}
              keyExtractor={(item, index) => `idle-${index}`}
              ListEmptyComponent={
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <PackageIcon color="#E5E7EB" width={64} height={64} />
                  <Text style={{ marginTop: 12, color: '#9CA3AF', textAlign: 'center' }}>
                    {selectedIdleProjectId ? 'No idle items found for this project' : 'Select a project to view idle items'}
                  </Text>
                </View>
              }
            />
          )}
        </View>
      </Modal>

      <DropdownModal
        visible={showIdleProjectPicker}
        onClose={() => setShowIdleProjectPicker(false)}
        title="Select Idle Project"
        items={projects.map(p => ({ id: p.projectmastid, label: p.projid, value: p.projectmastid }))}
        selectedValue={selectedIdleProjectId}
        onSelect={(item: any) => {
          if (item) {
            setSelectedIdleProjectId(item.value || item.id);
          }
          setShowIdleProjectPicker(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  header: { backgroundColor: '#004080', padding: 12 },
  headerTop: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1, marginLeft: 8 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
  idleButton: { padding: 8, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 8 },
  idleButtonText: { fontSize: 12, color: '#FFFFFF', fontWeight: '600' },
  filterContainer: { marginBottom: 12 },
  filterButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 8, padding: 10 },
  filterButtonText: { fontSize: 14, color: '#FFFFFF', fontWeight: '500' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 8, paddingHorizontal: 10, height: 40 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#1F2937' },
  content: { flex: 1 },
  summarySection: { backgroundColor: '#FFFFFF', padding: 12, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  summaryGrid: { flexDirection: 'row', gap: 12 },
  summaryCard: { minWidth: 110, padding: 12, alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' },
  summaryValue: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
  summaryLabel: { fontSize: 11, color: '#6B7280', fontWeight: '500', textTransform: 'uppercase' },
  tabIndicator: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 4 },
  itemCard: { padding: 12, marginBottom: 8 },
  itemCardContent: { flexDirection: 'row' },
  itemCardLeft: { flex: 1 },
  itemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  itemLabel: { fontSize: 13, color: '#6B7280', fontWeight: '500', minWidth: 80 },
  itemValue: { fontSize: 13, color: '#1F2937', fontWeight: '600', flex: 1 },
  quantityRow: { flexDirection: 'row', gap: 12, marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  quantityItem: { flex: 1 },
  quantityLabel: { fontSize: 11, color: '#6B7280', marginBottom: 2 },
  quantityValue: { fontSize: 14, fontWeight: '700' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', marginTop: 60 },
  emptyTitle: { fontSize: 18, color: '#1F2937', fontWeight: '600', marginTop: 12 },
  emptyText: { fontSize: 14, color: '#6B7280', marginTop: 4, textAlign: 'center' },
  emptyTextSimple: { textAlign: 'center', marginTop: 40, color: '#9CA3AF' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 32 },
  loadingText: { marginTop: 10, color: '#6B7280', fontSize: 14, fontWeight: '500' },
  listFooterLoader: { paddingVertical: 16 },
  modalContent: { padding: 16, height: 450 },
  modalProjectSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16
  },
  modalProjectLabel: { fontSize: 10, color: '#6B7280', textTransform: 'uppercase', marginBottom: 2 },
  modalProjectName: { fontSize: 14, color: '#1F2937', fontWeight: '600' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#F3F4F6', borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  chipActive: { backgroundColor: '#004080', borderColor: '#004080' },
  chipText: { fontSize: 12, color: '#4B5563' },
  chipTextActive: { color: '#FFF' },
  idleItemCard: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  idleItemHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  idleItemName: { fontWeight: '700', fontSize: 14 },
  idleBadge: { backgroundColor: '#FEF3C7', paddingHorizontal: 6, borderRadius: 4 },
  idleBadgeText: { fontSize: 11, color: '#D97706', fontWeight: '700' },
  idleDetailText: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  countBadge: {
    backgroundColor: '#004080',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    marginLeft: 8,
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
});
