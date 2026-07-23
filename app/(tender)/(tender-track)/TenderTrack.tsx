import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import {
  ArrowLeftIcon,
  BellIcon,
  UserIcon,
  FileTextIcon,
  ClockIcon,
  CheckCircle2Icon,
  XCircleIcon,
  AlertCircleIcon,
  TrendingUpIcon,
  IndianRupeeIcon,
  FilterIcon,
  SearchIcon,
  PlusIcon,
  CalendarIcon,
  Building2Icon,
  TagIcon,
  GlobeIcon,
} from '@/components/svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { Colors } from '@/constants/Colors';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { refundAmount } from '@/utils/currency';
import { formatDate } from '@/utils/date';

interface TenderTrackProps {
  userName: string;
  onBack: () => void;
  onNavigateToTenderDetail: (tenderId: string) => void;
  onNavigateToNotifications: () => void;
  onNavigateToAddTender?: () => void;
  onNavigateToActiveTenders?: () => void;
  onNavigateToSubmittedTenders?: () => void;
  onNavigateToWonTenders?: () => void;
  onNavigateToLostTenders?: () => void;
  onNavigateToApprovalRequests?: () => void;
}

interface tenderData {
  id: string;
  title: string;
  referenceNo: string;
  department: string;
  estimatedValue: string;
  earnestMoney: string;
  publishDate: string;
  submissionDeadline: string;
  status: string;
  daysLeft: number;
  isUrgent: boolean;
  source: string;
}

export default function TenderTrack({ onNavigateToTenderDetail }: TenderTrackProps) {
  const router = useRouter();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [filterDepartment, setFilterDepartment] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all');
  const [tenderData, setTenderData] = useState<tenderData[]>([]);
  const [loading, setLoading] = useState(true);

  // const tenderData:tenderData[] = selectByKey('select_tender_track_list', []) || [];

  useFocusEffect(
        useCallback(() => {
            setLoading(true);
            try {
                const data:tenderData[] = selectTenderByKey('select_tender_track_list', []) || [];
                setTenderData(data);
            } catch (_) {
                setTenderData([]);
            } finally {
                setLoading(false);
            }
        }, [])
    );

  const stats = useMemo(() => ({
    active: tenderData.filter(t => t.status === 'Active').length,
    submitted: tenderData.filter(t => t.status === 'Submitted').length,
    won: tenderData.filter(t => t.status === 'Won').length,
    lost: tenderData.filter(t => t.status === 'Lost').length,
  }), [tenderData]);

  const filteredTenders = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return tenderData.filter(tender => {
      const matchesStatus = filterStatus === 'all' || tender.status === filterStatus;
      const matchesSearch = tender.title.toLowerCase().includes(q) ||
        tender.referenceNo.toLowerCase().includes(q) ||
        tender.department.toLowerCase().includes(q);
      const matchesDepartment = filterDepartment === 'all' || tender.department === filterDepartment;
      const matchesSource = filterSource === 'all' || tender.source === filterSource;
      return matchesStatus && matchesSearch && matchesDepartment && matchesSource;
    });
  }, [tenderData, filterStatus, searchQuery, filterDepartment, filterSource]);

  // Match stats grid card colors for filter chips (Active, Submitted, Won, Lost)
  const statusChipColors: Record<string, string> = {
    all: Colors.primary,
    Active: '#2563eb',
    Submitted: '#7c3aed',
    Won: '#16a34a',
    Lost: '#dc2626',
  };

  const sourceColors: Record<string, { bg: string; text: string }> = {
    Newspaper: { bg: Colors.orange50, text: Colors.orange700 },
    Department: { bg: Colors.blue100, text: Colors.blue700 },
    Internet: { bg: Colors.purple100, text: Colors.purple700 },
    Portal: { bg: Colors.green100, text: Colors.green700 },
  };
  const defaultSourceStyle = { bg: Colors.gray100, text: Colors.gray700 };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'Active': return { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd', Icon: ClockIcon, iconColor: '#2563eb' };
      case 'Submitted': return { bg: '#f3e8ff', text: '#6d28d9', border: '#c4b5fd', Icon: FileTextIcon, iconColor: '#7c3aed' };
      case 'Won': return { bg: '#dcfce7', text: '#15803d', border: '#86efac', Icon: CheckCircle2Icon  , iconColor: '#16a34a' };
      case 'Lost': return { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5', Icon: XCircleIcon, iconColor: '#dc2626' };
      default: return { bg: '#f3f4f6', text: '#374151', border: '#d1d5db', Icon: FileTextIcon, iconColor: '#6b7280' };
    }
  };

  const renderTenderItem = ({ item: tender }: { item: (typeof tenderData)[0] }) => {
    const config = getStatusConfig(tender.status);
    const { Icon } = config;
    const sc: { bg: string; text: string } = (tender.source && sourceColors[tender.source]) || sourceColors['Portal'] || defaultSourceStyle;
    return (
      <TouchableOpacity style={styles.tenderCard} 
      onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/TenderDetail', params: { tenderId: tender.id } })}>
        <View style={styles.tenderHeader}>
          <View style={styles.tenderTitleSection}>
            <View style={styles.tenderTitleRow}>
              <Text style={styles.tenderTitle}>{tender.title}</Text>
              {tender.isUrgent && <View style={styles.urgentBadge}><Text style={styles.urgentText}>URGENT</Text></View>}
            </View>
            <View style={styles.tenderRefSourceRow}>
              <Text style={styles.tenderRef}>{tender.referenceNo}</Text>
              {tender.source ? (
                <View style={[styles.sourceBadge, { backgroundColor: sc.bg }]}>
                  <Text style={[styles.sourceBadgeText, { color: sc.text }]}>
                    {tender.source.charAt(0).toUpperCase() + tender.source.slice(1)}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: config.bg, borderColor: config.border }]}>
            <Icon width={14} height={14} color={config.iconColor} />
            <Text style={[styles.statusText, { color: config.text }]}>{tender.status}</Text>
          </View>
        </View>

        <View style={styles.tenderMeta}>
          <View style={styles.metaItem}>
            <FileTextIcon width={12} height={12} color="#6b7280" />
            <Text style={styles.metaText} numberOfLines={5}>{tender.department}</Text>
          </View>
        </View>

        <View style={styles.tenderFinancials}>
          <View>
            <Text style={styles.financialLabel}>Estimated Value</Text>
            <View style={styles.amountRow}>
              <IndianRupeeIcon width={12} height={12} color="#003366" />
              <Text style={styles.financialValue}>{refundAmount(tender.estimatedValue? parseFloat(tender.estimatedValue) : 0, 2)}</Text>
            </View>
          </View>
          <View>
            <Text style={styles.financialLabel}>Earnest Money</Text>
            <View style={styles.amountRow}>
              <IndianRupeeIcon width={12} height={12} color="#374151" />
              <Text style={styles.earnestValue}>{refundAmount(tender.earnestMoney? parseFloat(tender.earnestMoney) : 0, 2)}</Text>
            </View>
          </View>
        </View>

        {tender.status === 'Active' && tender.daysLeft !== undefined && (
          <View style={[styles.deadlineBox, { backgroundColor: tender.daysLeft <= 7 ? '#fee2e2' : '#dbeafe', borderColor: tender.daysLeft <= 7 ? '#fca5a5' : '#93c5fd' }]}>
            <View style={styles.deadlineLeft}>
              <ClockIcon width={16} height={16} color={tender.daysLeft <= 7 ? '#dc2626' : '#2563eb'} />
              <View>
                <Text style={styles.deadlineLabel}>Submission Deadline</Text>
                <Text style={[styles.deadlineDate, { color: tender.daysLeft <= 7 ? '#b91c1c' : '#1d4ed8' }]}>{formatDate(tender.submissionDeadline)}</Text>
              </View>
            </View>
            <View style={[styles.daysLeftBadge, { backgroundColor: tender.daysLeft <= 7 ? '#fecaca' : '#bfdbfe' }]}>
              <Text style={[styles.daysLeftText, { color: tender.daysLeft <= 7 ? '#b91c1c' : '#1d4ed8' }]}>{tender.daysLeft} Days</Text>
            </View>
          </View>
        )}

        {tender.status === 'Won' && (
          <View style={styles.wonBox}>
            <TrendingUpIcon width={16} height={16} color="#16a34a" />
            <Text style={styles.wonText}>Tender awarded - Contract execution in progress</Text>
          </View>
        )}
        {tender.status === 'Lost' && (
          <View style={styles.lostBox}>
            <AlertCircleIcon width={16} height={16} color="#dc2626" />
            <Text style={styles.lostText}>Tender not awarded - Review analysis available</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderListEmpty = () => (
    <View style={styles.emptyCard}>
      <FileTextIcon width={48} height={48} color="#d1d5db" />
      <Text style={styles.emptyTitle}>No tenders found</Text>
      <Text style={styles.emptySubtitle}>Try adjusting your filters or search query</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backCircleBtn}>
              <ArrowLeftIcon width={22} height={22} color="#fff" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Tender Track</Text>
              <Text style={styles.headerSubtitle}>Government Tenders & Bids</Text>
            </View>
          </View>
          {/* <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => router.push({ pathname: '/(tender)/(tender-notifications)/TenderNotifications' })} style={styles.iconCircleBtn}>
              <BellIcon width={20} height={20} color="#fff" />
              <View style={styles.notifDot} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconCircleBtn}>
              <UserIcon width={20} height={20} color="#fff" />
            </TouchableOpacity>
          </View> */}
        </View>
      </View>

      {/* Fixed: stats + filters (not in ScrollView) */}
        <View style={styles.fixedSection}>
        <View style={styles.statsGrid}>
          {[
            { label: 'Active', value: stats.active, bg: '#2563eb', Icon: ClockIcon, onPress: () => router.push({ pathname: '/(tender)/(tender-track)/(active-tenders)/ActiveTenders' }) },
            { label: 'Submitted', value: stats.submitted, bg: '#7c3aed', Icon: FileTextIcon, onPress: () => router.push({ pathname: '/(tender)/(tender-track)/(submitted-tenders)/SubmittedTenders' }) },
            { label: 'Won', value: stats.won, bg: '#16a34a', Icon: CheckCircle2Icon, onPress: () => router.push({ pathname: '/(tender)/(tender-track)/(won-tenders)/WonTenders' }) },
            { label: 'Lost', value: stats.lost, bg: '#dc2626', Icon: XCircleIcon, onPress: () => router.push({ pathname: '/(tender)/(tender-track)/(lost-tenders)/LostTenders' }) },
          ].map(({ label, value, bg, Icon, onPress }) => (
            <TouchableOpacity
              key={label}
              style={[styles.statCard, { backgroundColor: bg }]}
              onPress={onPress}
              activeOpacity={0.8}
            >
              <Icon width={20} height={20} color="#fff" />
              <Text style={styles.statValue}>{value}</Text>
              <Text style={styles.statLabel}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Filters card: search + separator + status chips + filter icon + advanced (Source) */}
        <View style={styles.filterCard}>
          <View style={styles.searchRow}>
            <SearchIcon width={20} height={20} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by title, reference no, or department..."
              placeholderTextColor="#9ca3af"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <View style={styles.filterCardSeparator} />

          <View style={styles.filterChipsRow}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterScrollContent}>
              {['all', 'Active', 'Submitted', 'Won', 'Lost'].map(s => {
                const isActive = filterStatus === s;
                const chipColor = statusChipColors[s] || Colors.primary;
                return (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.filterChip,
                      isActive && { backgroundColor: chipColor, borderColor: chipColor },
                    ]}
                    onPress={() => setFilterStatus(s)}
                  >
                    <Text style={[styles.filterChipText, isActive && { color: '#fff' }]}>
                      {s === 'all' ? 'All Tenders' : s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={styles.filterChipsSeparator} />
            <View style={styles.filterIconContainer}>
              <View style={styles.filterDot} />
              <TouchableOpacity
                onPress={() => setShowAdvancedFilters(!showAdvancedFilters)}
                style={[styles.filterIconWrap, showAdvancedFilters && styles.filterIconWrapActive]}
              >
                <FilterIcon width={20} height={20} color={showAdvancedFilters ? '#fff' : '#6b7280'} />
              </TouchableOpacity>
            </View>
          </View>

          {showAdvancedFilters && (
            <View style={styles.advancedPanel}>
              <Text style={styles.filterLabel}>Source</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {['all', 'Newspaper', 'Department', 'Internet', 'Portal'].map(s => (
                  <TouchableOpacity key={s} style={[styles.filterChip, filterSource === s && styles.filterChipActive]} onPress={() => setFilterSource(s)}>
                    <Text style={[styles.filterChipText, filterSource === s && styles.filterChipTextActive]}>{s === 'all' ? 'All Sources' : s}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
        </View>

        {/* FlatList: tenders list */}
        <FlatList
          data={filteredTenders}
          renderItem={renderTenderItem}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={renderListEmpty}
          contentContainerStyle={[styles.content, filteredTenders.length === 0 && styles.listEmptyContainer]}
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
        />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: Colors.primary, padding: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  backCircleBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#fff' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  headerRight: { flexDirection: 'row', gap: 8 },
  iconCircleBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  notifDot: { position: 'absolute', top: 8, right: 8, width: 10, height: 10, borderRadius: 5, backgroundColor: '#ef4444', borderWidth: 2, borderColor: '#fff' },
  fixedSection: { padding: 6, gap: 6 },
  scrollView: { flex: 1 },
  statsGrid: { flexDirection: 'row', gap: 5 },
  statCard: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  statValue: { fontSize: 24, fontWeight: '700', color: '#fff', marginVertical: 4 },
  statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.9)', fontWeight: '500' },
  content: { paddingHorizontal: 8, gap: 5,paddingBottom: 8 },
  listEmptyContainer: { flexGrow: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 10, height: 38 },
  searchInput: { flex: 1, fontSize: 13, color: '#1f2937' },
  filterCard: { backgroundColor: '#fff', borderRadius: 10, padding: 6, borderWidth: 1, borderColor: '#e5e7eb' },
  filterCardSeparator: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 6 },
  filterChipsRow: { flexDirection: 'row', alignItems: 'center' },
  filterScroll: { flex: 1 },
  filterScrollContent: { paddingRight: 2 },
  filterChipsSeparator: { width: 1, height: 18, backgroundColor: '#e5e7eb', marginHorizontal: 2 },
  filterIconContainer: { position: 'relative' },
  filterDot: { position: 'absolute', top: -2, right: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: '#ef4444', zIndex: 1, borderWidth: 2, borderColor: '#fff' },
  filterChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e5e7eb', marginRight: 4 },
  filterIconWrap: { padding: 6, marginLeft: 2, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e5e7eb', justifyContent: 'center', alignItems: 'center' },
  filterIconWrapActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { fontSize: 12, color: '#374151' },
  filterChipTextActive: { color: '#fff' },
  advancedPanel: { marginTop: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  filterLabel: { fontSize: 12, fontWeight: '600', color: '#374151', marginBottom: 4 },
  tenderCard: { backgroundColor: '#fff', borderRadius: 12, padding: 8, borderWidth: 1, borderColor: '#e5e7eb' },
  tenderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  tenderTitleSection: { flex: 1, marginRight: 12 },
  tenderTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 4 },
  tenderTitle: { flex: 1, fontSize: 13, fontWeight: '600', color: '#1f2937', lineHeight: 18 },
  urgentBadge: { backgroundColor: '#dc2626', borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  urgentText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  tenderRef: { fontSize: 12, color: '#9ca3af', },
  tenderRefSourceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  sourceBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  sourceBadgeText: { fontSize: 11, fontWeight: '700' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  tenderMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: '#6b7280' },
  metaDot: { fontSize: 12, color: '#9ca3af' },
  tenderFinancials: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f3f4f6', marginBottom: 10 },
  financialLabel: { fontSize: 11, color: '#9ca3af', marginBottom: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  financialValue: { fontSize: 14, fontWeight: '700', color: '#003366' },
  earnestValue: { fontSize: 14, fontWeight: '700', color: '#374151' },
  deadlineBox: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderRadius: 10, padding: 10 },
  deadlineLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  deadlineLabel: { fontSize: 11, color: '#6b7280' },
  deadlineDate: { fontSize: 12, fontWeight: '600' },
  daysLeftBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  daysLeftText: { fontSize: 12, fontWeight: '700' },
  wonBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#f0fdf4', borderWidth: 1, borderColor: '#86efac', borderRadius: 8, padding: 10 },
  wonText: { fontSize: 12, color: '#15803d', fontWeight: '500' },
  lostBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fca5a5', borderRadius: 8, padding: 10 },
  lostText: { fontSize: 12, color: '#b91c1c', fontWeight: '500' },
  emptyCard: { backgroundColor: '#fff', borderRadius: 12, padding: 32, alignItems: 'center' },
  emptyTitle: { fontSize: 16, color: '#6b7280', marginTop: 12 },
  emptySubtitle: { fontSize: 13, color: '#9ca3af', marginTop: 4 },
});