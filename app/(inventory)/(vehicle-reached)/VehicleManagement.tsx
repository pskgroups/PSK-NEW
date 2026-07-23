import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  StatusBar,
  Platform,
  FlatList,
  BackHandler,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { AlertCircleIcon, ArrowLeftIcon, BikeIcon, CalendarIcon, CheckCircleIcon, ChevronRightIcon, ClockIcon, FilterIcon, PlusIcon, SearchIcon, TrendingUpIcon, TruckIcon } from '@/components/svg';
import { initDB, selectByKey } from '@/services/sqlitedb/db';
import { useCallback } from 'react';
import { createShimmerPlaceholder } from 'react-native-shimmer-placeholder';
import { LinearGradient } from 'expo-linear-gradient';

const ShimmerPlaceholder = createShimmerPlaceholder(LinearGradient);

// ─── Types ────────────────────────────────────────────────────────────────────
export interface VehicleRecord {
  id: string;
  registrationNumber: string;
  vehicleType: '2-wheeler' | '4-wheeler';
  vehicleStatus: 'non-grn' | 'grn';
  driverName?: string;
  driverPhone?: string;
  visitCount: number;
  lastVisit: string;
  hasActiveGRN?: boolean;
  grnNumber?: string;
}

interface VehicleDashboardProps {
  onBack?: () => void;
  onNavigateToVehicleEntry?: () => void;
  onNavigateToVehicleDetails?: (vehicle: VehicleRecord) => void;
}

// ─── Mock data ────────────────────────────────────────────────────────────────
// ─── Mock data (Backup fallback) ─────────────────────────────────────────────
const mockVehiclesPlaceholder: VehicleRecord[] = [
  // ... existing mock data removed for brevity, will use empty list if DB fails
];

// ─── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  count: number;
  label: string;
  icon: React.ReactNode;
  gradientStart: string;
  onPress: () => void;
}

function StatCard({ count, label, icon, gradientStart, onPress }: StatCardProps) {
  return (
    <TouchableOpacity
      style={[styles.statCard, { backgroundColor: gradientStart }]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={styles.statCardInner}>
        <View style={styles.statIconCircle}>{icon}</View>
        <View>
          <Text style={styles.statCount}>{count}</Text>
          <Text style={styles.statLabel}>{label}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Filter Chip ──────────────────────────────────────────────────────────────
interface FilterChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
  activeColor?: string;
  icon?: React.ReactNode;
}

function FilterChip({ label, active, onPress, activeColor = '#003366', icon }: FilterChipProps) {
  return (
    <TouchableOpacity
      style={[
        styles.filterChip,
        active && { backgroundColor: activeColor, borderColor: activeColor },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      {icon}
      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

// ─── Vehicle Card ─────────────────────────────────────────────────────────────
interface VehicleCardProps {
  vehicle: VehicleRecord;
  onPress: () => void;
}

function VehicleCard({ vehicle, onPress }: VehicleCardProps) {
  const is2Wheeler = vehicle.vehicleType === '2-wheeler';
  const isNonGrn = vehicle.vehicleStatus === 'non-grn';

  return (
    <TouchableOpacity style={styles.vehicleCard} onPress={onPress} activeOpacity={0.85}>
      <View style={styles.vehicleCardInner}>
        {/* Icon */}
        <View style={[styles.vehicleIconBg, { backgroundColor: is2Wheeler ? '#DBEAFE' : '#EDE9FE' }]}>
          {is2Wheeler ? (
            <BikeIcon color="#2563EB" width={24} height={24} />
          ) : (
            <TruckIcon color="#7C3AED" width={24} height={24} />
          )}
        </View>

        {/* Info */}
        <View style={styles.vehicleInfo}>
          <View style={styles.vehicleTopRow}>
            <Text style={styles.vehicleRegNum}>{vehicle.registrationNumber}</Text>
            <View
              style={[
                styles.statusPill,
                isNonGrn ? styles.statusNonGrn : styles.statusGrn,
              ]}
            >
              {isNonGrn ? (
                <CheckCircleIcon color="#15803D" width={10} height={10} />
              ) : (
                <AlertCircleIcon color="#B45309" width={10} height={10} />
              )}
              <Text
                style={[
                  styles.statusPillText,
                  isNonGrn ? styles.statusNonGrnText : styles.statusGrnText,
                ]}
              >
                {isNonGrn ? 'Non-GRN' : 'GRN'}
              </Text>
            </View>
          </View>

          <Text style={styles.vehicleType}>{is2Wheeler ? '2-Wheeler' : '4-Wheeler'}</Text>

          <View style={styles.vehicleMeta}>
            <View style={styles.vehicleMetaItem}>
              <ClockIcon color="#9CA3AF" width={11} height={11} />
              <Text style={styles.vehicleMetaText}>
                {new Date(vehicle.lastVisit).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.vehicleMetaItem}>
              <CalendarIcon color="#9CA3AF" width={11} height={11} />
              <Text style={styles.vehicleMetaText}>{vehicle.visitCount} visits</Text>
            </View>
          </View>
        </View>

        {/* Arrow */}
        <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
      </View>
    </TouchableOpacity>
  );
}

// ─── Skeleton Components ─────────────────────────────────────────────────────
function SkeletonStatCard() {
  return (
    <View style={[styles.statCard, { backgroundColor: '#F3F4F6', overflow: 'hidden' }]}>
      <View style={styles.statCardInner}>
        <ShimmerPlaceholder style={styles.statIconCircle} />
        <View style={{ gap: 4 }}>
          <ShimmerPlaceholder style={{ width: 40, height: 20, borderRadius: 4 }} />
          <ShimmerPlaceholder style={{ width: 80, height: 12, borderRadius: 3 }} />
        </View>
      </View>
    </View>
  );
}

function SkeletonVehicleCard() {
  return (
    <View style={styles.vehicleCard}>
      <View style={styles.vehicleCardInner}>
        <ShimmerPlaceholder style={[styles.vehicleIconBg, { borderRadius: 12 }]} />
        <View style={styles.vehicleInfo}>
          <View style={styles.vehicleTopRow}>
            <ShimmerPlaceholder style={{ width: 120, height: 18, borderRadius: 4 }} />
            <ShimmerPlaceholder style={{ width: 70, height: 22, borderRadius: 99 }} />
          </View>
          <ShimmerPlaceholder style={{ width: 80, height: 14, borderRadius: 4, marginTop: 6 }} />
          <View style={[styles.vehicleMeta, { marginTop: 8 }]}>
            <ShimmerPlaceholder style={{ width: 60, height: 12, borderRadius: 3 }} />
            <ShimmerPlaceholder style={{ width: 60, height: 12, borderRadius: 3 }} />
          </View>
        </View>
      </View>
    </View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function VehicleDashboard() {
  const router = useRouter();

  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'grn' | 'non-grn'>('all');
  const [filterType, setFilterType] = useState<'all' | '2-wheeler' | '4-wheeler'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [dashStats, setDashStats] = useState({
    total: 0,
    nongrn: 0,
    grn: 0,
    today: 0
  });

  const fetchVehicles = useCallback(async () => {
    try {
      setIsLoading(true);
      await initDB();

      const mappedStatus = filterStatus === 'all' ? 'All Status' : filterStatus === 'grn' ? 'GRN' : 'Non-GRN';
      const mappedType = filterType === 'all' ? 'All Types' : filterType === '2-wheeler' ? 'Two Wheeler' : 'Four Wheeler';

      // Fetch vehicles list
      const results = selectByKey('select_vehicle_entry_grn', [mappedStatus, mappedStatus, mappedType, mappedType]);

      console.log("RRRRRRRRRRRRRRRRRRRRRRRRRRR",results)
      const mappedVehicles: VehicleRecord[] = results.map((row: any) => ({
        id: row.UNIQUE_ID,
        registrationNumber: row.NUMBER_PLATE,
        vehicleType: row.vehicletype === 'Two Wheeler' ? '2-wheeler' : '4-wheeler',
        vehicleStatus: row.grntype === 'Non-GRN' ? 'non-grn' : 'grn',
        visitCount: Number(row.totalvisit || 0),
        lastVisit: row.CREATED_AT,
        driverName: '', // SQL doesn't return driver info currently
        driverPhone: '',
      }));
      setVehicles(mappedVehicles);

      console.log(' [VehicleDashboard] Fetched vehicles::::::::::::::', mappedVehicles);

      // Fetch dashboard stats
      const statsResults = selectByKey('select_vehicle_entry_dash_status', []);
      console.log(' [VehicleDashboard] Fetched vehicles:', statsResults);

      if (statsResults && statsResults.length > 0) {
        const stats = statsResults[0];
        setDashStats({
          total: Number(stats.TOTALVEHICLE || 0),
          nongrn: Number(stats.nongvehicle || 0),
          grn: Number(stats.grnvehicle || 0),
          today: Number(stats.todayvisit || 0)
        });
      }
    } catch (error) {
      console.error('❌ [VehicleDashboard] Error fetching vehicles:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchVehicles();
    }, [fetchVehicles])
  );

  useEffect(() => {
    fetchVehicles();
  }, [filterStatus, filterType]);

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

  const handleVehicleDetails = (vehicle: VehicleRecord) => {
    router.push({
      pathname: '/(inventory)/(vehicle-reached)/(vehicle-details)/VehicleDetailsScreen',
      params: { vehicle: JSON.stringify(vehicle) },
    })

    // if (onNavigateToVehicleDetails) {
    //   onNavigateToVehicleDetails(vehicle);
    // } else {
    // //   router.push({
    //     pathname: '/vehicle-details',
    //     params: { vehicleId: vehicle.id },
    //   });
    // }
  };

  const handleVehicleEntry = () => {
    router.push({
      pathname: '/(inventory)/(vehicle-reached)/VehicleEntryScreen',
    })
  };

  // Filtered list
  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesSearch =
      vehicle.registrationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vehicle.driverName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || vehicle.vehicleStatus === filterStatus;
    const matchesType = filterType === 'all' || vehicle.vehicleType === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  // console.log('filteredVehicles', filteredVehicles);


  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#003366" />

      {/* Header */}
      <View style={styles.header}>
        {/* Title row */}
        <View style={styles.headerTitleRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
            <ArrowLeftIcon color="#fff" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Vehicle Management</Text>
            <Text style={styles.headerSubtitle}>Track all site entries</Text>
          </View>
        </View>

        {/* Search bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchIcon}>
            <SearchIcon color="#9CA3AF" width={18} height={18} />
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="Search by vehicle number or driver"
            placeholderTextColor="rgba(255,255,255,0.55)"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Statistics */}
        <View style={styles.statsGrid}>
          {isLoading ? (
            <>
              <SkeletonStatCard />
              <SkeletonStatCard />
              <SkeletonStatCard />
              <SkeletonStatCard />
            </>
          ) : (
            <>
              <StatCard
                count={dashStats.total}
                label="Total Vehicles"
                icon={<TruckIcon color="#fff" width={20} height={20} />}
                gradientStart="#2563EB"
                onPress={() => { setFilterStatus('all'); setFilterType('all'); }}
              />
              <StatCard
                count={dashStats.today}
                label="Today's Visits"
                icon={<TrendingUpIcon color="#fff" width={20} height={20} />}
                gradientStart="#16A34A"
                onPress={() => { setFilterStatus('all'); setFilterType('all'); }}
              />
              <StatCard
                count={dashStats.nongrn}
                label="Non-GRN Vehicles"
                icon={<CheckCircleIcon color="#fff" width={20} height={20} />}
                gradientStart="#059669"
                onPress={() => { setFilterStatus('non-grn'); setFilterType('all'); }}
              />
              <StatCard
                count={dashStats.grn}
                label="GRN Vehicles"
                icon={<AlertCircleIcon color="#fff" width={20} height={20} />}
                gradientStart="#D97706"
                onPress={() => { setFilterStatus('grn'); setFilterType('all'); }}
              />
            </>
          )}
        </View>

        {/* Add Vehicle Button */}
        <TouchableOpacity
          style={styles.addVehicleBtn}
          onPress={handleVehicleEntry}
          activeOpacity={0.85}
        >
          <PlusIcon color="#003366" width={20} height={20} />
          <Text style={styles.addVehicleBtnText}>New Vehicle Entry</Text>
        </TouchableOpacity>

        {/* Filters */}
        <View style={styles.filtersSection}>
          <View style={styles.filterLabelRow}>
            <FilterIcon color="#4B5563" width={15} height={15} />
            <Text style={styles.filterLabel}>Filter by:</Text>
          </View>

          {/* Status filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            <FilterChip
              label="All Status"
              active={filterStatus === 'all'}
              onPress={() => setFilterStatus('all')}
            />
            <FilterChip
              label="Non-GRN"
              active={filterStatus === 'non-grn'}
              onPress={() => setFilterStatus('non-grn')}
              activeColor="#16A34A"
              icon={
                filterStatus === 'non-grn' ? (
                  <View style={{ marginRight: 4 }}>
                    <CheckCircleIcon color="#fff" width={13} height={13} />
                  </View>
                ) : (
                  <View style={{ marginRight: 4 }}>
                    <CheckCircleIcon color="#6B7280" width={13} height={13} />
                  </View>
                )
              }
            />
            <FilterChip
              label="GRN"
              active={filterStatus === 'grn'}
              onPress={() => setFilterStatus('grn')}
              activeColor="#D97706"
              icon={
                filterStatus === 'grn' ? (
                  <View style={{ marginRight: 4 }}>
                    <AlertCircleIcon color="#fff" width={13} height={13} />
                  </View>
                ) : (
                  <View style={{ marginRight: 4 }}>
                    <AlertCircleIcon color="#6B7280" width={13} height={13} />
                  </View>
                )
              }
            />
          </ScrollView>

          {/* Type filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            <FilterChip
              label="All Types"
              active={filterType === 'all'}
              onPress={() => setFilterType('all')}
            />
            <FilterChip
              label="2-Wheeler"
              active={filterType === '2-wheeler'}
              onPress={() => setFilterType('2-wheeler')}
              icon={
                filterType === '2-wheeler' ? (
                  <View style={{ marginRight: 4 }}>
                    <BikeIcon color="#fff" width={13} height={13} />
                  </View>
                ) : (
                  <View style={{ marginRight: 4 }}>
                    <BikeIcon color="#6B7280" width={13} height={13} />
                  </View>
                )
              }
            />
            <FilterChip
              label="4-Wheeler"
              active={filterType === '4-wheeler'}
              onPress={() => setFilterType('4-wheeler')}
              icon={
                filterType === '4-wheeler' ? (
                  <View style={{ marginRight: 4 }}>
                    <TruckIcon color="#fff" width={13} height={13} />
                  </View>
                ) : (
                  <View style={{ marginRight: 4 }}>
                    <TruckIcon color="#6B7280" width={13} height={13} />
                  </View>
                )
              }
            />
          </ScrollView>
        </View>

        {/* Vehicle List */}
        <View>
          <Text style={styles.listHeading}>Vehicles ({filteredVehicles.length})</Text>

          {/* Info banner for non-GRN filter */}
          {filterStatus === 'non-grn' && filteredVehicles.length > 0 && (
            <View style={styles.infoBanner}>
              <View style={{ marginTop: 2 }}>
                <AlertCircleIcon color="#92400E" width={18} height={18} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoBannerTitle}>Unknown Vehicles</Text>
                <Text style={styles.infoBannerDesc}>
                  Tap any unknown vehicle to verify Vahan details and start the GRN process
                </Text>
              </View>
            </View>
          )}

          {isLoading ? (
            <View style={styles.vehicleList}>
              <SkeletonVehicleCard />
              <SkeletonVehicleCard />
              <SkeletonVehicleCard />
              <SkeletonVehicleCard />
            </View>
          ) : filteredVehicles.length === 0 ? (
            <View style={styles.emptyState}>
              <TruckIcon color="#D1D5DB" width={48} height={48} />
              <Text style={styles.emptyStateTitle}>No vehicles found</Text>
              <Text style={styles.emptyStateSubtitle}>Try adjusting your filters</Text>
            </View>
          ) : (
            <View style={styles.vehicleList}>
              {filteredVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.registrationNumber}
                  vehicle={vehicle}
                  onPress={() => handleVehicleDetails(vehicle)}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Default export as Expo Router screen ─────────────────────────────────────
// export default function VehicleDashboardScreen() {
//   const router = useRouter();

//   return (
//     <VehicleDashboard
//       onBack={() => router.back()}
//     //   onNavigateToVehicleEntry={() => router.push('/vehicle-entry')}
//     //   onNavigateToVehicleDetails={(vehicle) =>
//     //     router.push({
//     //       pathname: '/vehicle-details',
//     //       params: { vehicleId: vehicle.id },
//     //     })
//     //   }
//     />
//   );
// }

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },

  // ── Header ──────────────────────────────────────
  header: {
    backgroundColor: '#003366',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 44,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  backButton: {
    padding: 4,
    borderRadius: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '500',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    marginTop: 2,
  },

  // ── Search ───────────────────────────────────────
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
  },

  // ── Scroll ───────────────────────────────────────
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
    gap: 16,
  },

  // ── Stats ─────────────────────────────────────────
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '47%',
    borderRadius: 14,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  statCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statCount: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },

  // ── Add button ────────────────────────────────────
  addVehicleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFC107',
    shadowColor: '#FFC107',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  addVehicleBtnText: {
    color: '#003366',
    fontSize: 15,
    fontWeight: '600',
  },

  // ── Filters ───────────────────────────────────────
  filtersSection: {
    gap: 8,
  },
  filterLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#374151',
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#fff',
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#fff',
  },

  // ── List ──────────────────────────────────────────
  listHeading: {
    fontSize: 17,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 10,
  },
  vehicleList: {
    gap: 10,
  },
  vehicleCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    elevation: 2,
  },
  vehicleCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  vehicleIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleInfo: {
    flex: 1,
    gap: 3,
  },
  vehicleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  vehicleRegNum: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
  },
  statusNonGrn: {
    backgroundColor: '#DCFCE7',
  },
  statusGrn: {
    backgroundColor: '#FEF3C7',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusNonGrnText: {
    color: '#15803D',
  },
  statusGrnText: {
    color: '#B45309',
  },
  vehicleType: {
    fontSize: 13,
    color: '#6B7280',
  },
  vehicleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  vehicleMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  vehicleMetaText: {
    fontSize: 11,
    color: '#9CA3AF',
  },

  // ── Info banner ────────────────────────────────────
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  infoBannerTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#78350F',
  },
  infoBannerDesc: {
    fontSize: 12,
    color: '#92400E',
    marginTop: 2,
    lineHeight: 17,
  },

  // ── Empty state ────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
  },
  emptyStateTitle: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '500',
  },
  emptyStateSubtitle: {
    fontSize: 13,
    color: '#9CA3AF',
  },
});
