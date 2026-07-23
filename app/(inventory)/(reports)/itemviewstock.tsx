/* eslint-disable react-hooks/exhaustive-deps */
import {
    ArrowLeftIcon,
    CalendarIcon,
    FilterIcon,
    PackageIcon,
    SearchIcon,
    XIcon,
  } from '@/components/svg';
  import { Card } from '@/components/ui/card';
  import { useUserContext } from '@/context/UserContext';
  import { selectByKey } from '@/services/sqlitedb/db';
  import { pickSqliteRowValue } from '@/utils/sqliteRow';
  import { Ionicons } from "@expo/vector-icons";
  import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
  import { ActivityIndicator, Animated, BackHandler, FlatList, Modal, PanResponder, Pressable, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
  import { Dropdown } from "react-native-element-dropdown";
  import { DatePickerModal } from "../../../components/ui/date-picker-modal";
  import { formatIndianAmount, refundAmount } from "../../../utils/currency";
  import { ToastContainer, useToast } from "../../../components/ui/toast";
  import { useRouter } from 'expo-router';
  
  type ReportTab = 'grn-summary' | 'pending-pos';// | 'rejected';
  
  interface RejectedItem {
    grnNumber: string;
    date: string;
    material: string;
    vendor: string;
    reason: string;
    value: string;
  }
  
  interface Sites {
    projectmastid: string;
    PROJID: string;
    projectdesc: string;
  }
  
  interface ItemList {
    ACCQTY: string;
    QTY: string;
    RATE: string;
    amount: string;
    item: string;
  }
  
  type DropdownOption = { label: string; value: string };

  const mapItemGroupRows = (rows: Record<string, unknown>[]): DropdownOption[] =>
    rows
      .map((row) => {
        const subgroup = pickSqliteRowValue(row, 'SUBGROUP', 'subgroup', 'ALL');
        return { label: subgroup, value: subgroup };
      })
      .filter((row) => row.label);

  const mapStockItemRows = (rows: Record<string, unknown>[]): DropdownOption[] =>
    rows
      .map((row) => {
        const itemId = pickSqliteRowValue(row, 'ITEMID', 'itemid');
        const itemMasterId = pickSqliteRowValue(row, 'ITEMMASTERID', 'itemmasterid');
        const value = itemId === 'ALL' ? 'ALL' : itemMasterId;
        return { label: itemId, value };
      })
      .filter((row) => row.label);
  
  interface ItemStockRow {
    itemid: string;
    stock: number;
    expstock: number;
    total: number;
  }

  const mapItemStockListRows = (rows: Record<string, unknown>[]): ItemStockRow[] =>
    rows.map((row) => ({
      itemid: pickSqliteRowValue(row, 'ITEMID', 'itemid') ?? '',
      stock: Number(pickSqliteRowValue(row, 'STOCK', 'stock') ?? 0),
      expstock: Number(pickSqliteRowValue(row, 'EXPSTOCK', 'expstock') ?? 0),
      total: Number(pickSqliteRowValue(row, 'TOTAL', 'total') ?? 0),
    }));
  
  interface GrnFilteredList {
    grnbasicid: string;
    projid: string;
    grnno: string;
    grndate: string;
    supplier: string;
    item: string;
    qty: string;
    accqty: string;
    rate: string;
    amount: string;
    GROSS: string;
    pono: string;
    APPROVALSTATUS: string;
  }
  
  interface PendingPoList {
    pobasicid: string;
    projid: string;
    pono: string;
    podate: string;
    supplier: string;
    item: string;   // item count
    amount: string; // total PO value
  }
  
  interface PendingPoItem {
    item: string;
    qty: string;
    rate: string;
    amount: string;
    grnqty: string;
    pendingqty: string;
    net: string;
  }
  
  export default function InventoryReports() {
    const router = useRouter();
    const { user } = useUserContext();
  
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
  
    const getCurrentDate = () => {
      const today = new Date();
      const day = String(today.getDate()).padStart(2, "0");
      const month = String(today.getMonth() + 1).padStart(2, "0");
      const year = today.getFullYear();
      return `${day}-${month}-${year}`;
    };
  
    const formatDatePickerDisplay = (dateStr: string) => {
      if (!dateStr) return "";
      const parts = dateStr.split("-");
      if (parts.length !== 3) return dateStr;
      const [dd, mm, yyyy] = parts;
      return `${dd}/${mm}/${yyyy}`;
    };
    const getTodayDate = () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // normalize
      return today;
    };
  
    const [activeTab, setActiveTab] = useState<ReportTab>('grn-summary');
    const [selectedSite, setSelectedSite] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedItem, setSelectedItem] = useState('');
    const [appliedSelectedItemLabel, setAppliedSelectedItemLabel] = useState('');
    const [endDate, setEndDate] = useState(getCurrentDate());
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [isShowFilteredGrnList, setIsShowFilteredGrnList] = useState(false);
    const [isShowCardList, setIsShowCardList] = useState(false);
    const [itemStockList, setItemStockList] = useState<ItemStockRow[]>([]);
    const [itemSearchQuery, setItemSearchQuery] = useState('');
    const [isGrnresultList, setGrnresultList] = useState<GrnFilteredList[]>([]);
    const [isFiltering, setIsFiltering] = useState(false);
    const [isShowRejectedList, setIsShowRejectedList] = useState(false);
    const [itemList, setItemList] = useState<ItemList[]>([]);
    const [showItemListModal, setShowItemListModal] = useState(false);
    const [pendingPoList, setPendingPoList] = useState<PendingPoList[]>([]);
    const [pendingItemList, setPendingItemList] = useState<PendingPoItem[]>([]);
    const [showPendingItemListModal, setShowPendingItemListModal] = useState(false);
    const [visibleCount, setVisibleCount] = useState(5);
    const PAGE_SIZE = 20;
  
    const [categoryOptions, setCategoryOptions] = useState<DropdownOption[]>([]);
    const [stockItemOptions, setStockItemOptions] = useState<DropdownOption[]>([]);

    const [siteAutoScroll, setSiteAutoScroll] = useState(false);
    const [categoryAutoScroll, setCategoryAutoScroll] = useState(false);
    const [itemAutoScroll, setItemAutoScroll] = useState(false);
    const siteScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const categoryScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const itemScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
    const grnListRef = useRef<FlatList>(null);
    const pendingListRef = useRef<FlatList>(null);
    const scrollOffsetRef = useRef(0);
    const [scrollOffset, setScrollOffset] = useState(0);
    const [contentHeight, setContentHeight] = useState(0);
    const [layoutHeight, setLayoutHeight] = useState(0);
    const scrollBarLayoutRef = useRef({ y: 0, height: 0 });
    const scrollBarTrackRef = useRef<View>(null);
    const scrollBarRafRef = useRef<number | null>(null);
    const { toasts, showToast, removeToast } = useToast();
  
    const scrollBarPanResponder = useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: () => true,
          onPanResponderGrant: () => {},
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
            const listRef = activeTab === 'grn-summary' ? grnListRef.current : activeTab === 'pending-pos' ? pendingListRef.current : null;
            listRef?.scrollToOffset({ offset, animated: false });
            if (scrollBarRafRef.current == null) {
              scrollBarRafRef.current = requestAnimationFrame(() => {
                setScrollOffset(scrollOffsetRef.current);
                scrollBarRafRef.current = null;
              });
            }
          },
        }),
      [contentHeight, layoutHeight, activeTab]
    );
  
    useEffect(() => () => {
      if (siteScrollTimeoutRef.current) clearTimeout(siteScrollTimeoutRef.current);
      if (categoryScrollTimeoutRef.current) clearTimeout(categoryScrollTimeoutRef.current);
      if (itemScrollTimeoutRef.current) clearTimeout(itemScrollTimeoutRef.current);
    }, []);

    useEffect(() => {
      try {
        const rows = selectByKey(
          'select_inventory_itemviewsreport_itemgroup',
          []
        ) as Record<string, unknown>[];
        setCategoryOptions(mapItemGroupRows(rows));
      } catch (error) {
        console.error('Error loading item subgroups:', error);
        setCategoryOptions([]);
      }
    }, []);

    useEffect(() => {
      setSelectedItem('');
      setAppliedSelectedItemLabel('');
      if (!selectedCategory) {
        setStockItemOptions([]);
        return;
      }
      try {
        const rows = selectByKey('select_inventory_itemviewsreport_items', [
          selectedCategory,
          selectedCategory,
          'ALL',
          'ALL',
        ]) as Record<string, unknown>[];
        setStockItemOptions(mapStockItemRows(rows));
      } catch (error) {
        console.error('Error loading items for subgroup:', error);
        setStockItemOptions([]);
      }
    }, [selectedCategory]);

    const filteredItemStockList = useMemo(() => {
      const query = itemSearchQuery.trim().toLowerCase();
      if (!query) return itemStockList;
      return itemStockList.filter((row) =>
        row.itemid.toLowerCase().includes(query)
      );
    }, [itemSearchQuery, itemStockList]);

    const renderSkeletonItem = useCallback(({ index }: { index: number }) => {
      return <ItemStockSkeletonCard key={index} />;
    }, []);

    const renderSkeletonList = useCallback(() => {
      return (
        <FlatList
          style={styles.itemStockFlatList}
          data={Array(5).fill(null)}
          keyExtractor={(_, index) => `skeleton-${index}`}
          renderItem={({ index }) => renderSkeletonItem({ index })}
          contentContainerStyle={styles.itemStockList}
          showsVerticalScrollIndicator={false}
        />
      );
    }, [renderSkeletonItem]);
  
    const parseDDMMYYYY = (dateStr: string) => {
      const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
      const [dd, mm, yyyy] = parts;
      return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
    };
  
    const handleDateSelect = (date: string) => {
      const [year, month, day] = date.split("-");
      const formattedDate = `${day}-${month}-${year}`;
      const selected = parseDDMMYYYY(formattedDate);
      const today = getTodayDate();

      if (selected > today) {
        setErrors((prev) => ({
          ...prev,
          endDate: "As on date cannot be after today",
        }));
        return;
      }

      setErrors((prev) => ({ ...prev, endDate: "" }));
      setEndDate(formattedDate);
      setShowDatePicker(false);
    };
  
    const toYYYYMMDD = (dateStr: string) => {
      if (!dateStr) return "";
      // Support both DD/MM/YYYY (initial) and DD-MM-YYYY (after picker)
      const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
      const [dd, mm, yyyy] = parts;
      if (!dd || !mm || !yyyy) return "";
      return `${yyyy}-${mm}-${dd}`;
    };
  
    const openDatePicker = () => {
      setShowDatePicker(true);
    };
  
    const getCurrentDateValue = (): string | undefined => {
      if (!endDate) return undefined;
      const dateStr = endDate;
  
      // Support both DD/MM/YYYY (initial) and DD-MM-YYYY (after picker) → YYYY-MM-DD
      const parts = dateStr.includes("/") ? dateStr.split("/") : dateStr.split("-");
      const [dd, mm, yyyy] = parts;
      if (!dd || !mm || !yyyy) return undefined;
      return `${yyyy}-${mm}-${dd}`;
    };
  
  
    useEffect(() => {
      setVisibleCount(20);
    }, [activeTab]);
  
    useEffect(() => {
      setVisibleCount(20);
    }, [isGrnresultList, pendingPoList]);
  
    const sites: Sites[] = user?.mailid
      ? selectByKey('select_inventory_itemviewsreport_allsite', [user.mailid])
      : [];

    const orderedSites = useMemo(() => {
      if (!selectedSite) return sites ?? [];
      const selected = (sites ?? []).find((site) => site.PROJID === selectedSite);
      if (!selected) return sites ?? [];
      return [selected, ...(sites ?? []).filter((site) => site.PROJID !== selectedSite)];
    }, [sites, selectedSite]);

    const orderedItemGroups = useMemo(() => {
      if (!selectedCategory) return categoryOptions;
      const selected = categoryOptions.find((group) => group.value === selectedCategory);
      if (!selected) return categoryOptions;
      return [
        selected,
        ...categoryOptions.filter((group) => group.value !== selectedCategory),
      ];
    }, [categoryOptions, selectedCategory]);

    const orderedStockItems = useMemo(() => {
      if (!selectedItem) return stockItemOptions;
      const selected = stockItemOptions.find((item) => item.value === selectedItem);
      if (!selected) return stockItemOptions;
      return [
        selected,
        ...stockItemOptions.filter((item) => item.value !== selectedItem),
      ];
    }, [stockItemOptions, selectedItem]);
  
  
  
    // Mock Rejected Items Data
    // const rejectedData: RejectedItem[] = [
    //   { grnNumber: 'GRN-1022', date: '28 Sep 2025', material: 'TMT Steel Bars - 12mm', vendor: 'Steel India Ltd', reason: 'Quality Issue - Rust found', value: '₹7,85,000' },
    //   { grnNumber: 'GRN-1019', date: '25 Sep 2025', material: 'Aggregate - 20mm', vendor: 'Stone Quarry Suppliers', reason: 'Short Quantity - 15% less', value: '₹3,20,000' },
    //   { grnNumber: 'GRN-1015', date: '22 Sep 2025', material: 'Ready Mix Concrete M25', vendor: 'Concrete Mix Co', reason: 'Failed Slump Test', value: '₹4,50,000' }
    // ];
  
    const getStatusBadge = (status: string) => {
      const styles = {
        'COMPLETED': { bg: '#003366', text: '#FFFFFF' },
        'PENDING': { bg: '#3B82F6', text: '#FFFFFF' },
        'APPROVED': { bg: '#EAB308', text: '#FFFFFF' }
      };
      const style = styles[status as keyof typeof styles];
      return (
        <View style={[statusStyles.badge, { backgroundColor: style.bg }]}>
          <Text style={[statusStyles.badgeText, { color: style.text }]}>
            {status === 'COMPLETED' ? 'Completed' : status === 'PENDING' ? 'Pending Stock' : 'Approved'}
          </Text>
        </View>
      );
    };
  
  
    const onCallFilterFunction = async () => {
  
      if (selectedSite === "") {
        showToast("Please select a site", "error");
        return;
      }
      if (selectedCategory === "") {
        showToast("Please select a category", "error");
        return;
      }
      if (selectedItem === "") {
        showToast("Please select an item", "error");
        return;
      }
      if (endDate === "") {
        showToast("Please select as on date", "error");
        setErrors((prev) => ({ ...prev, endDate: "As on date is required" }));
        return;
      }
      const selectedItemLabel =
        stockItemOptions.find((item) => item.value === selectedItem)?.label ?? 'ALL';
      setAppliedSelectedItemLabel(selectedItemLabel);
      setItemSearchQuery('');
      setIsFiltering(true);
      setItemStockList([]);
      setTimeout(() => {
        const asOnDate = toYYYYMMDD(endDate);

        // SQLite reuses bind slots for repeated :USERCREID / :ROLENAME (16 slots, not 19).
        // Order: :USERCREID, 7× first-branch ?, :ROLENAME, 7× PO-branch ?
        const params = [
          user?.mailid,
          selectedSite,
          selectedSite,
          selectedCategory,
          selectedCategory,
          selectedItemLabel,
          selectedItemLabel,
          asOnDate,
          user?.rolename,
          selectedSite,
          selectedSite,
          selectedCategory,
          selectedCategory,
          selectedItemLabel,
          selectedItemLabel,
          asOnDate,
        ];

        try {
          const rows = selectByKey(
            'select_inventory_itemviewsreport_list_query',
            params
          ) as Record<string, unknown>[];
          setItemStockList(mapItemStockListRows(rows));
          setIsShowCardList(true);
        } catch (error) {
          console.error('Error loading item stock list:', error);
          setItemStockList([]);
          setIsShowCardList(true);
          showToast('Failed to load stock data', 'error');
        }

        setIsFiltering(false);
      }, 50);
    };
  
  
  
    // const GrnFilteredListFnc = (data: any) => {
    //   setIsShowCardList(true);
    //   const Grnresult: GrnFilteredList[] = selectByKey("select_inventory_filter_projects", data) as GrnFilteredList[];
    //   setGrnresultList(Grnresult);
    //   setIsShowFilteredGrnList(Grnresult.length > 0);
    //   console.log('GRN Result :', Grnresult);
    // }
  
    // const GrnFilteredListCountFuc = (data: any) => {
    //   const GrnresultCount: FilteredListCount[] = selectByKey("select_filter_count", data) as FilteredListCount[];
    //   setFilteredListCount(GrnresultCount ?? []);
    //   // console.log('GRN Details :', GrnresultCount);
    // }
  
    // const pendingPoFilteredListFnc = (data: any) => {
    //   const pendingPos: PendingPoList[] = selectByKey("select_pending_Pos", data) as PendingPoList[];
    //   setPendingPoList(pendingPos);
    //   }
  
    const formatDateDDMMYYYY = (dateStr: string) => {
      if (!dateStr) return "-";
      // "2023-11-07 00:00:00.0" → "2023-11-07"
      const onlyDate = dateStr.split(" ")[0];
      const [year, month, day] = onlyDate.split("-").map(Number);
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return `${String(day).padStart(2, "0")} ${monthNames[month - 1]} ${year}`;
    };
  
    // const handleMaterialInfo = (grnbasicid: string) => {
    //   console.log('GRN Basic ID :', grnbasicid);
    //   const data = [user?.mailid, grnbasicid, user?.rolename, user?.rolename, user?.mailid];
    //   const items: ItemList[] = selectByKey("select_inventory_project_items", data) as ItemList[];
    //   setItemList(items ?? []);
    //   setShowItemListModal(true);
    //   console.log('Item Details :', items);
    // };
  
    // const handlePendingPoMaterialInfo = (pobasicid: string) => {
    //   console.log('PO Basic ID :', pobasicid);
    //   const data = [
    //     pobasicid,
    //     user?.rolename,
    //     user?.rolename,
    //     user?.mailid,
    //     user?.rolename,
    //     user?.rolename,
    //     user?.mailid,
    //     user?.rolename,
    //     user?.rolename,
    //     user?.mailid,
    //     user?.rolename,
    //     user?.rolename,
    //     user?.mailid,
    //   ];
    //   const items: PendingPoItem[] = selectByKey("select_pending_Pos_items_list", data) as PendingPoItem[];
    //   setPendingItemList(items ?? []);
    //   setShowPendingItemListModal(true);
    //   console.log('Pending PO Item Details :', items);
    // };
  
    return (
      <><View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Reports & Analytics</Text>
              <Text style={styles.headerSubtitle}>Inventory Insights</Text>
            </View>
          </View>
        </View>
  
        <View style={styles.content}>
          {/* Filters Section */}
          <Card style={styles.filtersCard}>
            <View style={styles.filtersContent}>
              {/* Row 1: Site */}
              <View style={styles.dateRow}>
                <View style={styles.dateInput}>
                  <Dropdown
                    style={styles.dropdown}
                    containerStyle={styles.dropdownContainer}
                    selectedTextStyle={styles.selectedText}
                    data={orderedSites}
                    autoScroll={siteAutoScroll}
                    labelField="PROJID"
                    valueField="PROJID"
                    value={selectedSite}
                    placeholder="Select Site"
                    searchField="PROJID"
                    search
                    searchPlaceholder="Search site..."
                    onChange={(item) => setSelectedSite(item.PROJID)}
                    onFocus={() => {
                      setSiteAutoScroll(true);
                      setTimeout(() => {
                        setSiteAutoScroll(false);
                      }, 300);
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

              {/* Row 2: Category & Item */}
              <View style={styles.dateRow}>
                <View style={styles.dateInput}>
                  <Dropdown
                    style={styles.dropdown}
                    containerStyle={styles.dropdownContainer}
                    selectedTextStyle={styles.selectedText}
                    selectedTextProps={{ numberOfLines: 1, ellipsizeMode: "tail" }}
                    data={orderedItemGroups}
                    autoScroll={categoryAutoScroll}
                    labelField="label"
                    valueField="value"
                    value={selectedCategory}
                    placeholder="Select Subgroup"
                    searchField="label"
                    search
                    searchPlaceholder="Search subgroup..."
                    onChange={(item) => setSelectedCategory(item.value)}
                    onFocus={() => {
                      setCategoryAutoScroll(true);
                      setTimeout(() => {
                        setCategoryAutoScroll(false);
                      }, 300);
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
                        <Text style={styles.itemLabel}>{item.label}</Text>
                        {item.value === selectedCategory ? (
                          <Ionicons name="checkmark" size={18} color="#000" />
                        ) : null}
                      </View>
                    )} />
                </View>
                <View style={styles.dateInput}>
                  <Dropdown
                    style={[
                      styles.dropdown,
                      !selectedCategory && styles.dropdownDisabled,
                    ]}
                    containerStyle={styles.dropdownContainer}
                    selectedTextStyle={styles.selectedText}
                    selectedTextProps={{ numberOfLines: 1, ellipsizeMode: "tail" }}
                    data={orderedStockItems}
                    disable={!selectedCategory}
                    autoScroll={itemAutoScroll}
                    labelField="label"
                    valueField="value"
                    value={selectedItem}
                    placeholder={appliedSelectedItemLabel || "Select Item"}
                    searchField="label"
                    search
                    searchPlaceholder="Search item..."
                    onChange={(item) => {
                      setSelectedItem(item.value);
                      setAppliedSelectedItemLabel('');
                    }}
                    onFocus={() => {
                      setItemAutoScroll(true);
                      setTimeout(() => {
                        setItemAutoScroll(false);
                      }, 300);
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
                        <Text style={styles.itemLabel}>{item.label}</Text>
                        {item.value === selectedItem ? (
                          <Ionicons name="checkmark" size={18} color="#000" />
                        ) : null}
                      </View>
                    )} />
                </View>
              </View>

              {/* Row 3: As On Date & Apply Filter */}
              <View style={styles.dateRow}>
                <View style={styles.dateInput}>
                  <TouchableOpacity
                    onPress={openDatePicker}
                    style={[styles.input, styles.dateInputRow, errors.endDate && styles.inputError]}
                  >
                    <Text style={[styles.dateText, !endDate && styles.datePlaceholder]}>
                      {formatDatePickerDisplay(endDate) || "As On Date"}
                    </Text>
                    <CalendarIcon width={18} height={18} color="#6B7280" />
                  </TouchableOpacity>
                  {errors.endDate && (
                    <Text style={styles.errorText}>{errors.endDate}</Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.applyButton, styles.applyButtonInline, { opacity: isFiltering ? 0.6 : 1 }]}
                  onPress={onCallFilterFunction}
                  disabled={isFiltering}
                >
                  <View style={styles.applyButtonContent}>
                    {isFiltering && <ActivityIndicator size="small" color="#374151" />}
                    <Text style={styles.applyButtonText}>
                      {isFiltering ? "Applying..." : "Apply Filter"}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </Card>

           {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchIconContainer}>
            <SearchIcon color="#9CA3AF" width={20} height={20} />
          </View>
          <TextInput
            placeholder="Search Item..."
            placeholderTextColor="#9CA3AF"
            value={itemSearchQuery}
            onChangeText={setItemSearchQuery}
            style={styles.searchInput}
            textAlignVertical="center"
          />
          {itemSearchQuery.trim() ? (
            <TouchableOpacity
              onPress={() => setItemSearchQuery('')}
              style={styles.searchClearButton}
              activeOpacity={0.7}
            >
              <XIcon width={16} height={16} color="#9CA3AF" />
            </TouchableOpacity>
          ) : null}
        </View>

          <>
            {/* Tabs */}
            <View style={styles.tabs}>
              {/* <TouchableOpacity
                onPress={() => setActiveTab('grn-summary')}
                style={[styles.tab, activeTab === 'grn-summary' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'grn-summary' && styles.tabTextActive]}>
                  GRN item 
                </Text>
                {activeTab === 'grn-summary' && <View style={styles.tabIndicator} />}
              </TouchableOpacity> */}
              {/* <TouchableOpacity
                onPress={() => setActiveTab('pending-pos')}
                style={[styles.tab, activeTab === 'pending-pos' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'pending-pos' && styles.tabTextActive]}>
                  Pending POs
                </Text>
                {activeTab === 'pending-pos' && <View style={styles.tabIndicator} />}
              </TouchableOpacity> */}
              {/* <TouchableOpacity
                onPress={() => setActiveTab('rejected')}
                style={[styles.tab, activeTab === 'rejected' && styles.activeTab]}
              >
                <Text style={[styles.tabText, activeTab === 'rejected' && styles.tabTextActive]}>
                  Rejected
                </Text>
                {activeTab === 'rejected' && <View style={styles.tabIndicator} />}
              </TouchableOpacity> */}
            </View>
  
            {/* GRN Summary Tab */}
            {activeTab === 'grn-summary' && (
              <View style={styles.tabContent}>
                {isFiltering ? (
                  renderSkeletonList()
                ) : !isShowCardList ? (
                  <View style={[styles.list, styles.emptyState]}>
                    <Text style={styles.emptyText}>Select filters and tap Apply Filter to view stock.</Text>
                  </View>
                ) : itemStockList.length === 0 ? (
                  <View style={[styles.list, styles.emptyState]}>
                    <Text style={styles.emptyText}>No stock records found for the selected filters.</Text>
                  </View>
                ) : filteredItemStockList.length === 0 ? (
                  <View style={[styles.list, styles.emptyState]}>
                    <Text style={styles.emptyText}>No items match your search.</Text>
                  </View>
                ) : (
                  <FlatList
                    style={styles.itemStockFlatList}
                    data={filteredItemStockList}
                    keyExtractor={(item, index) => `${item.itemid}-${index}`}
                    contentContainerStyle={styles.itemStockList}
                    showsVerticalScrollIndicator
                    renderItem={({ item }) => (
                      <Card style={styles.itemStockMainCard}>
                        <View style={styles.itemStockSection}>
                          <Text style={styles.itemIdHeading}>Item Name: {item.itemid}</Text>
                          <View style={styles.summaryGrid}>
                            <Card style={[styles.summaryCard, styles.summaryCardCurrent]}>
                              <Text style={[styles.summaryLabel, styles.summaryLabelCurrent]}>
                                Current Stock
                              </Text>
                              <Text style={[styles.summaryNumber, styles.summaryNumberCurrent]}>
                                {item.stock.toFixed(3)}
                              </Text>
                            </Card>
                            <Card style={[styles.summaryCard, styles.summaryCardExpected]}>
                              <Text style={[styles.summaryLabel, styles.summaryLabelExpected]}>
                                Expected Stock
                              </Text>
                              <Text style={[styles.summaryNumber, styles.summaryNumberExpected]}>
                                {item.expstock.toFixed(3)}
                              </Text>
                            </Card>
                            <Card style={[styles.summaryCard, styles.summaryCardTotal]}>
                              <Text style={[styles.summaryLabel, styles.summaryLabelTotal]}>
                                Total Stock
                              </Text>
                              <Text style={[styles.summaryNumber, styles.summaryNumberTotal]}>
                                {item.total.toFixed(3)}
                              </Text>
                            </Card>
                          </View>
                        </View>
                      </Card>
                    )}
                  />
                )}
  
                {/* {isShowFilteredGrnList ? (
                  <>
                    <View
                      style={styles.listWithScrollBar}
                      onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
                    >
                      <FlatList
                        ref={grnListRef}
                        data={isGrnresultList.slice(0, visibleCount)}
                        keyExtractor={(item, index) => `${item.grnno}-${index}`}
                        contentContainerStyle={styles.list}
                        initialNumToRender={20}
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
                        onContentSizeChange={(_w, h) => setContentHeight(h)}
                        showsVerticalScrollIndicator={false}
                        onEndReached={() => {
                          if (visibleCount < isGrnresultList.length) {
                            setVisibleCount((prev) => prev + PAGE_SIZE);
                          }
                        }}
                        onEndReachedThreshold={0.3}
                        renderItem={({ item }) => (
                          <Card style={styles.listCard}>
                            <View style={styles.listHeader}>
                              <View>
                                <Text style={styles.listTitle}>{item.grnno}</Text>
                                <Text style={styles.listDate}>{formatDateDDMMYYYY(item.grndate)}</Text>
                              </View>
                              {getStatusBadge(item.APPROVALSTATUS)}
                            </View>
                            <Text style={styles.listVendor}>{item.supplier}</Text>
                            <TouchableOpacity style={styles.materialInfo} onPress={() => handleMaterialInfo(item.GRNBASICID)}>
                              <View style={styles.materialInfoContent}>
                                <View style={styles.materialNameRow}>
                                  <PackageIcon color="#2563EB" width={20} height={20} />
                                  <Text style={styles.materialName} numberOfLines={1}>Item Count : {item.item}</Text>
                                </View>
                              </View>
                            </TouchableOpacity>
                            <Text style={styles.listValue}>Total Value :
                              ₹{item.GROSS ? refundAmount(item.GROSS) : 0}
                            </Text>
                          </Card>
                        )}
                      />
                      {contentHeight > layoutHeight && layoutHeight > 0 && (
                        <View
                          ref={scrollBarTrackRef}
                          style={styles.scrollBarTrack}
                          onLayout={() => {
                            scrollBarTrackRef.current?.measureInWindow((_x, y, _w, h) => {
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
                  </>
  
                ) : (
                  <View style={[styles.list, styles.emptyState]}>
                    <Text style={styles.emptyText}>No GRN records found for the selected filters.</Text>
                  </View>
                )} */}
  
              </View>
            )}
  
            {/* Pending POs Tab */}
            {/* {activeTab === 'pending-pos' && (
              <View style={styles.tabContent}>
                <Card style={styles.alertCard}>
                  <View style={styles.alertContent}>
                    <View style={styles.alertDot} />
                    <Text style={styles.alertText}>
                      {pendingPoList.length} Purchase Orders pending delivery
                    </Text>
                  </View>
                </Card>
                <View
                  style={styles.listWithScrollBar}
                  onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}
                >
                  <FlatList
                    ref={pendingListRef}
                    data={pendingPoList.slice(0, visibleCount)}
                    keyExtractor={(item, index) => `${item.pono}-${index}`}
                    contentContainerStyle={styles.list}
                    initialNumToRender={5}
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
                    onContentSizeChange={(_w, h) => setContentHeight(h)}
                    showsVerticalScrollIndicator={false}
                    onEndReached={() => {
                      if (visibleCount < pendingPoList.length) {
                        setVisibleCount((prev) => prev + PAGE_SIZE);
                      }
                    }}
                    onEndReachedThreshold={0.3}
                    renderItem={({ item }) => (
                      <Card style={styles.pendingCard}>
                        <View style={styles.listHeader}>
                          <View>
                            <Text style={styles.listTitle}>{item.pono}</Text>
                            <Text style={styles.listDate}>{formatDateDDMMYYYY(item.podate)}</Text>
                          </View>
                          <View style={styles.overdueBadge}>
                            <Text style={styles.overdueBadgeText}>{"5"} days overdue</Text>
                          </View>
                        </View>
                        <Text style={styles.vendorText}>{item.supplier}</Text>
                        <TouchableOpacity
                          style={styles.materialInfo}
                          onPress={() => handlePendingPoMaterialInfo(item.pobasicid)}
                        >
                          <View style={styles.materialInfoContent}>
                            <View style={styles.materialNameRow}>
                              <PackageIcon color="#2563EB" width={20} height={20} />
                              <Text style={styles.materialName} numberOfLines={1}>
                                Item Count : {item.item}
                              </Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                        <Text style={styles.listValue}>
                          Total Value :
                          ₹{item.amount ? refundAmount(item.amount) : 0}
                        </Text>
                      </Card>
                    )}
                  />
                  {contentHeight > layoutHeight && layoutHeight > 0 && (
                    <View
                      ref={scrollBarTrackRef}
                      style={styles.scrollBarTrack}
                      onLayout={() => {
                        scrollBarTrackRef.current?.measureInWindow((_x, y, _w, h) => {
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
              </View>
            )} */}
  
            {/* Rejected Tab */}
            {/* {activeTab === 'rejected' && ( */}
              {isShowRejectedList ? (
                <View style={styles.tabContent}>
                  {/* <Card style={styles.rejectedAlertCard}>
                    <View style={styles.alertContent}>
                      <View style={styles.rejectedAlertDot} />
                      <Text style={styles.rejectedAlertText}>
                        {rejectedData.length} Materials rejected in quality inspection
                      </Text>
                    </View>
                  </Card> */}
  
                  {/* <View style={styles.list}>
                    {rejectedData.map((item, index) => (
                      <Card key={index} style={styles.rejectedCard}>
                        <View style={styles.listHeader}>
                          <View>
                            <Text style={styles.listTitle}>{item.grnNumber}</Text>
                            <Text style={styles.listDate}>{item.date}</Text>
                          </View>
                          <View style={styles.rejectedBadge}>
                            <Text style={styles.rejectedBadgeText}>Rejected</Text>
                          </View>
                        </View>
                        <Text style={styles.vendorText}>{item.vendor}</Text>
                        <Text style={styles.listMaterial}>{item.material}</Text>
                        <Text style={styles.reasonText}>Reason: {item.reason}</Text>
                        <Text style={styles.listValue}>{item.value}</Text>
                      </Card>
                    ))}
                  </View> */}
                </View>
              ) : null}
  
          </>
        </View>
        <ToastContainer toasts={toasts} onRemove={removeToast} />
      </View>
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
                <Text style={styles.modalTitle}>GRN Items</Text>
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
                        <Text style={styles.modalItemDetail}>Qty: {parseFloat(item.ACCQTY).toFixed(2)}</Text>
                        <Text style={styles.modalItemDetail}>Rate: {parseFloat(item.RATE).toFixed(2)}</Text>
                        <Text style={styles.modalItemAmount}>₹{item.amount ? refundAmount(item.amount) : '0'}</Text>
                      </View>
                    </View>
                  )}
                />
              )}
            </View>
          </View>
        </Modal>
        <Modal
          visible={showPendingItemListModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPendingItemListModal(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable style={styles.modalBackdrop} onPress={() => setShowPendingItemListModal(false)} />
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Pending PO Items</Text>
                <TouchableOpacity onPress={() => setShowPendingItemListModal(false)} style={styles.modalCloseBtn}>
                  <Ionicons name="close" size={24} color="#1F2937" />
                </TouchableOpacity>
              </View>
              {pendingItemList.length === 0 ? (
                <Text style={styles.emptyText}>No items found</Text>
              ) : (
                <FlatList
                  data={pendingItemList}
                  keyExtractor={(_, index) => `pending-item-${index}`}
                  style={styles.modalList}
                  nestedScrollEnabled
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator
                  renderItem={({ item }) => (
                    <View style={styles.modalItemRow}>
                      <Text style={styles.modalItemName} numberOfLines={2}>{item.item}</Text>
                      <View style={styles.modalItemDetails}>
                        <Text style={styles.modalItemDetail}>
                          PO Qty: {parseFloat(item.qty || '0').toFixed(2)}
                        </Text>
                        <Text style={styles.modalItemDetail}>
                          GRN Qty: {parseFloat(item.grnqty || '0').toFixed(2)}
                        </Text>
                        <Text style={styles.modalItemDetail}>
                          Pending: {parseFloat(item.pendingqty || '0').toFixed(2)}
                        </Text>
                        <Text style={styles.modalItemDetail}>
                          Rate: {parseFloat(item.rate || '0').toFixed(2)}
                        </Text>
                        <Text style={styles.modalItemAmount}>
                          ₹{item.amount ? refundAmount(item.amount) : '0'}
                        </Text>
                      </View>
                    </View>
                  )}
                />
              )}
            </View>
          </View>
        </Modal>
        <DatePickerModal
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          onSelect={handleDateSelect}
          selectedDate={getCurrentDateValue()}
          maximumDate={getTodayDate()}
        />
      </>
    );
  }

  const ItemStockSkeletonCard = () => {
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
      <Card style={styles.itemStockMainCard}>
        <View style={styles.itemStockSection}>
          <Animated.View style={[styles.skeletonText, { width: '70%', height: 16, opacity }]} />
          <View style={styles.summaryGrid}>
            <Animated.View style={[styles.skeletonSummaryCard, { opacity }]} />
            <Animated.View style={[styles.skeletonSummaryCard, { opacity }]} />
            <Animated.View style={[styles.skeletonSummaryCard, { opacity }]} />
          </View>
        </View>
      </Card>
    );
  };
  
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F9FAFB' },
    header: { backgroundColor: '#004080', padding: 8 },
    headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backButton: { padding: 4 },
    headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
    headerSubtitle: { fontSize: 12, color: 'rgba(255, 255, 255, 0.9)', marginTop: 2 },
    content: { flex: 1, padding: 8 },
    filtersCard: { padding: 8, marginBottom: 8, overflow: 'visible' },
    filtersHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
    filtersTitle: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
    filtersContent: { gap: 8, zIndex: 1000 },
    // dateRow: { flexDirection: 'row', gap: 8 },
    dateRow: { flexDirection: "row", alignItems: "stretch", gap: 8, position: "relative", zIndex: 1000 },
    dateInput: { flex: 1, minWidth: 0, position: 'relative', overflow: 'visible', zIndex: 1000 },
    input: { height: 36, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingHorizontal: 12, paddingRight: 36, fontSize: 14, backgroundColor: '#FFFFFF' },
    dateInputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 12 },
    calendarIconContainer: { position: 'absolute', right: 8, top: 10 },
    applyButton: { height: 36, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, backgroundColor: '#FFFFFF' },
    applyButtonInline: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    applyButtonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
    applyButtonText: { fontSize: 14, color: '#374151' },
    tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', marginBottom: 8 },
    tab: { flex: 1, paddingVertical: 10, position: 'relative', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
    activeTab: { backgroundColor: '#004080' },
    tabText: { fontSize: 14, fontWeight: '500', color: '#6B7280', textAlign: 'center' },
    tabTextActive: { color: '#FFFFFF' },
    tabIndicator: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: '#F97316' },
    tabContent: { gap: 8, flex: 1, minHeight: 0 },
    itemStockFlatList: { flex: 1 },
    itemStockList: { gap: 12, paddingBottom: 8 },
    itemStockMainCard: { padding: 10 },
    itemStockSection: { gap: 10 },
    itemIdHeading: { fontSize: 15, fontWeight: '700', color: '#1F2937' },
    summaryGrid: { flexDirection: 'row', gap: 8 },
    summaryCard: { flex: 1, padding: 8, alignItems: 'center' },
    summaryCardCurrent: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
    summaryCardExpected: { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
    summaryCardTotal: { backgroundColor: '#F0FDF4', borderColor: '#A7F3D0' },
    summaryNumber: { fontSize: 15, fontWeight: 'bold', color: '#1F2937', marginTop: 4 },
    summaryNumberCurrent: { color: '#1D4ED8' },
    summaryNumberExpected: { color: '#B45309' },
    summaryNumberTotal: { color: '#047857' },
    summaryLabel: { fontSize: 11, color: '#6B7280', fontWeight: 'bold', textAlign: 'center' },
    summaryLabelCurrent: { color: '#1E40AF' },
    summaryLabelExpected: { color: '#92400E' },
    summaryLabelTotal: { color: '#065F46' },
    skeletonText: {
      backgroundColor: '#E5E7EB',
      borderRadius: 4,
    },
    skeletonSummaryCard: {
      flex: 1,
      height: 56,
      backgroundColor: '#E5E7EB',
      borderRadius: 8,
    },
    list: { gap: 8 },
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
    listCard: { padding: 8 },
    listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
    emptyState: {
      minHeight: 140,
      width: '92%',
      alignSelf: 'center',
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 12,
    },
    emptyText: { fontSize: 16, color: '#6B7280', textAlign: 'center' ,marginTop: 100 },
    listTitle: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
    listDate: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
    listMaterial: { fontSize: 14, color: '#374151', marginBottom: 6 },
    listValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
    alertCard: { padding: 8, backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#FDE68A' },
    alertContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    alertDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#F59E0B' },
    alertText: { fontSize: 14, fontWeight: '500', color: '#92400E' },
    pendingCard: { padding: 8, borderLeftWidth: 4, borderLeftColor: '#F59E0B' },
    overdueBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    overdueBadgeText: { fontSize: 12, fontWeight: '600', color: '#B91C1C' },
    vendorText: { fontSize: 14, fontWeight: '500', color: '#003366', marginBottom: 4 },
    rejectedAlertCard: { padding: 8, backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
    rejectedAlertDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
    rejectedAlertText: { fontSize: 14, fontWeight: '500', color: '#991B1B' },
    rejectedCard: { padding: 8, borderLeftWidth: 4, borderLeftColor: '#EF4444' },
    rejectedBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    rejectedBadgeText: { fontSize: 12, fontWeight: '600', color: '#B91C1C' },
    reasonText: { fontSize: 12, color: '#DC2626', fontWeight: '500', marginBottom: 6 },
    dropdown: {
      width: "100%",
      height: 44,
      borderWidth: 1,
      borderColor: "#d9d9d9",
      borderRadius: 8,
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fff",
    },

    dropdownDisabled: {
      backgroundColor: "#f3f4f6",
      opacity: 0.7,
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
      flex: 1,
      flexShrink: 1,
      lineHeight: 18,
    },
  
    fullWidthDropdown: {
      width: "100%",      // 👈 full width
      left: 0,
      top: 50,            // 👈 start from left side always
      position: "absolute",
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
    field: {
      marginTop: 5,
      marginBottom: 5,
    },
    halfWidth: {
      flex: 1,
    },
    label: {
      fontSize: 14,
      fontWeight: "500",
      color: "#374151",
      marginBottom: 6,
    },
    required: {
      color: "#DC2626",
      fontWeight: "600",
    },
    inputError: {
      borderColor: "#DC2626",
      // borderWidth: 1.5,
    },
    dateText: {
      fontSize: 14,
      color: "#1F2937",
    },
    datePlaceholder: {
      color: "#9CA3AF",
    },
    errorText: {
      fontSize: 12,
      color: "#DC2626",
      marginTop: 4,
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
  
    materialQuantityRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    materialIconSpacer: {
      width: 20,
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
  
    listVendor: {
      fontWeight: 'bold',
      fontSize: 18,
      marginTop: 0,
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
      paddingRight: 40,
      fontSize: 14,
      color: '#1F2937',
    },
    searchClearButton: {
      position: 'absolute',
      right: 12,
      top: 12,
      zIndex: 1,
      padding: 4,
    },
    clearButton: {
      position: 'absolute',
      right: 10,
      top: 10,
      width: 20,
      height: 20,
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
  });
  
  
  
  const statusStyles = StyleSheet.create({
    badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    badgeText: { fontSize: 12, fontWeight: '600' },
  });