import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  ChevronRightIcon,
  MapPinIcon,
  PackageIcon,
  XIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Dropdown from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Alert, TextInput as RNTextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface StockTransferFormProps {
  onBack: () => void;
  onSubmit: () => void;
  itemName: string;
  availableStock: number;
}

interface LocationOption {
  id: string;
  name: string;
  available: number;
  unit: string;
}

export default function StockTransferForm({ onBack, onSubmit, itemName, availableStock }: StockTransferFormProps) {
  const insets = useSafeAreaInsets();
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [requestedBy, setRequestedBy] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const locations: LocationOption[] = [
    { id: '1', name: 'Warehouse A', available: 64, unit: 'MT' },
    { id: '2', name: 'Warehouse B', available: 22.5, unit: 'MT' },
    { id: '3', name: 'Yard 1', available: 38.5, unit: 'MT' },
    { id: '4', name: 'Yard 2', available: 0, unit: 'MT' },
    { id: '5', name: 'Covered Storage', available: 0, unit: 'MT' }
  ];

  const fromLocationData = locations.find(l => l.id === fromLocation);
  const availableLocations = locations.filter(l => l.id !== fromLocation);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    Alert.alert(type === 'success' ? 'Success' : 'Error', message);
  };

  const handlePhotoCapture = () => {
    setPhotos([...photos, `photo-${Date.now()}`]);
    showToast('Photo captured');
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    // Validation
    if (!fromLocation) {
      showToast('Please select source location', 'error');
      return;
    }
    if (!toLocation) {
      showToast('Please select destination location', 'error');
      return;
    }
    if (fromLocation === toLocation) {
      showToast('Source and destination cannot be same', 'error');
      return;
    }
    if (!quantity || parseFloat(quantity) <= 0) {
      showToast('Please enter valid quantity', 'error');
      return;
    }
    if (fromLocationData && parseFloat(quantity) > fromLocationData.available) {
      showToast('Quantity exceeds available stock at source location', 'error');
      return;
    }
    if (!transferReason) {
      showToast('Please select transfer reason', 'error');
      return;
    }
    if (!requestedBy) {
      showToast('Please enter requested by field', 'error');
      return;
    }

    showToast('Stock transfer request submitted successfully!');
    onSubmit();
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
            <Text style={styles.headerTitle}>Transfer Stock</Text>
            <Text style={styles.headerSubtitle}>{itemName}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom }]}>
        {/* Total Available Stock */}
        <Card style={styles.stockCard}>
          <View style={styles.stockCardContent}>
            <View>
              <Text style={styles.stockLabel}>Total Available Stock</Text>
              <Text style={styles.stockValue}>{availableStock} MT</Text>
            </View>
            <PackageIcon width={40} height={40} color="rgba(0, 51, 102, 0.3)" />
          </View>
        </Card>

        {/* Transfer Details Form */}
        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Transfer Details</Text>

          <View style={styles.formFields}>
            {/* From Location */}
            <View>
              <Text style={styles.label}>
                From Location <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={locations.filter(l => l.available > 0).map(l => ({
                  label: `${l.name} (${l.available} ${l.unit} available)`,
                  value: l.id
                }))}
                value={fromLocation}
                onSelect={(item) => setFromLocation(item.value as string)}
                placeholder="Select source location"
              />
            </View>

            {/* Visual Transfer Arrow */}
            {fromLocation && (
              <View style={styles.transferArrow}>
                <View style={styles.transferArrowContent}>
                  <MapPinIcon width={20} height={20} color="#003366" />
                  <ChevronRightIcon width={24} height={24} color="#003366" />
                  <MapPinIcon width={20} height={20} color="#003366" />
                </View>
              </View>
            )}

            {/* To Location */}
            <View>
              <Text style={styles.label}>
                To Location <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={availableLocations.map(l => ({
                  label: l.available > 0 ? `${l.name} (Current: ${l.available} ${l.unit})` : l.name,
                  value: l.id
                }))}
                value={toLocation}
                onSelect={(item) => setToLocation(item.value as string)}
                placeholder="Select destination location"
                disabled={!fromLocation}
              />
            </View>

            {/* Quantity */}
            <View>
              <Text style={styles.label}>
                Quantity to Transfer <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.quantityContainer}>
                <RNTextInput
                  placeholder="Enter quantity"
                  value={quantity}
                  onChangeText={setQuantity}
                  style={styles.quantityInput}
                  keyboardType="numeric"
                  editable={!!fromLocation}
                />
                <Text style={styles.quantityUnit}>MT</Text>
              </View>
              {fromLocationData && (
                <Text style={styles.helpText}>
                  Available at source: {fromLocationData.available} {fromLocationData.unit}
                </Text>
              )}
            </View>

            {/* Transfer Reason */}
            <View>
              <Text style={styles.label}>
                Transfer Reason <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={[
                  { label: 'Project Requirement', value: 'project-requirement' },
                  { label: 'Space Optimization', value: 'space-optimization' },
                  { label: 'Urgent Work Requirement', value: 'urgent-work' },
                  { label: 'Quality Segregation', value: 'quality-segregation' },
                  { label: 'Stock Consolidation', value: 'stock-consolidation' },
                  { label: 'Weather Protection', value: 'weather-protection' },
                  { label: 'Other', value: 'other' }
                ]}
                value={transferReason}
                onSelect={(item) => setTransferReason(item.value as string)}
                placeholder="Select reason"
              />
            </View>

            {/* Requested By */}
            <View>
              <Text style={styles.label}>
                Requested By <Text style={styles.required}>*</Text>
              </Text>
              <Input
                placeholder="Enter name"
                value={requestedBy}
                onChangeText={setRequestedBy}
              />
            </View>

            {/* Remarks */}
            <View>
              <Text style={styles.label}>Remarks / Notes</Text>
              <RNTextInput
                placeholder="Enter any additional notes..."
                value={remarks}
                onChangeText={setRemarks}
                style={styles.textarea}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>
        </Card>

        {/* Photo Documentation */}
        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Photo Documentation</Text>
          <Text style={styles.photoSubtitle}>Capture photos before transfer (Optional)</Text>

          <View style={styles.photoGrid}>
            {photos.map((photo, index) => (
              <View key={index} style={styles.photoItem}>
                <View style={styles.photoPlaceholder}>
                  <CameraIcon width={32} height={32} color="#9CA3AF" />
                </View>
                <TouchableOpacity
                  onPress={() => handleRemovePhoto(index)}
                  style={styles.photoRemove}
                >
                  <XIcon width={16} height={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ))}
            {photos.length < 3 && (
              <TouchableOpacity
                onPress={handlePhotoCapture}
                style={styles.photoAdd}
              >
                <CameraIcon width={32} height={32} color="#9CA3AF" />
                <Text style={styles.photoAddText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
        </Card>

        {/* Transfer Summary */}
        {fromLocation && toLocation && quantity && (
          <Card style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Transfer Summary</Text>
            <View style={styles.summaryDetails}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>From:</Text>
                <Text style={styles.summaryValue}>
                  {locations.find(l => l.id === fromLocation)?.name}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>To:</Text>
                <Text style={styles.summaryValue}>
                  {locations.find(l => l.id === toLocation)?.name}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.summaryRowHighlight]}>
                <Text style={styles.summaryLabelHighlight}>Quantity:</Text>
                <Text style={styles.summaryValueHighlight}>{quantity} MT</Text>
              </View>
            </View>
          </Card>
        )}

        {/* Important Note */}
        <Card style={styles.noteCard}>
          <View style={styles.noteContent}>
            <AlertCircleIcon width={20} height={20} color="#EA580C" />
            <View>
              <Text style={styles.noteTitle}>Important Note</Text>
              <Text style={styles.noteText}>
                Stock transfer requires supervisor approval. Physical verification will be conducted at both locations.
              </Text>
            </View>
          </View>
        </Card>

        {/* Submit Button */}
        <Button
          onPress={handleSubmit}
          style={styles.submitButton}
        >
          <PackageIcon width={20} height={20} color="#003366" />
          <Text style={styles.submitButtonText}>Submit Transfer Request</Text>
        </Button>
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
  stockCard: {
    padding: 8,
    backgroundColor: '#FFC107',
    borderRadius: 12,
  },
  stockCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stockLabel: {
    fontSize: 14,
    color: 'rgba(0, 51, 102, 0.8)',
  },
  stockValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#003366',
    marginTop: 4,
  },
  formCard: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  formTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  formFields: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  required: {
    color: '#DC2626',
  },
  transferArrow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  transferArrowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityContainer: {
    position: 'relative',
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingRight: 48,
    height: 44,
    fontSize: 14,
  },
  quantityUnit: {
    position: 'absolute',
    right: 12,
    top: 14,
    fontSize: 14,
    color: '#9CA3AF',
  },
  helpText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  textarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 80,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  photoSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoItem: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoRemove: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoAdd: {
    width: 100,
    height: 100,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoAddText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  summaryCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
  },
  summaryTitle: {
    fontWeight: '600',
    color: '#1E3A8A',
    marginBottom: 12,
  },
  summaryDetails: {
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryRowHighlight: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#BFDBFE',
  },
  summaryLabel: {
    fontSize: 14,
    color: '#1E40AF',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E3A8A',
  },
  summaryLabelHighlight: {
    fontSize: 14,
    color: '#1E40AF',
  },
  summaryValueHighlight: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E3A8A',
  },
  noteCard: {
    padding: 8,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  noteContent: {
    flexDirection: 'row',
    gap: 8,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9A3412',
    marginBottom: 4,
  },
  noteText: {
    fontSize: 12,
    color: '#C2410C',
  },
  submitButton: {
    height: 48,
    backgroundColor: '#FFC107',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#004080',
    fontWeight: '600',
    fontSize: 16,
  },
});
