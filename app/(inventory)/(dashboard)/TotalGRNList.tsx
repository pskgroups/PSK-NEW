import ArrowLeftIcon from '@/components/svg/ArrowLeftIcon';
import CalendarIcon from '@/components/svg/CalendarIcon';
import CheckCircle2Icon from '@/components/svg/CheckCircle2Icon';
import ChevronDownIcon from '@/components/svg/ChevronDownIcon';
import IndianRupeeIcon from '@/components/svg/IndianRupeeIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import TruckIcon from '@/components/svg/TruckIcon';
import UserIcon from '@/components/svg/UserIcon';
import XIcon from '@/components/svg/XIcon';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { refundAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';
import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

interface ApprovedGRN {
  id: string;
  grnNumber: string;
  type: 'Vehicle' | 'Direct Purchase';
  vehicleNumber?: string;
  vendor: string;
  poNumbers: string[];
  itemCount: number;
  approvedTime: string;
  approvedBy: string;
  totalValue: string;
  status: 'approved';
}

export default function TotalGRNList() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [displayCount, setDisplayCount] = useState(10);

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

  const projectFilter =
    user?.mailid && user?.rolename
      ? selectByKey('select_store_management_projid_filter', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
      : [];

  const totalGrnCounts =
    user?.mailid && user?.rolename
      ? selectByKey('select_inventory_dashboard_total_grn_project_count', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
      : [];

  const totalGrnCountMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    totalGrnCounts.forEach((item: any) => {
      const id = String(item.projectmastid ?? item.PROJECTMASTID ?? '');
      const cnt = Number(item.approved ?? item.APPROVED ?? 0);
      if (id) map[id] = cnt;
    });
    return map;
  }, [totalGrnCounts]);

  const rawRows =
    projectId && user?.mailid && user?.rolename
      ? selectByKey('select_inventory_dashboard_total_grn_list', [
        user.mailid,
        projectId,
        user.rolename,
        user.rolename,
        user.mailid,
      ]) || []
      : [];

  const totalGrnList: ApprovedGRN[] = rawRows.map((r: any, idx: number) => ({
    id: `${String(r.grnbasicid ?? r.GRNBASICID ?? idx)}_${String(r.pono ?? r.PONO ?? idx)}`,
    grnNumber: String(r.grnno ?? r.GRNNO ?? ''),
    type: 'Vehicle',
    vehicleNumber: r.vehicleno ?? r.VEHICLENO ?? '',
    vendor: String(r.supplier ?? r.SUPPLIER ?? ''),
    poNumbers: r.pono || r.PONO ? [String(r.pono ?? r.PONO)] : [],
    itemCount: Number(r.totnomitem ?? r.TOTNOMITEM) || 0,
    approvedTime: String(r.grndate ?? r.GRNDATE ?? ''),
    approvedBy: r.createdby ?? r.CREATEDBY ?? r.approvedby ?? '',
    totalValue: String(r.totamount ?? r.TOTAMOUNT ?? 0),
    status: 'approved',
  }));

  const paginatedTasks = totalGrnList.slice(0, displayCount);
  const hasMore = totalGrnList.length > displayCount;

  const totalApprovedValue = totalGrnList.reduce((sum, grn) => sum + (Number(grn.totalValue) || 0), 0);

  useEffect(() => {
    setDisplayCount(10);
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

  const renderItem = ({ item, index }: { item: ApprovedGRN; index: number }) => (
    <TouchableOpacity
      style={styles.grnCard}
      activeOpacity={1}
    >
      <View style={styles.grnHeader}>
        <View style={styles.grnHeaderLeft}>
          <View style={styles.grnTitleRow}>
            <Text style={styles.grnNumber}>{index + 1}.{item.grnNumber}</Text>
            <View style={[styles.typeBadge, item.type === 'Vehicle' ? styles.typeBadgeBlue : styles.typeBadgePurple]}>
              <Text style={[styles.typeBadgeText, item.type === 'Vehicle' ? styles.typeBadgeTextBlue : styles.typeBadgeTextPurple]}>
                {item.type}
              </Text>
            </View>
          </View>
          {item.vehicleNumber && (
            <View style={styles.vehicleRow}>
              <TruckIcon width={16} height={16} color="#6B7280" />
              <Text style={styles.vehicleNumber}>{item.vehicleNumber}</Text>
            </View>
          )}
        </View>
        {/* <ChevronRightIcon width={20} height={20} color="#9CA3AF" /> */}
      </View>

      <Text style={styles.vendor}>{item.vendor}</Text>

      <View style={styles.poContainer}>
        <View style={styles.itemBadge}>
          <Text style={styles.itemBadgeText}>{item.itemCount} items</Text>
        </View>
      </View>

      <View style={styles.amountContainer}>
        <IndianRupeeIcon width={16} height={16} color="#008236" />
        <Text style={styles.totalValue}>{refundAmount(Number(item.totalValue) || 0)}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.footerItem}>
          <CalendarIcon width={12} height={12} color="#6B7280" />
          <Text style={styles.footerText}>{formatDate(item.approvedTime)}</Text>
        </View>

        {item.approvedBy && (
          <View style={styles.footerItem}>
            <UserIcon width={12} height={12} color="#6B7280" />
            <Text style={styles.footerText}>{item.approvedBy}</Text>

          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Total GRN&apos;s</Text>
            {/* <Text style={styles.headerSubtitle}>All approved GRNs</Text> */}
          </View>
          {totalGrnList.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{totalGrnList.length}</Text>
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
              <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                <XIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
              </TouchableOpacity>
            ) : (
              <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.8)" />
            )}
          </TouchableOpacity>
        </View>
      </View>


      {!projectId ? (
        <View style={styles.noProjectSelected}>
          <PackageIcon width={64} height={64} color="#004080" />
          <Text style={styles.noProjectText}>Please select a project to view total GRNs</Text>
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
          keyExtractor={(item, index) => `${item.id}_${index}`}
          renderItem={renderItem}
          style={{ marginRight: 6 }}
          contentContainerStyle={[
            { paddingBottom: insets.bottom },
            paginatedTasks.length === 0 && { flexGrow: 1 }
          ]}
          showsVerticalScrollIndicator={true}
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount(prev => Math.min(prev + 10, totalGrnList.length));
            }
          }}
          onEndReachedThreshold={0.8}
          ListHeaderComponent={
            <>

              {projectId && totalGrnList.length > 0 && (
                <View style={styles.summaryCard}>
                  <View style={styles.summaryHeader}>
                    <View style={styles.iconCircle}>
                      <CheckCircle2Icon width={24} height={24} color="#FFFFFF" />
                    </View>
                    <View>
                      <Text style={styles.summaryLabel}>Total GRN Value</Text>
                      <View style={styles.amountContainerSmall}>
                        <IndianRupeeIcon width={19} height={19} color="#008236" />
                        <Text style={styles.summaryValue}>{refundAmount(totalApprovedValue)}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}
            </>
          }
          ListEmptyComponent={
            projectId ? (
              <View style={styles.emptyState}>
                <PackageIcon width={64} height={64} color="#004080" />
                <Text style={styles.emptyTitle}>No GRNs Found</Text>
                <Text style={styles.emptyText}>There are no GRN records for this project.</Text>
              </View>
            ) : null
          }
          ListFooterComponent={
            hasMore ? (
              <Text style={{ textAlign: 'center', padding: 16, color: '#6B7280' }}>
                Loading more...
              </Text>
            ) : null
          }
        />

      )}

      <DropdownModal
        visible={showProjectDropdown}
        onClose={() => setShowProjectDropdown(false)}
        items={projectFilter.map((project) => ({
          id: String(project.projectmastid),
          label: project.projid,
          value: String(project.projectmastid),
          approved_count: totalGrnCountMap[String(project.projectmastid)] || 0,
        }))}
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
              {/* LEFT SIDE COUNT */}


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
                    item.approved_count > 0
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
                      item.approved_count > 0
                        ? '#FFFFFF'
                        : '#6B7280',
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {item.approved_count}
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
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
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
  filterButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    flex: 1,
  },
  clearButton: { padding: 2, marginLeft: 8 },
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
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 8,
    margin: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#008236',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#008236',
    marginTop: -2,
  },
  grnCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#008236',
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
    marginBottom: 8,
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
  },
  vehicleNumber: {
    fontSize: 14,
    color: '#6B7280',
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
    marginBottom: 8,
  },
  itemBadge: {
    backgroundColor: '#008236',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#008236',
  },
  itemBadgeText: {
    fontSize: 11,
    color: '#FFFFFF',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  amountContainerSmall: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#008236',
    marginTop: -3,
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
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 20,
    width: '100%',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
    alignSelf: 'center',
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    paddingHorizontal: 40,
    alignSelf: 'center',
  },
});