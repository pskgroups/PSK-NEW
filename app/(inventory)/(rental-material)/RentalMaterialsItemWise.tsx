import {
    ArrowLeftIcon,
    ChevronDownIcon,
    ClockIcon,
    PackageIcon,
    PhoneIcon,
    SearchIcon,
    XIcon
  } from '@/components/svg';
  import { Modal } from '@/components/ui/modal';
  import { Card } from '@/components/ui/card';
  import { DropdownModal } from '@/components/ui/dropdown-modal';
  import { ToastContainer, useToast } from '@/components/ui/toast';
  import { useUserContext } from '@/context/UserContext';
  import { selectByKey } from '@/services/sqlitedb/db';
  import { useEffect, useRef, useState, useMemo } from 'react';
  import { ActivityIndicator, Animated, BackHandler, FlatList, Linking, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
  import { useSafeAreaInsets } from 'react-native-safe-area-context';
  import { useRouter } from 'expo-router';
  import { formatDate } from '@/utils/date';
  

  interface Vendor {
    partymastid: string;
    partyid: string;
  }

  interface RentalItemWise {
    itemid: string;
    itemname: string;
    site: string;
    supplier: string;
    indate: string;
    outdate: string;
    supplierMobile: string;
    idle: string;
    projid: string;
  }

  interface FilteredListCount {
    activityid: string;
    fromdate: string;
    todate: string;
    sitecode: string;
    supplier: string;
    wotype: string;
    supplierMobile: string;
    projid: string;
    idle: string;
  }

//   const MOCK_RENTAL_ITEMS: RentalItemWise[] = [
//     {
//       itemid: '1',
//       itemname: 'Ashok Leyland Truck',
//       site: 'Site 1',
//       supplier: 'Supplier 1',
//       indate: '2026-01-01',
//       outdate: '2026-01-31',
//       supplierMobile: '1234567890',
//       idle: 'Yes',
//     },
//     {
//       itemid: '2',
//       itemname: 'Tata 407 Tipper',
//       site: 'Site 2',
//       supplier: 'Supplier 2',
//       indate: '2026-01-01',
//       outdate: '2026-01-31',
//       supplierMobile: '9876543210',
//       idle: 'No',
//     },
//     {
//       itemid: '3',
//       itemname: 'Mahindra 407 Tipper',
//       site: 'Site 3',
//       supplier: 'Supplier 3',
//       indate: '2026-02-01',
//       outdate: '2026-02-28',
//       supplierMobile: '',
//       idle: 'Yes',
//     },
//     {
//       itemid: '4',
//       itemname: 'Tata 407 Tipper',
//       site: 'Site 4',
//       supplier: 'Supplier 4',
//       indate: '2026-03-01',
//       outdate: '2026-03-31',
//       supplierMobile: '5555555555',
//       idle: 'Yes',
//     },
//   ];

  export default function RentalMaterialsItemWise() {
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useUserContext();
    const { toasts, showToast, removeToast } = useToast();
    const PAGE_SIZE = 10;
    const shimmerAnim = useRef(new Animated.Value(0)).current;

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedVendorId, setSelectedVendorId] = useState<string>('');
    const [showVendorPicker, setShowVendorPicker] = useState(false);
    const [vendors, setVendors] = useState<Vendor[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [rentalItems, setRentalItems] = useState<RentalItemWise[]>([]);
    const [filteredItems, setFilteredItems] = useState<RentalItemWise[]>([]);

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

    const filteredItemList = useMemo(() => {
      const query = searchQuery.trim().toLowerCase();
      if (!query) return rentalItems;
      return rentalItems.filter(
        (item) =>
          item.itemname.toLowerCase().includes(query) ||
          item.supplier.toLowerCase().includes(query) ||
          item.site.toLowerCase().includes(query)
      );
    }, [rentalItems, searchQuery]);
    useEffect(() => {
      setFilteredItems(filteredItemList);
    }, [filteredItemList]);

    useEffect(() => {
      const vendors = selectByKey('select_itemwise_vendor_list', [ ]) as Vendor[];
      setVendors(vendors);
    }, []);

    const handleApplyFilters = (VendorId: string, searchText: string) => {
      if (searchText.trim().length === 0) {        
        // showToast("Please enter a value in the search field", "error");
        setFilteredItems([]);
        setRentalItems([]);
        return;
      } else {
        setIsLoading(true);
        const data = [
          user?.mailid,
          VendorId ? VendorId : 'ALL VENDORS',
          VendorId ? VendorId : 'ALL VENDORS',
          user?.rolename,
          user?.rolename,
          user?.mailid,
          searchText,
          user?.mailid,
          VendorId ? VendorId : 'ALL VENDORS',
          VendorId ? VendorId : 'ALL VENDORS',
          user?.rolename,
          user?.rolename,
          user?.mailid,
          searchText,
        ]
        const resultCount: FilteredListCount[] = selectByKey("Select_Rental_Item_Wise_List", data) as FilteredListCount[];       
        const seenSuppliers = new Set<string>();
        const newRentalItems: RentalItemWise[] = [];
  
        for (let i = 0; i < resultCount.length; i++) {
          const item = resultCount[i];
          if (seenSuppliers.has(item.supplier)) continue;
          seenSuppliers.add(item.supplier);
  
          newRentalItems.push({
            itemid: item.activityid,
            itemname: item.activityid,
            site: item.sitecode,
            supplier: item.supplier,
            indate: item.fromdate,
            outdate: item.todate,
            supplierMobile: item.supplierMobile,
            idle: item.idle ? item.idle : '',
            projid: item.projid,
          });
        }
        setRentalItems(newRentalItems);
        setIsLoading(false);

      }
    
    };

    const openItemDetails = (item: RentalItemWise) => {
      router.push({
        pathname: '/(inventory)/(rental-material)/RentalMaterialDetailsItem',
        params: { itemid: item.itemid, supplier: item.supplier },
      });
    };

    const handleCallSupplier = (mobile: string) => {
      const phone = mobile.replace(/\s/g, '');
      if (phone) {
        Linking.openURL(`tel:${phone}`);
      }
    };

    const renderRentalItem = ({ item }: { item: RentalItemWise }) => (
      <Card style={styles.itemCard} onPress={() => openItemDetails(item)}>
        <View style={styles.itemCardHeader}>
          <Text style={styles.itemCardHeaderText} numberOfLines={1} ellipsizeMode="tail">
            {item.itemname}
          </Text>
          {item.idle?.toLowerCase() === 'yes' ? (
            <View style={styles.idleBadge}>
              <Text style={styles.idleBadgeText}>Idle</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.itemCardContent}>
          <View style={styles.itemCardLeft}>
            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Supplier: </Text>
              <Text style={styles.itemValue} numberOfLines={1}>
                {item.supplier}
              </Text>
            </View>
            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Site Code: </Text>
              <Text style={styles.itemValue} numberOfLines={1}>
                {item.projid}
              </Text>
            </View>

            {item.supplierMobile ? (
              <TouchableOpacity
                style={styles.contactRow}
                activeOpacity={0.7}
                onPress={() => handleCallSupplier(item.supplierMobile)}
              >
                <PhoneIcon width={14} height={14} color="#004080" />
                <Text style={styles.contactText}>Contact: {item.supplierMobile}</Text>
              </TouchableOpacity>
            ) : null}

            <View style={styles.quantityRow}>
              {/* <View style={styles.quantityItem}>
                <Text style={styles.quantityLabel}>Idle</Text>
                <Text style={styles.quantityValue}>{item.idle || 'N/A'}</Text>
              </View> */}
              <View style={styles.quantityItem}>
                <Text style={styles.quantityLabel}>From Date</Text>
                <Text style={styles.quantityValue}>{formatDate(item.indate)}</Text>
              </View>
              <View style={styles.quantityItem}>
                <Text style={styles.quantityLabel}>To Date</Text>
                <Text style={styles.quantityValue}>{formatDate(item.outdate)}</Text>
              </View>
            </View>
          </View>
        </View>
      </Card>
    );

    return (
        <>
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
                    </View>
                </View>
                <View style={styles.searchContainerWrapper}>
                    <View style={styles.searchBar}>
                        <SearchIcon color="#9CA3AF" width={18} height={18} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search by item, party..."
                            placeholderTextColor="#9CA3AF"
                            value={searchQuery}
                            // onChangeText={setSearchQuery}
                            onChangeText={(text) => {
                                setSearchQuery(text);
                                handleApplyFilters(selectedVendorId, text);
                            }}
                        />
                        {searchQuery.length > 0 && (
                            <TouchableOpacity onPress={() => setSearchQuery('')}>
                                <XIcon color="#9CA3AF" width={18} height={18} />
                            </TouchableOpacity>
                        )}
                    </View>
                    {/* <TouchableOpacity
                        style={styles.applyFiltersButton}
                        activeOpacity={0.8}
                        onPress={() => handleApplyFilters(selectedVendorId)}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator size="small" color="#004080" />
                        ) : (
                            <Text style={styles.applyFiltersText} numberOfLines={1}>
                                Apply
                            </Text>
                        )}
                    </TouchableOpacity> */}
                </View>
                <View>
                    <TouchableOpacity style={styles.filterButton} onPress={() => setShowVendorPicker(true)}>
                        <Text style={styles.filterButtonText} numberOfLines={1}>
                        {vendors.find(p => p.partyid === selectedVendorId)?.partyid || 'Select Vendor'}
                        </Text>
                        <ChevronDownIcon color="rgba(255,255,255,0.8)" width={16} height={16} />
                    </TouchableOpacity>
                </View>
                
            </View>
            <View style={styles.content}>
              {isLoading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#004080" />
                  <Text style={styles.loadingText}>Loading rental items...</Text>
                </View>
              ) : (
                <FlatList
                  data={filteredItems}
                  keyExtractor={(item, index) => index.toString()}
                  renderItem={renderRentalItem}
                  contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 12 }]}
                  showsVerticalScrollIndicator={false}
                  ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                      <PackageIcon color="#9CA3AF" width={64} height={64} />
                      <Text style={styles.emptyTitle}>No items found</Text>
                      <Text style={styles.emptyText}>
                        Try adjusting your search or filters
                      </Text>
                    </View>
                  }
                />
              )}
            </View>
        </View>

        <DropdownModal
            visible={showVendorPicker}
            onClose={() => setShowVendorPicker(false)}
            title="Select Vendor"
            items={vendors.map(p => ({ id: p.partyid, label: p.partyid, value: p.partyid }))}
            selectedValue={selectedVendorId}
            onSelect={(item: any) => {
            if (item) {
                setSelectedVendorId(item.value ?? item.id);
                handleApplyFilters(item.value ?? item.id, searchQuery);
            }
            setShowVendorPicker(false);
            }}
        />

        <ToastContainer toasts={toasts} onRemove={removeToast} />
        </>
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
    
    filterButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 8, padding: 10 },
    filterButtonText: { fontSize: 14, color: '#FFFFFF', fontWeight: '500' },
    searchContainerWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 12,
    },
    searchBar: {
      flex: 9,
      minWidth: 0,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
      borderRadius: 8,
      paddingHorizontal: 10,
      height: 40,
    },
    searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#1F2937', paddingVertical: 0 },
    applyFiltersButton: {
      flex: 1,
      minWidth: 0,
      alignItems: 'center',
      justifyContent: 'center',
      height: 40,
      paddingHorizontal: 10,
      backgroundColor: '#FFFFFF',
      borderRadius: 8,
    },
    applyFiltersText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#004080',
      textAlign: 'center',
      lineHeight: 14,
    },
    content: { flex: 1 },
    listContent: { paddingHorizontal: 12, paddingTop: 12 },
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
    contactRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    contactText: { fontSize: 13, color: '#004080', fontWeight: '500' },
    itemCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 10,
    },
    itemCardHeaderText: {
      flex: 1,
      flexShrink: 1,
      fontSize: 16,
      fontWeight: '700',
      color: '#004080',
      marginRight: 8,
    },
    idleBadge: {
      flexShrink: 0,
      backgroundColor: '#FEF3C7',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
    },
  });
  