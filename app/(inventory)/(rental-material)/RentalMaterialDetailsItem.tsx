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
  import { useUserContext } from '@/context/UserContext';
  import { selectByKey } from '@/services/sqlitedb/db';
  import { useEffect, useRef, useState, useMemo } from 'react';
  import { ActivityIndicator, Animated, BackHandler, FlatList, Linking, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
  import { useSafeAreaInsets } from 'react-native-safe-area-context';
  import { useRouter } from 'expo-router';
  import { formatDate } from '@/utils/date';
  import { useLocalSearchParams } from 'expo-router';
  

  interface Vendor {
    partymastid: string;
    partyid: string;
  }

  interface RentalItemWise {
    site: string;
    supplier: string;
    indate: string;
    outdate: string;
    supplierMobile: string;
    idle: string;
  }

  const MOCK_RENTAL_ITEMS: RentalItemWise[] = [
    {
      site: 'Site 1',
      supplier: 'Supplier 1',
      indate: '2026-01-01',
      outdate: '2026-01-31',
      supplierMobile: '1234567890',
      idle: 'Yes',
    },
    {
      site: 'Site 2',
      supplier: 'Supplier 2',
      indate: '2026-01-01',
      outdate: '2026-01-31',
      supplierMobile: '9876543210',
      idle: 'No',
    },
    {
      site: 'Site 3',
      supplier: 'Supplier 3',
      indate: '2026-02-01',
      outdate: '2026-02-28',
      supplierMobile: '',
      idle: 'Yes',
    },
    {
      site: 'Site 4',
      supplier: 'Supplier 4',
      indate: '2026-03-01',
      outdate: '2026-03-31',
      supplierMobile: '5555555555',
      idle: 'Yes',
    },
  ];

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

  export default function RentalMaterialsItemWise() {
    const params = useLocalSearchParams<{ itemid: string, supplier: string }>();
    const router = useRouter();
    const insets = useSafeAreaInsets();
    const { user } = useUserContext();
    const PAGE_SIZE = 10;
    const shimmerAnim = useRef(new Animated.Value(0)).current;
    const [isLoading, setIsLoading] = useState(false);
    const [rentalItems, setRentalItems] = useState<FilteredListCount[]>([]);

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
        // const data = [];

        const data = [
            user?.mailid,
            params.supplier,
            params.supplier,
            user?.rolename,
            user?.rolename,
            user?.mailid,
            params.itemid,
            user?.mailid,
            params.supplier,
            params.supplier,
            user?.rolename,
            user?.rolename,
            user?.mailid,
            params.itemid,
          ]
          console.log('data', data);
          const resultCount: FilteredListCount[] = selectByKey("Select_Rental_Item_Wise_Details", data) as FilteredListCount[];
          setRentalItems(resultCount);
          console.log('resultCount', resultCount);
    },[]);



    const handleCallSupplier = (mobile: string) => {
      const phone = mobile.replace(/\s/g, '');
      if (phone) {
        Linking.openURL(`tel:${phone}`);
      }
    };

    const renderRentalItem = ({ item }: { item: FilteredListCount }) => (
      <Card style={styles.itemCard} >
        <View style={styles.itemCardHeader}>
          <Text style={styles.itemCardHeaderText} numberOfLines={2}>
            {item.activityid}
          </Text>
          {item.idle?.toLowerCase() === 'yes' && (
            <View style={styles.idleBadge}>
              <Text style={styles.idleBadgeText}>Idle</Text>
            </View>
          )}
        </View>

        <View style={styles.itemCardContent}>
          <View style={styles.itemCardLeft}>
            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Supplier: </Text>
              <Text style={styles.itemValue} numberOfLines={1}>
                {item.supplier || 'N/A'}
              </Text>
            </View>
            <View style={styles.itemRow}>
              <Text style={styles.itemLabel}>Site Code: </Text>
              <Text style={styles.itemValue} numberOfLines={1}>
                {item.projid || 'N/A'}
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
                <Text style={styles.quantityValue}>{formatDate(item.fromdate)}</Text>
              </View>
              <View style={styles.quantityItem}>
                <Text style={styles.quantityLabel}>To Date</Text>
                <Text style={styles.quantityValue}>{formatDate(item.todate)}</Text>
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
                    <Text style={styles.headerTitle}>Rental Item Details - {params.itemid}</Text>
                    </View>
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
                  data={rentalItems}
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
    filterContainer: { marginBottom: 12 },
    filterButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 8, padding: 10 },
    filterButtonText: { fontSize: 14, color: '#FFFFFF', fontWeight: '500' },
    searchContainerWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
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
    contactRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    contactText: { fontSize: 13, color: '#004080', fontWeight: '500' },
    itemCardHeader: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 10,
    },
    itemCardHeaderText: { flex: 1, fontSize: 16, fontWeight: '700', color: '#004080' },
  });
  