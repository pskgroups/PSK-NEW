import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CameraIcon,
  CheckCircle2Icon,
  ClockIcon,
  PackageIcon,
  UserIcon,
  XCircleIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';

interface DirectStockApprovalProps {
  // stockId: string;
  onBack: () => void;
  onApproveSuccess: () => void;
  onHold?: () => void;
}

interface MaterialItem {
  name: string;
  quantity: string;
  unit: string;
  rate: string;
  amount: string;
}

const showToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => Alert.alert(type === 'success' ? 'Success' : type === 'error' ? 'Error' : 'Info', msg);

export default function DirectStockApproval({ onBack, onApproveSuccess, onHold }: DirectStockApprovalProps) {
  const router = useRouter();
  const { stockId } = useLocalSearchParams();
  const [activePhotoTab, setActivePhotoTab] = useState<'bill-upload' | 'bill-photo' | 'materials'>('bill-upload');
  const [showSelfieCapture, setShowSelfieCapture] = useState(false);
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [billVerified, setBillVerified] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showHoldForm, setShowHoldForm] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const insets = useSafeAreaInsets();
  const stockData = {
    id: stockId,
    entryNumber: 'DS-2025-001',
    entryDate: '21/01/2026',
    entryTime: '02:30 PM',
    vendor: 'Local Hardware Store',
    billNumber: 'HW-2025-4567',
    billDate: '21/01/2026',
    materials: [
      { name: 'Cement - OPC 53 Grade', quantity: '10', unit: 'Bags', rate: '450.00', amount: '4500.00' },
      { name: 'Steel Nails - 4 inch', quantity: '5', unit: 'Kg', rate: '120.00', amount: '600.00' },
      { name: 'Paint Thinner', quantity: '15', unit: 'Ltr', rate: '80.00', amount: '1200.00' }
    ] as MaterialItem[],
    totalAmount: '8450.00',
    enteredBy: 'Rajesh Kumar',
    enteredByRole: 'Storekeeper',
    enteredByMobile: '+91 98765 12345',
    materialPhotos: 3,
    remarks: 'Urgent materials for ongoing foundation work.'
  };

  const handleVerifyBill = () => {
    setBillVerified(!billVerified);
    showToast(billVerified ? 'Bill verification removed' : 'Bill verified successfully', billVerified ? 'info' : 'success');
  };

  const handleApprove = () => {
    if (!billVerified) {
      showToast('Please verify the bill before approving', 'error');
      return;
    }
    if (!selfieCaptured) {
      showToast('Please capture selfie for face authentication', 'error');
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      showToast('Direct purchase entry approved successfully!');
      setTimeout(() => onApproveSuccess(), 1000);
    }, 2000);
  };

  const handleReject = () => {
    if (!selfieCaptured) {
      showToast('Please capture selfie for face authentication', 'error');
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      showToast('Direct purchase entry rejected');
      setTimeout(() => router.back(), 1000);
    }, 2000);
  };

  const handleHold = () => {
    if (!selfieCaptured) {
      showToast('Please capture selfie for face authentication', 'error');
      return;
    }
    if (!holdReason) {
      showToast('Please provide a reason for holding the entry', 'error');
      return;
    }
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      showToast('Direct purchase entry held');
      setTimeout(() => onHold?.(), 1000);
    }, 2000);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}><ArrowLeftIcon color="#FFFFFF" width={24} height={24} /></TouchableOpacity>
          <View style={styles.headerTextContainer}><Text style={styles.headerTitle}>Approve Direct Stock</Text><Text style={styles.headerSubtitle}>{stockData.entryNumber}</Text></View>
          <View style={styles.statusBadge}><Text style={styles.statusBadgeText}>PENDING</Text></View>
        </View>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: insets.bottom }}>
        <Card style={styles.entryCard}>
          <View style={styles.entryHeader}>
            <View style={styles.entryIcon}><PackageIcon color="#FFFFFF" width={24} height={24} /></View>
            <View><Text style={styles.entryVendor}>{stockData.vendor}</Text><View style={styles.entryDate}><CalendarIcon color="#6B7280" width={12} height={12} /><Text style={styles.entryDateText}>{stockData.entryDate} | {stockData.entryTime}</Text></View></View>
          </View>
          <View style={styles.entryDetails}>
            <View><Text style={styles.entryLabel}>Bill Number</Text><Text style={styles.entryValue}>{stockData.billNumber}</Text></View>
            <View><Text style={styles.entryLabel}>Total Amount</Text><Text style={styles.entryValueAmount}>₹{stockData.totalAmount}</Text></View>
          </View>
        </Card>

        <Card style={[styles.verificationCard, billVerified ? styles.verificationCardVerified : styles.verificationCardPending]}>
          <View style={styles.verificationContent}>
            {billVerified ? <CheckCircle2Icon color="#047857" width={24} height={24} /> : <AlertCircleIcon color="#D97706" width={24} height={24} />}
            <View style={styles.verificationText}>
              <Text style={[styles.verificationTitle, billVerified ? styles.verificationTitleVerified : styles.verificationTitlePending]}>{billVerified ? 'Bill Verified' : 'Bill Verification Required'}</Text>
              <Text style={[styles.verificationSubtitle, billVerified ? styles.verificationSubtitleVerified : styles.verificationSubtitlePending]}>{billVerified ? 'You have verified the bill document' : 'Please review and verify before approval'}</Text>
            </View>
          </View>
          <Button onPress={handleVerifyBill} variant="default" style={[styles.verifyButton, billVerified ? styles.verifyButtonVerified : styles.verifyButtonPending]}>
            <View style={styles.verifyButtonContent}><CheckCircle2Icon color="#FFFFFF" width={16} height={16} /><Text style={styles.verifyButtonText}>{billVerified ? 'Verified' : 'Mark as Verified'}</Text></View>
          </Button>
        </Card>

        <Card style={styles.section}>
          <View style={styles.sectionHeader}><PackageIcon color="#003366" width={20} height={20} /><Text style={styles.sectionTitle}>Material Items ({stockData.materials.length})</Text></View>
          {stockData.materials.map((material, index) => (
            <Card key={index} style={styles.materialCard}>
              <Text style={styles.materialName}>{material.name}</Text>
              <View style={styles.materialDetails}>
                <View style={styles.materialRow}><Text style={styles.materialLabel}>Quantity:</Text><Text style={styles.materialValue}>{material.quantity} {material.unit}</Text></View>
                <View style={styles.materialRow}><Text style={styles.materialLabel}>Rate:</Text><Text style={styles.materialValue}>₹{material.rate}</Text></View>
                <View style={styles.materialRow}><Text style={styles.materialLabel}>Amount:</Text><Text style={styles.materialValueAmount}>₹{material.amount}</Text></View>
              </View>
            </Card>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalValue}>₹{stockData.totalAmount}</Text>
          </View>
        </Card>

        <View style={styles.photoSection}>
          <Text style={styles.photoSectionTitle}>Bill & Documentation</Text>
          <View style={styles.photoTabs}>
            {(['bill-upload', 'bill-photo', 'materials'] as const).map(tab => (
              <TouchableOpacity key={tab} onPress={() => setActivePhotoTab(tab)} style={[styles.photoTab, activePhotoTab === tab && styles.photoTabActive]}>
                <Text style={[styles.photoTabText, activePhotoTab === tab && styles.photoTabTextActive]}>{tab === 'bill-upload' ? 'Bill Upload' : tab === 'bill-photo' ? 'Bill Photo' : `Materials (${stockData.materialPhotos})`}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Card style={styles.photoDisplay}>
            <CameraIcon color="#9CA3AF" width={48} height={48} />
            <Text style={styles.photoDisplayText}>Tap to view full size</Text>
          </Card>
        </View>

        <Card style={[styles.authCard, selfieCaptured ? styles.authCardVerified : styles.authCardPending]}>
          <View style={styles.authHeader}>
            <View style={[styles.authIcon, selfieCaptured ? styles.authIconVerified : styles.authIconPending]}><CameraIcon color="#FFFFFF" width={24} height={24} /></View>
            <View><Text style={[styles.authTitle, selfieCaptured ? styles.authTitleVerified : styles.authTitlePending]}>{selfieCaptured ? 'Face Authentication Complete' : 'Face Authentication Required'}</Text><Text style={[styles.authSubtitle, selfieCaptured ? styles.authSubtitleVerified : styles.authSubtitlePending]}>{selfieCaptured ? 'Your identity has been verified' : 'Capture selfie to verify your identity'}</Text></View>
          </View>
          {!selfieCaptured ? (
            <Button onPress={() => setShowSelfieCapture(true)} variant="default" style={[styles.authButton, { width: '100%' }]}>
              <View style={styles.authButtonContent}><CameraIcon color="#FFFFFF" width={20} height={20} /><Text style={styles.authButtonText}>Capture Selfie for Authentication</Text></View>
            </Button>
          ) : (
            <View style={styles.selfiePreview}>
              <View style={styles.selfiePreviewContent}>
                <View style={styles.selfieAvatar}><UserIcon color="#6B7280" width={32} height={32} /></View>
                <View><Text style={styles.selfiePreviewTitle}>Selfie Captured</Text><Text style={styles.selfiePreviewSubtitle}>Ready for approval</Text></View>
              </View>
              <TouchableOpacity onPress={() => { setSelfieCaptured(false); showToast('Selfie removed', 'info'); }} style={styles.selfieRemove}><XCircleIcon color="#FFFFFF" width={20} height={20} /></TouchableOpacity>
            </View>
          )}
        </Card>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      <View style={styles.bottomActions}>
        <Button onPress={handleReject} disabled={isProcessing} variant="outline" style={styles.rejectButton}>
          <View style={styles.buttonContent}><XCircleIcon color="#DC2626" width={20} height={20} /><Text style={styles.rejectButtonText}>{isProcessing ? 'Processing...' : 'Reject'}</Text></View>
        </Button>
        {/* <Button onPress={handleApprove} disabled={isProcessing || !billVerified || !selfieCaptured} variant="default" style={[styles.approveButton, (!billVerified || !selfieCaptured) && styles.approveButtonDisabled]}>
          <View style={styles.buttonContent}><CheckCircle2Icon color="#FFFFFF" width={20} height={20} /><Text style={styles.approveButtonText}>{isProcessing ? 'Processing...' : 'Approve'}</Text></View>
        </Button> */}
        <Button onPress={() => setShowHoldForm(true)} disabled={isProcessing} variant="outline" style={styles.holdButton}>
          <View style={styles.buttonContent}><ClockIcon color="#6B7280" width={20} height={20} /><Text style={styles.holdButtonText}>Hold</Text></View>
        </Button>
      </View>

      <Modal visible={showSelfieCapture} animationType="slide" transparent={false}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Capture Selfie</Text>
            <TouchableOpacity onPress={() => setShowSelfieCapture(false)} style={styles.modalClose}><XCircleIcon color="#FFFFFF" width={24} height={24} /></TouchableOpacity>
          </View>
          <View style={styles.cameraPreview}>
            <View style={styles.cameraCircle}><UserIcon color="#6B7280" width={128} height={128} /></View>
          </View>
          <View style={styles.modalFooter}>
            <Text style={styles.modalInstructionTitle}>Position your face in the circle</Text>
            <Text style={styles.modalInstructionText}>Make sure your face is clearly visible</Text>
            <Button onPress={() => { setSelfieCaptured(true); setShowSelfieCapture(false); showToast('Selfie captured successfully'); }} variant="default" style={[styles.captureButton, { width: '100%' }]}>
              <View style={styles.captureButtonContent}><CameraIcon color="#FFFFFF" width={24} height={24} /><Text style={styles.captureButtonText}>Capture Photo</Text></View>
            </Button>
          </View>
        </View>
      </Modal>

      <Modal visible={showHoldForm} animationType="slide" transparent={false}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Hold Direct Purchase Entry</Text>
            <TouchableOpacity onPress={() => setShowHoldForm(false)} style={styles.modalClose}><XCircleIcon color="#FFFFFF" width={24} height={24} /></TouchableOpacity>
          </View>
          <View style={styles.holdFormContent}>
            <Text style={styles.holdLabel}>Reason for Holding</Text>
            <TextInput value={holdReason} onChangeText={setHoldReason} placeholder="Enter the reason for holding this entry..." style={styles.holdTextArea} multiline numberOfLines={4} />
          </View>
          <View style={styles.modalFooter}>
            <View style={styles.holdActions}>
              <Button onPress={() => setShowHoldForm(false)} variant="outline" style={styles.holdCancelButton}>
                <View style={styles.buttonContent}><XCircleIcon color="#6B7280" width={20} height={20} /><Text style={styles.holdCancelButtonText}>Cancel</Text></View>
              </Button>
              <Button onPress={handleHold} disabled={isProcessing || !selfieCaptured} variant="default" style={[styles.holdSubmitButton, !selfieCaptured && styles.holdSubmitButtonDisabled]}>
                <View style={styles.buttonContent}><ClockIcon color="#FFFFFF" width={20} height={20} /><Text style={styles.holdSubmitButtonText}>{isProcessing ? 'Processing...' : 'Hold Entry'}</Text></View>
              </Button>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { backgroundColor: '#004080', padding: 8 },
  headerContent: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4 },
  headerTextContainer: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 14, color: 'rgba(255, 255, 255, 0.8)', marginTop: 2 },
  statusBadge: { backgroundColor: '#EAB308', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 4 },
  statusBadgeText: { fontSize: 12, fontWeight: '600', color: '#003366' },
  content: { flex: 1, padding: 8 },
  entryCard: { padding: 16, backgroundColor: '#EFF6FF', borderWidth: 2, borderColor: '#BFDBFE', marginBottom: 16 },
  entryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  entryIcon: { width: 48, height: 48, backgroundColor: '#2563EB', borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  entryVendor: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 4 },
  entryDate: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  entryDateText: { fontSize: 14, color: '#6B7280' },
  entryDetails: { flexDirection: 'row', gap: 12 },
  entryLabel: { fontSize: 12, color: '#6B7280', marginBottom: 2 },
  entryValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  entryValueAmount: { fontSize: 16, fontWeight: 'bold', color: '#047857' },
  verificationCard: { padding: 16, borderWidth: 2, marginBottom: 16 },
  verificationCardVerified: { backgroundColor: '#D1FAE5', borderColor: '#10B981' },
  verificationCardPending: { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' },
  verificationContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
  verificationText: { flex: 1 },
  verificationTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  verificationTitleVerified: { color: '#047857' },
  verificationTitlePending: { color: '#D97706' },
  verificationSubtitle: { fontSize: 14 },
  verificationSubtitleVerified: { color: '#059669' },
  verificationSubtitlePending: { color: '#F59E0B' },
  verifyButton: { height: 36 },
  verifyButtonVerified: { backgroundColor: '#047857' },
  verifyButtonPending: { backgroundColor: '#D97706' },
  verifyButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verifyButtonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  section: { padding: 16, marginBottom: 16 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  materialCard: { padding: 12, backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 8, marginBottom: 12 },
  materialName: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 8 },
  materialDetails: { gap: 4 },
  materialRow: { flexDirection: 'row', justifyContent: 'space-between' },
  materialLabel: { fontSize: 14, color: '#6B7280' },
  materialValue: { fontSize: 14, fontWeight: '600', color: '#1F2937' },
  materialValueAmount: { fontSize: 14, fontWeight: '600', color: '#047857' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  totalLabel: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  totalValue: { fontSize: 24, fontWeight: 'bold', color: '#047857' },
  photoSection: { marginBottom: 16 },
  photoSectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 12 },
  photoTabs: { flexDirection: 'row', backgroundColor: '#E5E7EB', borderRadius: 8, padding: 4, gap: 4, marginBottom: 12 },
  photoTab: { flex: 1, paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  photoTabActive: { backgroundColor: '#FFFFFF' },
  photoTabText: { fontSize: 12, fontWeight: '500', color: '#6B7280' },
  photoTabTextActive: { color: '#1F2937' },
  photoDisplay: { aspectRatio: 16 / 9, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' },
  photoDisplayText: { fontSize: 12, color: '#6B7280', marginTop: 8 },
  authCard: { padding: 16, borderWidth: 2, marginBottom: 16 },
  authCardVerified: { backgroundColor: '#D1FAE5', borderColor: '#10B981' },
  authCardPending: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  authHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  authIcon: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  authIconVerified: { backgroundColor: '#047857' },
  authIconPending: { backgroundColor: '#2563EB' },
  authTitle: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  authTitleVerified: { color: '#047857' },
  authTitlePending: { color: '#1E40AF' },
  authSubtitle: { fontSize: 14 },
  authSubtitleVerified: { color: '#059669' },
  authSubtitlePending: { color: '#3B82F6' },
  authButton: { height: 48, backgroundColor: '#2563EB' },
  authButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  authButtonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  selfiePreview: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  selfiePreviewContent: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#D1FAE5', borderRadius: 8, padding: 12 },
  selfieAvatar: { width: 64, height: 64, backgroundColor: '#E5E7EB', borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  selfiePreviewTitle: { fontSize: 16, fontWeight: '600', color: '#047857' },
  selfiePreviewSubtitle: { fontSize: 14, color: '#059669' },
  selfieRemove: { width: 40, height: 40, backgroundColor: '#EF4444', borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  bottomSpacing: { height: 100 },
  bottomActions: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB', padding: 16, flexDirection: 'row', gap: 12 },
  rejectButton: { flex: 1, height: 48, borderWidth: 1, borderColor: '#FCA5A5' },
  approveButton: { flex: 1, height: 48, backgroundColor: '#047857' },
  approveButtonDisabled: { backgroundColor: '#9CA3AF' },
  holdButton: { flex: 1, height: 48, borderWidth: 1, borderColor: '#D1D5DB' },
  buttonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rejectButtonText: { fontSize: 14, fontWeight: '600', color: '#DC2626' },
  approveButtonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
  holdButtonText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  modalContainer: { flex: 1, backgroundColor: '#000000' },
  modalHeader: { backgroundColor: '#003366', paddingTop: 40, paddingBottom: 16, paddingHorizontal: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF' },
  modalClose: { padding: 8 },
  cameraPreview: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cameraCircle: { width: 256, height: 256, borderRadius: 128, borderWidth: 4, borderColor: 'rgba(255, 255, 255, 0.3)', backgroundColor: '#374151', justifyContent: 'center', alignItems: 'center' },
  modalFooter: { backgroundColor: '#FFFFFF', padding: 16, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  modalInstructionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', textAlign: 'center', marginBottom: 8 },
  modalInstructionText: { fontSize: 14, color: '#6B7280', textAlign: 'center', marginBottom: 16 },
  captureButton: { height: 56, backgroundColor: '#003366' },
  captureButtonContent: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  captureButtonText: { fontSize: 18, fontWeight: '600', color: '#FFFFFF' },
  holdFormContent: { flex: 1, padding: 16 },
  holdLabel: { fontSize: 14, color: '#374151', marginBottom: 8 },
  holdTextArea: { height: 96, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, padding: 12, fontSize: 14, backgroundColor: '#FFFFFF', textAlignVertical: 'top' },
  holdActions: { flexDirection: 'row', gap: 12 },
  holdCancelButton: { flex: 1, height: 48, borderWidth: 1, borderColor: '#D1D5DB' },
  holdCancelButtonText: { fontSize: 14, fontWeight: '600', color: '#6B7280' },
  holdSubmitButton: { flex: 1, height: 48, backgroundColor: '#DC2626' },
  holdSubmitButtonDisabled: { backgroundColor: '#9CA3AF' },
  holdSubmitButtonText: { fontSize: 14, fontWeight: '600', color: '#FFFFFF' },
});