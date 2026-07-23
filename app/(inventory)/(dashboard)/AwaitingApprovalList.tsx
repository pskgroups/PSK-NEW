import AlertCircleIcon from '@/components/svg/AlertCircleIcon';
import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import CalendarIcon from '@/components/svg/CalendarIcon';
import ChevronDownIcon from '@/components/svg/ChevronDownIcon';
import ClockIcon from '@/components/svg/ClockIcon';
import IndianRupeeIcon from '@/components/svg/IndianRupeeIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import SearchIcon from '@/components/svg/SearchIcon';
import TruckIcon from '@/components/svg/TruckIcon';
import XIcon from '@/components/svg/XIcon';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { formatDate } from '@/utils/date';
import { refundAmount } from '../../../utils/currency';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

interface AwaitingGRN {
  id: string;
  grnNumber: string;
  type: 'Vehicle' | 'Direct Purchase';
  vehicleNumber?: string;
  vendor: string;
  poNumbers: string[];
  itemCount: number;
  createdTime: string;
  createdDate: string;
  hoursWaiting: number;
  submittedBy: string;
  totalValue: string;
  priority: 'urgent' | 'high' | 'normal';
}

export default function AwaitingApprovalList() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUserContext();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [displayCount, setDisplayCount] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');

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

  const projectFilter = React.useMemo(() => {
    if (!user?.mailid || !user?.rolename) return [];

    return (
      selectByKey('select_store_management_projid_filter', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
    );
  }, [user]);

  const rawData = React.useMemo(() => {
    if (!projectId || !user?.mailid || !user?.rolename) return [];

    return (
      selectByKey('select_inventory_await_approval', [
        user.mailid,
        projectId,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
    );
  }, [projectId, projectId, user]);

  console.log("rawData", rawData)
  const pendingCounts = React.useMemo(() => {
    if (!user?.mailid || !user?.rolename) return [];

    return (
      selectByKey('select_awaiting_approval_filter', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
    );
  }, [user]);
  const pendingCountMap = React.useMemo(() => {
    const map: Record<string, number> = {};

    pendingCounts.forEach((item: any) => {
      console.log("PPPPPPPPPPPPPPP", pendingCounts)
      const id = String(item.projectmastid || item.PROJECTMASTID);
      map[id] = Number(item.pending || 0);
    });

    console.log("Pending Count Map:", map);

    return map;
  }, [pendingCounts]);

  const awaitingGRNs: AwaitingGRN[] = Object.values(
    rawData.reduce((acc: Record<string, AwaitingGRN>, r: any) => {
      const grnNumber = r.grnno;
      if (!grnNumber) return acc;

      const [createdDate, createdTime] = r.grndate
        ? r.grndate.split(' ')
        : ['', ''];

      let hoursWaiting = 0;
      if (createdDate && createdTime) {
        try {
          const created = new Date(`${createdDate} ${createdTime}`);
          const now = new Date();
          hoursWaiting = Math.max(
            0,
            Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60))
          );
        } catch {
          hoursWaiting = 0;
        }
      }

      let priority: 'urgent' | 'high' | 'normal' = 'normal';
      if (hoursWaiting > 48) priority = 'urgent';
      else if (hoursWaiting > 24) priority = 'high';

      const vehicleNumber = r.vehicleno || '';
      const type: 'Vehicle' | 'Direct Purchase' =
        vehicleNumber ? 'Vehicle' : 'Direct Purchase';

      // if (type === 'Direct Purchase') return acc;

      const poNumbers = r.pono
        ? String(r.pono)
          .split(',')
          .map((p: string) => p.trim())
          .filter(Boolean)
        : [];

      if (!acc[grnNumber]) {
        acc[grnNumber] = {
          id: String(r.grnbasicid),
          grnNumber,
          type,
          vehicleNumber,
          vendor: r.supplier,
          poNumbers: [...new Set(poNumbers)],
          itemCount: Number(r.itemCount || 0),
          createdDate,
          createdTime,
          hoursWaiting,
          submittedBy: r.approvedby || '',
          totalValue: String(r.totalAmount ?? 0),
          priority,
        };
      } else {
        poNumbers.forEach(po => {
          if (!acc[grnNumber].poNumbers.includes(po)) {
            acc[grnNumber].poNumbers.push(po);
          }
        });
        acc[grnNumber].itemCount += Number(r.itemCount || 0);
        acc[grnNumber].totalValue = String(
          Number(acc[grnNumber].totalValue) + Number(r.totalAmount ?? 0)
        );
        acc[grnNumber].hoursWaiting = Math.max(acc[grnNumber].hoursWaiting, hoursWaiting);
        if (priority === 'urgent') acc[grnNumber].priority = 'urgent';
        else if (priority === 'high' && acc[grnNumber].priority !== 'urgent') {
          acc[grnNumber].priority = 'high';
        }
      }

      return acc;
    }, {})
  );

  const filteredAwaitingGRNs = awaitingGRNs.filter(item => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const grnMatch = item.grnNumber?.toLowerCase().includes(query);
    const vendorMatch = item.vendor?.toLowerCase().includes(query);
    const poMatch = item.poNumbers?.some(po => po.toLowerCase().includes(query));
    return grnMatch || vendorMatch || poMatch;
  });

  const getPriorityColor = (priority: string, hours: number) => {
    if (priority === 'urgent' || hours >= 48) {
      return { bg: '#FEE2E2', text: '#DC2626', border: '#EF4444' };
    }
    if (priority === 'high' || hours >= 24) {
      return { bg: '#FFEDD5', text: '#C2410C', border: '#F97316' };
    }
    return { bg: '#F3F4F6', text: '#374151', border: '#9CA3AF' };
  };

  const getWaitingTimeDisplay = (hours: number) => {
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''}`;
  };

  const paginatedTasks = filteredAwaitingGRNs.slice(0, displayCount);
  const hasMore = filteredAwaitingGRNs.length > displayCount;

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

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setProjectId(null);
  }, []);

  const renderGRN = ({ item: grn }: { item: AwaitingGRN }) => {
    const colors = getPriorityColor(grn.priority, grn.hoursWaiting);

    return (
      <TouchableOpacity
        style={[styles.grnCard, { borderLeftColor: colors.border }]}
        activeOpacity={1}
      >
        <View style={styles.grnHeader}>
          <View style={styles.grnHeaderLeft}>
            <View style={styles.grnTitleRow}>
              <Text style={styles.grnNumber}>{grn.grnNumber}</Text>


              {/* <View style={[
                styles.typeBadge,
                grn.type === 'Vehicle' ? styles.typeBadgeBlue : styles.typeBadgePurple
              ]}>
                <Text style={[
                  styles.typeBadgeText,
                  grn.type === 'Vehicle'
                    ? styles.typeBadgeTextBlue
                    : styles.typeBadgeTextPurple
                ]}>
                  {grn.type}
                </Text>
              </View> */}


            </View>
          </View>
          {/* <ChevronRightIcon width={20} height={20} color="#9CA3AF" /> */}
        </View>





        {grn.vehicleNumber ? (
          <View style={styles.vehicleRow}>
            <TruckIcon width={16} height={16} color="#6B7280" />
            <Text style={styles.vehicleNumber}>{grn.vehicleNumber}</Text>
          </View>
        ) : (
          <View style={styles.vehicleRow}>
            <TruckIcon width={16} height={16} color="#6B7280" />
            <Text style={styles.vehicleNumber}>{'Not avaiable'}</Text>
          </View>
        )}

        <Text style={styles.vendor}>{grn.vendor}</Text>

        <View style={styles.poContainer}>
          {grn.poNumbers.map(po => (
            <View key={po} style={styles.poBadge}>
              <Text style={styles.poBadgeText}>{po}</Text>
            </View>
          ))}
          <View style={styles.itemBadge}>
            <Text style={styles.itemBadgeText}>{grn.itemCount} items</Text>
          </View>
        </View>

        <View style={styles.amountContainer}>
          <IndianRupeeIcon width={16} height={16} color="#1F2937" />
          <Text style={styles.totalValue}>
            {/* {grn.totalValue} */}
            {refundAmount(Number(grn.totalValue) || 0)}
          </Text>
        </View>

        {grn.hoursWaiting >= 24 && (
          <View style={[styles.waitingAlert, { backgroundColor: colors.bg, borderColor: colors.border }]}>
            <ClockIcon width={16} height={16} color={colors.text} />
            <Text style={[styles.waitingText, { color: colors.text }]}>
              Waiting for {getWaitingTimeDisplay(grn.hoursWaiting)}
            </Text>
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.footerItem}>
            <CalendarIcon width={12} height={12} color="#6B7280" />
            <Text style={styles.footerText}>{formatDate(grn.createdDate) || grn.createdDate} </Text>
          </View>
          {/* <View style={styles.footerItem}>
            <UserIcon width={12} height={12} color="#6B7280" />
            <Text style={styles.footerText}>{grn.submittedBy}</Text>
          </View> */}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Awaiting Approval</Text>
            <Text style={styles.headerSubtitle}>
              Pending manager review
            </Text>


          </View>

          {filteredAwaitingGRNs.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{filteredAwaitingGRNs.length}</Text>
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
              {projectId ? projectFilter.find(p => String(p.projectmastid) === projectId)?.projid : 'Select Project'}
            </Text>
            {projectId ? (
              <TouchableOpacity
                onPress={handleClearProject}
                style={styles.clearButton}
                activeOpacity={0.7}
              >
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
        </View>

        {/* {filteredAwaitingGRNs.length > 0 && ( */}
        <View style={styles.searchContainer}>
          <View style={styles.searchIcon}>
            <SearchIcon width={20} height={20} color="#9CA3AF" />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Search GRN, Vendor or PO..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
        {/* )} */}
      </View>


      {!projectId ? (

        <View style={styles.noProjectSelected}>
          <PackageIcon width={64} height={64} color="#004080" />
          <Text style={styles.noProjectText}>Please select a project to view awaiting GRNs</Text>
          <TouchableOpacity style={styles.selectProjectBtn} onPress={() => setShowProjectDropdown(true)}>
            <Text style={styles.selectProjectBtnText}>Select Project</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={paginatedTasks}
          keyExtractor={(item, index) =>
            `${item.id}-${item.grnNumber}-${index}`
          }
          renderItem={renderGRN}
          style={{ marginRight: 6 }}
          contentContainerStyle={[
            { paddingBottom: insets.bottom },
            paginatedTasks.length === 0 && { flexGrow: 1 }
          ]}
          showsVerticalScrollIndicator={true}
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount(prev =>
                Math.min(prev + 10, filteredAwaitingGRNs.length)
              );
            }
          }}
          onEndReachedThreshold={0.8}
          ListHeaderComponent={
            <>

              {projectId && (
                <View style={styles.alertBanner}>
                  <AlertCircleIcon width={20} height={20} color="#DC2626" />
                  <Text style={styles.alertText}>
                    <Text style={styles.alertBold}>Action Required:</Text>{' '}
                    {filteredAwaitingGRNs.filter(g => g.hoursWaiting >= 24).length} GRNs waiting more than 24 hours for approval
                  </Text>
                </View>
              )}
            </>
          }
          ListFooterComponent={
            hasMore ? (
              <Text style={{ textAlign: 'center', padding: 16, color: '#6B7280' }}>
                Loading more...
              </Text>
            ) : null
          }
          ListEmptyComponent={
            projectId ? (
              <Text style={{ textAlign: 'center', marginTop: 40, color: '#6B7280' }}>
                {searchQuery ? `No records matching "${searchQuery}"` : "No Awaiting GRNs for this project"}
              </Text>
            ) : null
          }
        />
      )}

      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={projectFilter.map((project) => {
          const pid = String(project.projectmastid);
          const count = pendingCountMap[pid] || 0;

          console.log(projectFilter, ";;;;;;;;;;;;;;;;;;;;;;;;")
          console.log(pendingCountMap, "111111111111111111111")
          console.log(pendingCounts, "222222222222222222222")


          return {
            id: pid,
            label: project.projid,
            value: pid,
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
              {/* PROJECT NAME */}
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
    </View>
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
  countBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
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
  filterContainer: {
    marginTop: 8,
  },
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
  filterButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  clearButton: {
    padding: 2,
    marginLeft: 8,
  },
  noProjectSelected: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    width: '100%',
  },
  noProjectText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
    paddingHorizontal: 40,
    alignSelf: 'center',
  },
  selectProjectBtn: {
    backgroundColor: '#004080',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    alignSelf: 'center',
  },
  selectProjectBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  alertBanner: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 8,
    margin: 8,
  },
  alertText: {
    flex: 1,
    fontSize: 12,
    color: '#991B1B',
  },
  alertBold: { fontWeight: '600' },
  grnCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    marginHorizontal: 8,
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  grnHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  grnHeaderLeft: { flex: 1 },
  grnTitleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  grnNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeBlue: { backgroundColor: '#DBEAFE' },
  typeBadgePurple: { backgroundColor: '#F3E8FF' },
  typeBadgeText: { fontSize: 10, fontWeight: '600' },
  typeBadgeTextBlue: { color: '#1D4ED8' },
  typeBadgeTextPurple: { color: '#7C3AED' },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  vehicleNumber: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  vendor: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 8,
  },
  poContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  poBadge: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  poBadgeText: {
    fontSize: 11,
    color: '#374151',
    fontWeight: '500',
  },
  itemBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  itemBadgeText: {
    fontSize: 11,
    color: '#6B7280',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: -3,
  },
  waitingAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 15,
  },
  waitingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 8,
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginTop: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
    paddingVertical: 8,
  },
});
