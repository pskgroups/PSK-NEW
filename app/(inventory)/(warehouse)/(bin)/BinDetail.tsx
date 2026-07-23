import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  ChevronRightIcon,
  EditIcon,
  MapPinIcon,
  PackageIcon,
  TrendingUpIcon,
  UserIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
interface BinDetailProps {
  binId: string;
  onBack: () => void;
  onAllocateStock?: () => void;
  onTransferStock?: () => void;
  onEditBin?: () => void;
}

interface StockMovement {
  id: string;
  type: 'in' | 'out' | 'transfer';
  materialName: string;
  quantity: number;
  unit: string;
  from?: string;
  to?: string;
  date: string;
  time: string;
  performedBy: string;
  referenceNumber: string;
}

export default function BinDetail({
  binId,
  onBack,
  onAllocateStock,
  onTransferStock,
  onEditBin
}: BinDetailProps) {
  const insets = useSafeAreaInsets();
  // Mock data
  const binInfo = {
    id: binId,
    binCode: 'A-01-01',
    zone: 'A',
    row: 1,
    column: 1,
    level: 1,
    capacity: 50,
    usedCapacity: 48,
    status: 'full',
    warehouse: 'Main Warehouse - TIDEL Park',
    materialName: 'TMT Bars - 12mm',
    materialQuantity: 250,
    unit: 'Nos',
    materialCategory: 'Steel & Bars',
    reorderLevel: 50,
    maxCapacity: 300,
    lastStockUpdate: '27/01/2026 10:30 AM',
    createdDate: '15/03/2024',
    createdBy: 'Ramesh Kumar'
  };

  const stockMovements: StockMovement[] = [
    {
      id: 'SM001',
      type: 'in',
      materialName: 'TMT Bars - 12mm',
      quantity: 100,
      unit: 'Nos',
      to: 'A-01-01',
      date: '27/01/2026',
      time: '10:30 AM',
      performedBy: 'Vijay Kumar',
      referenceNumber: 'GRN/2026/045'
    },
    {
      id: 'SM002',
      type: 'out',
      materialName: 'TMT Bars - 12mm',
      quantity: 50,
      unit: 'Nos',
      from: 'A-01-01',
      date: '26/01/2026',
      time: '02:15 PM',
      performedBy: 'Suresh Menon',
      referenceNumber: 'ISS/2026/123'
    },
    {
      id: 'SM003',
      type: 'transfer',
      materialName: 'TMT Bars - 12mm',
      quantity: 25,
      unit: 'Nos',
      from: 'A-01-01',
      to: 'B-02-03',
      date: '24/01/2026',
      time: '04:30 PM',
      performedBy: 'Priya Sharma',
      referenceNumber: 'TRN/2026/018'
    }
  ];

  const utilizationPercent = Math.round((binInfo.usedCapacity / binInfo.capacity) * 100);
  const materialUtilization = Math.round((binInfo.materialQuantity / binInfo.maxCapacity) * 100);

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case 'full':
        return styles.statusBadgeFull;
      default:
        return styles.statusBadgeDefault;
    }
  };

  const getMovementTypeStyle = (type: string) => {
    switch (type) {
      case 'in':
        return styles.movementTypeIn;
      case 'out':
        return styles.movementTypeOut;
      case 'transfer':
        return styles.movementTypeTransfer;
      default:
        return styles.movementTypeDefault;
    }
  };

  const getMovementCardStyle = (type: string) => {
    switch (type) {
      case 'in':
        return styles.movementCardIn;
      case 'out':
        return styles.movementCardOut;
      case 'transfer':
        return styles.movementCardTransfer;
      default:
        return styles.movementCardDefault;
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
            <Text style={styles.headerTitle}>Bin {binInfo.binCode}</Text>
            <Text style={styles.headerSubtitle}>{binInfo.warehouse}</Text>
          </View>
          {onEditBin && (
            <TouchableOpacity onPress={onEditBin} style={styles.editButton}>
              <EditIcon width={20} height={20} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={{ ...styles.contentContainer, paddingBottom: insets.bottom }}>
        {/* Bin Info Card */}
        <Card style={styles.binInfoCard}>
          <View style={styles.binInfoHeader}>
            <View style={styles.binIconContainer}>
              <PackageIcon width={32} height={32} color="#FFFFFF" />
            </View>
            <View style={styles.binInfoTextContainer}>
              <View style={styles.binTitleRow}>
                <Text style={styles.binCode}>{binInfo.binCode}</Text>
                <View style={getStatusBadgeStyle(binInfo.status)}>
                  <Text style={styles.statusBadgeText}>{binInfo.status.toUpperCase()}</Text>
                </View>
              </View>
              <View style={styles.binLocationGrid}>
                <View style={styles.binLocationItem}>
                  <Text style={styles.binLocationLabel}>Zone:</Text>
                  <Text style={styles.binLocationValue}>{binInfo.zone}</Text>
                </View>
                <View style={styles.binLocationItem}>
                  <Text style={styles.binLocationLabel}>Row:</Text>
                  <Text style={styles.binLocationValue}>{binInfo.row}</Text>
                </View>
                <View style={styles.binLocationItem}>
                  <Text style={styles.binLocationLabel}>Column:</Text>
                  <Text style={styles.binLocationValue}>{binInfo.column}</Text>
                </View>
                <View style={styles.binLocationItem}>
                  <Text style={styles.binLocationLabel}>Level:</Text>
                  <Text style={styles.binLocationValue}>{binInfo.level}</Text>
                </View>
              </View>
              <View style={styles.warehouseRow}>
                <MapPinIcon width={12} height={12} color="#6B7280" />
                <Text style={styles.warehouseText}>{binInfo.warehouse}</Text>
              </View>
            </View>
          </View>

          {/* Space Utilization */}
          <View style={styles.utilizationSection}>
            <View style={styles.utilizationHeader}>
              <Text style={styles.utilizationLabel}>Space Utilization</Text>
              <Text style={styles.utilizationPercent}>{utilizationPercent}%</Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${utilizationPercent}%`,
                    backgroundColor: utilizationPercent >= 90 ? '#EF4444' :
                      utilizationPercent >= 70 ? '#F97316' : '#10B981'
                  }
                ]}
              />
            </View>
            <View style={styles.utilizationFooter}>
              <Text style={styles.utilizationFooterText}>Used: {binInfo.usedCapacity} sqft</Text>
              <Text style={styles.utilizationFooterText}>Total: {binInfo.capacity} sqft</Text>
            </View>
          </View>

          {/* Creation Info */}
          <View style={styles.creationInfo}>
            <View style={styles.creationInfoItem}>
              <CalendarIcon width={12} height={12} color="#6B7280" />
              <Text style={styles.creationInfoText}>Created: {binInfo.createdDate}</Text>
            </View>
            <View style={styles.creationInfoItem}>
              <UserIcon width={12} height={12} color="#6B7280" />
              <Text style={styles.creationInfoText}>{binInfo.createdBy}</Text>
            </View>
          </View>
        </Card>

        {/* Current Stock Card */}
        {binInfo.materialName && (
          <Card style={styles.stockCard}>
            <View style={styles.stockHeader}>
              <View style={styles.stockIconContainer}>
                <PackageIcon width={24} height={24} color="#FFFFFF" />
              </View>
              <View style={styles.stockTextContainer}>
                <Text style={styles.stockLabel}>Current Material</Text>
                <Text style={styles.stockName}>{binInfo.materialName}</Text>
                <Text style={styles.stockCategory}>Category: {binInfo.materialCategory}</Text>
                <View style={styles.stockQuantityRow}>
                  <View>
                    <Text style={styles.stockQuantityLabel}>Quantity:</Text>
                    <Text style={styles.stockQuantityValue}>{binInfo.materialQuantity} {binInfo.unit}</Text>
                  </View>
                  <View>
                    <Text style={styles.stockQuantityLabel}>Max:</Text>
                    <Text style={styles.stockQuantityValueMax}>{binInfo.maxCapacity} {binInfo.unit}</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Material Utilization */}
            <View style={styles.materialUtilization}>
              <View style={styles.materialUtilizationHeader}>
                <Text style={styles.materialUtilizationLabel}>Stock Level</Text>
                <Text style={styles.materialUtilizationPercent}>{materialUtilization}%</Text>
              </View>
              <View style={styles.materialProgressBar}>
                <View
                  style={[styles.materialProgressFill, { width: `${materialUtilization}%` }]}
                />
              </View>
            </View>

            {/* Reorder Alert */}
            {binInfo.materialQuantity <= binInfo.reorderLevel && (
              <View style={styles.reorderAlert}>
                <AlertCircleIcon width={16} height={16} color="#C2410C" />
                <Text style={styles.reorderAlertText}>
                  Below reorder level ({binInfo.reorderLevel} {binInfo.unit})
                </Text>
              </View>
            )}

            <Text style={styles.lastUpdated}>Last updated: {binInfo.lastStockUpdate}</Text>
          </Card>
        )}

        {/* Quick Actions */}
        <View style={styles.actionsGrid}>
          {onAllocateStock && (
            <Button
              onPress={onAllocateStock}
              style={styles.allocateButton}
            >
              <PackageIcon width={20} height={20} color="#003366" />
              <Text style={styles.allocateButtonText}>Allocate Stock</Text>
            </Button>
          )}
          {onTransferStock && (
            <Button
              onPress={onTransferStock}
              style={styles.transferButton}
            >
              <ChevronRightIcon width={20} height={20} color="#FFFFFF" />
              <Text style={styles.transferButtonText}>Transfer Stock</Text>
            </Button>
          )}
        </View>

        {/* Stock Movement History */}
        <View>
          <Text style={styles.historyTitle}>Stock Movement History</Text>
          <View style={styles.movementsList}>
            {stockMovements.map((movement) => (
              <Card
                key={movement.id}
                style={[styles.movementCard, getMovementCardStyle(movement.type)]}
              >
                <View style={styles.movementContent}>
                  <View style={styles.movementIconContainer}>
                    {movement.type === 'in' && <TrendingUpIcon width={16} height={16} color="#059669" />}
                    {movement.type === 'out' && (
                      <View style={{ transform: [{ rotate: '180deg' }] }}>
                        <TrendingUpIcon width={16} height={16} color="#DC2626" />
                      </View>
                    )}
                    {movement.type === 'transfer' && <ChevronRightIcon width={16} height={16} color="#2563EB" />}
                  </View>
                  <View style={styles.movementDetails}>
                    <View style={styles.movementHeader}>
                      <View style={getMovementTypeStyle(movement.type)}>
                        <Text style={styles.movementTypeText}>{movement.type.toUpperCase()}</Text>
                      </View>
                      <Text style={styles.movementReference}>{movement.referenceNumber}</Text>
                    </View>
                    <Text style={styles.movementMaterial}>{movement.materialName}</Text>
                    <Text style={styles.movementQuantity}>
                      Quantity: <Text style={styles.movementQuantityBold}>{movement.quantity} {movement.unit}</Text>
                    </Text>
                    {movement.type === 'transfer' && (
                      <Text style={styles.movementTransferInfo}>
                        From: <Text style={styles.movementTransferBold}>{movement.from}</Text> → To: <Text style={styles.movementTransferBold}>{movement.to}</Text>
                      </Text>
                    )}
                    <View style={styles.movementFooter}>
                      <View style={styles.movementFooterItem}>
                        <CalendarIcon width={12} height={12} color="#6B7280" />
                        <Text style={styles.movementFooterText}>{movement.date} | {movement.time}</Text>
                      </View>
                      <View style={styles.movementFooterItem}>
                        <UserIcon width={12} height={12} color="#6B7280" />
                        <Text style={styles.movementFooterText}>{movement.performedBy}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </Card>
            ))}
          </View>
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
    gap: 8,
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
  editButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
  },
  binInfoCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  binInfoHeader: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  binIconContainer: {
    width: 56,
    height: 56,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  binInfoTextContainer: {
    flex: 1,
  },
  binTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  binCode: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  statusBadgeFull: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeDefault: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  binLocationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  binLocationItem: {
    flexDirection: 'row',
    gap: 4,
  },
  binLocationLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  binLocationValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  warehouseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  warehouseText: {
    fontSize: 12,
    color: '#6B7280',
  },
  utilizationSection: {
    marginBottom: 12,
  },
  utilizationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  utilizationLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  utilizationPercent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  progressBar: {
    width: '100%',
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 6,
  },
  utilizationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  utilizationFooterText: {
    fontSize: 12,
    color: '#6B7280',
  },
  creationInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#BFDBFE',
  },
  creationInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  creationInfoText: {
    fontSize: 12,
    color: '#6B7280',
  },
  stockCard: {
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#BBF7D0',
  },
  stockHeader: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  stockIconContainer: {
    width: 48,
    height: 48,
    backgroundColor: '#16A34A',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockTextContainer: {
    flex: 1,
  },
  stockLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  stockName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  stockCategory: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  stockQuantityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stockQuantityLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  stockQuantityValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#15803D',
  },
  stockQuantityValueMax: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  materialUtilization: {
    marginBottom: 8,
  },
  materialUtilizationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  materialUtilizationLabel: {
    fontSize: 12,
    color: '#374151',
  },
  materialUtilizationPercent: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  materialProgressBar: {
    width: '100%',
    height: 8,
    backgroundColor: '#BBF7D0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  materialProgressFill: {
    height: '100%',
    backgroundColor: '#16A34A',
    borderRadius: 4,
  },
  reorderAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#FED7AA',
    marginTop: 8,
  },
  reorderAlertText: {
    fontSize: 12,
    color: '#C2410C',
  },
  lastUpdated: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 8,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  allocateButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#FFC107',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  allocateButtonText: {
    color: '#003366',
    fontWeight: '600',
  },
  transferButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  transferButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  movementsList: {
    gap: 8,
  },
  movementCard: {
    padding: 8,
    borderWidth: 1,
  },
  movementCardIn: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  movementCardOut: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  movementCardTransfer: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  movementCardDefault: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  movementContent: {
    flexDirection: 'row',
    gap: 8,
  },
  movementIconContainer: {
    width: 40,
    height: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  movementDetails: {
    flex: 1,
  },
  movementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  movementTypeIn: {
    backgroundColor: '#BBF7D0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  movementTypeOut: {
    backgroundColor: '#FECACA',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  movementTypeTransfer: {
    backgroundColor: '#BFDBFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  movementTypeDefault: {
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  movementTypeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  movementReference: {
    fontSize: 12,
    color: '#6B7280',
  },
  movementMaterial: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  movementQuantity: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 8,
  },
  movementQuantityBold: {
    fontWeight: '600',
  },
  movementTransferInfo: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  movementTransferBold: {
    fontWeight: '600',
  },
  movementFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  movementFooterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  movementFooterText: {
    fontSize: 12,
    color: '#6B7280',
  },
});
