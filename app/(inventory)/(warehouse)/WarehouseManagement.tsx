import {
  AlertCircleIcon,
  ArrowLeftIcon,
  BarChart3Icon,
  BellIcon,
  Building2Icon,
  ChevronRightIcon,
  MapPinIcon,
  PackageIcon,
  RefreshCwIcon,
  TrendingUpIcon
} from '@/components/svg';
import { Card } from '@/components/ui/card';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface WarehouseManagementProps {
  userName: string;
  onBack: () => void;
  onNavigateToWarehouseDetail: (warehouseId: string) => void;
  onNavigateToBinManagement: (warehouseId: string) => void;
  onNavigateToStockAllocation: () => void;
  onNavigateToInterWarehouseTransfer: () => void;
  onNavigateToWarehouseReports: () => void;
  onNavigateToNotifications?: () => void;
}

interface WarehouseInfo {
  id: string;
  name: string;
  location: string;
  type: 'Main' | 'Site' | 'Transit';
  totalCapacity: number;
  usedCapacity: number;
  binCount: number;
  materialCount: number;
  status: 'active' | 'inactive' | 'maintenance';
  incharge: string;
}

export default function WarehouseManagement({
  userName,
  onBack,
  onNavigateToWarehouseDetail,
  onNavigateToBinManagement,
  onNavigateToStockAllocation,
  onNavigateToInterWarehouseTransfer,
  onNavigateToWarehouseReports,
  onNavigateToNotifications
}: WarehouseManagementProps) {
  const insets = useSafeAreaInsets();
  const warehouses: WarehouseInfo[] = [
    { id: 'WH001', name: 'Main Warehouse - TIDEL Park', location: 'Chennai, Tamil Nadu', type: 'Main', totalCapacity: 5000, usedCapacity: 3450, binCount: 120, materialCount: 245, status: 'active', incharge: 'Ramesh Kumar' },
    { id: 'WH002', name: 'Site Warehouse - Block A', location: 'TIDEL Park - Block A', type: 'Site', totalCapacity: 1500, usedCapacity: 980, binCount: 45, materialCount: 89, status: 'active', incharge: 'Suresh Menon' },
    { id: 'WH003', name: 'Site Warehouse - Block B', location: 'TIDEL Park - Block B', type: 'Site', totalCapacity: 1200, usedCapacity: 720, binCount: 40, materialCount: 67, status: 'active', incharge: 'Vijay Kumar' },
    { id: 'WH004', name: 'Transit Warehouse', location: 'Perungalathur', type: 'Transit', totalCapacity: 800, usedCapacity: 450, binCount: 25, materialCount: 34, status: 'active', incharge: 'Arun Prakash' },
    { id: 'WH005', name: 'Site Warehouse - Block C', location: 'TIDEL Park - Block C', type: 'Site', totalCapacity: 1000, usedCapacity: 150, binCount: 35, materialCount: 23, status: 'maintenance', incharge: 'Priya Sharma' }
  ];

  const getCapacityPercentage = (warehouse: WarehouseInfo) => Math.round((warehouse.usedCapacity / warehouse.totalCapacity) * 100);

  const getCapacityColor = (percentage: number) => {
    if (percentage >= 90) return { text: '#DC2626', bg: '#FEF2F2' };
    if (percentage >= 70) return { text: '#EA580C', bg: '#FFF7ED' };
    return { text: '#059669', bg: '#F0FDF4' };
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      active: { bg: '#D1FAE5', text: '#047857' },
      inactive: { bg: '#F3F4F6', text: '#374151' },
      maintenance: { bg: '#FEF3C7', text: '#B45309' }
    };
    const style = styles[status as keyof typeof styles];
    return (
      <View style={[statusStyles.badge, { backgroundColor: style.bg }]}>
        <Text style={[statusStyles.badgeText, { color: style.text }]}>
          {status.charAt(0).toUpperCase() + status.slice(1)}
        </Text>
      </View>
    );
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'Main': return '#2563EB';
      case 'Site': return '#059669';
      case 'Transit': return '#EA580C';
      default: return '#6B7280';
    }
  };

  const totalCapacity = warehouses.reduce((sum, wh) => sum + wh.totalCapacity, 0);
  const totalUsed = warehouses.reduce((sum, wh) => sum + wh.usedCapacity, 0);
  const totalBins = warehouses.reduce((sum, wh) => sum + wh.binCount, 0);
  const activeWarehouses = warehouses.filter(wh => wh.status === 'active').length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>Warehouse Management</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={onNavigateToNotifications} style={styles.notificationButton}>
              <BellIcon color="#FFFFFF" width={24} height={24} />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>4</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <Card style={styles.summaryCardBlue}>
            <View style={styles.summaryIcon}>
              <Building2Icon color="#FFFFFF" width={20} height={20} />
            </View>
            <Text style={styles.summaryNumber}>{activeWarehouses}/{warehouses.length}</Text>
            <Text style={styles.summaryLabel}>Active Warehouses</Text>
          </Card>

          <Card style={styles.summaryCardGreen}>
            <View style={styles.summaryIcon}>
              <PackageIcon color="#FFFFFF" width={20} height={20} />
            </View>
            <Text style={styles.summaryNumber}>{totalBins}</Text>
            <Text style={styles.summaryLabel}>Total Bins</Text>
          </Card>

          <Card style={styles.summaryCardPurple}>
            <View style={styles.summaryIcon}>
              <PackageIcon color="#FFFFFF" width={20} height={20} />
            </View>
            <Text style={styles.summaryNumber}>{totalUsed.toLocaleString()}</Text>
            <Text style={styles.summaryLabel}>Total Capacity Used (sqft)</Text>
          </Card>

          <Card style={styles.summaryCardOrange}>
            <View style={styles.summaryIcon}>
              <TrendingUpIcon color="#FFFFFF" width={20} height={20} />
            </View>
            <Text style={styles.summaryNumber}>{Math.round((totalUsed / totalCapacity) * 100)}%</Text>
            <Text style={styles.summaryLabel}>Overall Utilization</Text>
          </Card>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity onPress={onNavigateToStockAllocation} style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: '#DBEAFE' }]}>
                <PackageIcon color="#2563EB" width={24} height={24} />
              </View>
              <Text style={styles.actionText}>Allocate Stock to Bins</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={onNavigateToInterWarehouseTransfer} style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: '#D1FAE5' }]}>
                <RefreshCwIcon color="#059669" width={24} height={24} />
              </View>
              <Text style={styles.actionText}>Inter-Warehouse Transfer</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={onNavigateToWarehouseReports} style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: '#F3E8FF' }]}>
                <BarChart3Icon color="#7C3AED" width={24} height={24} />
              </View>
              <Text style={styles.actionText}>Reports & Analytics</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => onNavigateToBinManagement('WH001')} style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: '#FFEDD5' }]}>
                <PackageIcon color="#EA580C" width={24} height={24} />
              </View>
              <Text style={styles.actionText}>Manage Bins</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Warehouses List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Warehouses</Text>
          <View style={styles.warehousesList}>
            {warehouses.map((warehouse) => {
              const capacityPercentage = getCapacityPercentage(warehouse);
              const capacityColor = getCapacityColor(capacityPercentage);

              return (
                <TouchableOpacity
                  key={warehouse.id}
                  onPress={() => onNavigateToWarehouseDetail(warehouse.id)}
                  style={styles.warehouseCard}
                >
                  <View style={styles.warehouseHeader}>
                    <View style={styles.warehouseHeaderLeft}>
                      <View style={[styles.warehouseIcon, { backgroundColor: getTypeColor(warehouse.type) }]}>
                        <Building2Icon color="#FFFFFF" width={24} height={24} />
                      </View>
                      <View style={styles.warehouseInfo}>
                        <View style={styles.warehouseTitleRow}>
                          <Text style={styles.warehouseName}>{warehouse.name}</Text>
                          {getStatusBadge(warehouse.status)}
                        </View>
                        <View style={styles.warehouseLocation}>
                          <MapPinIcon color="#6B7280" width={16} height={16} />
                          <Text style={styles.warehouseLocationText}>{warehouse.location}</Text>
                        </View>
                        <Text style={styles.warehouseIncharge}>In-charge: {warehouse.incharge}</Text>
                      </View>
                    </View>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>

                  <View style={styles.statsGrid}>
                    <View style={styles.statCard}>
                      <Text style={styles.statLabel}>Bins</Text>
                      <Text style={styles.statValue}>{warehouse.binCount}</Text>
                    </View>
                    <View style={styles.statCard}>
                      <Text style={styles.statLabel}>Materials</Text>
                      <Text style={styles.statValue}>{warehouse.materialCount}</Text>
                    </View>
                    <View style={[styles.statCard, { backgroundColor: capacityColor.bg }]}>
                      <Text style={[styles.statLabel, { color: capacityColor.text }]}>Capacity</Text>
                      <Text style={[styles.statValue, { color: capacityColor.text }]}>{capacityPercentage}%</Text>
                    </View>
                  </View>

                  <View style={styles.capacitySection}>
                    <View style={styles.capacityHeader}>
                      <Text style={styles.capacityLabel}>Space Utilization</Text>
                      <Text style={styles.capacityValue}>{warehouse.usedCapacity} / {warehouse.totalCapacity} sqft</Text>
                    </View>
                    <View style={styles.capacityBarContainer}>
                      <View
                        style={[
                          styles.capacityBar,
                          {
                            width: `${capacityPercentage}%`,
                            backgroundColor: capacityPercentage >= 90 ? '#DC2626' : capacityPercentage >= 70 ? '#EA580C' : '#059669'
                          }
                        ]}
                      />
                    </View>
                  </View>

                  {capacityPercentage >= 90 && (
                    <View style={styles.alertBox}>
                      <AlertCircleIcon color="#B91C1C" width={16} height={16} />
                      <Text style={styles.alertText}>Near capacity limit - consider redistribution</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 8 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notificationButton: { position: 'relative' },
  notificationBadge: { position: 'absolute', top: -4, right: -4, width: 20, height: 20, backgroundColor: '#FFC107', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  notificationBadgeText: { fontSize: 12, fontWeight: '600', color: '#003366' },
  content: { flex: 1, padding: 8 },
  summaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  summaryCardBlue: { width: '48%', padding: 16, borderRadius: 12, backgroundColor: '#2563EB' },
  summaryCardGreen: { width: '48%', padding: 16, borderRadius: 12, backgroundColor: '#059669' },
  summaryCardPurple: { width: '48%', padding: 16, borderRadius: 12, backgroundColor: '#7C3AED' },
  summaryCardOrange: { width: '48%', padding: 16, borderRadius: 12, backgroundColor: '#EA580C' },
  summaryIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.2)', justifyContent: 'center', alignItems: 'center' },
  summaryNumber: { fontSize: 30, fontWeight: 'bold', color: '#FFFFFF', marginBottom: 4 },
  summaryLabel: { fontSize: 12, color: 'rgba(255, 255, 255, 0.9)' },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', marginBottom: 12 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionCard: { width: '48%', padding: 16, backgroundColor: '#FFFFFF', borderRadius: 12, alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#E5E7EB' },
  actionIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  actionText: { fontSize: 14, textAlign: 'center', color: '#1F2937', fontWeight: '500' },
  warehousesList: { gap: 8 },
  warehouseCard: { padding: 8, backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E5E7EB' },
  warehouseHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  warehouseHeaderLeft: { flexDirection: 'row', gap: 12, flex: 1 },
  warehouseIcon: { width: 48, height: 48, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  warehouseInfo: { flex: 1 },
  warehouseTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' },
  warehouseName: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  warehouseLocation: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  warehouseLocationText: { fontSize: 14, color: '#6B7280' },
  warehouseIncharge: { fontSize: 12, color: '#9CA3AF' },
  statsGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  statCard: { flex: 1, backgroundColor: '#F9FAFB', borderRadius: 8, padding: 8, alignItems: 'center' },
  statLabel: { fontSize: 12, color: '#6B7280', marginBottom: 4 },
  statValue: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  capacitySection: { marginBottom: 8 },
  capacityHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  capacityLabel: { fontSize: 12, color: '#6B7280' },
  capacityValue: { fontSize: 12, color: '#6B7280' },
  capacityBarContainer: { width: '100%', height: 10, backgroundColor: '#E5E7EB', borderRadius: 5, overflow: 'hidden' },
  capacityBar: { height: '100%', borderRadius: 5 },
  alertBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#FECACA' },
  alertText: { fontSize: 12, color: '#B91C1C', flex: 1 },
});

const statusStyles = StyleSheet.create({
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
