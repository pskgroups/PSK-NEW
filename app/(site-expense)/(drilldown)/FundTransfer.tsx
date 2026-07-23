import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircleIcon, IndianRupeeIcon } from '@/components/svg';

export default function FundTransfer() {
  const router = useRouter();
  const params = useLocalSearchParams<{ expenseId?: string }>();


  const [transferAmount, setTransferAmount] = useState('');
  const [transferType, setTransferType] = useState<'full' | 'partial'>('full');
  const [remarks, setRemarks] = useState('');


  // Local copy of the pending transfers list so we can look up
  // the expense details based on the expenseId passed from dashboard.
  const pendingTransfers = useMemo(
    () => [
      {
        id: 'EXP-2390',
        category: 'Local Material Purchase',
        requestedAmount: '₹18,000',
        approvedAmount: '₹15,800',
        amountNum: 15800,
        executive: 'Rajesh Kumar',
        executiveId: 'EXE001',
        project: 'Tower A Construction',
        purpose: 'Cement and steel bars',
        date: '28 Jan, 2026',
        approvedBy: 'Deepak Sharma (HO Admin)',
        approvedAt: '28 Jan, 05:30 PM',
        happayCardBalance: '₹85,000',
      },
      {
        id: 'EXP-2388',
        category: 'Machine Repair',
        requestedAmount: '₹25,000',
        approvedAmount: '₹22,500',
        amountNum: 22500,
        executive: 'Priya Sharma',
        executiveId: 'EXE002',
        project: 'Parking Complex',
        purpose: 'Excavator hydraulic system repair',
        date: '27 Jan, 2026',
        approvedBy: 'Sneha Patil (HO Admin)',
        approvedAt: '27 Jan, 06:00 PM',
        happayCardBalance: '₹62,000',
      },
      {
        id: 'EXP-2385',
        category: 'Client Visit Expenses',
        requestedAmount: '₹10,000',
        approvedAmount: '₹8,900',
        amountNum: 8900,
        executive: 'Rajesh Kumar',
        executiveId: 'EXE001',
        project: 'Tower A Construction',
        purpose: 'Client meeting expenses',
        date: '26 Jan, 2026',
        approvedBy: 'Deepak Sharma (HO Admin)',
        approvedAt: '27 Jan, 04:15 PM',
        happayCardBalance: '₹85,000',
      },
    ],
    []
  );

  const selectedExpense = useMemo(
    () =>
      pendingTransfers.find((exp) => exp.id === params.expenseId) ??
      pendingTransfers[0],
    [params.expenseId, pendingTransfers]
  );

  // Initialize defaults when expense changes
  React.useEffect(() => {
    if (selectedExpense) {
      setTransferType('full');
      setTransferAmount(selectedExpense.amountNum.toString());
      setRemarks('');
    }
  }, [selectedExpense]);

//   const handleTransfer = () => {
//     if (!selectedExpense) {
//       Alert.alert('Transfer Error', 'Expense not found');
//       return;
//     }

//     if (transferType === 'partial' && !transferAmount) {
//       Alert.alert('Transfer Error', 'Please enter transfer amount');
//       return;
//     }

//     if (transferType === 'partial' && !remarks) {
//       Alert.alert('Transfer Error', 'Remarks are required for partial transfers');
//       return;
//     }

//     const finalAmount =
//       transferType === 'full'
//         ? selectedExpense.amountNum
//         : parseInt(transferAmount, 10);

//     const transferTypeLabel = transferType === 'full' ? 'Full' : 'Partial';

//     Alert.alert(
//       'Transfer Successful',
//       `${transferTypeLabel} transfer of ₹${finalAmount.toLocaleString(
//         'en-IN'
//       )} to ${selectedExpense.executive}'s Happay card has been recorded.`,
//       [
//         {
//           text: 'OK',
//           onPress: () => router.back(),
//         },
//       ]
//     );
//   };

const handleTransfer = () => {
    if (transferType === 'partial' && !transferAmount) {
      Alert.alert('Transfer Error', 'Please enter transfer amount');
      return;
    }
  
    if (transferType === 'partial' && !remarks) {
      Alert.alert('Transfer Error', 'Remarks are required for partial transfers');
      return;
    }
  
    const finalAmount =
      transferType === 'full'
        ? selectedExpense.amountNum
        : parseInt(transferAmount, 10);
  
    const transferTypeLabel = transferType === 'full' ? 'Full' : 'Partial';
  
    let message = `✅ Transfer Successful!\n\nExpense ID: ${selectedExpense.id}\nTransfer Type: ${transferTypeLabel}\nAmount Transferred: ₹${finalAmount.toLocaleString(
      'en-IN'
    )}\nExecutive: ${selectedExpense.executive}`;
  
    if (transferType === 'partial') {
      const remaining = selectedExpense.amountNum - finalAmount;
      message += `\n\nApproved Amount: ₹${selectedExpense.amountNum.toLocaleString(
        'en-IN'
      )}\nRemaining: ₹${remaining.toLocaleString(
        'en-IN'
      )}\nReason: ${remarks}`;
      message +=
        '\n\n📢 All approvers and the executive will be notified of this partial transfer.';
    } else {
      message +=
        '\n\n📢 Executive will be notified of successful fund transfer.';
    }
  
    Alert.alert('Transfer Successful', message, [
      {
        text: 'OK',
        onPress: () => router.back(),
      },
    ]);
  };

  if (!selectedExpense) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Expense details not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.modalHeader}>
        <Text style={styles.modalTitle}>Fund Transfer</Text>
        <Text style={styles.modalSubtitle}>Expense ID: {selectedExpense.id}</Text>
      </View>

      <ScrollView
        style={styles.modalContent}
        contentContainerStyle={styles.modalContentContainer}
      >
        {/* Expense Details */}
        <View style={[styles.card, styles.modalSectionCard]}>
          <Text style={styles.modalSectionTitle}>Expense Details</Text>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Executive:</Text>
            <Text style={styles.modalValue}>{selectedExpense.executive}</Text>
          </View>
          <View style={styles.modalRow}>
            <Text style={styles.modalLabel}>Project:</Text>
            <Text style={styles.modalValue}>{selectedExpense.project}</Text>
          </View>
        </View>

        {/* Amount Breakdown */}
        <View style={styles.amountCard}>
          <Text style={styles.amountTitle}>Amount Breakdown</Text>

          <View style={styles.amountGrid}>
            <View style={styles.amountBox}>
              <Text style={styles.amountBoxLabel}>Requested Amount</Text>
              <Text style={styles.amountBoxValue}>
                {selectedExpense.requestedAmount}
              </Text>
            </View>
            <View style={[styles.amountBox, styles.amountBoxApproved]}>
              <Text style={styles.amountBoxApprovedLabel}>✓ Approved Amount</Text>
              <Text style={styles.amountBoxApprovedValue}>
                {selectedExpense.approvedAmount}
              </Text>
            </View>
          </View>

          {selectedExpense.requestedAmount !== selectedExpense.approvedAmount && (
            <View style={styles.partialInfo}>
              <AlertCircleIcon width={16} height={16} color="#b45309" />
              <View style={styles.partialInfoTextBlock}>
                <Text style={styles.partialInfoTitle}>Partial Approval</Text>
                <Text style={styles.partialInfoText}>
                  Approver reduced the amount by{' '}
                  {`₹${(
                    parseFloat(
                      selectedExpense.requestedAmount.replace(/[₹,]/g, '')
                    ) -
                    parseFloat(
                      selectedExpense.approvedAmount.replace(/[₹,]/g, '')
                    )
                  ).toLocaleString('en-IN')}`}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.balanceRow}>
            <Text style={styles.balanceLabel}>Current Happay Balance:</Text>
            <Text style={styles.balanceValue}>
              {selectedExpense.happayCardBalance}
            </Text>
          </View>
        </View>

        {/* Transfer Type */}
        <View style={styles.formSection}>
          <Text style={styles.formLabel}>Transfer Type</Text>
          <View style={styles.transferTypeRow}>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => {
                setTransferType('full');
                setTransferAmount(selectedExpense.amountNum.toString());
              }}
              style={[
                styles.transferTypeButton,
                transferType === 'full' && styles.transferTypeButtonFull,
              ]}
            >
              <Text style={styles.transferTypeTitle}>Full Amount</Text>
              <Text style={styles.transferTypeSubtitle}>
                {selectedExpense.approvedAmount}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => {
                setTransferType('partial');
                setTransferAmount('');
              }}
              style={[
                styles.transferTypeButton,
                transferType === 'partial' && styles.transferTypeButtonPartial,
              ]}
            >
              <Text style={styles.transferTypeTitle}>Partial Amount</Text>
              <Text style={styles.transferTypeSubtitle}>Custom amount</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Transfer Amount (for partial) */}
        {transferType === 'partial' && (
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Transfer Amount</Text>
            <View style={styles.amountInputWrapper}>
              <IndianRupeeIcon width={16} height={16} color="#9ca3af" />
              <TextInput
                style={styles.amountInput}
                keyboardType="numeric"
                value={transferAmount}
                onChangeText={setTransferAmount}
                placeholder="Enter amount"
              />
            </View>
            <Text style={styles.maxText}>
              Maximum: ₹{selectedExpense.amountNum.toLocaleString('en-IN')}
            </Text>
          </View>
        )}

        {/* Remarks */}
        <View style={styles.formSection}>
          <View style={styles.remarksLabelRow}>
            <Text style={styles.formLabel}>Remarks</Text>
            {transferType === 'partial' && (
              <Text style={styles.requiredMark}>*</Text>
            )}
          </View>
          <TextInput
            style={styles.remarksInput}
            multiline
            numberOfLines={3}
            value={remarks}
            onChangeText={setRemarks}
            placeholder={
              transferType === 'partial'
                ? 'Required for partial transfer...'
                : 'Optional remarks...'
            }
            textAlignVertical="top"
          />
        </View>

        {/* Summary */}
        <View style={[styles.card, styles.summaryCard]}>
          <Text style={styles.summaryTitle}>Transfer Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Transfer Amount:</Text>
            <Text style={styles.summaryValue}>
              ₹
              {transferType === 'full'
                ? selectedExpense.amountNum.toLocaleString('en-IN')
                : transferAmount || '0'}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>New Balance:</Text>
            <Text style={styles.summaryValueBlue}>
              ₹
              {(
                parseFloat(
                  selectedExpense.happayCardBalance.replace(/[₹,]/g, '')
                ) +
                (transferType === 'full'
                  ? selectedExpense.amountNum
                  : parseFloat(transferAmount || '0'))
              ).toLocaleString('en-IN')}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.modalActions}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleTransfer}
          disabled={transferType === 'partial' && (!transferAmount || !remarks)}
          style={[
            styles.confirmButton,
            transferType === 'partial' &&
              (!transferAmount || !remarks) &&
              styles.confirmButtonDisabled,
          ]}
        >
          <Text style={styles.confirmButtonText}>Confirm Transfer</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => router.back()}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    paddingTop: 16,
  },
  errorText: {
    textAlign: 'center',
    marginTop: 32,
    color: '#ef4444',
    fontSize: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    // marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  modalHeader: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#6b7280',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  modalContentContainer: {
    // paddingBottom: 24,
    gap: 12,
  },
  modalSectionCard: {
    marginBottom: 0,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    // marginBottom: 12,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  modalValue: {
    fontSize: 13,
    fontWeight: '500',
    color: '#111827',
  },
  amountCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    // marginBottom: 12,
  },
  amountTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1d4ed8',
    marginBottom: 12,
  },
  amountGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  amountBox: {
    flex: 1,
    borderRadius: 12,
    padding: 10,
    backgroundColor: '#ffffff',
  },
  amountBoxLabel: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 4,
  },
  amountBoxValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
  },
  amountBoxApproved: {
    backgroundColor: '#dcfce7',
  },
  amountBoxApprovedLabel: {
    fontSize: 11,
    color: '#15803d',
    marginBottom: 4,
  },
  amountBoxApprovedValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#166534',
  },
  partialInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#fef3c7',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  partialInfoTextBlock: {
    flex: 1,
  },
  partialInfoTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 2,
  },
  partialInfoText: {
    fontSize: 12,
    color: '#92400e',
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  balanceLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  balanceValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1d4ed8',
  },
  formSection: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    // marginBottom: 12,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  transferTypeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  transferTypeButton: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 12,
  },
  transferTypeButtonFull: {
    borderColor: '#1d4ed8',
    backgroundColor: '#eff6ff',
  },
  transferTypeButtonPartial: {
    borderColor: '#a855f7',
    backgroundColor: '#faf5ff',
  },
  transferTypeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  transferTypeSubtitle: {
    fontSize: 12,
    color: '#6b7280',
  },
  amountInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 4,
  },
  amountInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: 14,
    color: '#111827',
  },
  maxText: {
    marginTop: 6,
    fontSize: 12,
    color: '#6b7280',
  },
  remarksLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  requiredMark: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700',
  },
  remarksInput: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
    minHeight: 80,
  },
  summaryCard: {
    marginBottom: 50,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  summaryValueBlue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1d4ed8',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#ffffff',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: 'green',
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  cancelButton: {
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '500',
  },
});