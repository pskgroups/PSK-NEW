/* eslint-disable react-hooks/exhaustive-deps */
import {
  ArrowLeftIcon,
  CalendarIcon,
  EyeIcon,
  IndianRupeeIcon,
  PackageIcon,
  PlusIcon,
  UserIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useFocusEffect } from '@react-navigation/native';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Dropdown } from 'react-native-element-dropdown';
import { DatePickerModal } from "../../../components/ui/date-picker-modal";
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { refundAmount } from "../../../utils/currency";
import { useRouter } from 'expo-router';
import { useRolePermissions } from "@/hooks/useRolePermissions";

interface DirectStockListProps {
  onBack: () => void;
  onNavigateToEntry: () => void;
  onNavigateToDetail: (stockId: string) => void;
  onNavigateToApproval: (stockId: string) => void;
  onNavigateToReceiptModeSelection?: () => void;
}
interface Sites {
  projectmastid: string;
  PROJID: string;
  projectdesc: string;
}

interface Vendor {
  partymastid: string;
  PARTYID: string;
  PARTYNAME: string;
  partyname: string;
  d: number
}

interface FilteredListCount {
  approved: number;
  pending: number;
  total: number;
  amount: number;
}

interface InitialLoadList {
  id: string;
  APPROVALSTATUS: string;
  BRANCHID: string;
  CREATED_BY: string;
  DPBASICID: string;
  MOBILENO: string;
  PARTYID: string;
  PROJID: string;
  amount: string;
  billdate: string;
  billno: string;
  itemid: string;
  refdt: string;
  refno: string;
  totalamount: string;
  FIRSTNAME: string;
  fname: string;
}

export default function DirectStockList({ onBack, onNavigateToEntry, onNavigateToDetail, onNavigateToApproval, onNavigateToReceiptModeSelection }: DirectStockListProps) {
  const router = useRouter();
  const { user } = useUserContext();
  const scrollOffsetRef = useRef(0);
  const flatListRef = useRef<FlatList>(null);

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

  useEffect(() => () => {
    if (siteAutoScrollTimeoutRef.current) clearTimeout(siteAutoScrollTimeoutRef.current);
    if (vendorAutoScrollTimeoutRef.current) clearTimeout(vendorAutoScrollTimeoutRef.current);
  }, []);

  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getYearStartDate = () => {
    const today = new Date(); // current date
    const yearStart = new Date(today.getFullYear(), 0, 1); // Jan 1st
    const dd = String(yearStart.getDate()).padStart(2, "0");
    const mm = String(yearStart.getMonth() + 1).padStart(2, "0");
    const yyyy = yearStart.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  };

  /** Format stored date (dd-mm-yyyy) for display as dd/mm/yyyy e.g. 01/01/2026 */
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

  const [activeTab, setActiveTab] = useState<'all' | 'PENDING' | 'APPROVED'>('all');
  const [selectedSite, setSelectedSite] = useState('');
  const [activePickerField, setActivePickerField] = useState<'start' | 'end' | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [startDate, setStartDate] = useState(getYearStartDate());
  const [endDate, setEndDate] = useState(getCurrentDate());
  const [isFiltering, setIsFiltering] = useState(false);
  const [totalcount, settotalcout] = useState<FilteredListCount[]>([]);
  const [localstate, setLocalstate] = useState<InitialLoadList[]>([]);
  const [siteAutoScroll, setSiteAutoScroll] = useState(false);
  const [vendorAutoScroll, setVendorAutoScroll] = useState(false);
  const siteAutoScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vendorAutoScrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [displayCount, setDisplayCount] = useState(10);
  const { toasts, showToast, removeToast } = useToast();
  const [sites, setSites] = useState<Sites[]>([]);

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const { hasPermission } = useRolePermissions();


 const filteredEntries = useMemo(() => {
  return localstate.filter(entry => {
    const statusMatch =
      activeTab === 'all'
        ? true
        : entry.APPROVALSTATUS?.trim().toUpperCase() === activeTab;

    return statusMatch;
  });
}, [localstate, activeTab]);




  const paginatedEntriesRef = useRef<InitialLoadList[]>([]);
  const paginatedEntries = useMemo(() => {
    const next = filteredEntries.slice(0, displayCount);
    const prev = paginatedEntriesRef.current;
    if (
      prev.length === next.length &&
      next.every((item, i) => prev[i]?.DPBASICID === item.DPBASICID)
    ) {
      return prev;
    }
    paginatedEntriesRef.current = next;
    return next;
  }, [filteredEntries, displayCount]);
  const hasMore = filteredEntries.length > displayCount;

  const parseDDMMYYYY = (dateStr: string) => {
    const [dd, mm, yyyy] = dateStr.split("-");
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  };

  const handleDateSelect = (date: string) => {
    const [year, month, day] = date.split("-");
    const formattedDate = `${day}-${month}-${year}`;
    if (activePickerField === 'start') {
      if (endDate) {
        const newStart = parseDDMMYYYY(formattedDate);
        const existingEnd = parseDDMMYYYY(endDate);

        if (newStart > existingEnd) {
          alert("Start date cannot be after end date");
          return;
        }
      }
      setStartDate(formattedDate);
    }
    if (activePickerField === 'end') {
      if (startDate) {
        const newEnd = parseDDMMYYYY(formattedDate);
        const existingStart = parseDDMMYYYY(startDate);

        if (newEnd < existingStart) {
          alert("End date cannot be before start date");
          return;
        }
      }
      setEndDate(formattedDate);
    }
    setShowDatePicker(false);
    setActivePickerField(null);
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      'PENDING': { bg: '#FEF3C7', text: '#B45309' },
      'APPROVED': { bg: '#D1FAE5', text: '#047857' },
    };
    const style = styles[status as keyof typeof styles];
    return (
      <View style={[statusStyles.badge, { backgroundColor: style.bg }]}>
        <Text style={[statusStyles.badgeText, { color: style.text }]}>
          {status === 'PENDING' ? 'PENDING' : status.toUpperCase()}
        </Text>
      </View>
    );
  };

  const toYYYYMMDD = (dateStr: string) => {
    if (!dateStr) return "";
    const [dd, mm, yyyy] = dateStr.split("-");
    return `${yyyy}-${mm}-${dd}`;
  };

  const getCurrentDateValue = (): string | undefined => {
    const dateStr =
      activePickerField === "start" ? startDate :
        activePickerField === "end" ? endDate :
          undefined;

    if (!dateStr) return undefined;

    // DD-MM-YYYY → YYYY-MM-DD
    const [dd, mm, yyyy] = dateStr.split("-");
    return `${yyyy}-${mm}-${dd}`;
  };

  // useEffect(() => {
  //   const sitesList: Sites[] = selectByKey('select_inventory_allsite', [user?.mailid]);
  //   selectByKey('select_vendor_list', [user?.projectmastid])
  //   setSites(sitesList);
  //   setVendors(vendorsList);
  // }, []);
  useEffect(() => {
    // if (!selectedProject) return;

    const sitesList: Sites[] = selectByKey('select_inventory_allsite', [user?.mailid]);


    setSites(sitesList);
  }, []);
  useEffect(() => {
    if (!selectedProject) return;

    const vendorsList = selectByKey(
      'select_vendor_list',
      [selectedProject]
    );

    setVendors(vendorsList);
  }, [selectedProject]);



  const prevActiveTabRef = useRef(activeTab);
  useEffect(() => {
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab;
      setDisplayCount(10);
      scrollOffsetRef.current = 0;
      setTimeout(() => {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 0);
    }
  }, [activeTab]);




  const FilteredListCountFuc = (data: any) => {
    const resultCount: FilteredListCount[] = selectByKey("select_Direct_Purchase_count", data) as FilteredListCount[];
    settotalcout(resultCount);
  }

  const FilteredListFuc = (data: any) => {

    const resultList: InitialLoadList[] = selectByKey("select_Direct_purchase_list", data) as InitialLoadList[];
    setLocalstate(resultList);


  };

  const handleViewDetail = useCallback((stockId: string) => {
    router.push({
      pathname: '/(inventory)/(direct-purchase)/DirectStockDetail',
      params: { stockId }
    });
  }, []);

  const openDatePicker = (field: 'start' | 'end') => {
    setActivePickerField(field);
    setShowDatePicker(true);
  };

  const onCallFilterFunction = async () => {
    // ✅ BLOCK UNTIL ALL FIELDS ARE SELECTED
    if (!selectedSite) {
      showToast("Please select a site", "error");
      return;
    }

    if (!selectedVendor) {
      showToast("Please select a vendor", "error");
      return;
    }

    if (!startDate) {
      showToast("Please select start date", "error");
      return;
    }

    if (!endDate) {
      showToast("Please select end date", "error");
      return;
    }

    setIsFiltering(true);
    setActiveTab('all');
    setDisplayCount(10);

   const params = [
  user?.mailid,
  toYYYYMMDD(startDate),
  toYYYYMMDD(endDate),

  selectedSite,
  selectedSite,

  selectedVendor,
  selectedVendor,

  user?.rolename,
  user?.rolename,
  user?.mailid
];

  const totalparams = [
  user?.mailid,
  toYYYYMMDD(startDate),
  toYYYYMMDD(endDate),

  selectedSite,
  selectedSite,

  selectedVendor,
  selectedVendor,

  user?.rolename,
  user?.rolename,
  user?.mailid
];
    requestAnimationFrame(() => {
      const resultList = selectByKey(
        "select_Direct_purchase_list",
        params
      );
      console.log("resultList", resultList);
      

      const resultCount = selectByKey(
        "select_Direct_Purchase_count",
        totalparams
      );

      setLocalstate(resultList);
      settotalcout(resultCount);

      setIsFiltering(false);

      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    });
  };
 const normalizedEntries = useMemo(() => {
  return localstate;
}, [localstate]);

  const allCount = normalizedEntries.length;

  const pendingCount = normalizedEntries.filter(
    e => e.APPROVALSTATUS?.trim().toUpperCase() === 'PENDING'
  ).length;

  const approvedCount = normalizedEntries.filter(
    e => e.APPROVALSTATUS?.trim().toUpperCase() === 'APPROVED'
  ).length;

  const totalValue = normalizedEntries.reduce((sum, item) => {
    return sum + Number(item.totalamount || 0);
  }, 0);

  const fetchFilteredData = () => {
    if (!selectedSite || !selectedVendor || !startDate || !endDate) return;

    setIsFiltering(true);
    setActiveTab('all');
    setDisplayCount(10);

    const params = [
      user?.mailid,
      toYYYYMMDD(startDate),
      toYYYYMMDD(endDate),
      selectedSite,
      "ALL PROJECTS",
      selectedVendor,
      "ALL SUPPLIER",
      user?.rolename,
      user?.rolename,
      user?.mailid
    ];

    const totalparams = [
      user?.mailid,
      selectedSite,
      selectedSite,
      selectedVendor,
      selectedVendor,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      toYYYYMMDD(startDate),
      toYYYYMMDD(endDate),
      user?.mailid
    ];

    requestAnimationFrame(() => {
      const resultList = selectByKey("select_Direct_purchase_list", params);
      const resultCount = selectByKey(
        "select_Direct_Purchase_count",
        totalparams
      );

      setLocalstate(resultList);
      settotalcout(resultCount);

      setIsFiltering(false);
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    });
  };
  const isReady =
    selectedSite &&
    selectedVendor &&
    startDate &&
    endDate;

  const buildParams = () => ([
    user?.mailid,
    toYYYYMMDD(startDate),
    toYYYYMMDD(endDate),
    selectedSite,
    "ALL PROJECTS",
    selectedVendor,
    "ALL SUPPLIER",
    user?.rolename,
    user?.rolename,
    user?.mailid
  ]);


  const pendingValue = normalizedEntries
    .filter(
      e => e.APPROVALSTATUS?.trim().toUpperCase() === 'PENDING'
    )
    .reduce((sum, item) => {
      return sum + Number(item.totalamount || 0);
    }, 0);

  const approvedValue = normalizedEntries
    .filter(
      e => e.APPROVALSTATUS?.trim().toUpperCase() === 'APPROVED'
    )
    .reduce((sum, item) => {
      return sum + Number(item.totalamount || 0);
    }, 0);

  const renderItem = useCallback(
    ({ item: entry, index }: { item: InitialLoadList, index: number }) => {

      return (
        <Card style={styles.entryCard}>
          <View style={styles.entryHeader}>
            <View>
              <Text style={styles.entryNumber}>{entry.billno}</Text>
              <Text style={styles.entryVendor}>{entry.PARTYID}</Text>
            </View>
            {getStatusBadge(entry.APPROVALSTATUS)}
          </View>

          <View style={styles.billInfo}>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Bill Number</Text>
              <Text style={styles.billValue}>{entry.refno}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Bill Date</Text>
              <View style={styles.billDateValue}>
                <CalendarIcon color="#1F2937" width={12} height={12} />
                <Text style={styles.billValue}>{formatDate(entry.refdt)}</Text>
              </View>
            </View>
          </View>

          <View style={styles.detailsGrid}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Total Items</Text>
              <View style={styles.detailValueRow}>
                <PackageIcon color="#1F2937" width={12} height={12} />
                <Text style={styles.detailValue}>{entry.itemid} items</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Total Amount</Text>
              <View style={styles.detailValueRow}>
                <IndianRupeeIcon color="#047857" width={16} height={16} />
                <Text style={styles.detailValueAmount}>{refundAmount(entry.totalamount)}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Entered By</Text>
              <View style={styles.detailValueRow}>
                <UserIcon color="#1F2937" width={12} height={12} />
                <Text style={styles.detailValue}>{entry.fname}</Text>
              </View>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Entry Date</Text>
              <Text style={styles.detailValue}>{formatDate(entry.billdate)}</Text>
            </View>
          </View>

          <Button
            onPress={() => router.push({
              pathname: '/(inventory)/(direct-purchase)/DirectStockDetail',
              params: { stockId: entry.DPBASICID }
            })}
            variant="default"
            style={[styles.viewButton, { width: '100%' }]}
          >
            <View style={styles.viewButtonContent}>
              <EyeIcon color="#FFFFFF" width={16} height={16} />
              <Text style={styles.viewButtonText}>View Details</Text>
            </View>
          </Button>
        </Card>
      )
    },
    [getStatusBadge, handleViewDetail]
  );

  const handleLoadMore = () => {
    if (hasMore) {
      setDisplayCount(prev =>
        Math.min(prev + 10, filteredEntries.length)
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
            <View style={styles.skeletonHeaderLeft}>
              <View style={[styles.skeletonLine, styles.skeletonBillNo]} />
              <View style={[styles.skeletonLine, styles.skeletonVendor]} />
            </View>
            <View style={[styles.skeletonLine, styles.skeletonStatus]} />
          </View>
          <View style={styles.skeletonBillInfo}>
            <View style={[styles.skeletonLine, styles.skeletonBillRow]} />
            <View style={[styles.skeletonLine, styles.skeletonBillRow]} />
          </View>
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
    <>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
            </TouchableOpacity>
            <View style={styles.headerTextContainer}>
              <Text style={styles.headerTitle}>Direct Purchase</Text>
              <Text style={styles.headerSubtitle}>Loose items & small bills</Text>
            </View>
            {hasPermission('DIRECTPURCHASE', 'H-IDIPURNE') && (
            <Button onPress={() => router.push('/(inventory)/(direct-purchase)/DirectStockEntry')} variant="default" style={styles.newEntryButton}>
              <View style={styles.newEntryContent}>
                <PlusIcon color="#003366" width={16} height={16} />
                <Text style={styles.newEntryText}>New Entry</Text>
              </View>
            </Button>
            )}
          </View>
        </View>
        <View style={styles.content}>
          <Card style={styles.filtersCard}>
            {/* <View style={styles.filtersHeader}>
            <FilterIcon color="#6B7280" width={16} height={16} />
            <Text style={styles.filtersTitle}>Filters</Text>
          </View> */}
            <View style={styles.filtersContent}>
              <View style={styles.dateRow}>
                {/* <View style={styles.dateInput}>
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
                  onFocus={() => {
                    if (siteAutoScrollTimeoutRef.current) clearTimeout(siteAutoScrollTimeoutRef.current);
                    setSiteAutoScroll(true);
                    requestAnimationFrame(() => {
                      siteAutoScrollTimeoutRef.current = setTimeout(() => {
                        setSiteAutoScroll(false);
                        siteAutoScrollTimeoutRef.current = null;
                      }, 500);
                    });
                  }}
                  onBlur={() => {
                    if (siteAutoScrollTimeoutRef.current) {
                      clearTimeout(siteAutoScrollTimeoutRef.current);
                      siteAutoScrollTimeoutRef.current = null;
                    }
                    setSiteAutoScroll(true);
                  }}
                  onChange={(item) => setSelectedSite(item.PROJID)}
                  maxHeight={350}
                  dropdownPosition="auto"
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
              <View style={styles.dateInput}>
                <Dropdown
                  style={styles.dropdown}
                  containerStyle={styles.dropdownContainer}
                  selectedTextStyle={styles.selectedText}
                  data={vendors}
                  autoScroll={vendorAutoScroll}
                  labelField="PARTYID"
                  valueField="PARTYID"
                  value={selectedVendor}
                  placeholder="Select Vendors"
                  searchField="PARTYID"
                  search
                  searchPlaceholder="Search vendor..."
                  onFocus={() => {
                    if (vendorAutoScrollTimeoutRef.current) clearTimeout(vendorAutoScrollTimeoutRef.current);
                    setVendorAutoScroll(true);
                    requestAnimationFrame(() => {
                      vendorAutoScrollTimeoutRef.current = setTimeout(() => {
                        setVendorAutoScroll(false);
                        vendorAutoScrollTimeoutRef.current = null;
                      }, 500);
                    });
                  }}
                  onBlur={() => {
                    if (vendorAutoScrollTimeoutRef.current) {
                      clearTimeout(vendorAutoScrollTimeoutRef.current);
                      vendorAutoScrollTimeoutRef.current = null;
                    }
                    setVendorAutoScroll(true);
                  }}
                  onChange={(item: any) => {
                    setSelectedVendor(item.PARTYID)
                  }}
                  maxHeight={350}
                  dropdownPosition="auto"
                  renderRightIcon={() => (
                    <Ionicons name="chevron-down" size={18} color="#888" />
                  )}
                  renderItem={(item) => (
                    <View style={styles.item}>
                      <Text style={styles.itemLabel}>{item.PARTYID}</Text>

                      {item.PARTYID === selectedVendor ? (
                        <Ionicons name="checkmark" size={18} color="#000" />
                      ) : null}
                    </View>
                  )} />

              </View> */}

                <View style={styles.dateInput}>
                  <Dropdown
                    style={styles.dropdown}
                    containerStyle={styles.dropdownContainer}
                    selectedTextStyle={styles.selectedText}
                    data={sites}
                    labelField="PROJID"
                    valueField="PROJID"
                    value={selectedSite}
                    placeholder="Select Sites"
                    searchField="PROJID"
                    search
                    searchPlaceholder="Search site..."
                    onChange={(item) => {
                      setSelectedSite(item.PROJID);
                      setSelectedProject(item.PROJECTMASTID);
                      setSelectedVendor('');
                    }}

                    maxHeight={350}
                    dropdownPosition="auto"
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
                <View style={styles.dateInput}>
                  <Dropdown
                    style={styles.dropdown}
                    containerStyle={styles.dropdownContainer}
                    selectedTextStyle={styles.selectedText}
                    data={vendors}
                    labelField="PARTYNAME"
                    valueField="PARTYID"
                    value={selectedVendor}
                    placeholder="Select Vendors"
                    searchField="PARTYNAME"
                    search
                    searchPlaceholder="Search vendor..."
                    onChange={(item) => {
                      setSelectedVendor(item.PARTYID);
                    }}
                    renderItem={(item) => (
                      <View style={styles.item}>
                        <Text style={styles.itemLabel}>
                          {item.PARTYNAME}
                        </Text>

                        {item.PARTYID === selectedVendor ? (
                          <Ionicons name="checkmark" size={18} color="#000" />
                        ) : null}
                      </View>
                    )}
                  />

                </View>
              </View>
              <View style={styles.dateRow}>
                <View style={styles.dateInput}>
                  <TouchableOpacity
                    onPress={() => openDatePicker('start')}
                    style={[styles.input, styles.dateInputRow, errors.startDate && styles.inputError]}
                  >
                    <Text style={[styles.dateText, !startDate && styles.datePlaceholder]}>
                      {formatDatePickerDisplay(startDate) || "Start Date"}
                    </Text>
                    <CalendarIcon width={18} height={18} color="#6B7280" />
                  </TouchableOpacity>
                  {errors.startDate && (
                    <Text style={styles.errorText}>{errors.startDate}</Text>
                  )}
                </View>
                <View style={styles.dateInput}>
                  <TouchableOpacity
                    onPress={() => openDatePicker('end')}
                    style={[styles.input, styles.dateInputRow, errors.endDate && styles.inputError]}
                  >
                    <Text style={[styles.dateText, !endDate && styles.datePlaceholder]}>
                      {formatDatePickerDisplay(endDate) || "End Date"}
                    </Text>
                    <CalendarIcon width={18} height={18} color="#6B7280" />
                  </TouchableOpacity>
                  {errors.endDate && (
                    <Text style={styles.errorText}>{errors.endDate}</Text>
                  )}
                </View>
              </View>

              <TouchableOpacity
                style={[styles.applyButton, { width: "100%", opacity: isFiltering ? 0.6 : 1, justifyContent: "center" }]}
                onPress={onCallFilterFunction}
                disabled={isFiltering}
              >
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
                  {isFiltering && <ActivityIndicator size="small" color="#374151" />}
                  <Text style={styles.applyButtonText}>
                    {isFiltering ? "Applying..." : "Apply Filters"}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </Card>
          <View style={styles.tabContent}>
            <View style={styles.summaryGrid}>
              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Total Entries</Text>
                <Text style={styles.summaryNumber}>{allCount}</Text>
              </Card>

              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Total Value</Text>
                <Text style={[styles.summaryNumber, styles.summaryNumberGreen]}>
                  ₹{refundAmount(totalValue)}
                </Text>
              </Card>

              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Pending Approval</Text>
                <Text style={[styles.summaryNumber, styles.summaryNumberYellow]}>
                  {pendingCount}
                </Text>
              </Card>

              <Card style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Approved</Text>
                <Text style={[styles.summaryNumber, styles.summaryNumberGreen]}>
                  {approvedCount}
                </Text>
              </Card>
            </View>
          </View>
          <View style={styles.filterTabs}>
            {isFiltering ? (
              <>
                <View style={styles.skeletonTab} />
                <View style={styles.skeletonTab} />
                <View style={styles.skeletonTab} />
              </>
            ) : (
              <>
                <Card style={[styles.filterTabCard, activeTab === 'all' && styles.filterTabCardActive]}>
                  <TouchableOpacity
                    onPress={() => setActiveTab('all')}
                    style={styles.filterTabTouchable}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.filterTabText, activeTab === 'all' && styles.filterTabTextActive]}>
                      All ({allCount})
                    </Text>
                  </TouchableOpacity>
                </Card>
                <Card style={[styles.filterTabCard, activeTab === 'PENDING' && styles.filterTabCardActive]}>
                  <TouchableOpacity
                    onPress={() => setActiveTab('PENDING')}
                    style={styles.filterTabTouchable}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.filterTabText, activeTab === 'PENDING' && styles.filterTabTextActive]}>
                      Pending ({pendingCount})
                    </Text>
                  </TouchableOpacity>
                </Card>
                <Card style={[styles.filterTabCard, activeTab === 'APPROVED' && styles.filterTabCardActive]}>
                  <TouchableOpacity
                    onPress={() => setActiveTab('APPROVED')}
                    style={styles.filterTabTouchable}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.filterTabText, activeTab === 'APPROVED' && styles.filterTabTextActive]}>
                      Approved ({approvedCount})
                    </Text>
                  </TouchableOpacity>
                </Card>
              </>
            )}
          </View>
          <View style={styles.entriesList}>
            {isFiltering ? (
              <ListSkeleton />
            ) : filteredEntries.length === 0 ? (
              <Card style={styles.emptyCard}>
                <PackageIcon color="#D1D5DB" width={48} height={48} />
                <Text style={styles.emptyText}>No entries found</Text>
              </Card>
            ) : (
              <FlatList
                data={paginatedEntries}
                keyExtractor={(item, index) => `${item.DPBASICID}-${index}`}
                renderItem={renderItem}
                // onScroll={onScrollHandler}
                scrollEventThrottle={16}
                ref={flatListRef}
                contentContainerStyle={styles.listContentContainer}
                // initialScrollIndex={initialScrollIndex}
                // getItemLayout={getItemLayout}
                /** 🚀 PERFORMANCE TUNING */
                initialNumToRender={6}
                maxToRenderPerBatch={6}
                windowSize={7}
                removeClippedSubviews={false}
                updateCellsBatchingPeriod={100}
                showsVerticalScrollIndicator={false}
                onEndReached={handleLoadMore}
                onEndReachedThreshold={0.6}
                ListEmptyComponent={EmptyComponent}
                ListFooterComponent={FooterComponent}
              />
            )}
          </View>
        </View>
        <ToastContainer toasts={toasts} onRemove={removeToast} />

      </View>
      <DatePickerModal
        visible={showDatePicker}
        onClose={() => {
          setShowDatePicker(false);
          setActivePickerField(null);
        }}
        onSelect={handleDateSelect}
        selectedDate={getCurrentDateValue()}
        maximumDate={getTodayDate()}
      />
    </>
  );
}

const styles = StyleSheet.create({
  // container: { flex: 1, backgroundColor: '#F9FAFB' },
  container: { flex: 1, backgroundColor: '#004080' },

  header: { backgroundColor: '#004080', padding: 8 },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  newEntryButton: { height: 36, backgroundColor: '#FFC107', paddingHorizontal: 12 },
  newEntryContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  newEntryText: { fontSize: 14, fontWeight: '600', color: '#003366' },
  searchContainer: { position: 'relative' },
  searchIconContainer: {
    position: 'absolute',
    left: 12,
    top: '50%',
    marginTop: -10,
    zIndex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInput: { height: 44, backgroundColor: '#FFFFFF', borderRadius: 8, paddingLeft: 40, paddingRight: 16, fontSize: 14, color: '#1F2937' },
  content: { flex: 1, padding: 8, backgroundColor: '#F9FAFB' },
  summaryGrid: { flexDirection: 'row', justifyContent: "space-between", width: "100%" },
  summaryCard: {
    width: "24%",
    paddingVertical: 10,
    paddingHorizontal: 4,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  summaryLabel: {
    fontSize: 10,
    color: "#6B7280",
    textAlign: "center",
  },
  summaryNumber: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1F2937",
    marginTop: 2,
  },
  cardLoader: {
    marginVertical: 2,
  },
  summaryNumberGreen: { color: '#059669' },
  summaryNumberYellow: { color: '#D97706' },
  receiptModeSection: { marginBottom: 8 },
  receiptModeHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  receiptModeTitle: { fontSize: 14, fontWeight: '600', color: '#374151' },
  receiptModeSubtitle: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  receiptModeCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 8, backgroundColor: '#EEF2FF', borderRadius: 12, borderWidth: 2, borderColor: '#C7D2FE' },
  receiptModeLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  receiptModeIcon: { backgroundColor: '#FFFFFF', padding: 8, borderRadius: 8 },
  receiptModeCardTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 2 },
  receiptModeCardSubtitle: { fontSize: 12, color: '#6B7280' },
  receiptModeRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  receiptModeBadge: { backgroundColor: '#FFFFFF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  receiptModeBadgeText: { fontSize: 12, fontWeight: '500', color: '#6366F1' },
  arrowRightContainer: { transform: [{ rotate: '180deg' }] },
  filterTabs: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  filterTabCard: {
    flex: 1,
    padding: 0,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  filterTabCardActive: {
    backgroundColor: '#003366',
    borderColor: '#003366',
    elevation: 2,
    shadowOpacity: 0.1,
  },
  filterTabTouchable: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterTabText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  filterTabTextActive: { color: '#FFFFFF' },
  entriesList: { flex: 1, gap: 8 },
  listContentContainer: { paddingBottom: 50 },
  emptyCard: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#6B7280', marginTop: 8 },
  entryCard: { padding: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  entryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  entryNumber: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 4 },
  entryVendor: { fontSize: 14, color: '#003366', fontWeight: '500' },
  billInfo: { backgroundColor: '#F9FAFB', borderRadius: 8, padding: 8, marginBottom: 8, gap: 4 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billLabel: { fontSize: 14, color: '#6B7280' },
  billValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  billDateValue: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailsGrid: { gap: 8, marginBottom: 8 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailLabel: { fontSize: 14, color: '#6B7280' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  detailValueRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  detailValueAmount: { fontSize: 16, fontWeight: '600', color: '#047857' },
  viewButton: { height: 40, backgroundColor: '#003366' },
  viewButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  viewButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '600' },

  filtersCard: { padding: 8, marginBottom: 8, overflow: 'visible' },
  filtersHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  filtersTitle: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  filtersContent: { gap: 8, zIndex: 1000 },
  dateRow: { flexDirection: "row", gap: 8, position: "relative", zIndex: 1000 },
  dateInput: { flex: 1, position: 'relative', overflow: 'visible', zIndex: 1000 },
  input: { height: 36, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingHorizontal: 12, paddingRight: 36, fontSize: 14, backgroundColor: '#FFFFFF' },
  dateInputRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 12 },
  applyButton: { height: 36, borderWidth: 1, borderColor: '#D1D5DB' },
  applyButtonText: { fontSize: 14, color: '#374151' },
  tabContent: { gap: 8 },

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

  selectedText: {
    fontSize: 14,
    color: "#1F2937",
    flexWrap: "wrap",     // 👈 allow wrapping
    flexShrink: 1,
    lineHeight: 18,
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

  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', marginBottom: 8 },
  tab: { flex: 1, paddingVertical: 10, position: 'relative', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  tabText: { fontSize: 14, fontWeight: '500', color: '#6B7280', textAlign: 'center' },
  tabTextActive: { color: '#1F2937' },
  tabIndicator: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: '#F97316' },
  skeletonTab: {
    flex: 1,
    height: 44,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  skeletonHeaderLeft: {
    gap: 4,
  },
  skeletonLine: {
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    height: 14,
  },
  skeletonBillNo: {
    width: 120,
    height: 16,
  },
  skeletonVendor: {
    width: 140,
    height: 14,
  },
  skeletonStatus: {
    width: 70,
    height: 24,
  },
  skeletonBillInfo: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  skeletonBillRow: {
    flex: 1,
    height: 12,
  },
  skeletonDetails: {
    gap: 8,
    marginBottom: 12,
  },
  skeletonDetailRow: {
    width: '65%',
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


});

const statusStyles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});