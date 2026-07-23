import {
  AlertCircleIcon,
  CalendarIcon,
  CheckCircle2Icon,
  FileTextIcon,
  ShieldIcon,
  TruckIcon,
  XIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { VahanVehicleInfo } from '@/services/vahanApi';
import { Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface VehicleInfoPopupProps {
  vehicleInfo: VahanVehicleInfo;
  onClose: () => void;
  onProceed?: () => void;
  showProceedButton?: boolean;
}

export default function VehicleInfoPopup({ vehicleInfo, onClose, onProceed, showProceedButton = false }: VehicleInfoPopupProps) {
  const isExpired = (dateString: string): boolean => {
    if (!dateString) return false;
    const parts = dateString.split('-');
    const date = new Date(`${parts[1]} ${parts[0]}, ${parts[2]}`);
    return date < new Date();
  };

  return (
    <Modal
      visible={true}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <Card style={styles.card}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <View style={styles.checkCircle}>
                  <CheckCircle2Icon color="#FFFFFF" width={24} height={24} />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Vehicle Verified</Text>
                  <Text style={styles.headerSubtitle}>Vahan Portal Data</Text>
                </View>
              </View>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <XIcon color="#FFFFFF" width={24} height={24} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.scrollContent}>
              {/* Registration Number - Prominent */}
              <View style={styles.registrationCard}>
                <Text style={styles.registrationLabel}>Registration Number</Text>
                <Text style={styles.registrationNumber}>
                  {vehicleInfo.registrationNumber}
                </Text>
                <View style={styles.statusBadgeContainer}>
                  <View style={[
                    styles.statusBadge,
                    vehicleInfo.rcStatus === 'Active' ? styles.statusBadgeActive : styles.statusBadgeInactive
                  ]}>
                    {vehicleInfo.rcStatus === 'Active' ? (
                      <CheckCircle2Icon color="#047857" width={12} height={12} />
                    ) : (
                      <AlertCircleIcon color="#B91C1C" width={12} height={12} />
                    )}
                    <Text style={[
                      styles.statusBadgeText,
                      vehicleInfo.rcStatus === 'Active' ? styles.statusBadgeTextActive : styles.statusBadgeTextInactive
                    ]}>
                      RC {vehicleInfo.rcStatus}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Owner & Registration Details */}
              <Card style={styles.section}>
                <View style={styles.sectionHeader}>
                  <FileTextIcon color="#003366" width={16} height={16} />
                  <Text style={styles.sectionTitle}>Owner & Registration</Text>
                </View>
                <View style={styles.detailsContainer}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Owner Name</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.ownerName}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Registration Date</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.registrationDate}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Registered At</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.registeredAt}</Text>
                  </View>
                </View>
              </Card>

              {/* Vehicle Specifications */}
              <Card style={styles.section}>
                <View style={styles.sectionHeader}>
                  <TruckIcon color="#003366" width={16} height={16} />
                  <Text style={styles.sectionTitle}>Vehicle Specifications</Text>
                </View>
                <View style={styles.detailsContainer}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Maker & Model</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.makerModel}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Manufacturer</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.makerDescription}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Vehicle Class</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.vehicleClassDescription}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Body Type</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.bodyType}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Fuel Type</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.fuelType}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Color</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.color}</Text>
                  </View>
                </View>
              </Card>

              {/* Technical Details */}
              <Card style={styles.section}>
                <Text style={styles.sectionTitle}>Technical Details</Text>
                <View style={styles.detailsContainer}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Cubic Capacity</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.cubicCapacity}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Cylinders</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.numberOfCylinders}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Wheelbase</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.wheelbase}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Seat Capacity</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.seatCapacity}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Unladen Weight</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.unladenWeight}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Gross Weight</Text>
                    <Text style={styles.detailValue}>{vehicleInfo.grossVehicleWeight}</Text>
                  </View>
                </View>
              </Card>

              {/* Validity & Compliance */}
              <Card style={styles.section}>
                <View style={styles.sectionHeader}>
                  <CalendarIcon color="#003366" width={16} height={16} />
                  <Text style={styles.sectionTitle}>Validity & Compliance</Text>
                </View>
                <View style={styles.validityContainer}>
                  <View style={styles.validityRow}>
                    <View>
                      <Text style={styles.validityLabel}>Fitness Valid Upto</Text>
                      <Text style={styles.validityValue}>{vehicleInfo.fitnessUpto}</Text>
                    </View>
                    <View style={[
                      styles.validityBadge,
                      isExpired(vehicleInfo.fitnessUpto) ? styles.validityBadgeExpired : styles.validityBadgeValid
                    ]}>
                      <Text style={[
                        styles.validityBadgeText,
                        isExpired(vehicleInfo.fitnessUpto) ? styles.validityBadgeTextExpired : styles.validityBadgeTextValid
                      ]}>
                        {isExpired(vehicleInfo.fitnessUpto) ? 'Expired' : 'Valid'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.validityRow}>
                    <View>
                      <Text style={styles.validityLabel}>Insurance Valid Upto</Text>
                      <Text style={styles.validityValue}>{vehicleInfo.insuranceUpto}</Text>
                    </View>
                    <View style={[
                      styles.validityBadge,
                      isExpired(vehicleInfo.insuranceUpto) ? styles.validityBadgeExpired : styles.validityBadgeValid
                    ]}>
                      <Text style={[
                        styles.validityBadgeText,
                        isExpired(vehicleInfo.insuranceUpto) ? styles.validityBadgeTextExpired : styles.validityBadgeTextValid
                      ]}>
                        {isExpired(vehicleInfo.insuranceUpto) ? 'Expired' : 'Valid'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.validityRow}>
                    <View>
                      <Text style={styles.validityLabel}>PUCC Valid Upto</Text>
                      <Text style={styles.validityValue}>{vehicleInfo.puccUpto}</Text>
                    </View>
                    <View style={[
                      styles.validityBadge,
                      isExpired(vehicleInfo.puccUpto) ? styles.validityBadgeExpired : styles.validityBadgeValid
                    ]}>
                      <Text style={[
                        styles.validityBadgeText,
                        isExpired(vehicleInfo.puccUpto) ? styles.validityBadgeTextExpired : styles.validityBadgeTextValid
                      ]}>
                        {isExpired(vehicleInfo.puccUpto) ? 'Expired' : 'Valid'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.validityRow}>
                    <View>
                      <Text style={styles.validityLabel}>Tax Valid Upto</Text>
                      <Text style={styles.validityValue}>{vehicleInfo.taxUpto} ({vehicleInfo.taxMode})</Text>
                    </View>
                    <View style={[
                      styles.validityBadge,
                      isExpired(vehicleInfo.taxUpto) ? styles.validityBadgeExpired : styles.validityBadgeValid
                    ]}>
                      <Text style={[
                        styles.validityBadgeText,
                        isExpired(vehicleInfo.taxUpto) ? styles.validityBadgeTextExpired : styles.validityBadgeTextValid
                      ]}>
                        {isExpired(vehicleInfo.taxUpto) ? 'Expired' : 'Valid'}
                      </Text>
                    </View>
                  </View>
                </View>
              </Card>

              {/* Permits */}
              {vehicleInfo.nationalPermitNumber && (
                <Card style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <ShieldIcon color="#003366" width={16} height={16} />
                    <Text style={styles.sectionTitle}>Permits</Text>
                  </View>
                  <View style={styles.detailsContainer}>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>National Permit No</Text>
                      <Text style={styles.detailValue}>{vehicleInfo.nationalPermitNumber}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Valid Upto</Text>
                      <Text style={styles.detailValue}>{vehicleInfo.nationalPermitUpto}</Text>
                    </View>
                  </View>
                </Card>
              )}

              {/* Finance Details */}
              {vehicleInfo.financed && (
                <Card style={styles.financeCard}>
                  <View style={styles.alertRow}>
                    <AlertCircleIcon color="#D97706" width={20} height={20} />
                    <View style={styles.alertContent}>
                      <Text style={styles.financeTitle}>Financed Vehicle</Text>
                      {vehicleInfo.financier && (
                        <Text style={styles.financeText}>Financier: {vehicleInfo.financier}</Text>
                      )}
                    </View>
                  </View>
                </Card>
              )}

              {/* Blacklist Status */}
              {vehicleInfo.blacklistStatus && (
                <Card style={styles.blacklistCard}>
                  <View style={styles.alertRow}>
                    <AlertCircleIcon color="#DC2626" width={20} height={20} />
                    <View style={styles.alertContent}>
                      <Text style={styles.blacklistTitle}>Blacklisted Vehicle</Text>
                      <Text style={styles.blacklistText}>This vehicle is on the blacklist. Contact authorities.</Text>
                    </View>
                  </View>
                </Card>
              )}
            </ScrollView>

            {/* Actions */}
            <View style={styles.actionsContainer}>
              {showProceedButton && onProceed && (
                <Button
                  onPress={onProceed}
                  variant="default"
                  style={[styles.proceedButton, { width: '100%' }]}
                >
                  <Text style={styles.proceedButtonText}>Proceed with GRN Creation</Text>
                </Button>
              )}
              <Button
                onPress={onClose}
                variant="outline"
                style={[styles.closeActionButton, { width: '100%' }]}
              >
                <Text style={styles.closeActionButtonText}>Close</Text>
              </Button>
            </View>
          </Card>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 512,
    maxHeight: '90%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#003366',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
  },
  registrationCard: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#003366',
    alignItems: 'center',
    marginBottom: 16,
  },
  registrationLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  registrationNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#003366',
    letterSpacing: 2,
  },
  statusBadgeContainer: {
    marginTop: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeActive: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeInactive: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusBadgeTextActive: {
    color: '#047857',
  },
  statusBadgeTextInactive: {
    color: '#B91C1C',
  },
  section: {
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  detailsContainer: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    textAlign: 'right',
  },
  validityContainer: {
    gap: 12,
  },
  validityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  validityLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  validityValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  validityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  validityBadgeExpired: {
    backgroundColor: '#FEE2E2',
  },
  validityBadgeValid: {
    backgroundColor: '#D1FAE5',
  },
  validityBadgeText: {
    fontSize: 12,
  },
  validityBadgeTextExpired: {
    color: '#B91C1C',
  },
  validityBadgeTextValid: {
    color: '#047857',
  },
  financeCard: {
    padding: 16,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 16,
  },
  blacklistCard: {
    padding: 16,
    backgroundColor: '#FEF2F2',
    borderWidth: 2,
    borderColor: '#FECACA',
    marginBottom: 16,
  },
  alertRow: {
    flexDirection: 'row',
    gap: 8,
  },
  alertContent: {
    flex: 1,
  },
  financeTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 4,
  },
  financeText: {
    fontSize: 14,
    color: '#B45309',
  },
  blacklistTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#991B1B',
  },
  blacklistText: {
    fontSize: 14,
    color: '#B91C1C',
  },
  actionsContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 16,
    gap: 8,
    backgroundColor: '#FFFFFF',
  },
  proceedButton: {
    height: 48,
    backgroundColor: '#003366',
  },
  proceedButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  closeActionButton: {
    height: 48,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  closeActionButtonText: {
    color: '#374151',
    fontWeight: '600',
  },
});
