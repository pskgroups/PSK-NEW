import AlertTriangleIcon from "../../../components/svg/AlertTriangleIcon";
import CalendarIcon from "../../../components/svg/CalendarIcon";
import CheckCircle2Icon from "../../../components/svg/CheckCircle2Icon";
import FileTextIcon from "../../../components/svg/FileTextIcon";
import ShieldIcon from "../../../components/svg/ShieldIcon";
import TruckIcon from "../../../components/svg/TruckIcon";
import UserIcon from "../../../components/svg/UserIcon";
import XIcon from "../../../components/svg/XIcon";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { VahanService, VehicleDetails } from "../../../services/VahanService";

interface VehicleInfoPopupProps {
  vehicleNumber: string;
  onClose: () => void;
  onProceed?: (vehicleData: VehicleDetails) => void;
  showProceedButton?: boolean;
}

export default function VehicleInfoPopup({ vehicleNumber, onClose, onProceed, showProceedButton = true }: VehicleInfoPopupProps) {
  const [loading, setLoading] = useState(true);
  const [vehicleData, setVehicleData] = useState<VehicleDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadVehicleData(); }, [vehicleNumber]);

  const loadVehicleData = async () => {
    setLoading(true); setError(null);
    try { const data = await VahanService.verifyVehicle(vehicleNumber); setVehicleData(data); }
    catch (err) { setError("Failed to fetch vehicle details. Please try again."); }
    finally { setLoading(false); }
  };

  const handleProceed = () => { if (vehicleData && onProceed) onProceed(vehicleData); };
  const isDateValid = (dateStr: string): boolean => new Date(dateStr) > new Date();
  const validationResult = vehicleData ? VahanService.isVehicleValid(vehicleData) : null;

  const StatusBadge = ({ status }: { status: string }) => {
    const style = status === "active" ? styles.badgeValid : styles.badgeInvalid;
    return <Badge style={style}><Text style={styles.badgeText}>{status === "active" ? "Active" : status === "expired" ? "Expired" : "Blacklisted"}</Text></Badge>;
  };

  const ValidityBadge = ({ valid }: { valid: boolean }) => (
    <Badge style={valid ? styles.badgeValid : styles.badgeInvalid}><Text style={styles.badgeText}>{valid ? "Valid" : "Expired"}</Text></Badge>
  );

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.popup}>
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <View style={styles.headerIcon}><TruckIcon width={24} height={24} color="#fff" /></View>
              <View><Text style={styles.headerTitle}>Vehicle Information</Text><Text style={styles.headerSubtitle}>Vahan API Verification</Text></View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}><XIcon width={24} height={24} color="#fff" /></TouchableOpacity>
          </View>

          <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
            {loading && <View style={styles.loadingState}><ActivityIndicator size="large" color="#003366" /><Text style={styles.loadingText}>Verifying vehicle from Vahan database...</Text></View>}
            {error && <View style={styles.errorState}><AlertTriangleIcon width={48} height={48} color="#dc2626" /><Text style={styles.errorTitle}>Verification Failed</Text><Text style={styles.errorText}>{error}</Text><Button variant="outline" onPress={loadVehicleData}><Text>Retry</Text></Button></View>}
            {vehicleData && (
              <View style={styles.dataContainer}>
                <Card style={[styles.statusCard, validationResult?.valid ? styles.statusCardValid : styles.statusCardInvalid]}>
                  <View style={styles.statusContent}>
                    <View style={[styles.statusIcon, validationResult?.valid ? styles.iconValid : styles.iconInvalid]}>
                      {validationResult?.valid ? <CheckCircle2Icon width={20} height={20} color="#fff" /> : <AlertTriangleIcon width={20} height={20} color="#fff" />}
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.statusTitle}>{validationResult?.valid ? "Vehicle Verified Successfully" : "Vehicle Verification Issues Detected"}</Text>
                      {!validationResult?.valid && validationResult?.issues?.map((issue, idx) => <Text key={idx} style={styles.issueText}>• {issue}</Text>)}
                    </View>
                  </View>
                </Card>

                <Card style={styles.section}><View style={styles.sectionHeader}><FileTextIcon width={16} height={16} color="#003366" /><Text style={styles.sectionTitle}>Basic Information</Text></View>
                  <View style={styles.grid}><View style={styles.gridItem}><Text style={styles.label}>Registration Number</Text><Text style={styles.value}>{vehicleData.registrationNumber}</Text></View>
                    <View style={styles.gridItem}><Text style={styles.label}>Status</Text><StatusBadge status={vehicleData.status} /></View>
                    <View style={styles.gridItem}><Text style={styles.label}>Vehicle Class</Text><Text style={styles.value}>{vehicleData.vehicleClass}</Text></View>
                  </View>
                </Card>

                <Card style={styles.section}><View style={styles.sectionHeader}><UserIcon width={16} height={16} color="#003366" /><Text style={styles.sectionTitle}>Owner Details</Text></View>
                  <Text style={styles.label}>Owner Name</Text><Text style={styles.value}>{vehicleData.owner}</Text>
                </Card>

                <Card style={styles.section}><View style={styles.sectionHeader}><TruckIcon width={16} height={16} color="#003366" /><Text style={styles.sectionTitle}>Vehicle Specifications</Text></View>
                  <View style={styles.grid}>
                    {[{ l: "Manufacturer", v: vehicleData.manufacturer }, { l: "Model", v: vehicleData.model }, { l: "Vehicle Type", v: vehicleData.vehicleType }, { l: "Body Type", v: vehicleData.bodyType }, { l: "Fuel Type", v: vehicleData.fuelType }, { l: "Color", v: vehicleData.vehicleColor }, { l: "Gross Weight", v: vehicleData.grossWeight }].map((item, i) => (
                      <View key={i} style={styles.gridItem}><Text style={styles.label}>{item.l}</Text><Text style={styles.value}>{item.v}</Text></View>
                    ))}
                  </View>
                </Card>

                <Card style={styles.section}><View style={styles.sectionHeader}><CalendarIcon width={16} height={16} color="#003366" /><Text style={styles.sectionTitle}>Validity & Documents</Text></View>
                  {[{ l: "Fitness Valid Upto", v: vehicleData.fitnessUpto }, { l: "Insurance Valid Upto", v: vehicleData.insuranceUpto }, { l: "PUC Valid Upto", v: vehicleData.pucUpto }, { l: "Tax Valid Upto", v: vehicleData.taxValidity }, { l: "Permit Valid Upto", v: vehicleData.permitUpto }].map((item, i) => (
                    <View key={i} style={styles.validityRow}><View><Text style={styles.validityLabel}>{item.l}</Text><Text style={styles.validityValue}>{item.v}</Text></View><ValidityBadge valid={isDateValid(item.v)} /></View>
                  ))}
                </Card>

                <Card style={styles.section}><View style={styles.sectionHeader}><ShieldIcon width={16} height={16} color="#003366" /><Text style={styles.sectionTitle}>Technical Details</Text></View>
                  <Text style={styles.label}>Engine Number</Text><Text style={styles.monoValue}>{vehicleData.engineNumber}</Text>
                  <Text style={[styles.label, { marginTop: 12 }]}>Chassis Number</Text><Text style={styles.monoValue}>{vehicleData.chassisNumber}</Text>
                </Card>

                <View style={styles.buttonRow}>
                  <Button variant="outline" style={styles.halfButton} onPress={onClose}><Text>Close</Text></Button>
                  {showProceedButton && <Button style={[styles.halfButton, styles.primaryButton]} onPress={handleProceed} disabled={!validationResult?.valid}><Text style={styles.primaryButtonText}>{validationResult?.valid ? "Proceed with GRN" : "Cannot Proceed"}</Text></Button>}
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  popup: { backgroundColor: "#f8fafc", borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: "90%" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#003366", padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  headerContent: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerIcon: { width: 40, height: 40, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 8, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 18, fontWeight: "600", color: "#fff" },
  headerSubtitle: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  closeButton: { padding: 8 },
  content: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 32 },
  loadingState: { alignItems: "center", paddingVertical: 48 },
  loadingText: { fontSize: 14, color: "#6b7280", marginTop: 12 },
  errorState: { alignItems: "center", paddingVertical: 48 },
  errorTitle: { fontSize: 16, color: "#111827", marginTop: 12 },
  errorText: { fontSize: 14, color: "#6b7280", marginTop: 4, marginBottom: 16 },
  dataContainer: { gap: 16 },
  statusCard: { padding: 16, borderWidth: 2 },
  statusCardValid: { borderColor: "#16a34a", backgroundColor: "rgba(22,163,74,0.05)" },
  statusCardInvalid: { borderColor: "#dc2626", backgroundColor: "rgba(220,38,38,0.05)" },
  statusContent: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  statusIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  iconValid: { backgroundColor: "#16a34a" },
  iconInvalid: { backgroundColor: "#dc2626" },
  flex1: { flex: 1 },
  statusTitle: { fontSize: 14, fontWeight: "500", color: "#111827" },
  issueText: { fontSize: 14, color: "#dc2626", marginTop: 4 },
  section: { padding: 16 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: "#111827" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridItem: { width: "48%" },
  label: { fontSize: 12, color: "#6b7280", marginBottom: 4 },
  value: { fontSize: 14, color: "#111827" },
  monoValue: { fontSize: 12, color: "#111827", fontFamily: "monospace" },
  badgeValid: { backgroundColor: "#16a34a" },
  badgeInvalid: { backgroundColor: "#dc2626" },
  badgeText: { color: "#fff", fontSize: 12 },
  validityRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  validityLabel: { fontSize: 14, color: "#111827" },
  validityValue: { fontSize: 12, color: "#6b7280", marginTop: 2 },
  buttonRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  halfButton: { flex: 1 },
  primaryButton: { backgroundColor: "#003366" },
  primaryButtonText: { color: "#fff", fontSize: 14, fontWeight: "500" },
});
