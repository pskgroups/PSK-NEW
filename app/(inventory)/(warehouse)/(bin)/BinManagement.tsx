import {
  ArrowLeftIcon,
  ChevronRightIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
interface BinManagementProps {
  warehouseId: string;
  onBack: () => void;
  onNavigateToBinDetail: (binId: string) => void;
  onNavigateToCreateBin?: () => void;
}

interface Bin {
  id: string;
  binCode: string;
  zone: string;
  row: number;
  column: number;
  level: number;
  capacity: number;
  usedCapacity: number;
  materialName?: string;
  materialQuantity?: number;
  unit?: string;
  status: 'empty' | 'partial' | 'full' | 'reserved' | 'maintenance';
  lastUpdated: string;
}

export default function BinManagement({
  warehouseId,
  onBack,
  onNavigateToBinDetail,
  onNavigateToCreateBin
}: BinManagementProps) {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Mock data
  const warehouseName = 'Main Warehouse - TIDEL Park';
  const zones = ['A', 'B', 'C', 'D'];

  const bins: Bin[] = [
    {
      id: 'BIN001',
      binCode: 'A-01-01',
      zone: 'A',
      row: 1,
      column: 1,
      level: 1,
      capacity: 50,
      usedCapacity: 48,
      materialName: 'TMT Bars - 12mm',
      materialQuantity: 250,
      unit: 'Nos',
      status: 'full',
      lastUpdated: '27/01/2026 10:30 AM'
    },
    {
      id: 'BIN002',
      binCode: 'A-01-02',
      zone: 'A',
      row: 1,
      column: 2,
      level: 1,
      capacity: 50,
      usedCapacity: 25,
      materialName: 'Portland Cement',
      materialQuantity: 120,
      unit: 'Bags',
      status: 'partial',
      lastUpdated: '26/01/2026 04:15 PM'
    },
    {
      id: 'BIN003',
      binCode: 'A-01-03',
      zone: 'A',
      row: 1,
      column: 3,
      level: 1,
      capacity: 50,
      usedCapacity: 0,
      status: 'empty',
      lastUpdated: '25/01/2026 02:00 PM'
    },
    {
      id: 'BIN004',
      binCode: 'B-01-01',
      zone: 'B',
      row: 1,
      column: 1,
      level: 1,
      capacity: 60,
      usedCapacity: 15,
      materialName: 'Steel Plates',
      materialQuantity: 45,
      unit: 'Kg',
      status: 'partial',
      lastUpdated: '26/01/2026 11:20 AM'
    },
    {
      id: 'BIN005',
      binCode: 'B-01-02',
      zone: 'B',
      row: 1,
      column: 2,
      level: 1,
      capacity: 60,
      usedCapacity: 60,
      materialName: 'Ready Mix Concrete',
      materialQuantity: 180,
      unit: 'Cum',
      status: 'reserved',
      lastUpdated: '27/01/2026 08:00 AM'
    },
    {
      id: 'BIN006',
      binCode: 'C-01-01',
      zone: 'C',
      row: 1,
      column: 1,
      level: 1,
      capacity: 45,
      usedCapacity: 40,
      materialName: 'M-Sand',
      materialQuantity: 850,
      unit: 'Kg',
      status: 'full',
      lastUpdated: '27/01/2026 11:15 AM'
    }
  ];

  // Filter bins
  const filteredBins = bins.filter(bin => {
    const matchesSearch = bin.binCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bin.materialName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      false;
    const matchesZone = selectedZone === 'all' || bin.zone === selectedZone;
    const matchesStatus = selectedStatus === 'all' || bin.status === selectedStatus;

    return matchesSearch && matchesZone && matchesStatus;
  });

  // Calculate statistics
  const stats = {
    total: bins.length,
    empty: bins.filter(b => b.status === 'empty').length,
    partial: bins.filter(b => b.status === 'partial').length,
    full: bins.filter(b => b.status === 'full').length,
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'empty':
        return styles.statusBadgeEmpty;
      case 'partial':
        return styles.statusBadgePartial;
      case 'full':
        return styles.statusBadgeFull;
      case 'reserved':
        return styles.statusBadgeReserved;
      case 'maintenance':
        return styles.statusBadgeMaintenance;
      default:
        return styles.statusBadgeEmpty;
    }
  };

  const getBorderColor = (status: string) => {
    switch (status) {
      case 'empty':
        return '#9CA3AF';
      case 'partial':
        return '#3B82F6';
      case 'full':
        return '#10B981';
      case 'reserved':
        return '#F59E0B';
      case 'maintenance':
        return '#EF4444';
      default:
        return '#9CA3AF';
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Bin Management</Text>
            <Text style={styles.headerSubtitle}>{warehouseName}</Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{filteredBins.length}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={{ ...styles.contentContainer, paddingBottom: insets.bottom }}>
        {/* Statistics Cards */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCardEmpty}>
            <Text style={styles.statValue}>{stats.empty}</Text>
            <Text style={styles.statLabel}>Empty</Text>
          </Card>
          <Card style={styles.statCardPartial}>
            <Text style={styles.statValueBlue}>{stats.partial}</Text>
            <Text style={styles.statLabelBlue}>Partial</Text>
          </Card>
          <Card style={styles.statCardFull}>
            <Text style={styles.statValueGreen}>{stats.full}</Text>
            <Text style={styles.statLabelGreen}>Full</Text>
          </Card>
        </View>

        {/* Search and Filters */}
        <Card style={styles.filterCard}>
          {/* Search */}
          <View style={styles.searchContainer}>
            <View style={styles.searchIconWrapper}>
              <SearchIcon width={20} height={20} color="#9CA3AF" />
            </View>
            <Input
              placeholder="Search bin code or material..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchInput}
            />
          </View>

          {/* Filters */}
          <View style={styles.filtersContainer}>
            {/* Zone Filter */}
            <View>
              <Text style={styles.filterLabel}>Filter by Zone</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                <View style={styles.filterButtons}>
                  <Button
                    onPress={() => setSelectedZone('all')}
                    style={[styles.filterButton, selectedZone === 'all' && styles.filterButtonActive]}
                  >
                    <Text style={[styles.filterButtonText, selectedZone === 'all' && styles.filterButtonTextActive]}>All</Text>
                  </Button>
                  {zones.map(zone => (
                    <Button
                      key={zone}
                      onPress={() => setSelectedZone(zone)}
                      style={[styles.filterButton, selectedZone === zone && styles.filterButtonActive]}
                    >
                      <Text style={[styles.filterButtonText, selectedZone === zone && styles.filterButtonTextActive]}>Zone {zone}</Text>
                    </Button>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Status Filter */}
            <View>
              <Text style={styles.filterLabel}>Filter by Status</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
                <View style={styles.filterButtons}>
                  <Button
                    onPress={() => setSelectedStatus('all')}
                    style={[styles.filterButton, selectedStatus === 'all' && styles.filterButtonActive]}
                  >
                    <Text style={[styles.filterButtonText, selectedStatus === 'all' && styles.filterButtonTextActive]}>All</Text>
                  </Button>
                  <Button
                    onPress={() => setSelectedStatus('empty')}
                    style={[styles.filterButton, selectedStatus === 'empty' && styles.filterButtonActive]}
                  >
                    <Text style={[styles.filterButtonText, selectedStatus === 'empty' && styles.filterButtonTextActive]}>Empty</Text>
                  </Button>
                  <Button
                    onPress={() => setSelectedStatus('partial')}
                    style={[styles.filterButton, selectedStatus === 'partial' && styles.filterButtonActive]}
                  >
                    <Text style={[styles.filterButtonText, selectedStatus === 'partial' && styles.filterButtonTextActive]}>Partial</Text>
                  </Button>
                  <Button
                    onPress={() => setSelectedStatus('full')}
                    style={[styles.filterButton, selectedStatus === 'full' && styles.filterButtonActive]}
                  >
                    <Text style={[styles.filterButtonText, selectedStatus === 'full' && styles.filterButtonTextActive]}>Full</Text>
                  </Button>
                </View>
              </ScrollView>
            </View>
          </View>
        </Card>

        {/* Create New Bin Button */}
        {onNavigateToCreateBin && (
            <Button
              onPress={onNavigateToCreateBin}
              style={styles.createButton}
            >
              <PlusIcon width={20} height={20} color="#003366" />
              <Text style={styles.createButtonText}>Create New Bin</Text>
            </Button>
        )}

        {/* Bins List */}
        <View>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Bins ({filteredBins.length})</Text>
          </View>

          <View style={styles.binsList}>
            {filteredBins.map((bin) => {
              const utilizationPercent = Math.round((bin.usedCapacity / bin.capacity) * 100);

              return (
                <TouchableOpacity
                  key={bin.id}
                  onPress={() => onNavigateToBinDetail(bin.id)}
                >
                  <Card style={[styles.binCard, { borderLeftColor: getBorderColor(bin.status) }]}>
                    {/* Header */}
                    <View style={styles.binHeader}>
                      <View style={styles.binHeaderLeft}>
                        <View style={styles.binTitleRow}>
                          <Text style={styles.binCode}>{bin.binCode}</Text>
                          <View style={getStatusBadgeStyle(bin.status)}>
                            <Text style={styles.statusBadgeText}>{bin.status.toUpperCase()}</Text>
                          </View>
                        </View>

                        {/* Location Info */}
                        <View style={styles.locationInfo}>
                          <Text style={styles.locationText}>Zone: <Text style={styles.locationBold}>{bin.zone}</Text></Text>
                          <Text style={styles.locationText}>Row: <Text style={styles.locationBold}>{bin.row}</Text></Text>
                          <Text style={styles.locationText}>Col: <Text style={styles.locationBold}>{bin.column}</Text></Text>
                          <Text style={styles.locationText}>Level: <Text style={styles.locationBold}>{bin.level}</Text></Text>
                        </View>

                        {/* Material Info */}
                        {bin.materialName && (
                          <View style={styles.materialInfo}>
                            <View style={styles.materialRow}>
                              <PackageIcon width={16} height={16} color="#2563EB" />
                              <View style={styles.materialTextContainer}>
                                <Text style={styles.materialName}>{bin.materialName}</Text>
                                <Text style={styles.materialQty}>
                                  Quantity: <Text style={styles.materialQtyBold}>{bin.materialQuantity} {bin.unit}</Text>
                                </Text>
                              </View>
                            </View>
                          </View>
                        )}

                        <Text style={styles.lastUpdated}>
                          Last updated: {bin.lastUpdated}
                        </Text>
                      </View>
                      <ChevronRightIcon width={20} height={20} color="#9CA3AF" />
                    </View>

                    {/* Capacity Bar */}
                    <View style={styles.capacityContainer}>
                      <View style={styles.capacityHeader}>
                        <Text style={styles.capacityLabel}>Space Utilization</Text>
                        <Text style={styles.capacityValue}>{utilizationPercent}% ({bin.usedCapacity}/{bin.capacity} sqft)</Text>
                      </View>
                      <View style={styles.progressBar}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${utilizationPercent}%`,
                              backgroundColor: utilizationPercent === 0 ? '#9CA3AF' :
                                utilizationPercent < 50 ? '#3B82F6' :
                                  utilizationPercent < 100 ? '#F97316' :
                                    '#10B981'
                            }
                          ]}
                        />
                      </View>
                    </View>
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Empty State */}
          {filteredBins.length === 0 && (
            <Card style={styles.emptyCard}>
              <PackageIcon width={64} height={64} color="#D1D5DB" />
              <Text style={styles.emptyTitle}>No bins found</Text>
              <Text style={styles.emptyDescription}>Try adjusting your filters or search query</Text>
            </Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#004080',
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  countBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  countBadgeText: {
    color: '#003366',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  statCardEmpty: {
    flex: 1,
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  statCardPartial: {
    flex: 1,
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
  },
  statCardFull: {
    flex: 1,
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#374151',
  },
  statValueBlue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  statValueGreen: {
    fontSize: 24,
    fontWeight: '700',
    color: '#15803D',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  statLabelBlue: {
    fontSize: 12,
    color: '#2563EB',
  },
  statLabelGreen: {
    fontSize: 12,
    color: '#16A34A',
  },
  filterCard: {
    padding: 8,
  },
  searchContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  searchIconWrapper: {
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
  },
  filtersContainer: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  filterScroll: {
    marginBottom: 8,
  },
  filterButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filterButtonActive: {
    backgroundColor: '#003366',
    borderColor: '#003366',
  },
  filterButtonText: {
    color: '#374151',
    fontSize: 14,
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  createButton: {
    height: 48,
    backgroundColor: '#FFC107',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  createButtonText: {
    color: '#003366',
    fontWeight: '600',
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  binsList: {
    gap: 8,
  },
  binCard: {
    padding: 16,
    borderLeftWidth: 4,
  },
  binHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  binHeaderLeft: {
    flex: 1,
  },
  binTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  binCode: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  statusBadgeEmpty: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgePartial: {
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: '#93C5FD',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeFull: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeReserved: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeMaintenance: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  locationInfo: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  locationText: {
    fontSize: 12,
    color: '#6B7280',
  },
  locationBold: {
    fontWeight: '600',
  },
  materialInfo: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  materialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  materialTextContainer: {
    flex: 1,
  },
  materialName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  materialQty: {
    fontSize: 12,
    color: '#6B7280',
  },
  materialQtyBold: {
    fontWeight: '600',
  },
  lastUpdated: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  capacityContainer: {
    marginTop: 8,
  },
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  capacityLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  capacityValue: {
    fontSize: 12,
    color: '#6B7280',
  },
  progressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  emptyCard: {
    padding: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#9CA3AF',
  },
});
