import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  PackageIcon,
  PlusIcon,
  SearchIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface StockAllocationToBinProps {
  onBack: () => void;
  onSuccess: () => void;
}

interface Material {
  id: string;
  name: string;
  category: string;
  availableQty: number;
  unit: string;
  location: string;
}

interface AvailableBin {
  id: string;
  binCode: string;
  zone: string;
  warehouse: string;
  capacity: number;
  usedCapacity: number;
  status: 'empty' | 'partial';
}

export default function StockAllocationToBin({ onBack, onSuccess }: StockAllocationToBinProps) {
  const insets = useSafeAreaInsets();
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [selectedBin, setSelectedBin] = useState<AvailableBin | null>(null);
  const [quantity, setQuantity] = useState<string>('');
  const [searchMaterial, setSearchMaterial] = useState('');
  const [searchBin, setSearchBin] = useState('');

  // Mock data
  const materials: Material[] = [
    {
      id: 'MAT001',
      name: 'TMT Bars - 12mm',
      category: 'Steel & Bars',
      availableQty: 500,
      unit: 'Nos',
      location: 'Receiving Area'
    },
    {
      id: 'MAT002',
      name: 'Portland Cement',
      category: 'Cement',
      availableQty: 200,
      unit: 'Bags',
      location: 'Receiving Area'
    },
    {
      id: 'MAT003',
      name: 'PVC Pipes - 4 inch',
      category: 'Pipes & Fittings',
      availableQty: 350,
      unit: 'Mtr',
      location: 'Receiving Area'
    },
    {
      id: 'MAT004',
      name: 'M-Sand',
      category: 'Aggregates',
      availableQty: 1500,
      unit: 'Kg',
      location: 'Receiving Area'
    }
  ];

  const availableBins: AvailableBin[] = [
    {
      id: 'BIN003',
      binCode: 'A-01-03',
      zone: 'A',
      warehouse: 'Main Warehouse - TIDEL Park',
      capacity: 50,
      usedCapacity: 0,
      status: 'empty'
    },
    {
      id: 'BIN008',
      binCode: 'B-01-03',
      zone: 'B',
      warehouse: 'Main Warehouse - TIDEL Park',
      capacity: 60,
      usedCapacity: 0,
      status: 'empty'
    },
    {
      id: 'BIN011',
      binCode: 'D-01-01',
      zone: 'D',
      warehouse: 'Main Warehouse - TIDEL Park',
      capacity: 55,
      usedCapacity: 0,
      status: 'empty'
    },
    {
      id: 'BIN002',
      binCode: 'A-01-02',
      zone: 'A',
      warehouse: 'Main Warehouse - TIDEL Park',
      capacity: 50,
      usedCapacity: 25,
      status: 'partial'
    },
    {
      id: 'BIN006',
      binCode: 'B-01-01',
      zone: 'B',
      warehouse: 'Main Warehouse - TIDEL Park',
      capacity: 60,
      usedCapacity: 15,
      status: 'partial'
    }
  ];

  const filteredMaterials = materials.filter(m =>
    m.name.toLowerCase().includes(searchMaterial.toLowerCase()) ||
    m.category.toLowerCase().includes(searchMaterial.toLowerCase())
  );

  const filteredBins = availableBins.filter(b =>
    b.binCode.toLowerCase().includes(searchBin.toLowerCase()) ||
    b.zone.toLowerCase().includes(searchBin.toLowerCase())
  );

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    Alert.alert(type === 'success' ? 'Success' : 'Error', message);
  };

  const handleAllocate = () => {
    if (!selectedMaterial || !selectedBin || !quantity) {
      showToast('Please fill all fields', 'error');
      return;
    }

    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      showToast('Please enter a valid quantity', 'error');
      return;
    }

    if (qty > selectedMaterial.availableQty) {
      showToast(`Quantity exceeds available stock (${selectedMaterial.availableQty} ${selectedMaterial.unit})`, 'error');
      return;
    }

    showToast(`Successfully allocated ${qty} ${selectedMaterial.unit} of ${selectedMaterial.name} to bin ${selectedBin.binCode}`);
    setTimeout(() => {
      onSuccess();
    }, 1500);
  };

  const getAvailableSpace = (bin: AvailableBin) => {
    return bin.capacity - bin.usedCapacity;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Allocate Stock to Bin</Text>
            <Text style={styles.headerSubtitle}>Assign materials to storage bins</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        {/* Info Card */}
        <Card style={styles.infoCard}>
          <View style={styles.infoContent}>
            <AlertCircleIcon width={20} height={20} color="#2563EB" />
            <View style={styles.infoTextContainer}>
              <Text style={styles.infoText}>
                <Text style={styles.infoTextBold}>Stock Allocation:</Text> Assign received materials from the receiving area to designated storage bins for organized inventory management.
              </Text>
            </View>
          </View>
        </Card>

        {/* Step 1: Select Material */}
        <View>
          <View style={styles.stepHeader}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>1</Text>
            </View>
            <Text style={styles.stepTitle}>Select Material</Text>
          </View>

          {/* Search */}
          <View style={styles.searchContainer}>
            <View style={styles.searchIconWrapper}>
              <SearchIcon width={20} height={20} color="#9CA3AF" />
            </View>
            <Input
              placeholder="Search materials..."
              value={searchMaterial}
              onChangeText={setSearchMaterial}
              style={styles.searchInput}
            />
          </View>

          {/* Materials List */}
          <View style={styles.materialsList}>
            {filteredMaterials.map((material) => (
              <TouchableOpacity
                key={material.id}
                onPress={() => setSelectedMaterial(material)}
              >
                <Card style={[
                  styles.materialCard,
                  selectedMaterial?.id === material.id && styles.materialCardSelected
                ]}>
                  <View style={styles.materialContent}>
                    <View style={[
                      styles.materialIconContainer,
                      selectedMaterial?.id === material.id && styles.materialIconContainerSelected
                    ]}>
                      <PackageIcon
                        width={20}
                        height={20}
                        color={selectedMaterial?.id === material.id ? '#FFFFFF' : '#374151'}
                      />
                    </View>
                    <View style={styles.materialTextContainer}>
                      <Text style={styles.materialName}>{material.name}</Text>
                      <Text style={styles.materialCategory}>{material.category}</Text>
                      <View style={styles.materialInfoRow}>
                        <Text style={styles.materialAvailable}>
                          Available: {material.availableQty} {material.unit}
                        </Text>
                        <Text style={styles.materialLocation}>• {material.location}</Text>
                      </View>
                    </View>
                    {selectedMaterial?.id === material.id && (
                      <CheckCircle2Icon width={24} height={24} color="#2563EB" />
                    )}
                  </View>
                </Card>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Step 2: Enter Quantity */}
        {selectedMaterial && (
          <View>
            <View style={styles.stepHeader}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <Text style={styles.stepTitle}>Enter Quantity</Text>
            </View>

            <Card style={styles.quantityCard}>
              <Text style={styles.quantityLabel}>
                Quantity to Allocate ({selectedMaterial.unit})
              </Text>
              <View style={styles.quantityControls}>
                <Button
                  variant="outline"
                  onPress={() => {
                    const current = parseFloat(quantity) || 0;
                    if (current > 0) setQuantity(String(current - 1));
                  }}
                  disabled={!quantity || parseFloat(quantity) <= 0}
                  style={styles.quantityButton}
                >
                  <View style={styles.minusIcon}>
                    <View style={styles.minusLine} />
                  </View>
                </Button>
                <Input
                  value={quantity}
                  onChangeText={setQuantity}
                  placeholder="Enter quantity"
                  keyboardType="numeric"
                  style={styles.quantityInput}
                />
                <Button
                  variant="outline"
                  onPress={() => {
                    const current = parseFloat(quantity) || 0;
                    if (current < selectedMaterial.availableQty) {
                      setQuantity(String(current + 1));
                    }
                  }}
                  disabled={parseFloat(quantity) >= selectedMaterial.availableQty}
                  style={styles.quantityButton}
                >
                  <PlusIcon width={16} height={16} color="#374151" />
                </Button>
              </View>
              <Text style={styles.quantityHelpText}>
                Max available: {selectedMaterial.availableQty} {selectedMaterial.unit}
              </Text>
            </Card>
          </View>
        )}

        {/* Step 3: Select Bin */}
        {selectedMaterial && quantity && (
          <View>
            <View style={styles.stepHeader}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <Text style={styles.stepTitle}>Select Destination Bin</Text>
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
              <View style={styles.searchIconWrapper}>
                <SearchIcon width={20} height={20} color="#9CA3AF" />
              </View>
              <Input
                placeholder="Search bins..."
                value={searchBin}
                onChangeText={setSearchBin}
                style={styles.searchInput}
              />
            </View>

            {/* Bins List */}
            <View style={styles.binsList}>
              {filteredBins.map((bin) => {
                const availableSpace = getAvailableSpace(bin);
                const utilizationPercent = Math.round((bin.usedCapacity / bin.capacity) * 100);

                return (
                  <TouchableOpacity
                    key={bin.id}
                    onPress={() => setSelectedBin(bin)}
                  >
                    <Card style={[
                      styles.binCard,
                      selectedBin?.id === bin.id && styles.binCardSelected
                    ]}>
                      <View style={styles.binContent}>
                        <View style={[
                          styles.binIconContainer,
                          selectedBin?.id === bin.id && styles.binIconContainerSelected
                        ]}>
                          <PackageIcon
                            width={20}
                            height={20}
                            color={selectedBin?.id === bin.id ? '#FFFFFF' : '#374151'}
                          />
                        </View>
                        <View style={styles.binTextContainer}>
                          <View style={styles.binHeaderRow}>
                            <Text style={styles.binCode}>{bin.binCode}</Text>
                            <View style={[
                              styles.binStatusBadge,
                              bin.status === 'empty' ? styles.binStatusEmpty : styles.binStatusPartial
                            ]}>
                              <Text style={[
                                styles.binStatusText,
                                bin.status === 'empty' ? styles.binStatusTextEmpty : styles.binStatusTextPartial
                              ]}>
                                {bin.status.toUpperCase()}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.binLocation}>
                            Zone {bin.zone} • {bin.warehouse}
                          </Text>

                          {/* Space Info */}
                          <View style={styles.spaceInfo}>
                            <View style={styles.spaceInfoRow}>
                              <Text style={styles.spaceInfoLabel}>Available Space</Text>
                              <Text style={styles.spaceInfoValue}>
                                {availableSpace} sqft ({100 - utilizationPercent}%)
                              </Text>
                            </View>
                            <View style={styles.progressBar}>
                              <View
                                style={[
                                  styles.progressFill,
                                  { width: `${100 - utilizationPercent}%` }
                                ]}
                              />
                            </View>
                          </View>
                        </View>
                        {selectedBin?.id === bin.id && (
                          <CheckCircle2Icon width={24} height={24} color="#16A34A" />
                        )}
                      </View>
                    </Card>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Summary & Submit */}
        {selectedMaterial && quantity && selectedBin && (
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Allocation Summary</Text>
            <View style={styles.summaryDetails}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Material:</Text>
                <Text style={styles.summaryValue}>{selectedMaterial.name}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Quantity:</Text>
                <Text style={styles.summaryValueGreen}>
                  {quantity} {selectedMaterial.unit}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Destination Bin:</Text>
                <Text style={styles.summaryValue}>{selectedBin.binCode}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Zone:</Text>
                <Text style={styles.summaryValue}>{selectedBin.zone}</Text>
              </View>
            </View>

            <Button
              onPress={handleAllocate}
              style={styles.submitButton}
            >
              <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Confirm Allocation</Text>
            </Button>
          </Card>
        )}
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
    backgroundColor: '#003366',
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
  },
  infoCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoText: {
    fontSize: 12,
    color: '#1E40AF',
  },
  infoTextBold: {
    fontWeight: '600',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  stepNumber: {
    width: 28,
    height: 28,
    backgroundColor: '#003366',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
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
  materialsList: {
    gap: 8,
  },
  materialCard: {
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  materialCardSelected: {
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#2563EB',
  },
  materialContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  materialIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  materialIconContainerSelected: {
    backgroundColor: '#2563EB',
  },
  materialTextContainer: {
    flex: 1,
  },
  materialName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  materialCategory: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  materialInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  materialAvailable: {
    fontSize: 14,
    fontWeight: '600',
    color: '#15803D',
  },
  materialLocation: {
    fontSize: 14,
    color: '#6B7280',
  },
  quantityCard: {
    padding: 8,
  },
  quantityLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  quantityControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
  },
  quantityInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  minusIcon: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  minusLine: {
    width: 12,
    height: 2,
    backgroundColor: '#374151',
    borderRadius: 1,
  },
  quantityHelpText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  binsList: {
    gap: 8,
  },
  binCard: {
    padding: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  binCardSelected: {
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#16A34A',
  },
  binContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  binIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  binIconContainerSelected: {
    backgroundColor: '#16A34A',
  },
  binTextContainer: {
    flex: 1,
  },
  binHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  binCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  binStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  binStatusEmpty: {
    backgroundColor: '#F3F4F6',
  },
  binStatusPartial: {
    backgroundColor: '#DBEAFE',
  },
  binStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  binStatusTextEmpty: {
    color: '#374151',
  },
  binStatusTextPartial: {
    color: '#1E40AF',
  },
  binLocation: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  spaceInfo: {
    marginTop: 4,
  },
  spaceInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  spaceInfoLabel: {
    fontSize: 12,
    color: '#374151',
  },
  spaceInfoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
  },
  progressBar: {
    width: '100%',
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#16A34A',
    borderRadius: 3,
  },
  summaryCard: {
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#BBF7D0',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  summaryDetails: {
    gap: 8,
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  summaryValueGreen: {
    fontSize: 14,
    fontWeight: '600',
    color: '#15803D',
  },
  submitButton: {
    height: 48,
    backgroundColor: '#16A34A',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
});
