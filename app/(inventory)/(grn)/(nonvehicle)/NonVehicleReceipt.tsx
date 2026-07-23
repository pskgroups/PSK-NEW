import {
  AlertCircleIcon,
  ArrowLeftIcon,
  Building2Icon,
  CameraIcon,
  CheckCircle2Icon,
  FileTextIcon,
  PackageIcon,
  UserIcon as UserCheckIcon,
  UserIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Dropdown from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, TextInput as RNTextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface NonVehicleReceiptProps {
  onBack: () => void;
  onComplete: () => void;
}

interface MaterialItem {
  id: string;
  name: string;
  quantity: string;
  unit: string;
}

const DELIVERY_MODES = [
  'Hand Delivery',
  'Walk-in',
  'Person on Foot',
  'Bicycle',
  'Auto/Rickshaw',
  'Other'
];

export default function NonVehicleReceipt({ onBack, onComplete }: NonVehicleReceiptProps) {
  const [currentStep, setCurrentStep] = useState<'details' | 'materials' | 'photos' | 'review'>('details');
  const insets = useSafeAreaInsets();
  // Delivery Details
  const [deliveryMode, setDeliveryMode] = useState('');
  const [deliveryPersonName, setDeliveryPersonName] = useState('');
  const [deliveryPersonPhone, setDeliveryPersonPhone] = useState('');
  const [deliveryPersonIdType, setDeliveryPersonIdType] = useState('');
  const [deliveryPersonIdNumber, setDeliveryPersonIdNumber] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierLocation, setSupplierLocation] = useState('');

  // Receipt Details
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().split('T')[0]);
  const [receiptTime, setReceiptTime] = useState(new Date().toTimeString().split(' ')[0].substring(0, 5));
  const [receivedBy, setReceivedBy] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [remarks, setRemarks] = useState('');

  // Materials
  const [materials, setMaterials] = useState<MaterialItem[]>([
    { id: '1', name: '', quantity: '', unit: 'Nos' }
  ]);

  // Photos
  const [materialPhotosCaptured, setMaterialPhotosCaptured] = useState(0);
  const [invoicePhotosCaptured, setInvoicePhotosCaptured] = useState(0);
  const [deliveryPersonPhotoCaptured, setDeliveryPersonPhotoCaptured] = useState(false);
  const [receiverSelfieCaptured, setReceiverSelfieCaptured] = useState(false);

  // #5 — device back walks the wizard backwards instead of exiting the module.
  useEffect(() => {
    const steps: Array<'details' | 'materials' | 'photos' | 'review'> = ['details', 'materials', 'photos', 'review'];
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const idx = steps.indexOf(currentStep);
      if (idx > 0) {
        setCurrentStep(steps[idx - 1]);
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [currentStep, onBack]);

  const addMaterialItem = () => {
    const newId = (materials.length + 1).toString();
    setMaterials([...materials, { id: newId, name: '', quantity: '', unit: 'Nos' }]);
  };

  const removeMaterialItem = (id: string) => {
    if (materials.length > 1) {
      setMaterials(materials.filter(m => m.id !== id));
    }
  };

  const updateMaterialItem = (id: string, field: keyof MaterialItem, value: string) => {
    setMaterials(materials.map(m =>
      m.id === id ? { ...m, [field]: value } : m
    ));
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    Alert.alert(type === 'success' ? 'Success' : 'Error', message);
  };

  const handleCaptureMaterialPhoto = () => {
    setMaterialPhotosCaptured(materialPhotosCaptured + 1);
    showToast('Material photo captured');
  };

  const handleCaptureInvoicePhoto = () => {
    setInvoicePhotosCaptured(invoicePhotosCaptured + 1);
    showToast('Invoice/Bill photo captured');
  };

  const handleCaptureDeliveryPersonPhoto = () => {
    setDeliveryPersonPhotoCaptured(true);
    showToast('Delivery person photo captured');
  };

  const handleCaptureReceiverSelfie = () => {
    setReceiverSelfieCaptured(true);
    showToast('Receiver selfie captured');
  };

  const validateDetails = () => {
    if (!deliveryMode) {
      showToast('Please select delivery mode', 'error');
      return false;
    }
    if (!deliveryPersonName.trim()) {
      showToast('Please enter delivery person name', 'error');
      return false;
    }
    if (!receivedBy.trim()) {
      showToast('Please enter receiver name', 'error');
      return false;
    }
    if (!invoiceNumber.trim()) {
      showToast('Please enter invoice/bill number', 'error');
      return false;
    }
    return true;
  };

  const validateMaterials = () => {
    const hasEmptyFields = materials.some(m => !m.name.trim() || !m.quantity.trim());
    if (hasEmptyFields) {
      showToast('Please fill all material details', 'error');
      return false;
    }
    return true;
  };

  const validatePhotos = () => {
    if (materialPhotosCaptured === 0) {
      showToast('Please capture at least one material photo', 'error');
      return false;
    }
    if (!deliveryPersonPhotoCaptured) {
      showToast('Please capture delivery person photo for proof', 'error');
      return false;
    }
    if (!receiverSelfieCaptured) {
      showToast('Please capture receiver selfie for authentication', 'error');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 'details') {
      if (validateDetails()) {
        setCurrentStep('materials');
      }
    } else if (currentStep === 'materials') {
      if (validateMaterials()) {
        setCurrentStep('photos');
      }
    } else if (currentStep === 'photos') {
      if (validatePhotos()) {
        setCurrentStep('review');
      }
    }
  };

  const handleSubmit = () => {
    showToast('Non-vehicle receipt created successfully!');
    setTimeout(() => {
      onComplete();
    }, 1000);
  };

  const renderProgressBar = () => {
    const steps = ['details', 'materials', 'photos', 'review'];
    const currentIndex = steps.indexOf(currentStep);

    return (
      <View style={styles.progressBar}>
        {steps.map((step, index) => (
          <View key={step} style={styles.progressStep}>
            <View style={[
              styles.progressIndicator,
              index <= currentIndex && styles.progressIndicatorActive
            ]} />
          </View>
        ))}
      </View>
    );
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
            <Text style={styles.headerTitle}>Non-Vehicle Receipt</Text>
            <Text style={styles.headerSubtitle}>Hand delivery / Walk-in</Text>
          </View>
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>
              Step {['details', 'materials', 'photos', 'review'].indexOf(currentStep) + 1}/4
            </Text>
          </View>
        </View>
        {renderProgressBar()}
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + insets.bottom }]}>
        {/* Step 1: Delivery Details */}
        {currentStep === 'details' && (
          <>
            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <UserIcon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Delivery Mode & Person Details</Text>
              </View>

              <View style={styles.formContainer}>
                <View>
                  <Text style={styles.label}>
                    Delivery Mode <Text style={styles.required}>*</Text>
                  </Text>
                  <Dropdown
                    data={DELIVERY_MODES.map(mode => ({ label: mode, value: mode }))}
                    value={deliveryMode}
                    onSelect={(item) => setDeliveryMode(item.value as string)}
                    placeholder="Select delivery mode"
                  />
                </View>

                <View>
                  <Text style={styles.label}>
                    Delivery Person Name <Text style={styles.required}>*</Text>
                  </Text>
                  <Input
                    placeholder="Enter person name"
                    value={deliveryPersonName}
                    onChangeText={setDeliveryPersonName}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Contact Number</Text>
                  <Input
                    placeholder="+91 XXXXX XXXXX"
                    value={deliveryPersonPhone}
                    onChangeText={setDeliveryPersonPhone}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.idProofSection}>
                  <Text style={styles.subsectionTitle}>ID Proof (Optional)</Text>

                  <View style={styles.subsectionForm}>
                    <View>
                      <Text style={styles.label}>ID Type</Text>
                      <Dropdown
                        data={['Aadhar Card', 'PAN Card', 'Driving License', 'Voter ID', 'Other'].map(type => ({ label: type, value: type }))}
                        value={deliveryPersonIdType}
                        onSelect={(item) => setDeliveryPersonIdType(item.value as string)}
                        placeholder="Select ID type"
                      />
                    </View>

                    <View>
                      <Text style={styles.label}>ID Number</Text>
                      <Input
                        placeholder="Enter ID number"
                        value={deliveryPersonIdNumber}
                        onChangeText={setDeliveryPersonIdNumber}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <Building2Icon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Supplier/Source Details</Text>
              </View>

              <View style={styles.formContainer}>
                <View>
                  <Text style={styles.label}>Supplier Name</Text>
                  <Input
                    placeholder="Enter supplier/vendor name"
                    value={supplierName}
                    onChangeText={setSupplierName}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Supplier Location</Text>
                  <Input
                    placeholder="Area/City"
                    value={supplierLocation}
                    onChangeText={setSupplierLocation}
                  />
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <FileTextIcon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Receipt Details</Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.gridRow}>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Receipt Date</Text>
                    <Input
                      placeholder="DD/MM/YYYY"
                      value={receiptDate}
                      onChangeText={setReceiptDate}
                    />
                  </View>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Receipt Time</Text>
                    <Input
                      placeholder="HH:MM"
                      value={receiptTime}
                      onChangeText={setReceiptTime}
                    />
                  </View>
                </View>

                <View>
                  <Text style={styles.label}>
                    Received By <Text style={styles.required}>*</Text>
                  </Text>
                  <Input
                    placeholder="Name of person receiving"
                    value={receivedBy}
                    onChangeText={setReceivedBy}
                  />
                </View>

                <View>
                  <Text style={styles.label}>
                    Invoice/Bill Number <Text style={styles.required}>*</Text>
                  </Text>
                  <Input
                    placeholder="Enter invoice/bill number"
                    value={invoiceNumber}
                    onChangeText={setInvoiceNumber}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Remarks</Text>
                  <RNTextInput
                    placeholder="Any additional notes..."
                    value={remarks}
                    onChangeText={setRemarks}
                    style={styles.textarea}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>
            </Card>

          </>
        )}

        {/* Step 2: Materials */}
        {currentStep === 'materials' && (
          <>
            <Card style={styles.card}>
              <View style={styles.materialHeader}>
                <View style={styles.sectionHeader}>
                  <PackageIcon width={20} height={20} color="#003366" />
                  <Text style={styles.sectionTitle}>Materials Received</Text>
                </View>
                <Button
                  onPress={addMaterialItem}
                  style={styles.addButton}
                >
                  <Text style={styles.addButtonText}>+ Add Item</Text>
                </Button>
              </View>

              <View style={styles.materialsContainer}>
                {materials.map((material, index) => (
                  <Card key={material.id} style={styles.materialItem}>
                    <View style={styles.materialItemHeader}>
                      <Text style={styles.materialItemTitle}>Item #{index + 1}</Text>
                      {materials.length > 1 && (
                        <TouchableOpacity
                          onPress={() => removeMaterialItem(material.id)}
                          style={styles.removeButton}
                        >
                          <AlertCircleIcon width={16} height={16} color="#DC2626" />
                        </TouchableOpacity>
                      )}
                    </View>

                    <View style={styles.materialForm}>
                      <View>
                        <Text style={styles.materialLabel}>Material/Item Name</Text>
                        <Input
                          placeholder="Enter item name"
                          value={material.name}
                          onChangeText={(value: string) => updateMaterialItem(material.id, 'name', value)}
                        />
                      </View>

                      <View style={styles.gridRow}>
                        <View style={styles.gridHalf}>
                          <Text style={styles.materialLabel}>Quantity</Text>
                          <Input
                            placeholder="0"
                            value={material.quantity}
                            onChangeText={(value: string) => updateMaterialItem(material.id, 'quantity', value)}
                            keyboardType="numeric"
                          />
                        </View>
                        <View style={styles.gridHalf}>
                          <Text style={styles.materialLabel}>Unit</Text>
                          <Dropdown
                            data={['Nos', 'Kg', 'Ltr', 'Box', 'Pkt', 'Bags', 'Set'].map(unit => ({ label: unit, value: unit }))}
                            value={material.unit}
                            onSelect={(item) => updateMaterialItem(material.id, 'unit', item.value as string)}
                            placeholder="Select unit"
                          />
                        </View>
                      </View>
                    </View>
                  </Card>
                ))}
              </View>
            </Card>
          </>
        )}

        {/* Step 3: Photos */}
        {currentStep === 'photos' && (
          <>
            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <CameraIcon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Documentation & Proof</Text>
              </View>

              <View style={styles.photosContainer}>
                {/* Material Photos */}
                <View style={styles.photoSection}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Material Photos <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {materialPhotosCaptured > 0
                          ? `${materialPhotosCaptured} photo(s) captured`
                          : 'No photos captured yet'}
                      </Text>
                    </View>
                    <PackageIcon width={32} height={32} color="#9CA3AF" />
                  </View>
                  <Button
                    onPress={handleCaptureMaterialPhoto}
                    style={styles.captureButton}
                  >
                    <CameraIcon width={16} height={16} color="#FFFFFF" />
                    <Text style={styles.captureButtonText}>Capture Material Photo</Text>
                  </Button>
                </View>

                {/* Delivery Person Photo */}
                <View style={[
                  styles.photoSection,
                  deliveryPersonPhotoCaptured ? styles.photoSectionSuccess : styles.photoSectionWarning
                ]}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Delivery Person Photo <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {deliveryPersonPhotoCaptured
                          ? 'Photo captured - Proof of delivery'
                          : 'Required as proof of arrival'}
                      </Text>
                    </View>
                    <UserCheckIcon width={32} height={32} color={deliveryPersonPhotoCaptured ? '#059669' : '#D97706'} />
                  </View>
                  {!deliveryPersonPhotoCaptured && (
                    <Button
                      onPress={handleCaptureDeliveryPersonPhoto}
                      style={styles.warningButton}
                    >
                      <CameraIcon width={16} height={16} color="#FFFFFF" />
                      <Text style={styles.warningButtonText}>Capture Delivery Person Photo</Text>
                    </Button>
                  )}
                  {deliveryPersonPhotoCaptured && (
                    <View style={styles.photoSuccessRow}>
                      <CheckCircle2Icon width={16} height={16} color="#047857" />
                      <Text style={styles.photoSuccessText}>Delivery Person Documented</Text>
                    </View>
                  )}
                </View>

                {/* Invoice/Bill Photos */}
                <View style={styles.photoSection}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>Invoice/Bill (Optional)</Text>
                      <Text style={styles.photoSubtitle}>
                        {invoicePhotosCaptured > 0
                          ? `${invoicePhotosCaptured} document(s) captured`
                          : 'No documents captured'}
                      </Text>
                    </View>
                    <FileTextIcon width={32} height={32} color="#9CA3AF" />
                  </View>
                  <Button
                    onPress={handleCaptureInvoicePhoto}
                    style={styles.outlineButton}
                  >
                    <CameraIcon width={16} height={16} color="#374151" />
                    <Text style={styles.outlineButtonText}>Capture Document Photo</Text>
                  </Button>
                </View>

                {/* Receiver Selfie */}
                <View style={[
                  styles.photoSection,
                  receiverSelfieCaptured ? styles.photoSectionSuccess : styles.photoSectionWarning
                ]}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Receiver Authentication <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {receiverSelfieCaptured
                          ? 'Selfie captured successfully'
                          : 'Capture selfie for verification'}
                      </Text>
                    </View>
                    <UserIcon width={32} height={32} color={receiverSelfieCaptured ? '#059669' : '#D97706'} />
                  </View>
                  {!receiverSelfieCaptured && (
                    <Button
                      onPress={handleCaptureReceiverSelfie}
                      style={styles.warningButton}
                    >
                      <CameraIcon width={16} height={16} color="#FFFFFF" />
                      <Text style={styles.warningButtonText}>Capture Receiver Selfie</Text>
                    </Button>
                  )}
                  {receiverSelfieCaptured && (
                    <View style={styles.photoSuccessRow}>
                      <CheckCircle2Icon width={16} height={16} color="#047857" />
                      <Text style={styles.photoSuccessText}>Authentication Complete</Text>
                    </View>
                  )}
                </View>
              </View>
            </Card>

            <Card style={styles.alertCard}>
              <View style={styles.alertContent}>
                <AlertCircleIcon width={20} height={20} color="#D97706" />
                <View>
                  <Text style={styles.alertTitle}>Photo Requirements</Text>
                  <Text style={styles.alertDescription}>
                    Material photo, delivery person photo, and receiver selfie are mandatory. This serves as complete proof of non-vehicle delivery.
                  </Text>
                </View>
              </View>
            </Card>
          </>
        )}

        {/* Step 4: Review */}
        {currentStep === 'review' && (
          <>
            <Card style={styles.reviewCard}>
              <View style={styles.reviewHeader}>
                <CheckCircle2Icon width={24} height={24} color="#059669" />
                <Text style={styles.reviewTitle}>Review & Confirm</Text>
              </View>
              <Text style={styles.reviewDescription}>
                Please review all details before submitting the receipt.
              </Text>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.reviewSectionTitle}>Delivery Details</Text>
              <View style={styles.reviewDetails}>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Delivery Mode:</Text>
                  <Text style={styles.reviewValue}>{deliveryMode}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Delivery Person:</Text>
                  <Text style={styles.reviewValue}>{deliveryPersonName}</Text>
                </View>
                {deliveryPersonPhone && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Contact:</Text>
                    <Text style={styles.reviewValue}>{deliveryPersonPhone}</Text>
                  </View>
                )}
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Received By:</Text>
                  <Text style={styles.reviewValue}>{receivedBy}</Text>
                </View>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Receipt Date:</Text>
                  <Text style={styles.reviewValue}>{receiptDate} {receiptTime}</Text>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.reviewSectionTitle}>Materials Received ({materials.length} items)</Text>
              <View style={styles.reviewMaterials}>
                {materials.map((material) => (
                  <View key={material.id} style={styles.reviewMaterialItem}>
                    <View style={styles.reviewMaterialContent}>
                      <Text style={styles.reviewMaterialName}>{material.name}</Text>
                      <Text style={styles.reviewMaterialQty}>
                        Qty: {material.quantity} {material.unit}
                      </Text>
                    </View>
                    <PackageIcon width={16} height={16} color="#9CA3AF" />
                  </View>
                ))}
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.reviewSectionTitle}>Documentation</Text>
              <View style={styles.reviewDetails}>
                <View style={styles.reviewCheckRow}>
                  <CheckCircle2Icon width={16} height={16} color="#059669" />
                  <Text style={styles.reviewCheckText}>Material Photos: {materialPhotosCaptured}</Text>
                </View>
                <View style={styles.reviewCheckRow}>
                  <CheckCircle2Icon width={16} height={16} color="#059669" />
                  <Text style={styles.reviewCheckText}>Delivery Person Photo: Captured</Text>
                </View>
                <View style={styles.reviewCheckRow}>
                  {invoicePhotosCaptured > 0 ? (
                    <CheckCircle2Icon width={16} height={16} color="#059669" />
                  ) : (
                    <AlertCircleIcon width={16} height={16} color="#9CA3AF" />
                  )}
                  <Text style={styles.reviewCheckText}>Invoice/Bill Photos: {invoicePhotosCaptured}</Text>
                </View>
                <View style={styles.reviewCheckRow}>
                  <CheckCircle2Icon width={16} height={16} color="#059669" />
                  <Text style={styles.reviewCheckText}>Receiver Authentication: Complete</Text>
                </View>
              </View>
            </Card>
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Fixed Bottom Navigation */}
      <View style={styles.bottomActions}>
        <View style={styles.actionsRow}>
          {currentStep !== 'details' && (
            <Button
              onPress={() => {
                const steps: Array<'details' | 'materials' | 'photos' | 'review'> = ['details', 'materials', 'photos', 'review'];
                const currentIndex = steps.indexOf(currentStep);
                setCurrentStep(steps[currentIndex - 1]);
              }}
              style={styles.backButtonAction}
            >
              <Text style={styles.backButtonText}>Back</Text>
            </Button>
          )}

          {currentStep !== 'review' ? (
            <Button
              onPress={handleNext}
              style={styles.nextButton}
            >
              <Text style={styles.nextButtonText}>Next Step</Text>
            </Button>
          ) : (
            <Button
              onPress={handleSubmit}
              style={styles.submitButton}
            >
              <CheckCircle2Icon width={20} height={20} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Submit Receipt</Text>
            </Button>
          )}
        </View>
      </View>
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
    marginBottom: 8,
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
  stepBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  stepBadgeText: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  progressBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressStep: {
    flex: 1,
  },
  progressIndicator: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D1D5DB',
  },
  progressIndicatorActive: {
    backgroundColor: '#10B981',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
    paddingBottom: 96,
  },
  card: {
    padding: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontWeight: '600',
    color: '#1F2937',
  },
  formContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  required: {
    color: '#DC2626',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  gridHalf: {
    flex: 1,
  },
  idProofSection: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  subsectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  subsectionForm: {
    gap: 8,
  },
  textarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 8,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 72,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  infoCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  infoContent: {
    flexDirection: 'row',
    gap: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 12,
    color: '#1E40AF',
  },
  materialHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addButton: {
    borderWidth: 1,
    borderColor: '#003366',
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addButtonText: {
    color: '#003366',
    fontSize: 14,
  },
  materialsContainer: {
    gap: 12,
  },
  materialItem: {
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  materialItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  materialItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  removeButton: {
    padding: 4,
  },
  materialForm: {
    gap: 8,
  },
  materialLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 4,
  },
  photosContainer: {
    gap: 8,
  },
  photoSection: {
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
  },
  photoSectionSuccess: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    borderStyle: 'solid',
  },
  photoSectionWarning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
    borderStyle: 'dashed',
  },
  photoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  photoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  photoSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  captureButton: {
    height: 44,
    backgroundColor: '#003366',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  captureButtonText: {
    color: '#FFFFFF',
  },
  outlineButton: {
    height: 44,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  outlineButtonText: {
    color: '#374151',
  },
  warningButton: {
    height: 44,
    backgroundColor: '#D97706',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  warningButtonText: {
    color: '#FFFFFF',
  },
  photoSuccessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoSuccessText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#047857',
  },
  alertCard: {
    padding: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  alertContent: {
    flexDirection: 'row',
    gap: 8,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#92400E',
    marginBottom: 4,
  },
  alertDescription: {
    fontSize: 12,
    color: '#B45309',
  },
  reviewCard: {
    padding: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 2,
    borderColor: '#BBF7D0',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  reviewTitle: {
    fontWeight: '600',
    color: '#065F46',
  },
  reviewDescription: {
    fontSize: 14,
    color: '#047857',
  },
  reviewSectionTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  reviewDetails: {
    gap: 8,
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  reviewLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  reviewValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  reviewMaterials: {
    gap: 8,
  },
  reviewMaterialItem: {
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewMaterialContent: {
    flex: 1,
  },
  reviewMaterialName: {
    fontWeight: '600',
    color: '#1F2937',
    fontSize: 14,
  },
  reviewMaterialQty: {
    fontSize: 12,
    color: '#6B7280',
  },
  reviewCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewCheckText: {
    fontSize: 14,
    color: '#374151',
  },
  bottomSpacer: {
    height: 24,
  },
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  backButtonAction: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
  },
  backButtonText: {
    color: '#374151',
  },
  nextButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#004080',
  },
  nextButtonText: {
    color: '#FFFFFF',
  },
  submitButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
  },
});
