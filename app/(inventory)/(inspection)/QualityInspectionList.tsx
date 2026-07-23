import {
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
  XCircleIcon,
  XIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ToastContainer, useToast } from "../../../components/ui/toast";
import { useRouter } from 'expo-router';
import { useRolePermissions } from "@/hooks/useRolePermissions";



interface QualityInspectionListProps {
  hidden?: boolean;
}

type StatusFilter = 'all' | 'pending' | 'passed' | 'failed';

interface QualityProjectFilterInterface {
  projectmastid: string;
  projid: string;
  pcount: number;
}

interface Inspection {
  id: string;
  qcid: string;
  grnNumber: string;
  materialName: string;
  quantity: string;
  unit: string;
  status: 'pending' | 'passed' | 'failed';
  inspectionDate: string;
  inspector: string;
  vendor: string;
  itemmasterid: string;
  grndate: string;
}

export default function QualityInspectionList({ hidden = false }: QualityInspectionListProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();
  const [QultInspItems, setQultInspItems] = useState<Inspection[]>([]);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadingInspections, setLoadingInspections] = useState(false);
  const [selectedProjectLabel, setSelectedProjectLabel] = useState<string | null>(null);
  const ITEMS_PER_PAGE = 10;

  const { hasPermission } = useRolePermissions();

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

  const { toasts, showToast, removeToast } = useToast();


  const projectFilter = useMemo(() => {
    if (!user) return [];

    return (selectByKey('select_Quality_project_filter', [
      // return selectByKey('select_store_management_projid_filter', [
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
    ]) as QualityProjectFilterInterface[]) || [];
  }, [user]);

  const fetchInspections = useCallback(() => {
    if (!projectId) {
      setLoadingInspections(false);
      setQultInspItems([]);
      return;
    }
    setLoadingInspections(true);
    setQultInspItems([]);

    // Let UI render loading state before querying local DB.
    setTimeout(() => {
      const items = selectByKey('select_Quality_inspection_reports', [
        user?.mailid,
        projectId,
        user?.rolename,
        user?.rolename,
        user?.mailid,
      ]) as Inspection[];

      console.log('Fetched inspections:', items);
      // console.log('selected projectId', projectId);

      setQultInspItems(items || []);
      setLoadingInspections(false);
    }, 0);
  }, [projectId, user]);

  useEffect(() => {
    fetchInspections();
  }, [fetchInspections]);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, projectId]);

  const getStatusStyle = (status: string) => {
    switch (String(status ?? '').toLowerCase()) {
      case 'passed': return { bg: '#D1FAE5', text: '#047857', border: '#6EE7B7' };
      case 'failed': return { bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
      case 'pending': return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
      default: return { bg: '#F3F4F6', text: '#6B7280', border: '#E5E7EB' };
    }
  };

  const getStatusIcon = (status: string) => {
    switch (String(status ?? '').toLowerCase()) {
      case 'passed': return <CheckCircle2Icon width={16} height={16} color="#047857" />;
      case 'failed': return <XCircleIcon width={16} height={16} color="#B91C1C" />;
      case 'pending': return <XCircleIcon width={16} height={16} color="#B45309" />;
      default: return null;
    }
  };

  const searchedInspections = useMemo(() => {
    return QultInspItems.filter(inspection => {
      const search = searchTerm?.toLowerCase() ?? '';
      return (
        inspection?.grnNumber?.toLowerCase().includes(search) ||
        inspection?.materialName?.toLowerCase().includes(search) ||
        inspection?.vendor?.toLowerCase().includes(search)
      );
    });
  }, [QultInspItems, searchTerm]);

  const filteredInspections = useMemo(() => {
    return searchedInspections.filter(inspection => {
      return (
        statusFilter === 'all' ||
        inspection?.status?.toLowerCase() === statusFilter.toLowerCase()
      );
    });
  }, [searchedInspections, statusFilter]);

  const statusCounts = useMemo(() => {
    return searchedInspections.reduce(
      (acc, item) => {
        const status = item?.status?.toLowerCase();
        if (status === 'pending') acc.pending++;
        else if (status === 'passed') acc.passed++;
        else if (status === 'failed') acc.failed++;
        acc.all++;
        return acc;
      },
      { all: 0, pending: 0, passed: 0, failed: 0 }
    );
  }, [searchedInspections]);

  const paginatedData = filteredInspections.slice(0, page * ITEMS_PER_PAGE);

  const loadMore = () => {
    if (loadingMore) return;
    if (paginatedData.length < filteredInspections.length) {
      setLoadingMore(true);
      setTimeout(() => {
        setPage(prev => prev + 1);
        setLoadingMore(false);
      }, 300);
    }
  };

  const handleProjectSelect = useCallback((item: any) => {
    if (item) {
      const selectedId = typeof item === 'string' ? item : (item.value || item.id);
      setProjectId(selectedId ? String(selectedId) : null);
      setSelectedProjectLabel(
        typeof item === 'object' ? (item.label ?? item.projid ?? null) : null
      );
      setLoadingInspections(true);
      setQultInspItems([]);
      setSearchTerm('');
      setStatusFilter('all');
    } else {
      setProjectId(null);
      setSelectedProjectLabel(null);
      setLoadingInspections(false);
      setQultInspItems([]);
    }
    setShowProjectDropdown(false);
  }, []);

  const handleClearProject = useCallback((e: any) => {
    e.stopPropagation();
    setProjectId(null);
    setSelectedProjectLabel(null);
    setLoadingInspections(false);
    setQultInspItems([]);
  }, []);

  const selectedProjectName = useMemo(() => {
    if (!projectId) return null;
    if (selectedProjectLabel) return selectedProjectLabel;
    return projectFilter.find((p: QualityProjectFilterInterface) => String(p.projectmastid) === projectId)?.projid ?? null;
  }, [projectId, selectedProjectLabel, projectFilter]);

  const renderItem = ({ item }: { item: Inspection }) => {

    const statusStyle = getStatusStyle(item.status);
    return (
      <TouchableOpacity onPress={() => {
        if (item.status?.toLowerCase() === 'pending' && hasPermission('QC', 'QC-IPENDINGDE')) {
          if (!projectId) {
            showToast('Please select a project first', 'error');
            return;
          }
          router.push({
            pathname: '/(inventory)/(inspection)/QualityInspectionEntryList',
            params: {
              selectedProjectId: projectId,
              grndetailId: item.id,
              initialStep: '2',
            },
          });
        } else if (
          (item.status?.toLowerCase() === 'all' && hasPermission('QC', 'QC-IALLDETAIL')) ||
          (item.status?.toLowerCase() === 'passed' && hasPermission('QC', 'QC-PASSEDDE')) ||
          (item.status?.toLowerCase() === 'failed' && hasPermission('QC', 'QC-FAILEDDE'))
        ) {
          const inspectId = item.itemmasterid + '~' + item.grnNumber;
          router.push({
            pathname: '/(inventory)/(inspection)/QualityInspectionDetail',
            params: { InspectionId: inspectId },
          });
        }
      }}>

        <Card style={styles.inspectionCard}>
          <View style={styles.inspectionHeader}>
            <View style={styles.inspectionHeaderLeft}>
              <View style={styles.inspectionIdRow}>
                {item.status?.toLowerCase() !== 'pending' ? (
                  <Text style={styles.inspectionId}>{item?.qcid ?? ''}</Text>
                ) : null}
              </View>
              <Text style={styles.inspectionGrn}>{item.grnNumber}</Text>
              <Text style={styles.inspectionMaterial}>{item.materialName}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
              <View style={styles.statusBadgeContent}>
                {getStatusIcon(item.status)}
                <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>{item.status.toUpperCase()}</Text>
              </View>
            </View>
          </View>

          <View style={styles.inspectionDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Quantity</Text>
              <Text style={styles.detailValue}>{parseFloat(item.quantity).toFixed(3)} {item.unit}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Date</Text>
              <View style={styles.detailValueRow}>
                <CalendarIcon color="#6B7280" width={12} height={12} />
                {item.inspectionDate || item.grndate ? (
                  <Text style={styles.detailValue}>{item.status?.toLowerCase() === 'pending' ? formatDate(item.grndate) : formatDate(item.inspectionDate)}</Text>
                ) : (
                  <Text style={styles.detailValue}>Not Available</Text>
                )}
              </View>
            </View>
            <View style={styles.detailRowFull}>
              <Text style={styles.detailLabel}>Vendor</Text>
              <Text style={styles.detailValue}>{item.vendor}</Text>
            </View>

            {item.status?.toLowerCase() !== 'pending' ? (
              <View style={styles.detailRowFull}>
                <Text style={styles.detailLabel}>Inspector</Text>
                <View style={styles.detailValueRow}>
                  <UserIcon color="#6B7280" width={12} height={12} />
                  <Text style={styles.detailValue}>{item.inspector}</Text>
                </View>
              </View>
            ) : null}
          </View>
        </Card>
      </TouchableOpacity>
    );
  };

  // console.log("🔍 [QUALITY INSPECTION LIST] QultInspItems:", paginatedData);


  return (
    <View style={[styles.container, hidden && { display: 'none' }]}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Quality Inspection</Text>
            <Text style={styles.headerSubtitle}>
              {projectId
                ? (loadingInspections ? 'Loading inspections...' : `${filteredInspections.length} inspections`)
                : 'Select a project'}
            </Text>
          </View>
          {/* {projectId && ( */}
          {/* <Button onPress={() => router.push({
            pathname: '/(inventory)/(inspection)/QualityInspectionEntryList',
            params: { selectedProjectId: projectId || '' }
          })} variant="default" style={styles.newButton}>
            <View style={styles.newButtonContent}>
              <PlusIcon color="#FFFFFF" width={20} height={20} />
              <Text style={styles.newButtonText}>New</Text>
            </View>
          </Button> */}
          {/* )} */}
        </View>

        <View style={styles.filterContainer}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowProjectDropdown(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {projectId
                ? (loadingInspections && !selectedProjectName ? 'Loading project...' : (selectedProjectName ?? 'Select Project'))
                : 'Select Project'}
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

      {projectId ? (
        <>
          <View style={styles.searchSection}>
            {/* Pending / Passed / Failed filter cards */}
            {loadingInspections ? (
              <View style={styles.statCardsLoading}>
                <ActivityIndicator size="small" color="#004080" />
                <Text style={styles.filterChipsLoadingText}>Loading counts...</Text>
              </View>
            ) : (
              <View style={styles.statCardsRow}>
                {([
                  ...(hasPermission('QC', 'QC-IPENDING') ? (['pending'] as const) : []),
                  ...(hasPermission('QC', 'QC-PASSED') ? (['passed'] as const) : []),
                  ...(hasPermission('QC', 'QC-FAILED') ? (['failed'] as const) : []),
                ] as StatusFilter[]).map((status) => {
                  const isActive = statusFilter === status;
                  const s = getStatusStyle(status);
                  return (
                    <TouchableOpacity
                      key={status}
                      activeOpacity={0.8}
                      // Tap to filter; tap the active card again to clear back to All.
                      onPress={() => setStatusFilter(isActive ? 'all' : status)}
                      style={[
                        styles.statCard,
                        { borderColor: s.border },
                        isActive && { backgroundColor: s.bg, borderWidth: 2 },
                      ]}
                    >
                      <Text style={[styles.statCardCount, { color: s.text }]}>{statusCounts[status]}</Text>
                      <View style={styles.statCardLabelRow}>
                        {getStatusIcon(status)}
                        <Text style={[styles.statCardLabel, { color: s.text }]}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            <View style={styles.searchContainer}>
              <View style={styles.searchIcon}>
                <SearchIcon color="#9CA3AF" width={20} height={20} />
              </View>
              <TextInput
                placeholder="Search by GRN, material, vendor..."
                value={searchTerm}
                onChangeText={setSearchTerm}
                style={[styles.searchInput, loadingInspections && styles.searchInputDisabled]}
                placeholderTextColor="#9CA3AF"
                editable={!loadingInspections}
              />
            </View>

          </View>

          {loadingInspections ? (
            <View style={styles.listLoadingContainer}>
              <Card style={styles.emptyCard}>
                <ActivityIndicator size="large" color="#004080" />
                <Text style={styles.emptyText}>Loading inspections...</Text>
                <Text style={styles.emptySubtext}>Please wait while data is being fetched</Text>
              </Card>
            </View>
          ) : (
            <FlatList
              data={paginatedData}
              keyExtractor={(item, index) => item.id + index.toString()}
              renderItem={renderItem}
              onEndReached={loadMore}
              showsVerticalScrollIndicator={true}
              onEndReachedThreshold={0.5}
              style={{ marginRight: 6, flex: 1 }}
              contentContainerStyle={{ paddingBottom: insets.bottom + 20, padding: 8 }}
              ListEmptyComponent={
                <Card style={styles.emptyCard}>
                  <PackageIcon color="#D1D5DB" width={64} height={64} />
                  <Text style={styles.emptyText}>No inspections found</Text>
                  <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
                </Card>
              }
              ListFooterComponent={
                loadingMore ? (
                  <ActivityIndicator style={{ marginVertical: 20 }} color="#004080" />
                ) : null
              }
            />
          )}
        </>
      ) : (
        <View style={styles.noProjectSelected}>
          <PackageIcon width={64} height={64} color="#004080" />
          <Text style={styles.noProjectText}>Please select a project to view quality inspections</Text>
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
        items={projectFilter.map((project: QualityProjectFilterInterface) => ({
          id: String(project.projectmastid),
          label: project.projid,
          value: String(project.projectmastid),
          pcount: project.pcount,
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
            {item.pcount !== undefined && item.pcount !== null && (
              <View style={styles.projectPendingBadge}>
                <Text style={styles.projectPendingCountText}>{item.pcount}</Text>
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
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 12 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  newButton: { height: 36, paddingHorizontal: 12, backgroundColor: 'rgba(255,255,255,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  newButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  newButtonText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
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
  searchSection: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E5E7EB', paddingVertical: 12 },
  searchContainer: { position: 'relative', paddingHorizontal: 16, marginBottom: 12 },
  searchIcon: {
    position: 'absolute',
    left: 28,
    top: '50%',
    marginTop: -10,
    zIndex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInput: { height: 44, backgroundColor: '#F3F4F6', borderRadius: 8, paddingLeft: 44, paddingRight: 16, fontSize: 14, borderWidth: 1, borderColor: '#E5E7EB', color: '#1F2937' },
  searchInputDisabled: { opacity: 0.6 },
  filterChips: { paddingHorizontal: 16 },
  filterChipsLoading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  filterChipsLoadingText: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  statCardsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, marginBottom: 12 },
  statCardsLoading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  statCardCount: { fontSize: 22, fontWeight: '800' },
  statCardLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  statCardLabel: { fontSize: 12, fontWeight: '700' },
  listLoadingContainer: { flex: 1, padding: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8, borderWidth: 1, borderColor: 'transparent' },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#4B5563' },
  inspectionCard: { padding: 16, marginBottom: 12, borderRadius: 12, borderLeftWidth: 4, borderLeftColor: '#004080' },
  inspectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  inspectionHeaderLeft: { flex: 1, marginRight: 8 },
  inspectionIdRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  inspectionId: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
  inspectionGrn: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  inspectionMaterial: { fontSize: 15, fontWeight: '600', color: '#004080' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  statusBadgeContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusBadgeText: { fontSize: 10, fontWeight: '700' },
  inspectionDetails: { gap: 10 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  detailRowFull: { gap: 4 },
  detailLabel: { fontSize: 13, color: '#6B7280' },
  detailValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  detailValueRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyCard: { padding: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 12, marginTop: 20 },
  emptyText: { fontSize: 16, fontWeight: '700', color: '#4B5563', marginTop: 16 },
  emptySubtext: { fontSize: 14, color: '#9CA3AF', marginTop: 4 },
  noProjectSelected: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 100 },
  noProjectText: { fontSize: 16, color: '#6B7280', textAlign: 'center', marginTop: 20, marginBottom: 24, paddingHorizontal: 40 },
  selectProjectBtn: { backgroundColor: '#004080', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  selectProjectBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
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