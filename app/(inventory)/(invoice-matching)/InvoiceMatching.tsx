import {
  ArrowLeftIcon,
  ChevronDownIcon,
  FileTextIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  XIcon,
  FilterIcon
} from '@/components/svg';
import { Input } from '@/components/ui/input';
import { DatePickerModal } from "@/components/ui/date-picker-modal";
import { Card } from '@/components/ui/card';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useToast, ToastContainer } from '@/components/ui/toast';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUserContext } from '@/context/UserContext';
import { ActivityIndicator, BackHandler, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { siteList, vendorList } from '@/types';

interface InvoiceMatchingProps {
  visible: boolean;
  onClose: () => void;
  onNavigateToDetail: (id: string) => void;
  onApply: (filters: any) => void;
}


interface MatchRecord {
  id: string;
  grnNumber: string;
  supplier: string;
  poNumber: string;
  invoiceno: string;
  invoicedate: string;
  poamount: number;
  billamount: number;
  status: string;
  pbillbasicid: string;
  items: {
    ITEMID: string;
    poqty: number;
    GRNQTY: number;
    porate: number;
  }[];
  itemCount: number;
}


interface projectFiltr {
  PROJECTMASTID: string;
  PROJID: string;
  pending_count: string;
}


interface MatchRecordRow {
  id: string;
  PROJID: string;
  poNumber: string;
  grnNumber: string;
  supplier: string;
  invoiceno: string;
  invoicedate: string;

  ITEMID: string;
  UNITID: string;

  poqty: number;
  GRNQTY: number;
  porate: number;
  pbillbasicid: string;

  billqty: number;
  billrate: number;
  billamount: number;
  poamount: number;
  status: string;
}

type AppliedFilters = {
  site: string;
  vendor: string;
  fromDate?: string;
  toDate?: string;
};

interface InvoiceMatchCount {
  mismatch_count: number;
}

interface MatchCount {
  match_count: number;
}


export default function InvoiceMatching({ visible, onClose, onNavigateToDetail, onApply }: InvoiceMatchingProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'pending' | 'matched' | 'mismatched'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const insets = useSafeAreaInsets();

  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState<AppliedFilters>({
    site: 'ALL',
    vendor: 'ALL',
  });
  const [applyFilterTrigger, setApplyFilterTrigger] = useState(0);

  const { user } = useUserContext();

  const [matchRows, setMatchRows] = useState<MatchRecordRow[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const { toasts, showToast, removeToast } = useToast();

  const [activeFilterParams, setActiveFilterParams] = useState<any[] | null>(null);
  const [dbPage, setDbPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [invoiceMisMatchCount, setInvoiceMisMatchCount] = useState<number>(0);
  const [invoiceMatchCount, setInvoiceMatchCount] = useState<number>(0);
  const [invoicePendingCount, setInvoicePendingCount] = useState<number>(0);

  // Inland Filter State
  const [showFilters, setShowFilters] = useState(false);
  const [site, setSite] = useState("ALL PROJECTS");
  const [vendor, setVendor] = useState("ALL SUPPLIER");
  const [showSiteDropdown, setShowSiteDropdown] = useState(false);
  const [showVendorDropdown, setShowVendorDropdown] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const [fromDate, setFromDate] = useState(getCurrentDate());
  const [toDate, setToDate] = useState(getCurrentDate());

  const userSiteList = useMemo(() => {
    return (selectByKey('select_inventory_sitelist', [user?.mailid]) as siteList[]) || [];
  }, [user]);

  const userVendorList = useMemo(() => {
    return (selectByKey('select_inventory_vendorlist', []) as vendorList[]) || [];
  }, []);

  const siteItems = useMemo(() => {
    return userSiteList.map(s => ({ id: s.PROJID, label: s.PROJID, value: s.PROJID }));
  }, [userSiteList]);

  const vendorItems = useMemo(() => {
    return userVendorList.map(v => ({ id: v.PARTYNAME, label: v.PARTYNAME, value: v.PARTYNAME }));
  }, [userVendorList]);

  const handleApplyFilters = () => {
    setFilters({
      site,
      vendor,
      fromDate,
      toDate,
    });
    setApplyFilterTrigger(prev => prev + 1);
    setShowFilters(false);
  };


  const projectFilter = useMemo(() => {
    if (!user) return [];

    return (selectByKey('select_invoice_projid_filter', [user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid]) as projectFiltr[]) || [];
  }, [user]);

  // const projectFilter = useMemo(() => {
  //   if (!user) return [];
  //   return selectByKey('select_invoice_projid_filter', [
  //     user?.mailid,
  //     user?.rolename,
  //     user?.rolename,
  //     user?.mailid,
  //   ]) || [];
  // }, [user]);


  console.log("projectFilter", projectFilter);

  const handleProjectSelect = useCallback((item: any) => {
    if (item) {
      const selectedId = typeof item === 'string' ? item : (item.value || item.id);
      setProjectId(selectedId ? String(selectedId) : null);
    } else {
      setProjectId(null);
    }
    console.log("selected project data", item);
    setShowProjectDropdown(false);
  }, []);

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setProjectId(null);
  }, []);

  const DB_LIMIT = 50;

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => backHandler.remove();
  }, []);

  const formatDateDMY = (date: Date | string): string => {
    let d: Date;
    if (typeof date === 'string') {
      const parts = date.includes('/') ? date.split('/') : date.split('-');
      if (parts.length !== 3) return '';
      const [day, month, year] = parts;
      d = new Date(Number(year), Number(month) - 1, Number(day));
    } else {
      d = date;
    }
    if (isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  const fetchCounts = useCallback(() => {
    if (!user || !projectId) {
      setInvoiceMisMatchCount(0);
      setInvoiceMatchCount(0);
      setInvoicePendingCount(0);
      return;
    }

    requestAnimationFrame(() => {
      try {
        const counts = selectByKey('select_inventory_invoice_summary_counts', [
          user?.mailid, projectId, user?.rolename, user?.rolename, user?.mailid,
        ])[0] || {};

        setInvoiceMisMatchCount(counts.mismatch_count || 0);
        setInvoiceMatchCount(counts.match_count || 0);
        setInvoicePendingCount(counts.pending_count || 0);
      } catch (error) {
        console.error('Error fetching invoice counts:', error);
      }
    });
  }, [user, projectId]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const getSqlStatus = (tab: string) => {
    if (tab === 'pending') return 'pending';
    if (tab === 'matched') return 'matched';
    if (tab === 'mismatched') return 'mismatch';
    return 'all';
  };

  const fetchInitialData = () => {
    if (!projectId) {
      setMatchRows([]);
      setIsLoading(false);
      setHasMore(false);
      return;
    }

    setIsLoading(true);
    setDbPage(0);
    setHasMore(true);

    requestAnimationFrame(() => {
      const sqlStatus = getSqlStatus(activeTab);
      let queryKey = 'select_inventory_invoice_matching';
      let params = [user?.mailid, projectId, user?.rolename, user?.rolename, user?.mailid, DB_LIMIT, 0];

      if (activeTab === 'pending') {
        queryKey = 'select_inventory_invoice_matching_pending';
      } else if (activeTab === 'mismatched') {
        queryKey = 'select_inventory_invoice_matching_mismatch';
      }

      const rows = (selectByKey(queryKey as any, params) as MatchRecordRow[]) ?? [];
      console.log('rows:', rows);
      setMatchRows(rows);
      setHasMore(rows.length === DB_LIMIT);
      setDbPage(1);
      setActiveFilterParams(null);
      setIsLoading(false);
    });
  };

  const fetchInitialSearchData = (search: string) => {
    if (!projectId) return;

    setIsLoading(true);
    setDbPage(0);
    setHasMore(true);

    requestAnimationFrame(() => {
      const rows = (selectByKey(
        'select_inventory_invoice_matching_search',
        [user?.mailid, projectId, search, search, user?.rolename, user?.rolename, user?.mailid, DB_LIMIT, 0]
      ) as MatchRecordRow[]) ?? [];
      console.log('select_inventory_invoice_matching_search:', projectId, search, rows);

      setMatchRows(rows);
      setHasMore(rows.length === DB_LIMIT);
      setDbPage(1);
      setActiveFilterParams(null);
      setIsLoading(false);
    });
  };

  useEffect(() => {
    if (!projectId) {
      setMatchRows([]);
      setIsLoading(false);
      setHasMore(false);
      return;
    }

    if (debouncedSearch) {
      fetchInitialSearchData(debouncedSearch);
    } else if (applyFilterTrigger > 0) {
      const fromDateFormatted = filters.fromDate ? formatDateDMY(filters.fromDate) : null;
      const toDateFormatted = filters.toDate ? formatDateDMY(filters.toDate) : null;
      const siteName = !filters.site || filters.site === 'ALL PROJECTS' ? 'ALL PROJECTS' : filters.site;
      const vendorName = !filters.vendor || filters.vendor === 'ALL SUPPLIER' ? 'ALL SUPPLIER' : filters.vendor;

      const queryParams = [
        user?.mailid, siteName, siteName, vendorName, vendorName,
        fromDateFormatted, toDateFormatted,
        user?.rolename, user?.rolename, user?.mailid,
      ];

      setIsLoading(true);
      requestAnimationFrame(() => {
        const rows = (selectByKey('select_inventory_filter_invoice', [...queryParams, DB_LIMIT, 0]) as MatchRecordRow[]) ?? [];
        setMatchRows(rows);
        setActiveFilterParams(queryParams);
        setDbPage(1);
        setHasMore(rows.length === DB_LIMIT);
        setIsLoading(false);
      });
    } else {
      fetchInitialData();
    }
  }, [debouncedSearch, projectId, activeTab, applyFilterTrigger]);



  const groupedRecords: MatchRecord[] = useMemo(() => {
    const map = new Map<string, MatchRecord>();
    const processedIds = new Set<string>();

    matchRows.forEach(row => {
      // If we've already processed this exact row ID, skip it
      if (processedIds.has(row.id)) return;
      processedIds.add(row.id);

      const invoiceKey = row.invoiceno || row.id;

      if (!map.has(invoiceKey)) {
        map.set(invoiceKey, {
          id: row.id,
          invoiceno: row.invoiceno || 'N/A',
          invoicedate: row.invoicedate,
          grnNumber: row.grnNumber,
          supplier: row.supplier,
          poNumber: row.poNumber,
          poamount: row.poamount,
          pbillbasicid: row.pbillbasicid,
          billamount: row.billamount,
          status: row.status ? row.status.toLowerCase() : 'matched',
          items: [],
          itemCount: 0,
        });
      }

      const record = map.get(invoiceKey)!;
      // If ANY item in this invoice has a mismatch, the whole invoice is a mismatch
      const rowStatus = row.status ? row.status.toLowerCase() : 'matched';
      if (rowStatus === 'mismatch') {
        record.status = 'mismatch';
      } else if (record.status === 'matched' && rowStatus === 'pending') {
        record.status = 'pending';
      }

      record.items.push({
        ITEMID: row.ITEMID,
        poqty: row.poqty,
        GRNQTY: row.GRNQTY,
        porate: row.porate,
      });
    });

    map.forEach(record => {
      record.itemCount = record.items.length;
    });

    return Array.from(map.values());
  }, [matchRows]);

  // Result distribution logic: stay on current tab after search/filter

  const displayCounts = useMemo(() => {
    const isFiltering = debouncedSearch || applyFilterTrigger > 0;
    if (!isFiltering) {
      return {
        pending: invoicePendingCount,
        matched: invoiceMatchCount,
        mismatched: invoiceMisMatchCount
      };
    }

    // Calculate counts dynamically from search/filter results
    return {
      pending: groupedRecords.filter(r => r.status === 'pending').length,
      matched: groupedRecords.filter(r => r.status === 'matched').length,
      mismatched: groupedRecords.filter(r => r.status === 'mismatch').length
    };
  }, [debouncedSearch, applyFilterTrigger, groupedRecords, invoicePendingCount, invoiceMatchCount, invoiceMisMatchCount]);


  const filteredRecords: MatchRecord[] = useMemo(() => {
    const targetStatus = getSqlStatus(activeTab);
    return groupedRecords.filter(record => record.status === targetStatus);
  }, [groupedRecords, activeTab]);




  const loadMore = () => {
    if (loadingMore || !hasMore || isLoading) return;

    setLoadingMore(true);
    try {
      const offset = dbPage * DB_LIMIT;
      let rows: MatchRecordRow[] = [];

      if (debouncedSearch) {
        rows = (selectByKey(
          'select_inventory_invoice_matching_search',
          [user?.mailid, projectId, debouncedSearch, debouncedSearch, user?.rolename, user?.rolename, user?.mailid, DB_LIMIT, offset]
        ) as MatchRecordRow[]) ?? [];
      } else if (activeFilterParams) {
        rows = (selectByKey(
          'select_inventory_filter_invoice',
          [...activeFilterParams, DB_LIMIT, offset]
        ) as MatchRecordRow[]) ?? [];
      } else {
        let queryKey = 'select_inventory_invoice_matching';
        if (activeTab === 'pending') {
          queryKey = 'select_inventory_invoice_matching_pending';
        } else if (activeTab === 'mismatched') {
          queryKey = 'select_inventory_invoice_matching_mismatch';
        }
        rows = (selectByKey(
          queryKey as any,
          [user?.mailid, projectId, user?.rolename, user?.rolename, user?.mailid, DB_LIMIT, offset]
        ) as MatchRecordRow[]) ?? [];
      }

      if (rows.length > 0) {
        setMatchRows(prev => [...prev, ...rows]);
        setDbPage(prev => prev + 1);
      }
      setHasMore(rows.length === DB_LIMIT);
    } catch (error) {
      console.error('Error loading more:', error);
    } finally {
      setLoadingMore(false);
    }
  };

  // console.log('RAW first record:', groupedRecords[0]);
  // console.log('RAW keys:', Object.keys(groupedRecords[0] ?? {}));

  const getItemCountByPO = (record: MatchRecord) => {
    return new Set(record.items.map(i => record.poNumber)).size;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Invoice Matching</Text>
            <Text style={styles.headerSubtitle}>
              {projectId ? 'Compare PO,Invoice' : 'Select a project'}
            </Text>
          </View>
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowProjectDropdown(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {projectId ? projectFilter.find((p: projectFiltr) =>
                String(p.PROJECTMASTID) === projectId)?.PROJID : 'Select Project'}
            </Text>
            {projectId ? (
              <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />

              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
        </View>




        {/* Built-in Search & Filter Bar */}
        {projectId ? (
          <View style={styles.searchBarContainer}>
            <View style={styles.searchWrapper}>
              <View style={styles.searchIcon}>
                <SearchIcon width={20} height={20} color="#9CA3AF" />
              </View>
              <Input
                placeholder="Search PO, vendor , invoice..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.headerSearchInput}
              />
              {/* <TouchableOpacity
                onPress={() => setShowFilters(!showFilters)}
                style={styles.filterToggleButton}
              >
                <FilterIcon color={showFilters ? "#FFC107" : "#FFFFFF"} width={20} height={20} />
              </TouchableOpacity> */}
            </View>

            {/* {showFilters && (
              <Card style={styles.builtInFilterCard}>
                <View style={styles.filterRow}>
                  <TouchableOpacity
                    onPress={() => setShowSiteDropdown(true)}
                    style={styles.filterDropdownTrigger}
                  >
                    <Text numberOfLines={1} style={styles.filterDropdownText}>{site || "All Sites"}</Text>
                    <ChevronDownIcon width={16} height={16} color="#6B7280" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setShowVendorDropdown(true)}
                    style={styles.filterDropdownTrigger}
                  >
                    <Text numberOfLines={1} style={styles.filterDropdownText}>{vendor || "All Vendors"}</Text>
                    <ChevronDownIcon width={16} height={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.filterRow}>
                  <TouchableOpacity
                    onPress={() => setShowFromPicker(true)}
                    style={styles.filterDateBox}
                  >
                    <Text style={styles.filterDateText}>{fromDate}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setShowToPicker(true)}
                    style={styles.filterDateBox}
                  >
                    <Text style={styles.filterDateText}>{toDate}</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity style={styles.filterApplyButton} onPress={handleApplyFilters}>
                  <Text style={styles.filterApplyButtonText}>Apply Filters</Text>
                </TouchableOpacity>
              </Card>
            )} */}
          </View>
        ) : null}
      </View>


      {projectId ? (
        <>




          <View style={styles.headerview}>
            <View style={styles.summaryGrid}>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryValueBlue}>{displayCounts.pending}</Text>
                <Text style={styles.summaryLabel}>Pending</Text>
                {activeTab === 'pending' && <View style={styles.tabIndicatorBlue} />}
              </Card>

              <Card style={styles.summaryCard}>
                <Text style={styles.summaryValueGreen}>{displayCounts.matched}</Text>
                <Text style={styles.summaryLabel}>Matched</Text>
                {activeTab === 'matched' && <View style={styles.tabIndicatorGreen} />}
              </Card>

              <Card style={styles.summaryCard}>
                <Text style={styles.summaryValueYellow}>{displayCounts.mismatched}</Text>
                <Text style={styles.summaryLabel}>Mismatched</Text>
                {activeTab === 'mismatched' && <View style={styles.tabIndicatorYellow} />}
              </Card>
            </View>





            <View style={styles.tabsContainer}>
              <TouchableOpacity
                onPress={() => setActiveTab('pending')}
                style={styles.tabButton}
              >
                <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>
                  Pending
                </Text>
                {activeTab === 'pending' && <View style={styles.tabIndicator} />}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab('matched')}
                style={styles.tabButton}
              >
                <Text style={[styles.tabText, activeTab === 'matched' && styles.activeTabText]}>
                  Matched
                </Text>
                {activeTab === 'matched' && <View style={styles.tabIndicator} />}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setActiveTab('mismatched')}
                style={styles.tabButton}
              >
                <Text style={[styles.tabText, activeTab === 'mismatched' && styles.activeTabText]}>
                  Mismatched
                </Text>
                {activeTab === 'mismatched' && <View style={styles.tabIndicator} />}
              </TouchableOpacity>

            </View>
            {/* <View style={styles.searchContainer}>
              <View style={styles.searchIcon}>
                <SearchIcon width={20} height={20} color="#9CA3AF" />
              </View>
              <Input
                placeholder="Quick filter list..."
                value={searchQuery}
                onChangeText={setSearchQuery}
                style={styles.searchInput}
              />

            </View> */}
          </View>

          <FlatList
            data={filteredRecords}
            keyExtractor={(item, index) => item.id + '-' + index}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            contentContainerStyle={{ paddingBottom: insets.bottom }}
            showsVerticalScrollIndicator={true}
            style={{ marginRight: 6, marginTop: 6 }}
            onEndReached={loadMore}
            windowSize={7}
            removeClippedSubviews
            onEndReachedThreshold={0.8}
            ListFooterComponent={
              loadingMore ? (
                <Text style={{ textAlign: 'center', padding: 16, color: '#6B7280' }}>
                  Loading more…
                </Text>
              ) : null
            }
            ListEmptyComponent={
              isLoading ? (
                <View style={styles.emptyContainer}>
                  <ActivityIndicator size="large" color="#004080" />
                  <Text style={styles.emptyText}>Loading...</Text>
                </View>
              ) : (
                !loadingMore ? (
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>
                      {searchQuery ? `No matching records for "${searchQuery}"` : "No records found"}
                    </Text>
                    {/* {hasMore && (
                <TouchableOpacity
                  onPress={loadMore}
                  style={styles.manualLoadButton}
                >
                  <Text style={styles.manualLoadText}>Search deeper in database</Text>
                </TouchableOpacity>
              )} */}
                  </View>
                ) : null
              )
            }
            renderItem={({ item: record }) => (
              <Card style={styles.recordCard}>

                <View style={styles.recordHeader}>
                  <View style={styles.recordHeaderLeft}>
                    <FileTextIcon width={20} height={20} color="#003366" />
                    <View>
                      <Text style={styles.grnNumber}>{record.invoiceno}</Text>
                    </View>
                  </View>
                  { }
                </View>

                <View style={styles.detailsGrid}>



                  <View>
                    <Text style={styles.detailLabel}>PO Number</Text>
                    <Text style={styles.detailValueNormal}>{record.poNumber}</Text>
                  </View>


                  <View>
                    <Text style={styles.detailLabel}>Invoice Date</Text>
                    <Text style={styles.detailValueNormal}>{formatDate(record.invoicedate)}</Text>
                  </View>

                  <View>
                    <Text style={styles.detailLabel}>Supplier Name</Text>
                    <Text style={styles.detailValueNormal}>{record.supplier}</Text>
                  </View>
                </View>
                <TouchableOpacity
                  // onPress={() => onNavigateToDetail(record.id)}
                  style={styles.itemButton}
                  onPress={() => router.push({
                    pathname: '/(inventory)/(invoice-matching)/InvoiceMatchingDetail',
                    params: { matchId: record.pbillbasicid }
                  })}
                >
                  <Card style={styles.summaryCard}>

                    <Text style={styles.summaryLabel}> {record.itemCount} Items
                    </Text>

                  </Card>
                </TouchableOpacity>
              </Card>
            )}
          />

          <DropdownModal
            visible={showSiteDropdown}
            onClose={() => setShowSiteDropdown(false)}
            items={siteItems}
            selectedValue={site}
            onSelect={(item) => {
              if (item) {
                setSite(typeof item === 'string' ? item : item.value || item.id);
              } else {
                setSite('');
              }
              setShowSiteDropdown(false);
            }}
            title="Select Site"
          />

          <DropdownModal
            visible={showVendorDropdown}
            onClose={() => setShowVendorDropdown(false)}
            items={vendorItems}
            selectedValue={vendor}
            onSelect={(item) => {
              if (item) {
                setVendor(typeof item === 'string' ? item : item.value || item.id);
              } else {
                setVendor('');
              }
              setShowVendorDropdown(false);
            }}
            title="Select Vendor"
          />

          <DatePickerModal
            visible={showFromPicker}
            onClose={() => setShowFromPicker(false)}
            onSelect={(date) => {
              const [year, month, day] = date.split("-");
              setFromDate(`${day}/${month}/${year}`);
              setShowFromPicker(false);
            }}
            maximumDate={new Date()}
          />

          <DatePickerModal
            visible={showToPicker}
            onClose={() => setShowToPicker(false)}
            onSelect={(date) => {
              const [year, month, day] = date.split("-");
              setToDate(`${day}/${month}/${year}`);
              setShowToPicker(false);
            }}
            maximumDate={new Date()}
          />
        </>
      ) : (
        <View style={styles.noProjectSelected}>
          <PackageIcon width={64} height={64} color="#004080" />
          <Text style={styles.noProjectText}>Please select a project to view invoice matching records</Text>
          <TouchableOpacity
            style={styles.selectProjectBtn}
            onPress={() => setShowProjectDropdown(true)}
          >
            <Text style={styles.selectProjectBtnText}>Select Project</Text>
          </TouchableOpacity>
        </View>
      )}

      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={projectFilter.map((project: projectFiltr) => ({
          id: String(project.PROJECTMASTID),
          label: project.PROJID,
          value: String(project.PROJECTMASTID),
          pending_count: project.pending_count,
        }))}
        selectedValue={projectId || ''}
        onSelect={handleProjectSelect}
        title="Select Project"
        allowUnselect={false}
        renderItem={(item: any, isSelected) => (
          <View style={styles.projectDropdownItem}>
            <Text style={[styles.projectDropdownLabel, isSelected && styles.projectDropdownLabelSelected]}>
              {item.label}
            </Text>
            {item.pending_count !== undefined && item.pending_count !== null && (
              <View style={styles.projectPendingBadge}>
                <Text style={styles.projectPendingCountText}>{item.pending_count}</Text>
              </View>
            )}
          </View>
        )}
      />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </View>


  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  tabIndicatorYellow: {
    height: 3,
    backgroundColor: '#D97706',
    width: '100%',
    position: 'absolute',
    bottom: -8,
  },
  tabIndicatorGreen: {
    height: 3,
    backgroundColor: '#059669',
    width: '100%',
    position: 'absolute',
    bottom: -8,
  },
  tabIndicatorBlue: {
    height: 3,
    backgroundColor: '#2563EB',
    width: '100%',
    position: 'absolute',
    bottom: -8,
  },
  header: {
    backgroundColor: '#004080',
    padding: 8,
  },
  headerContent: {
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
  },
  filterContainer: { marginTop: 12 },
  filterButton: {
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
  filterButtonText: { fontSize: 14, color: '#FFFFFF', flex: 1 },
  clearButton: { padding: 2, marginLeft: 8 },
  searchBarContainer: {
    marginTop: 8,
    gap: 8,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerSearchInput: {
    flex: 1,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingLeft: 40,
    fontSize: 14,
  },
  filterToggleButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
  },
  builtInFilterCard: {
    padding: 12,
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterDropdownTrigger: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterDropdownText: {
    fontSize: 13,
    color: '#1F2937',
    flex: 1,
  },
  filterDateBox: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDateText: {
    fontSize: 13,
    color: '#374151',
  },
  filterApplyButton: {
    height: 40,
    backgroundColor: '#004080',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  filterApplyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  searchContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  searchIcon: {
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
    color: '#1F2937',
    borderRadius: 8,
  },
  scrollView: {
    flex: 1,
    padding: 8,
    gap: 8,
    height: 50,
  },
  // contentContainer: {
  //   padding: 8,
  //   gap: 16,
  //   // paddingBottom: 80,
  // },
  summaryGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },

  headerview: {
    marginTop: 5,
    marginLeft: 8,
    marginRight: 8,
  },

  summaryCard: {
    flex: 1,
    padding: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  summaryValueYellow: {
    fontSize: 28,
    fontWeight: '700',
    color: '#D97706',
    marginBottom: 4,
  },
  summaryValueGreen: {
    fontSize: 28,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 4,
  },
  summaryValueBlue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 2,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginTop: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    position: 'relative',
  },
  itemButton: {
    flex: 1,
    paddingVertical: 5,
    position: 'relative',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9CA3AF',
    textAlign: 'center',
  },
  activeTabText: {
    color: '#003366',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#FFC107',
  },
  recordsContainer: {
    gap: 8,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 16,
  },
  noProjectSelected: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 100 },
  noProjectText: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginTop: 20, marginBottom: 24, paddingHorizontal: 40 },
  selectProjectBtn: { backgroundColor: '#004080', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  selectProjectBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  manualLoadButton: {
    backgroundColor: '#003366',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1,
  },
  manualLoadText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  recordCard: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
    marginLeft: 8,
    marginRight: 8,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  recordHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  grnNumber: {
    fontWeight: '600',
    color: '#1F2937',
  },
  supplier: {
    fontSize: 12,
    color: '#6B7280',
  },
  mismatchBadge: {
    backgroundColor: '#DC2626',
  },
  varianceBadge: {
    backgroundColor: '#DC2626',
  },
  matchedBadge: {
    backgroundColor: '#059669',
  },
  approvedBadge: {
    backgroundColor: '#2563EB',
  },
  pendingBadge: {
    backgroundColor: '#D97706',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  detailsGrid: {
    flexDirection: 'row',

    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  detailValue: {
    fontWeight: '600',
    color: '#003366',
  },
  detailValueNormal: {
    fontWeight: '500',
    color: '#1F2937',
  },
  comparisonTable: {
    marginBottom: 8,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  tableHeaderCell: {
    flex: 1,
  },
  tableHeaderText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#003366',
    textAlign: 'center',
  },
  itemName: {
    backgroundColor: '#F9FAFB',
    padding: 8,
  },
  itemNameText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1F2937',
  },
  tableRow: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableRowAlt: {
    backgroundColor: '#F9FAFB',
  },
  tableLabel: {
    flex: 1,
    fontSize: 12,
    color: '#6B7280',
  },
  tableCell: {
    flex: 1,
    fontSize: 12,
    textAlign: 'center',
  },
  tableCellError: {
    color: '#DC2626',
    fontWeight: '600',
  },
  tableTotal: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    padding: 8,
  },
  tableTotalLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  tableTotalCell: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  varianceAlert: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  varianceContent: {
    flexDirection: 'row',
    gap: 8,
  },
  varianceTextContainer: {
    flex: 1,
  },
  varianceAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7F1D1D',
  },
  varianceDetails: {
    fontSize: 12,
    color: '#991B1B',
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    height: 36,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionButtonText: {
    color: '#374151',
    fontSize: 14,
  },









  card: {
    backgroundColor: '#fff',

    padding: 16,
    margin: 16,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },

  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    width: '80%',
    elevation: 4,
    padding: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  dropdown: {
    flex: 1,

    overflow: 'hidden',
  },
  dateBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  dateText: {
    color: '#6B7280',
  },
  button: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    fontWeight: '600',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  dropdownTrigger: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  dropdownText: {
    fontSize: 14,
    color: "#1F2937",
    flex: 1,
  },
  dropdownPlaceholder: {
    color: "#9CA3AF",
  },
  projectDropdownItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    width: '100%',
  },
  projectDropdownLabel: {
    fontSize: 15,
    color: '#1F2937',
    fontWeight: '500',
    flex: 1,
  },
  projectDropdownLabelSelected: {
    color: '#004080',
    fontWeight: '700',
  },
  projectPendingBadge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#7DD3FC',
  },
  projectPendingCountText: {
    color: '#0369A1',
    fontSize: 12,
    fontWeight: '700',
  },
});