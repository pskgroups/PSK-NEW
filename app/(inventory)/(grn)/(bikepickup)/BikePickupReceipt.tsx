import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  CheckCircle2Icon,
  ClockIcon,
  MapPinIcon,
  PackageIcon,
  TruckIcon,
  UserIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Dropdown from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Alert, TextInput as RNTextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface BikePickupReceiptProps {
  onBack: () => void;
  onComplete: () => void;
}

interface MaterialItem {
  id: string;
  name: string;
  quantity: string;
  unit: string;
}

const COURIER_SERVICES = [
  'BlueDart Office',
  'DTDC Office',
  'FedEx Office',
  'DHL Office',
  'India Post Office',
  'Delhivery Hub',
  'Local Courier Office',
  'Other Location'
];

export default function BikePickupReceipt({ onBack, onComplete }: BikePickupReceiptProps) {
  const [currentStep, setCurrentStep] = useState<'pickup-details' | 'materials' | 'photos' | 'review'>('pickup-details');
  const insets = useSafeAreaInsets();
  // Pickup Details
  const [pickupLocation, setPickupLocation] = useState('');
  const [otherLocationName, setOtherLocationName] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [courierServiceName, setCourierServiceName] = useState('');
  const [consignmentNumber, setConsignmentNumber] = useState('');
  const [awbNumber, setAwbNumber] = useState('');

  // Staff Details
  const [staffName, setStaffName] = useState('');
  const [staffRole, setStaffRole] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffEmployeeId, setStaffEmployeeId] = useState('');
  const [bikeNumber, setBikeNumber] = useState('');

  // Receipt Details
  const [pickupDate, setPickupDate] = useState(new Date().toISOString().split('T')[0]);
  const [pickupTime, setPickupTime] = useState(new Date().toTimeString().split(' ')[0].substring(0, 5));
  const [senderName, setSenderName] = useState('');
  const [remarks, setRemarks] = useState('');

  // Materials
  const [materials, setMaterials] = useState<MaterialItem[]>([
    { id: '1', name: '', quantity: '', unit: 'Nos' }
  ]);

  // Photos
  const [consignmentPhotosCaptured, setConsignmentPhotosCaptured] = useState(0);
  const [bikePhotosCaptured, setBikePhotosCaptured] = useState(0);
  const [staffSelfieCaptured, setStaffSelfieCaptured] = useState(false);
  const [locationPhotoCaptured, setLocationPhotoCaptured] = useState(false);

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

  const handleCaptureConsignmentPhoto = () => {
    setConsignmentPhotosCaptured(consignmentPhotosCaptured + 1);
    showToast('Consignment photo captured');
  };

  const handleCaptureBikePhoto = () => {
    setBikePhotosCaptured(bikePhotosCaptured + 1);
    showToast('Bike photo captured');
  };

  const handleCaptureStaffSelfie = () => {
    setStaffSelfieCaptured(true);
    showToast('Staff selfie captured');
  };

  const handleCaptureLocationPhoto = () => {
    setLocationPhotoCaptured(true);
    showToast('Pickup location photo captured');
  };

  const validatePickupDetails = () => {
    if (!pickupLocation) {
      showToast('Please select pickup location', 'error');
      return false;
    }
    if (pickupLocation === 'Other Location' && !otherLocationName.trim()) {
      showToast('Please enter pickup location name', 'error');
      return false;
    }
    if (!staffName.trim()) {
      showToast('Please enter staff name', 'error');
      return false;
    }
    if (!bikeNumber.trim()) {
      showToast('Please enter bike/two-wheeler number', 'error');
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
    if (consignmentPhotosCaptured === 0) {
      showToast('Please capture at least one consignment photo', 'error');
      return false;
    }
    if (bikePhotosCaptured === 0) {
      showToast('Please capture bike photo as proof of transport', 'error');
      return false;
    }
    if (!staffSelfieCaptured) {
      showToast('Please capture staff selfie for authentication', 'error');
      return false;
    }
    if (!locationPhotoCaptured) {
      showToast('Please capture pickup location photo', 'error');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 'pickup-details') {
      if (validatePickupDetails()) {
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
    showToast('Bike pickup receipt created successfully!');
    setTimeout(() => {
      onComplete();
    }, 1000);
  };

  const renderProgressBar = () => {
    const steps = ['pickup-details', 'materials', 'photos', 'review'];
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
            <Text style={styles.headerTitle}>Bike/Two-Wheeler Pickup</Text>
            <Text style={styles.headerSubtitle}>Staff collection receipt</Text>
          </View>
          <View style={styles.stepBadge}>
            <Text style={styles.stepBadgeText}>
              Step {['pickup-details', 'materials', 'photos', 'review'].indexOf(currentStep) + 1}/4
            </Text>
          </View>
        </View>
        {renderProgressBar()}
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + insets.bottom }]}>
        {/* Step 1: Pickup Details */}
        {currentStep === 'pickup-details' && (
          <>
            <Card style={styles.infoCard}>
              <View style={styles.infoContent}>
                <TruckIcon width={24} height={24} color="#2563EB" />
                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoTitle}>Bike/Two-Wheeler Pickup</Text>
                  <Text style={styles.infoDescription}>
                    This mode is for consignments picked up by staff from courier offices or other locations using bike/scooter/two-wheeler. The staff person and bike details will serve as proof of pickup and transport.
                  </Text>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <MapPinIcon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Pickup Location Details</Text>
              </View>

              <View style={styles.formContainer}>
                <View>
                  <Text style={styles.label}>
                    Pickup Location <Text style={styles.required}>*</Text>
                  </Text>
                  <Dropdown
                    data={COURIER_SERVICES.map(service => ({ label: service, value: service }))}
                    value={pickupLocation}
                    onSelect={(item) => setPickupLocation(item.value as string)}
                    placeholder="Select pickup location"
                  />
                </View>

                {pickupLocation === 'Other Location' && (
                  <View>
                    <Text style={styles.label}>
                      Location Name <Text style={styles.required}>*</Text>
                    </Text>
                    <Input
                      placeholder="Enter location name"
                      value={otherLocationName}
                      onChangeText={setOtherLocationName}
                    />
                  </View>
                )}

                <View>
                  <Text style={styles.label}>Pickup Address</Text>
                  <RNTextInput
                    placeholder="Enter complete address..."
                    value={pickupAddress}
                    onChangeText={setPickupAddress}
                    style={styles.textarea}
                    multiline
                    numberOfLines={2}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Courier Service Name</Text>
                  <Input
                    placeholder="Name of courier service (if applicable)"
                    value={courierServiceName}
                    onChangeText={setCourierServiceName}
                  />
                </View>

                <View style={styles.gridRow}>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Consignment No.</Text>
                    <Input
                      placeholder="Consignment #"
                      value={consignmentNumber}
                      onChangeText={setConsignmentNumber}
                    />
                  </View>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>AWB Number</Text>
                    <Input
                      placeholder="AWB #"
                      value={awbNumber}
                      onChangeText={setAwbNumber}
                    />
                  </View>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <UserIcon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Staff & Vehicle Details</Text>
              </View>

              <View style={styles.formContainer}>
                <View>
                  <Text style={styles.label}>
                    Staff Name <Text style={styles.required}>*</Text>
                  </Text>
                  <Input
                    placeholder="Name of staff who picked up"
                    value={staffName}
                    onChangeText={setStaffName}
                  />
                </View>

                <View style={styles.gridRow}>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Role/Designation</Text>
                    <Input
                      placeholder="Site Engineer, etc."
                      value={staffRole}
                      onChangeText={setStaffRole}
                    />
                  </View>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Employee ID</Text>
                    <Input
                      placeholder="EMP ID"
                      value={staffEmployeeId}
                      onChangeText={setStaffEmployeeId}
                    />
                  </View>
                </View>

                <View>
                  <Text style={styles.label}>Contact Number</Text>
                  <Input
                    placeholder="+91 XXXXX XXXXX"
                    value={staffPhone}
                    onChangeText={setStaffPhone}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.vehicleSection}>
                  <View>
                    <Text style={styles.label}>
                      Bike/Two-Wheeler Number <Text style={styles.required}>*</Text>
                    </Text>
                    <Input
                      placeholder="TN 01 AB 1234"
                      value={bikeNumber}
                      onChangeText={(text: string) => setBikeNumber(text.toUpperCase())}
                      style={styles.monoInput}
                    />
                    <Text style={styles.helpText}>
                      Vehicle used for pickup (serves as proof of transport)
                    </Text>
                  </View>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <View style={styles.sectionHeader}>
                <ClockIcon width={20} height={20} color="#003366" />
                <Text style={styles.sectionTitle}>Pickup Details</Text>
              </View>

              <View style={styles.formContainer}>
                <View style={styles.gridRow}>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Pickup Date</Text>
                    <Input
                      placeholder="DD/MM/YYYY"
                      value={pickupDate}
                      onChangeText={setPickupDate}
                    />
                  </View>
                  <View style={styles.gridHalf}>
                    <Text style={styles.label}>Pickup Time</Text>
                    <Input
                      placeholder="HH:MM"
                      value={pickupTime}
                      onChangeText={setPickupTime}
                    />
                  </View>
                </View>

                <View>
                  <Text style={styles.label}>Sender Name</Text>
                  <Input
                    placeholder="Name of sender/supplier"
                    value={senderName}
                    onChangeText={setSenderName}
                  />
                </View>

                <View>
                  <Text style={styles.label}>Remarks</Text>
                  <RNTextInput
                    placeholder="Any additional notes about the pickup..."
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
                  <Text style={styles.sectionTitle}>Consignment Contents</Text>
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
                            data={['Nos', 'Kg', 'Ltr', 'Box', 'Pkt', 'Set'].map(unit => ({ label: unit, value: unit }))}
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
                {/* Consignment Photos */}
                <View style={styles.photoSection}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Consignment Photos <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {consignmentPhotosCaptured > 0
                          ? `${consignmentPhotosCaptured} photo(s) captured`
                          : 'No photos captured yet'}
                      </Text>
                    </View>
                    <PackageIcon width={32} height={32} color="#9CA3AF" />
                  </View>
                  <Button
                    onPress={handleCaptureConsignmentPhoto}
                    style={styles.captureButton}
                  >
                    <CameraIcon width={16} height={16} color="#FFFFFF" />
                    <Text style={styles.captureButtonText}>Capture Consignment Photo</Text>
                  </Button>
                </View>

                {/* Bike Photo */}
                <View style={[
                  styles.photoSection,
                  bikePhotosCaptured > 0 ? styles.photoSectionSuccess : styles.photoSectionWarning
                ]}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Bike/Two-Wheeler Photo <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {bikePhotosCaptured > 0
                          ? `${bikePhotosCaptured} photo(s) - Proof of transport`
                          : 'Required as proof of transport'}
                      </Text>
                    </View>
                    <TruckIcon width={32} height={32} color={bikePhotosCaptured > 0 ? '#059669' : '#D97706'} />
                  </View>
                  {bikePhotosCaptured === 0 && (
                    <Button
                      onPress={handleCaptureBikePhoto}
                      style={styles.warningButton}
                    >
                      <CameraIcon width={16} height={16} color="#FFFFFF" />
                      <Text style={styles.warningButtonText}>Capture Bike Photo</Text>
                    </Button>
                  )}
                  {bikePhotosCaptured > 0 && (
                    <View style={styles.photoSuccess}>
                      <View style={styles.photoSuccessContent}>
                        <CheckCircle2Icon width={16} height={16} color="#047857" />
                        <Text style={styles.photoSuccessText}>Transport Documented</Text>
                      </View>
                      <Button
                        onPress={handleCaptureBikePhoto}
                        style={styles.addMoreButton}
                      >
                        <Text style={styles.addMoreButtonText}>Add More</Text>
                      </Button>
                    </View>
                  )}
                </View>

                {/* Pickup Location Photo */}
                <View style={[
                  styles.photoSection,
                  locationPhotoCaptured ? styles.photoSectionSuccess : styles.photoSectionWarning
                ]}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Pickup Location Photo <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {locationPhotoCaptured
                          ? 'Location documented'
                          : 'Photo of courier office/pickup location'}
                      </Text>
                    </View>
                    <MapPinIcon width={32} height={32} color={locationPhotoCaptured ? '#059669' : '#D97706'} />
                  </View>
                  {!locationPhotoCaptured && (
                    <Button
                      onPress={handleCaptureLocationPhoto}
                      style={styles.warningButton}
                    >
                      <CameraIcon width={16} height={16} color="#FFFFFF" />
                      <Text style={styles.warningButtonText}>Capture Location Photo</Text>
                    </Button>
                  )}
                  {locationPhotoCaptured && (
                    <View style={styles.photoSuccessRow}>
                      <CheckCircle2Icon width={16} height={16} color="#047857" />
                      <Text style={styles.photoSuccessText}>Location Documented</Text>
                    </View>
                  )}
                </View>

                {/* Staff Selfie */}
                <View style={[
                  styles.photoSection,
                  staffSelfieCaptured ? styles.photoSectionSuccess : styles.photoSectionWarning
                ]}>
                  <View style={styles.photoHeader}>
                    <View>
                      <Text style={styles.photoTitle}>
                        Staff Authentication <Text style={styles.required}>*</Text>
                      </Text>
                      <Text style={styles.photoSubtitle}>
                        {staffSelfieCaptured
                          ? 'Staff selfie captured'
                          : 'Selfie with consignment for verification'}
                      </Text>
                    </View>
                    <UserIcon width={32} height={32} color={staffSelfieCaptured ? '#059669' : '#D97706'} />
                  </View>
                  {!staffSelfieCaptured && (
                    <Button
                      onPress={handleCaptureStaffSelfie}
                      style={styles.warningButton}
                    >
                      <CameraIcon width={16} height={16} color="#FFFFFF" />
                      <Text style={styles.warningButtonText}>Capture Staff Selfie</Text>
                    </Button>
                  )}
                  {staffSelfieCaptured && (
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
                    All four photos are mandatory: Consignment, Bike (proof of transport), Pickup location, and Staff selfie. These serve as complete proof of bike pickup.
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
                Please review all details before submitting the pickup receipt.
              </Text>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.reviewSectionTitle}>Pickup Details</Text>
              <View style={styles.reviewDetails}>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Location:</Text>
                  <Text style={styles.reviewValue}>
                    {pickupLocation === 'Other Location' ? otherLocationName : pickupLocation}
                  </Text>
                </View>
                {consignmentNumber && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Consignment No.:</Text>
                    <Text style={styles.reviewValue}>{consignmentNumber}</Text>
                  </View>
                )}
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Pickup Date:</Text>
                  <Text style={styles.reviewValue}>{pickupDate} {pickupTime}</Text>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.reviewSectionTitle}>Staff & Vehicle</Text>
              <View style={styles.reviewDetails}>
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Staff Name:</Text>
                  <Text style={styles.reviewValue}>{staffName}</Text>
                </View>
                {staffRole && (
                  <View style={styles.reviewRow}>
                    <Text style={styles.reviewLabel}>Role:</Text>
                    <Text style={styles.reviewValue}>{staffRole}</Text>
                  </View>
                )}
                <View style={styles.reviewRow}>
                  <Text style={styles.reviewLabel}>Bike Number:</Text>
                  <Text style={[styles.reviewValue, styles.monoText]}>{bikeNumber}</Text>
                </View>
              </View>
            </Card>

            <Card style={styles.card}>
              <Text style={styles.reviewSectionTitle}>Consignment Contents ({materials.length} items)</Text>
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
                  <Text style={styles.reviewCheckText}>Consignment Photos: {consignmentPhotosCaptured}</Text>
                </View>
                <View style={styles.reviewCheckRow}>
                  <CheckCircle2Icon width={16} height={16} color="#059669" />
                  <Text style={styles.reviewCheckText}>Bike Photos: {bikePhotosCaptured}</Text>
                </View>
                <View style={styles.reviewCheckRow}>
                  <CheckCircle2Icon width={16} height={16} color="#059669" />
                  <Text style={styles.reviewCheckText}>Pickup Location Photo: Captured</Text>
                </View>
                <View style={styles.reviewCheckRow}>
                  <CheckCircle2Icon width={16} height={16} color="#059669" />
                  <Text style={styles.reviewCheckText}>Staff Authentication: Complete</Text>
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
          {currentStep !== 'pickup-details' && (
            <Button
              onPress={() => {
                const steps: Array<'pickup-details' | 'materials' | 'photos' | 'review'> = ['pickup-details', 'materials', 'photos', 'review'];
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
  infoCard: {
    padding: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  infoContent: {
    flexDirection: 'row',
    gap: 8,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  infoDescription: {
    fontSize: 12,
    color: '#1E40AF',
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
  vehicleSection: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  monoInput: {
    fontFamily: 'monospace',
  },
  helpText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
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
    gap: 8,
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
  photoSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photoSuccessContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoSuccessText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#047857',
  },
  photoSuccessRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addMoreButton: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: 'transparent',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addMoreButtonText: {
    color: '#374151',
    fontSize: 14,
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
  monoText: {
    fontFamily: 'monospace',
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
