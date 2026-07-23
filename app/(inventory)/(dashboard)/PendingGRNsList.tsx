import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import CalendarIcon from '@/components/svg/CalendarIcon';
import ClockIcon from '@/components/svg/ClockIcon';
import ChevronDownIcon from '@/components/svg/ChevronDownIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import SearchIcon from '@/components/svg/SearchIcon';
import PhoneIcon from '@/components/svg/PhoneIcon';
import UserIcon from '@/components/svg/UserIcon';
import XIcon from '@/components/svg/XIcon';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate, formatTime, formatTime12h } from '@/utils/date';
import React, { useCallback, useEffect, useState, useMemo } from 'react';
import { BackHandler, FlatList, Linking, Modal, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

interface PendingGRN {
  id: string;
  grnNumber: string;
  vendor: string;
  poNumbers: string[];
  itemCount: number;
  arrivalDate: string;
  arrivalTime: string;
  currentStage: string;
  stageProgress: number;
  daysInProgress: number;
  createdBy: string;
  vendormobile: string;
  poduedate: string;
}

interface ItemList {
  grnqty: string;
  QTY: string;
  pendingqty: string;
  item: string;
  poqty: string;
}

interface ItemDropdown {
  ITEMMASTERID: string;
  ITEMID: string;
  ITEMDESC: string;
  UNITID: string;
}

export default function PendingGRNsList() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUserContext();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [itemmasterId, setItemmasterId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [displayCount, setDisplayCount] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [itemList, setItemList] = useState<ItemList[]>([]);
  const [showItemListModal, setShowItemListModal] = useState(false);
  const [pendingGRNs, setPendingGRNs] = useState<PendingGRN[]>([]);

  const date = new Date();
  date.setDate(date.getDate() + 3);
  const dueDate = date.toISOString();  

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
    pendingPOList();
  }, [projectId, itemmasterId]);

  const projectFilter = selectByKey('select_store_management_projid_filter', [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
  ]) || [];
  const safeMail = user?.mailid ?? '';
  const safeRole = user?.rolename ?? '';

  const itemDropdownList = selectByKey('Select_inventory_item_list',[]) as ItemDropdown[];

  const projectCounts =
    selectByKey('select_create_grn_po_projid_filter_count', [
      safeMail, safeRole, safeRole, safeMail,
      safeMail, safeRole, safeRole, safeMail,
      safeMail, safeRole, safeRole, safeMail,
      safeMail, safeRole, safeRole, safeMail,
    ]) || [];

  const projectCountMap = useMemo(() => {
    const map: Record<string, number> = {};

    projectCounts.forEach((item: any) => {
      map[String(item.projectmastid)] = Number(item.pegrn) || 0;
    });

    return map;
  }, [projectCounts]);

 
  const pendingPOList = () => {
    const itemFilter = itemmasterId ? Number(itemmasterId) : null;
    const pendingGRNs: PendingGRN[] = projectId ? (selectByKey('select_inventory_pending_grns', [
      user?.mailid, projectId, itemFilter, itemFilter, user?.rolename, user?.rolename, user?.mailid
    ]) || []).map((r: any) => ({
      id: r.pobasicid,
      grnNumber: r.pono,
      vendor: r.supplier,
      poNumbers: r.pono ? [r.pono] : [],
      itemCount: r.totnomitem,
      arrivalDate: r.podate,
      arrivalTime: r.created_on,
      currentStage: 'Pending GRN',
      stageProgress: 40,
      daysInProgress: 0,
      createdBy: r.createdby,
      vendormobile: r.vendormobile,
      poduedate: r.poduedate

    })) : [];

    setPendingGRNs(pendingGRNs);
  };

  const filteredPendingGRNs = pendingGRNs.filter(item => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const vendorMatch = item.vendor?.toLowerCase().includes(query);
    const poMatch = item.poNumbers?.some(po => po.toLowerCase().includes(query));
    return vendorMatch || poMatch;
  });

  const paginatedTasks = filteredPendingGRNs.slice(0, displayCount);
  const hasMore = filteredPendingGRNs.length > displayCount;

  useEffect(() => {
    setDisplayCount(10);
    setSearchQuery('');
  }, [projectId]);

  const handleProjectSelect = useCallback((item: any) => {
    if (item && typeof item !== 'string') {
      setProjectId(String(item.id || ''));
    } else if (typeof item === 'string') {
      setProjectId(item);
    } else if (item === null) {
      setProjectId(null);
    }
    setShowProjectDropdown(false);
  }, []);

  const handleItemSelect = useCallback((item: any) => {
    if (item && typeof item !== 'string') {
      setItemmasterId(String(item.id || ''));
    } else if (typeof item === 'string') {
      setItemmasterId(item);
    } else if (item === null) {
      setItemmasterId(null);
    }
    setShowItemDropdown(false);
  }, []);

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setProjectId(null);
  }, []);

  const handleClearItem = useCallback((e: any) => {
    e.stopPropagation();
    setItemmasterId(null);
  }, []);

  const handleMaterialInfo = (pobasicid: string) => {
    const data = [user?.mailid, pobasicid, user?.rolename, user?.rolename, user?.mailid];
    const items: ItemList[] = selectByKey("select_inventory_pending_grns_item_list", data) as ItemList[];
    setItemList(items ?? []);
    setShowItemListModal(true);
  };

  const renderItem = ({ item, index }: { item: PendingGRN; index: number }) => (
    <TouchableOpacity
      style={styles.grnCard}
      activeOpacity={1}
    >
      <View style={styles.grnHeader}>
        <View style={styles.grnHeaderLeft}>
          <View style={styles.grnTitleRow}>
            <Text style={styles.grnNumber}>{index + 1}. {item.grnNumber}</Text>
          </View>
        </View>


        <View style={styles.poContainer}>
          <View style={[styles.itemBadge, item.poduedate < dueDate ? {backgroundColor: '#DC2626'} : {backgroundColor: '#004080'}]}>
            <Text style={styles.itemBadgeText}>Due Date : {formatDate(item.poduedate)}</Text>
          </View>
        </View>
        
        {/* <ChevronRightIcon width={20} height={20} color="#9CA3AF" /> */}
      </View>

      <Text style={styles.vendor}>{item.vendor}</Text>

      <TouchableOpacity style={styles.materialInfo} onPress={() => handleMaterialInfo(item.id)}>
          <View style={styles.materialInfoContent}>
            <View style={styles.materialNameRow}>
              <PackageIcon color="#2563EB" width={20} height={20} />
              <Text style={styles.materialName} numberOfLines={1}>Item Count : {item.itemCount}</Text>
            </View>
          </View>
        </TouchableOpacity>
        {item.vendormobile && (
        <TouchableOpacity
          style={styles.contactRow}
          onPress={() => Linking.openURL(`tel:${item.vendormobile}`)}
        >
          <PhoneIcon width={14} height={14} color="#004080" />
          <Text style={styles.contactText}>Contact: {item.vendormobile}</Text>
        </TouchableOpacity>
      )}

      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <CalendarIcon width={12} height={12} color="#6B7280" />
          <Text style={styles.footerText}>
            {formatDate(item.arrivalDate) + ' | ' + formatTime12h(formatTime(item.arrivalTime))}
          </Text>
        </View>

        {item.createdBy && (
          <View style={styles.footerItem}>
            <UserIcon width={12} height={12} color="#6B7280" />
            <Text style={styles.footerText}>{item.createdBy}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <>
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Pending PO</Text>
            {/* <Text style={styles.headerSubtitle}>GRNs in progress</Text> */}
          </View>
          {pendingGRNs.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{pendingGRNs.length}</Text>
            </View>
          )}
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowProjectDropdown(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {projectId ? projectFilter.find(p => String(p.projectmastid) === projectId)?.projid : 'Select Projects'}
            </Text>
            {projectId ? (
              <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowItemDropdown(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {itemmasterId ? itemDropdownList.find(p => String(p.ITEMMASTERID) === itemmasterId)?.ITEMID : 'Select Items'}
            </Text>
            {itemmasterId ? (
              <TouchableOpacity onPress={handleClearItem} style={styles.clearButton} activeOpacity={0.7}>
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {
        pendingGRNs.length > 0 && (
          <View style={styles.searchContainer}>
            <View style={styles.searchIcon}>
              <SearchIcon width={20} height={20} color="#9CA3AF" />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Search PO or Vendor..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        )
      }


      {
        !projectId ? (
          <View style={styles.noProjectSelected}>
            <PackageIcon width={64} height={64} color="#004080" />
            <Text style={styles.noProjectText}>Please select a project to view pending GRNs</Text>
            <TouchableOpacity
              style={styles.selectProjectBtn}
              onPress={() => setShowProjectDropdown(true)}
            >
              <Text style={styles.selectProjectBtnText}>Select Project</Text>
            </TouchableOpacity>
          </View>
        ) : (

          <FlatList
            data={paginatedTasks}
            keyExtractor={(item, index) => `${item.id}-${index}`}
            renderItem={renderItem}
            style={{ marginRight: 6 }}
            contentContainerStyle={{ paddingBottom: insets.bottom }}
            showsVerticalScrollIndicator={true}
            onEndReached={() => {
              if (hasMore) {
                setDisplayCount(prev => Math.min(prev + 10, pendingGRNs.length));
              }
            }}
            onEndReachedThreshold={0.8}
            ListHeaderComponent={
              <>

                {projectId && (
                  <View style={styles.infoBanner}>
                    <PackageIcon width={20} height={20} color="#FFFFFF" />
                    <Text style={styles.infoBannerText}>
                      <Text style={styles.infoBannerBold}>In-Progress GRNs:</Text>{' '}
                      These are material receipts that have started but not yet completed.
                    </Text>
                  </View>
                )}
              </>
            }
            ListEmptyComponent={
              projectId ? (
                <View style={styles.emptyState}>
                  <PackageIcon width={64} height={64} color="#004080" />
                  <Text style={styles.emptyTitle}>
                    {searchQuery ? 'No Matching GRNs' : 'No Pending GRNs'}
                  </Text>
                  <Text style={styles.emptyText}>
                    {searchQuery
                      ? `No results found for "${searchQuery}"`
                      : 'All GRNs for this project have been completed'}
                  </Text>
                </View>
              ) : null
            }
            ListFooterComponent={
              hasMore ? (
                <Text style={{ textAlign: 'center', padding: 8, color: '#6B7280' }}>
                  Loading more...
                </Text>
              ) : null
            }
          />
        )
      }

      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={projectFilter.map(project => {
          const count =
            projectCountMap[String(project.projectmastid)] || 0;

          return {
            id: String(project.projectmastid),
            label: project.projid,
            value: String(project.projectmastid),
            pending_count: count,
          };
        })}
        selectedValue={projectId || ''}
        onSelect={handleProjectSelect}
        title="Select Project"
        renderItem={(item, isSelected) => {
          if (typeof item === 'string') return null;

          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: isSelected
                  ? '#EFF6FF'
                  : '#FFFFFF',
              }}
            >
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: isSelected
                    ? '#1D4ED8'
                    : '#374151',
                  fontWeight: isSelected ? '600' : '400',
                }}
              >
                {item.label}
              </Text>
              <View
                style={{
                  backgroundColor:
                    item.pending_count > 0
                      ? '#008236'
                      : '#E5E7EB',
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
                    color:
                      item.pending_count > 0
                        ? '#FFFFFF'
                        : '#6B7280',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {item.pending_count}
                </Text>
              </View>
            </View>
          );
        }}
      />
      <DropdownModal
        visible={showItemDropdown}
        onClose={() => setShowItemDropdown(false)}
        items={itemDropdownList.map(item => ({
          id: String(item.ITEMMASTERID),
          label: item.ITEMID,
          value: String(item.ITEMMASTERID),
        }))}
        selectedValue={itemmasterId || ''}
        onSelect={handleItemSelect}
        title="Select Item"
        renderItem={(item, isSelected) => {
          if (typeof item === 'string') return null;

          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 12,
                paddingHorizontal: 16,
                backgroundColor: isSelected
                  ? '#EFF6FF'
                  : '#FFFFFF',
              }}
            >
              <Text
                style={{
                  flex: 1,
                  fontSize: 14,
                  color: isSelected
                    ? '#1D4ED8'
                    : '#374151',
                  fontWeight: isSelected ? '600' : '400',
                }}
              >
                {item.label}
              </Text>
              {/* <View
                style={{
                  backgroundColor:
                    item.pending_count > 0
                      ? '#008236'
                      : '#E5E7EB',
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
                    color:
                      item.pending_count > 0
                        ? '#FFFFFF'
                        : '#6B7280',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {item.pending_count}
                </Text>
              </View> */}
            </View>
          );
        }}
      />
    </View >
    <Modal
    visible={showItemListModal}
    transparent
    animationType="fade"
    onRequestClose={() => setShowItemListModal(false)}
  >
    <View style={styles.modalOverlay}>
      <Pressable style={styles.modalBackdrop} onPress={() => setShowItemListModal(false)} />
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>PO Items</Text>
          <TouchableOpacity onPress={() => setShowItemListModal(false)} style={styles.modalCloseBtn}>
            <Ionicons name="close" size={24} color="#1F2937" />
          </TouchableOpacity>
        </View>
        {itemList.length === 0 ? (
          <Text style={styles.emptyText}>No items found</Text>
        ) : (
          <FlatList
            data={itemList}
            keyExtractor={(_, index) => `item-${index}`}
            style={styles.modalList}
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            renderItem={({ item }) => (
              <View style={styles.modalItemRow}>
                <Text style={styles.modalItemName} numberOfLines={2}>{item.item}</Text>
                <View style={styles.modalItemDetails}>
                  <Text style={styles.modalItemDetail}>PO Qty: {item.QTY ? parseFloat(item.QTY).toFixed(2) : '0'}</Text>
                  <Text style={styles.modalItemDetail}>Received Qty: {item.grnqty ? parseFloat(item.grnqty).toFixed(2) : '0'}</Text>
                  <Text style={styles.modalItemDetail}>Pending Qty: {item.pendingqty ? parseFloat(item.pendingqty).toFixed(2) : '0'}</Text>
                </View>
              </View>
            )}
          />
        )}
      </View>
    </View>
  </Modal>
  </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    backgroundColor: '#004080',
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  countBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  countBadgeText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchIcon: {
    position: 'absolute',
    left: 28,
    top: 24,
    zIndex: 1,
  },
  searchInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingLeft: 40,
    paddingRight: 16,
    height: 44,
    fontSize: 14,
    color: '#1F2937',
  },
  filterContainer: { flexDirection: 'row', gap: 8, marginTop: 8 },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  clearButton: { padding: 2, marginLeft: 8 },
  noProjectSelected: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  noProjectText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    paddingHorizontal: 40,
  },
  selectProjectBtn: {
    backgroundColor: '#004080',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  selectProjectBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  infoBanner: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#004080',
    borderWidth: 1,
    borderColor: '#004080',
    borderRadius: 8,
    padding: 8,
    margin: 8,
    alignItems: 'center',
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#FFFFFF',
    lineHeight: 18,
  },
  infoBannerBold: { fontWeight: '600' },
  grnCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#EAB308',
    marginHorizontal: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  grnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  grnHeaderLeft: { flex: 1 },
  grnTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  grnNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  vendor: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 8,
  },
  poContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  itemBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    // borderWidth: 1,
    // borderColor: '#004080',
  },
  itemBadgeText: {
    fontSize: 11,
    color: '#FFFFFF',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 11,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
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
  materialName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalList: {
    maxHeight: 400,
  },
  modalItemRow: {
    paddingVertical: 10,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  modalItemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  modalItemDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalItemDetail: {
    fontSize: 12,
    color: '#6B7280',
  },
  modalItemAmount: {
    fontSize: 12,
    fontWeight: '900',
    color: '#047857',
  },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
  contactText: { fontSize: 13, color: '#004080', fontWeight: '500' },

});