import {
  AlertCircleIcon,
  ArrowLeftIcon,
  PackageIcon,
  PlusIcon,
  RefreshCwIcon,
  SendIcon,
  Trash2Icon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Dropdown from '@/components/ui/dropdown';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
interface StockReturnProps {
  onBack: () => void;
  onSubmit: () => void;
}

interface IssuedMaterial {
  issueId: string;
  issueNo: string;
  materialName: string;
  issuedQty: number;
  unit: string;
  issueDate: string;
  remainingQty: number;
}

interface ReturnItem {
  id: string;
  issueId: string;
  issueNo: string;
  materialName: string;
  issuedQty: number;
  returnQty: string;
  unit: string;
  condition: 'good' | 'damaged' | 'partial-use';
  reason: string;
}

const showToast = (message: string, type: 'success' | 'error' = 'success') => {
  Alert.alert(type === 'success' ? 'Success' : 'Error', message);
};

export default function StockReturn({ onBack, onSubmit }: StockReturnProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [projectName, setProjectName] = useState('TIDEL Park Phase 2');
  const [returnDate, setReturnDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('');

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

  const issuedMaterials: IssuedMaterial[] = [
    { issueId: 'ISS001', issueNo: 'ISS/2026/001', materialName: 'TMT Bars - 12mm', issuedQty: 2.5, unit: 'Tons', issueDate: '2026-01-20', remainingQty: 0.8 },
    { issueId: 'ISS002', issueNo: 'ISS/2026/002', materialName: 'Cement - OPC 53 Grade', issuedQty: 150, unit: 'Bags', issueDate: '2026-01-20', remainingQty: 25 },
    { issueId: 'ISS003', issueNo: 'ISS/2026/003', materialName: 'M-Sand', issuedQty: 12, unit: 'Cum', issueDate: '2026-01-21', remainingQty: 3 },
    { issueId: 'ISS004', issueNo: 'ISS/2026/004', materialName: 'Binding Wire', issuedQty: 50, unit: 'Kg', issueDate: '2026-01-21', remainingQty: 15 }
  ];

  const [returnItems, setReturnItems] = useState<ReturnItem[]>([]);

  const handleAddReturnItem = (material: IssuedMaterial) => {
    const existingItem = returnItems.find(item => item.issueId === material.issueId);
    if (existingItem) {
      showToast('This material is already added to return list', 'error');
      return;
    }

    const newItem: ReturnItem = {
      id: Date.now().toString(),
      issueId: material.issueId,
      issueNo: material.issueNo,
      materialName: material.materialName,
      issuedQty: material.issuedQty,
      returnQty: material.remainingQty.toString(),
      unit: material.unit,
      condition: 'good',
      reason: ''
    };
    setReturnItems([...returnItems, newItem]);
  };

  const handleRemoveReturnItem = (id: string) => {
    setReturnItems(returnItems.filter(item => item.id !== id));
  };

  const handleReturnItemChange = (id: string, field: keyof ReturnItem, value: string) => {
    setReturnItems(returnItems.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const handleSubmitReturn = () => {
    if (returnItems.length === 0) {
      showToast('Please add at least one item to return', 'error');
      return;
    }

    const hasInvalidQty = returnItems.some(item => {
      const returnQty = parseFloat(item.returnQty);
      const issued = issuedMaterials.find(m => m.issueId === item.issueId);
      return !returnQty || returnQty <= 0 || (issued && returnQty > issued.remainingQty);
    });

    if (hasInvalidQty) {
      showToast('Please enter valid return quantities', 'error');
      return;
    }

    const hasEmptyReason = returnItems.some(item => !item.reason.trim());
    if (hasEmptyReason) {
      showToast('Please provide reason for all return items', 'error');
      return;
    }

    showToast('Stock return request submitted for approval');
    onSubmit();
  };

  const getConditionColor = (condition: string) => {
    const colors = {
      good: { bg: '#D1FAE5', text: '#047857', border: '#6EE7B7' },
      damaged: { bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' },
      'partial-use': { bg: '#FFEDD5', text: '#C2410C', border: '#FED7AA' }
    };
    return colors[condition as keyof typeof colors] || colors.good;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon color="#FFFFFF" width={24} height={24} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Stock Return</Text>
            <Text style={styles.headerSubtitle}>Return unused materials to store</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Return Details</Text>
          <View style={styles.formGroup}>
            <Text style={styles.label}>Project Name</Text>
            <Dropdown
              data={[
                { label: 'TIDEL Park Phase 2', value: 'TIDEL Park Phase 2' },
                { label: 'Metro Rail Station', value: 'Metro Rail Station' },
                { label: 'Government Office Complex', value: 'Government Office Complex' }
              ]}
              value={projectName}
              placeholder="Select Project"
              onSelect={(item) => setProjectName(item.value as string)}
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={styles.label}>Return Date</Text>
            <TextInput value={returnDate} onChangeText={setReturnDate} placeholder="DD/MM/YYYY" style={styles.input} />
          </View>
        </Card>

        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <PackageIcon color="#003366" width={20} height={20} />
            <Text style={styles.sectionTitle}>Previously Issued Materials</Text>
          </View>
          <Text style={styles.sectionSubtitle}>Select materials you want to return</Text>

          <View style={styles.materialsList}>
            {issuedMaterials.map((material) => {
              const isAdded = returnItems.some(item => item.issueId === material.issueId);
              return (
                <Card key={material.issueId} style={styles.materialCard}>
                  <View style={styles.materialContent}>
                    <View style={styles.materialInfo}>
                      <Text style={styles.materialName}>{material.materialName}</Text>
                      <Text style={styles.materialIssue}>Issue: {material.issueNo}</Text>
                      <View style={styles.materialStats}>
                        <View>
                          <Text style={styles.statLabel}>Issued</Text>
                          <Text style={styles.statValue}>{material.issuedQty} {material.unit}</Text>
                        </View>
                        <View>
                          <Text style={styles.statLabel}>Can Return</Text>
                          <Text style={styles.statValueGreen}>{material.remainingQty} {material.unit}</Text>
                        </View>
                      </View>
                    </View>
                    <Button
                      onPress={() => handleAddReturnItem(material)}
                      disabled={isAdded || material.remainingQty <= 0}
                      variant="default"
                      style={[styles.addMaterialButton, (isAdded || material.remainingQty <= 0) && styles.addMaterialButtonDisabled]}
                    >
                      <View style={styles.addMaterialButtonContent}>
                        {!isAdded && <PlusIcon color="#FFFFFF" width={16} height={16} />}
                        <Text style={styles.addMaterialButtonText}>{isAdded ? 'Added' : 'Add'}</Text>
                      </View>
                    </Button>
                  </View>
                </Card>
              );
            })}
          </View>
        </Card>

        {returnItems.length > 0 && (
          <Card style={styles.returnItemsCard}>
            <View style={styles.returnItemsHeader}>
              <RefreshCwIcon color="#003366" width={20} height={20} />
              <Text style={styles.returnItemsTitle}>Items to Return ({returnItems.length})</Text>
            </View>

            <View style={styles.returnItemsList}>
              {returnItems.map((item) => {
                const issued = issuedMaterials.find(m => m.issueId === item.issueId);
                const returnQty = parseFloat(item.returnQty) || 0;
                const maxReturn = issued?.remainingQty || 0;
                const isExceeding = returnQty > maxReturn;
                const conditionColor = getConditionColor(item.condition);

                return (
                  <Card key={item.id} style={styles.returnItemCard}>
                    <View style={styles.returnItemHeader}>
                      <View style={styles.returnItemInfo}>
                        <Text style={styles.returnItemName}>{item.materialName}</Text>
                        <Text style={styles.returnItemIssue}>Issue: {item.issueNo}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleRemoveReturnItem(item.id)} style={styles.removeButton}>
                        <Trash2Icon color="#DC2626" width={16} height={16} />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.returnItemRow}>
                      <View style={styles.returnItemField}>
                        <Text style={styles.labelSmall}>Return Quantity *</Text>
                        <TextInput
                          value={item.returnQty}
                          onChangeText={(value) => handleReturnItemChange(item.id, 'returnQty', value)}
                          placeholder="0"
                          keyboardType="numeric"
                          style={styles.input}
                        />
                        <Text style={styles.maxText}>Max: {maxReturn} {item.unit}</Text>
                      </View>
                      <View style={styles.returnItemField}>
                        <Text style={styles.labelSmall}>Condition *</Text>
                        <Dropdown
                          data={[
                            { label: 'Good - Unused', value: 'good' },
                            { label: 'Partial Use', value: 'partial-use' },
                            { label: 'Damaged', value: 'damaged' }
                          ]}
                          value={item.condition}
                          placeholder="Select Condition"
                          onSelect={(selectedItem) => handleReturnItemChange(item.id, 'condition', selectedItem.value as string)}
                        />
                      </View>
                    </View>

                    <View style={styles.formGroup}>
                      <Text style={styles.labelSmall}>Return Reason *</Text>
                      <TextInput
                        value={item.reason}
                        onChangeText={(value) => handleReturnItemChange(item.id, 'reason', value)}
                        placeholder="e.g., Work completed early, Material not required..."
                        style={[styles.input, styles.textArea]}
                        multiline
                        numberOfLines={2}
                      />
                    </View>

                    <View style={[styles.conditionBadge, { backgroundColor: conditionColor.bg, borderColor: conditionColor.border }]}>
                      <Text style={[styles.conditionBadgeText, { color: conditionColor.text }]}>
                        {item.condition === 'good' ? '✓ Good Condition' : item.condition === 'damaged' ? '⚠ Damaged' : 'ℹ Partial Use'}
                      </Text>
                    </View>

                    {isExceeding && (
                      <View style={styles.errorBox}>
                        <AlertCircleIcon color="#DC2626" width={16} height={16} />
                        <Text style={styles.errorText}>Return quantity cannot exceed maximum returnable quantity</Text>
                      </View>
                    )}
                  </Card>
                );
              })}
            </View>
          </Card>
        )}

        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>General Remarks</Text>
          <TextInput
            value={remarks}
            onChangeText={setRemarks}
            placeholder="Any additional notes about this return..."
            style={[styles.input, styles.textArea]}
            multiline
            numberOfLines={3}
          />
        </Card>

        <Card style={styles.infoBox}>
          <View style={styles.infoContent}>
            <AlertCircleIcon color="#2563EB" width={20} height={20} />
            <View style={styles.infoText}>
              <Text style={styles.infoTitle}>Return Process</Text>
              <Text style={styles.infoDescription}>
                All returns require Store Manager approval. Materials in good condition will be added back to inventory. Damaged materials will be recorded separately for disposal.
              </Text>
            </View>
          </View>
        </Card>

        <Button
          onPress={handleSubmitReturn}
          disabled={returnItems.length === 0}
          variant="default"
          style={[styles.submitButton, { width: '100%' }, returnItems.length === 0 && styles.submitButtonDisabled]}
        >
          <View style={styles.submitButtonContent}>
            <SendIcon color="#FFFFFF" width={20} height={20} />
            <Text style={styles.submitButtonText}>Submit Return Request</Text>
          </View>
        </Button>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 8 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  content: { flex: 1, padding: 8 },
  section: { padding: 8, marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  sectionSubtitle: { fontSize: 12, color: '#6B7280', marginBottom: 4 },
  formGroup: { marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '500', color: '#374151', marginBottom: 8 },
  labelSmall: { fontSize: 12, color: '#6B7280', marginBottom: 4 },
  input: { height: 44, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, paddingHorizontal: 12, fontSize: 14, backgroundColor: '#FFFFFF' },
  textArea: { height: 64, textAlignVertical: 'top', paddingTop: 8 },
  materialsList: { gap: 8 },
  materialCard: { padding: 8, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB' },
  materialContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  materialInfo: { flex: 1 },
  materialName: { fontSize: 14, fontWeight: '500', color: '#1F2937', marginBottom: 4 },
  materialIssue: { fontSize: 12, color: '#6B7280', marginBottom: 8 },
  materialStats: { flexDirection: 'row', gap: 12 },
  statLabel: { fontSize: 12, color: '#6B7280' },
  statValue: { fontSize: 14, fontWeight: '600', color: '#374151' },
  statValueGreen: { fontSize: 14, fontWeight: '600', color: '#047857' },
  addMaterialButton: { height: 32, paddingHorizontal: 12, backgroundColor: '#003366' },
  addMaterialButtonDisabled: { backgroundColor: '#9CA3AF' },
  addMaterialButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addMaterialButtonText: { fontSize: 12, color: '#FFFFFF', fontWeight: '600' },
  returnItemsCard: { padding: 8, borderWidth: 2, borderColor: '#003366', marginBottom: 8 },
  returnItemsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  returnItemsTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  returnItemsList: { gap: 8 },
  returnItemCard: { padding: 8, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB' },
  returnItemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  returnItemInfo: { flex: 1 },
  returnItemName: { fontSize: 16, fontWeight: '500', color: '#1F2937', marginBottom: 4 },
  returnItemIssue: { fontSize: 12, color: '#6B7280' },
  removeButton: { padding: 4 },
  returnItemRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  returnItemField: { flex: 1 },
  maxText: { fontSize: 12, color: '#6B7280', marginTop: 4 },
  conditionBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4, borderWidth: 1, alignSelf: 'flex-start', marginBottom: 8 },
  conditionBadgeText: { fontSize: 12, fontWeight: '600' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF2F2', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#FECACA' },
  errorText: { fontSize: 12, color: '#B91C1C', flex: 1 },
  infoBox: { padding: 16, backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 12, marginBottom: 16 },
  infoContent: { flexDirection: 'row', gap: 12 },
  infoText: { flex: 1 },
  infoTitle: { fontSize: 14, fontWeight: '500', color: '#1E3A8A', marginBottom: 4 },
  infoDescription: { fontSize: 12, color: '#1D4ED8' },
  submitButton: { height: 48, backgroundColor: '#003366' },
  submitButtonDisabled: { backgroundColor: '#9CA3AF' },
  submitButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  submitButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});
