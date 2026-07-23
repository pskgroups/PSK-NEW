import {
  ArrowLeftIcon,
  Building2Icon,
  CalendarIcon,
  ChevronRightIcon,
  MapPinIcon,
  PackageIcon,
  PhoneIcon,
  TrendingUpIcon,
  UserIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
interface WarehouseDetailProps {
  warehouseId: string;
  onBack: () => void;
  onNavigateToBinManagement: (warehouseId: string) => void;
  onNavigateToBinDetail: (binId: string) => void;
}

interface BinInfo {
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
  status: 'empty' | 'partial' | 'full' | 'reserved';
  lastUpdated: string;
}

export default function WarehouseDetail({ warehouseId, onBack, onNavigateToBinManagement, onNavigateToBinDetail }: WarehouseDetailProps) {
  const insets = useSafeAreaInsets();
  const warehouseInfo = {
    id: warehouseId,
    name: 'Main Warehouse - TIDEL Park',
    location: 'Chennai, Tamil Nadu',
    address: 'Plot No. 45, Industrial Estate, Perungalathur, Chennai - 600063',
    type: 'Main',
    totalCapacity: 5000,
    usedCapacity: 3450,
    binCount: 120,
    materialCount: 245,
    status: 'active',
    incharge: 'Ramesh Kumar',
    inchargePhone: '+91 98765 43210',
    inchargeEmail: 'ramesh.kumar@company.com',
    establishedDate: '15/03/2024',
    zones: ['A', 'B', 'C', 'D']
  };

  const bins: BinInfo[] = [
    { id: 'BIN001', binCode: 'A-01-01', zone: 'A', row: 1, column: 1, level: 1, capacity: 50, usedCapacity: 48, materialName: 'TMT Bars - 12mm', materialQuantity: 250, status: 'full', lastUpdated: '27/01/2026 10:30 AM' },
    { id: 'BIN002', binCode: 'A-01-02', zone: 'A', row: 1, column: 2, level: 1, capacity: 50, usedCapacity: 25, materialName: 'Portland Cement', materialQuantity: 120, status: 'partial', lastUpdated: '26/01/2026 04:15 PM' },
    { id: 'BIN003', binCode: 'A-01-03', zone: 'A', row: 1, column: 3, level: 1, capacity: 50, usedCapacity: 0, status: 'empty', lastUpdated: '25/01/2026 02:00 PM' },
    { id: 'BIN004', binCode: 'A-02-01', zone: 'A', row: 2, column: 1, level: 1, capacity: 50, usedCapacity: 50, materialName: 'PVC Pipes - 4 inch', materialQuantity: 300, status: 'full', lastUpdated: '27/01/2026 09:45 AM' },
    { id: 'BIN005', binCode: 'B-01-01', zone: 'B', row: 1, column: 1, level: 1, capacity: 60, usedCapacity: 15, materialName: 'Steel Plates', materialQuantity: 45, status: 'partial', lastUpdated: '26/01/2026 11:20 AM' },
    { id: 'BIN006', binCode: 'B-01-02', zone: 'B', row: 1, column: 2, level: 1, capacity: 60, usedCapacity: 60, materialName: 'Ready Mix Concrete', materialQuantity: 180, status: 'reserved', lastUpdated: '27/01/2026 08:00 AM' }
  ];

  const getStatusColor = (status: string) => {
    const colors = {
      empty: { bg: '#F3F4F6', text: '#374151', border: '#D1D5DB' },
      partial: { bg: '#DBEAFE', text: '#1D4ED8', border: '#93C5FD' },
      full: { bg: '#D1FAE5', text: '#047857', border: '#6EE7B7' },
      reserved: { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' }
    };
    return colors[status as keyof typeof colors] || colors.empty;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'empty': return '○';
      case 'partial': return '◐';
      case 'full': return '●';
      case 'reserved': return '◆';
      default: return '○';
    }
  };

  const capacityPercentage = Math.round((warehouseInfo.usedCapacity / warehouseInfo.totalCapacity) * 100);

  const binsByZone = bins.reduce((acc, bin) => {
    if (!acc[bin.zone]) acc[bin.zone] = [];
    acc[bin.zone].push(bin);
    return acc;
  }, {} as Record<string, BinInfo[]>);

  const zoneStats = Object.entries(binsByZone).map(([zone, zoneBins]) => {
    const total = zoneBins.length;
    const empty = zoneBins.filter(b => b.status === 'empty').length;
    const partial = zoneBins.filter(b => b.status === 'partial').length;
    const full = zoneBins.filter(b => b.status === 'full').length;
    const reserved = zoneBins.filter(b => b.status === 'reserved').length;
    const totalCapacity = zoneBins.reduce((sum, b) => sum + b.capacity, 0);
    const usedCapacity = zoneBins.reduce((sum, b) => sum + b.usedCapacity, 0);

    return { zone, total, empty, partial, full, reserved, utilization: Math.round((usedCapacity / totalCapacity) * 100) };
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>{warehouseInfo.name}</Text>
            <View style={styles.headerLocation}>
              <MapPinIcon color="#FFFFFF" width={12} height={12} />
              <Text style={styles.headerLocationText}>{warehouseInfo.location}</Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={styles.warehouseIcon}>
              <Building2Icon color="#FFFFFF" width={32} height={32} />
            </View>
            <View style={styles.infoHeaderText}>
              <Text style={styles.infoTitle}>{warehouseInfo.name}</Text>
              <Text style={styles.infoAddress}>{warehouseInfo.address}</Text>
              <View style={styles.badges}>
                <View style={styles.badgeActive}><Text style={styles.badgeActiveText}>{warehouseInfo.status.toUpperCase()}</Text></View>
                <View style={styles.badgeType}><Text style={styles.badgeTypeText}>{warehouseInfo.type} Warehouse</Text></View>
                <View style={styles.badgeDate}>
                  <CalendarIcon color="#374151" width={12} height={12} />
                  <Text style={styles.badgeDateText}>Since {warehouseInfo.establishedDate}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.inchargeCard}>
            <Text style={styles.inchargeLabel}>Warehouse In-charge</Text>
            <View style={styles.inchargeInfo}>
              <View style={styles.inchargeAvatar}>
                <UserIcon color="#1D4ED8" width={20} height={20} />
              </View>
              <View style={styles.inchargeDetails}>
                <Text style={styles.inchargeName}>{warehouseInfo.incharge}</Text>
                <View style={styles.inchargeContact}>
                  <PhoneIcon color="#6B7280" width={12} height={12} />
                  <Text style={styles.inchargePhone}>{warehouseInfo.inchargePhone}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.capacitySection}>
            <View style={styles.capacityHeader}>
              <Text style={styles.capacityLabel}>Space Utilization</Text>
              <Text style={styles.capacityPercentage}>{capacityPercentage}%</Text>
            </View>
            <View style={styles.capacityBarContainer}>
              <View style={[styles.capacityBar, { width: `${capacityPercentage}%`, backgroundColor: capacityPercentage >= 90 ? '#EF4444' : capacityPercentage >= 70 ? '#F97316' : '#10B981' }]} />
            </View>
            <View style={styles.capacityFooter}>
              <Text style={styles.capacityText}>Used: {warehouseInfo.usedCapacity.toLocaleString()} sqft</Text>
              <Text style={styles.capacityText}>Total: {warehouseInfo.totalCapacity.toLocaleString()} sqft</Text>
            </View>
          </View>
        </Card>

        <View style={styles.statsGrid}>
          <Card style={styles.statCardGreen}>
            <PackageIcon color="rgba(255,255,255,0.8)" width={24} height={24} />
            <Text style={styles.statNumber}>{warehouseInfo.binCount}</Text>
            <Text style={styles.statLabel}>Total Bins</Text>
          </Card>
          <Card style={styles.statCardPurple}>
            <PackageIcon color="rgba(255,255,255,0.8)" width={24} height={24} />
            <Text style={styles.statNumber}>{warehouseInfo.materialCount}</Text>
            <Text style={styles.statLabel}>Materials</Text>
          </Card>
          <Card style={styles.statCardOrange}>
            <TrendingUpIcon color="rgba(255,255,255,0.8)" width={24} height={24} />
            <Text style={styles.statNumber}>{warehouseInfo.zones.length}</Text>
            <Text style={styles.statLabel}>Zones</Text>
          </Card>
        </View>

        <Button onPress={() => onNavigateToBinManagement(warehouseId)} variant="default" style={[styles.manageButton, { width: '100%' }]}>
          <View style={styles.manageButtonContent}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.manageButtonText}>Manage All Bins</Text>
          </View>
        </Button>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Zone Overview</Text>
          <View style={styles.zoneGrid}>
            {zoneStats.map((stat) => (
              <Card key={stat.zone} style={styles.zoneCard}>
                <View style={styles.zoneHeader}>
                  <Text style={styles.zoneName}>Zone {stat.zone}</Text>
                  <Text style={styles.zoneUtilization}>{stat.utilization}%</Text>
                </View>
                <View style={styles.zoneStats}>
                  <View style={styles.zoneStatRow}><Text style={styles.zoneStatLabel}>Empty:</Text><Text style={styles.zoneStatValueEmpty}>{stat.empty}</Text></View>
                  <View style={styles.zoneStatRow}><Text style={styles.zoneStatLabel}>Partial:</Text><Text style={styles.zoneStatValuePartial}>{stat.partial}</Text></View>
                  <View style={styles.zoneStatRow}><Text style={styles.zoneStatLabel}>Full:</Text><Text style={styles.zoneStatValueFull}>{stat.full}</Text></View>
                  {stat.reserved > 0 && (
                    <View style={styles.zoneStatRow}><Text style={styles.zoneStatLabel}>Reserved:</Text><Text style={styles.zoneStatValueReserved}>{stat.reserved}</Text></View>
                  )}
                </View>
              </Card>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Bin Activity</Text>
          <View style={styles.binsList}>
            {bins.slice(0, 8).map((bin) => {
              const utilizationPercent = Math.round((bin.usedCapacity / bin.capacity) * 100);
              const statusColor = getStatusColor(bin.status);

              return (
                <TouchableOpacity key={bin.id} onPress={() => onNavigateToBinDetail(bin.id)} style={[styles.binCard, { borderLeftColor: statusColor.border, borderLeftWidth: 4 }]}>
                  <View style={styles.binHeader}>
                    <View style={styles.binHeaderLeft}>
                      <Text style={styles.binCode}>{bin.binCode}</Text>
                      <View style={[styles.binStatusBadge, { backgroundColor: statusColor.bg, borderColor: statusColor.border }]}>
                        <Text style={[styles.binStatusText, { color: statusColor.text }]}>{getStatusIcon(bin.status)} {bin.status.toUpperCase()}</Text>
                      </View>
                    </View>
                    <ChevronRightIcon color="#9CA3AF" width={20} height={20} />
                  </View>
                  {bin.materialName && (
                    <Text style={styles.binMaterial}>{bin.materialName} • {bin.materialQuantity} units</Text>
                  )}
                  <Text style={styles.binUpdated}>Last updated: {bin.lastUpdated}</Text>
                  <View style={styles.binCapacity}>
                    <View style={styles.binCapacityHeader}>
                      <Text style={styles.binCapacityLabel}>Capacity</Text>
                      <Text style={styles.binCapacityValue}>{utilizationPercent}% ({bin.usedCapacity}/{bin.capacity} sqft)</Text>
                    </View>
                    <View style={styles.binCapacityBarContainer}>
                      <View style={[styles.binCapacityBar, { width: `${utilizationPercent}%`, backgroundColor: utilizationPercent === 0 ? '#9CA3AF' : utilizationPercent < 50 ? '#3B82F6' : utilizationPercent < 100 ? '#F97316' : '#10B981' }]} />
                    </View>
                  </View>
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
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerLocation: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  headerLocationText: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)' },
  content: { flex: 1, padding: 8 },
  infoCard: { padding: 8, backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: '#BFDBFE', marginBottom: 16 },
  infoHeader: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  warehouseIcon: { width: 56, height: 56, backgroundColor: '#2563EB', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  infoHeaderText: { flex: 1 },
  infoTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', marginBottom: 4 },
  infoAddress: { fontSize: 14, color: '#6B7280', marginBottom: 8 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badgeActive: { backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeActiveText: { fontSize: 12, fontWeight: '600', color: '#047857' },
  badgeType: { backgroundColor: '#DBEAFE', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  badgeTypeText: { fontSize: 12, color: '#1D4ED8' },
  badgeDate: { backgroundColor: '#F3F4F6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 4 },
  badgeDateText: { fontSize: 12, color: '#374151' },
  inchargeCard: { backgroundColor: 'rgba(255, 255, 255, 0.6)', borderRadius: 8, padding: 12, marginBottom: 16 },
  inchargeLabel: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  inchargeInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  inchargeAvatar: { width: 32, height: 32, backgroundColor: '#BFDBFE', borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  inchargeDetails: { flex: 1 },
  inchargeName: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  inchargeContact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  inchargePhone: { fontSize: 12, color: '#6B7280' },
  capacitySection: {},
  capacityHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  capacityLabel: { fontSize: 14, fontWeight: '600', color: '#374151' },
  capacityPercentage: { fontSize: 14, fontWeight: 'bold', color: '#1D4ED8' },
  capacityBarContainer: { width: '100%', height: 12, backgroundColor: '#E5E7EB', borderRadius: 6, overflow: 'hidden', marginBottom: 8 },
  capacityBar: { height: '100%', borderRadius: 6 },
  capacityFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  capacityText: { fontSize: 12, color: '#6B7280' },
  statsGrid: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statCardGreen: { flex: 1, padding: 12, backgroundColor: '#10B981', borderRadius: 8 },
  statCardPurple: { flex: 1, padding: 12, backgroundColor: '#7C3AED', borderRadius: 8 },
  statCardOrange: { flex: 1, padding: 12, backgroundColor: '#F97316', borderRadius: 8 },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF', marginVertical: 4 },
  statLabel: { fontSize: 12, color: 'rgba(255, 255, 255, 0.9)' },
  manageButton: { height: 48, backgroundColor: '#FFC107', marginBottom: 16 },
  manageButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  manageButtonText: { fontSize: 16, fontWeight: '600', color: '#003366' },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1F2937', marginBottom: 12 },
  zoneGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  zoneCard: { width: '48%', padding: 12, borderLeftWidth: 4, borderLeftColor: '#2563EB' },
  zoneHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  zoneName: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  zoneUtilization: { fontSize: 14, fontWeight: 'bold', color: '#2563EB' },
  zoneStats: { gap: 4 },
  zoneStatRow: { flexDirection: 'row', justifyContent: 'space-between' },
  zoneStatLabel: { fontSize: 12, color: '#6B7280' },
  zoneStatValueEmpty: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
  zoneStatValuePartial: { fontSize: 12, fontWeight: '600', color: '#1D4ED8' },
  zoneStatValueFull: { fontSize: 12, fontWeight: '600', color: '#047857' },
  zoneStatValueReserved: { fontSize: 12, fontWeight: '600', color: '#B45309' },
  binsList: { gap: 8 },
  binCard: { padding: 12, backgroundColor: '#FFFFFF', borderRadius: 8 },
  binHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  binHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  binCode: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  binStatusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1 },
  binStatusText: { fontSize: 12, fontWeight: '600' },
  binMaterial: { fontSize: 14, color: '#374151', marginBottom: 4 },
  binUpdated: { fontSize: 12, color: '#9CA3AF', marginBottom: 8 },
  binCapacity: {},
  binCapacityHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  binCapacityLabel: { fontSize: 12, color: '#6B7280' },
  binCapacityValue: { fontSize: 12, color: '#6B7280' },
  binCapacityBarContainer: { width: '100%', height: 6, backgroundColor: '#E5E7EB', borderRadius: 3, overflow: 'hidden' },
  binCapacityBar: { height: '100%', borderRadius: 3 },
});
