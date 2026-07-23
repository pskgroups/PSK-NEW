import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { detectNumberPlate, type NumberPlateDetection } from "./numberPlateApi";
import { verifyVehicle, type VahanVehicleInfo } from "./vaahanapi";
import { AlertCircleIcon, CameraIcon, CheckCircleIcon, ShieldIcon, ShieldNewIcon, TruckIcon } from "@/components/svg";

type VehicleType = "2-wheeler" | "4-wheeler";
type VehicleStatus = "non-grn" | "grn";
type EntryStep = "capture-plate" | "classify-vehicle" | "vahan-verification" | "review";

interface StoredVehicleRecord {
  registrationNumber: string;
  vehicleType: VehicleType;
  vehicleStatus: VehicleStatus;
  visitCount: number;
  lastVisit: string;
  vahanInfo?: VahanVehicleInfo;
}

const VEHICLE_DB_KEY = "vehicle_entry_database";

const getVehicleDatabase = async (): Promise<Record<string, StoredVehicleRecord>> => {
  try {
    const raw = await AsyncStorage.getItem(VEHICLE_DB_KEY);
    return raw ? (JSON.parse(raw) as Record<string, StoredVehicleRecord>) : {};
  } catch {
    return {};
  }
};

const saveVehicleToDatabase = async (record: StoredVehicleRecord) => {
  const db = await getVehicleDatabase();
  db[record.registrationNumber.replace(/\s+/g, "").toUpperCase()] = record;
  await AsyncStorage.setItem(VEHICLE_DB_KEY, JSON.stringify(db));
};

const getVehicleFromDatabase = async (regNumber: string): Promise<StoredVehicleRecord | null> => {
  const db = await getVehicleDatabase();
  const normalized = regNumber.replace(/\s+/g, "").toUpperCase();
  return db[normalized] ?? null;
};

const showError = (message: string) => Alert.alert("Error", message);
const showSuccess = (message: string) => Alert.alert("Success", message);

export default function VehicleEntryScreen() {
  const [currentStep, setCurrentStep] = useState<EntryStep>("capture-plate");
  const [plateImage, setPlateImage] = useState<string | null>(null);
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType | null>(null);
  const [vehicleStatus, setVehicleStatus] = useState<VehicleStatus | null>(null);
  const [driverName, setDriverName] = useState("");
  const [driverPhone, setDriverPhone] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectionData, setDetectionData] = useState<NumberPlateDetection | null>(null);
  const [vahanInfo, setVahanInfo] = useState<VahanVehicleInfo | null>(null);
  const [existingVehicle, setExistingVehicle] = useState<StoredVehicleRecord | null>(null);
  const [requiresVahan, setRequiresVahan] = useState(false);

  useEffect(() => {
    const run = async () => {
      if (registrationNumber.length < 8) {
        setExistingVehicle(null);
        setRequiresVahan(false);
        return;
      }

      const existing = await getVehicleFromDatabase(registrationNumber);
      if (existing) {
        setExistingVehicle(existing);
        setVehicleType(existing.vehicleType);
        setVehicleStatus(existing.vehicleStatus);
        const needsVahan = shouldRequireVahan(existing);
        setRequiresVahan(needsVahan);
        if (!needsVahan) setVahanInfo(existing.vahanInfo ?? null);
      } else {
        setExistingVehicle(null);
        setRequiresVahan(true);
      }
    };

    run();
  }, [registrationNumber]);

  const stepIndex = useMemo(() => {
    const steps: EntryStep[] = ["capture-plate", "classify-vehicle", "vahan-verification", "review"];
    return steps.findIndex((step) => step === currentStep);
  }, [currentStep]);
  const vahanSkipped = !requiresVahan && stepIndex > 2;

  const shouldRequireVahan = (vehicle: StoredVehicleRecord): boolean => {
    if (vehicle.visitCount === 0) return true;
    if (vehicle.vehicleType === "2-wheeler") return false;
    if (vehicle.vehicleType === "4-wheeler" && vehicle.vehicleStatus === "grn") return false;
    if (vehicle.vehicleType === "4-wheeler" && vehicle.vehicleStatus === "non-grn") return true;
    return true;
  };

  const handleImageCapture = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showError("Camera permission is required to capture number plate");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      quality: 0.8,
      cameraType: ImagePicker.CameraType.back,
    });
    if (result.canceled || !result.assets[0]) return;

    const uri = result.assets[0].uri;
    setPlateImage(uri);
    setIsDetecting(true);

    try {
      const detection = await detectNumberPlate(uri);
      setDetectionData(detection);
      setRegistrationNumber(detection.registrationNumber);
      setVehicleType(detection.vehicleType);
      showSuccess(
        `Detected: ${detection.registrationNumber} (${detection.vehicleType}) - ${Math.round(
          detection.confidence * 100
        )}% confident`
      );
    } catch (error) {
      showError("Failed to detect number plate. Please enter manually.");
      console.error("Detection error:", error);
    } finally {
      setIsDetecting(false);
    }
  };

  const handlePlateCapture = () => {
    if (!registrationNumber || registrationNumber.length < 8) {
      showError("Please enter a valid registration number");
      return;
    }
    setCurrentStep("classify-vehicle");
  };

  const handleVehicleClassification = () => {
    if (!vehicleType) return showError("Please select vehicle type");
    if (!vehicleStatus) return showError("Please mark vehicle as Non-GRN or GRN");

    if (requiresVahan) {
      setCurrentStep("vahan-verification");
    } else {
      showSuccess("Vehicle recognized. No verification needed.");
      setCurrentStep("review");
    }
  };

  const handleVahanVerification = async () => {
    if (!registrationNumber) return showError("Registration number is required");
    setIsVerifying(true);
    try {
      const result = await verifyVehicle(registrationNumber);
      setVahanInfo(result);
      showSuccess("Vahan verification completed successfully");
      setCurrentStep("review");
    } catch (error) {
      showError("Failed to verify vehicle. Please try again.");
      console.error("Vahan verification error:", error);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleComplete = async () => {
    if (!vehicleType || !vehicleStatus || !driverName || !driverPhone) {
      return showError("Please fill all required fields");
    }
    const visitCount = existingVehicle ? existingVehicle.visitCount + 1 : 1;
    const vehicleRecord: StoredVehicleRecord = {
      registrationNumber: registrationNumber.toUpperCase(),
      vehicleType,
      vehicleStatus,
      visitCount,
      lastVisit: new Date().toISOString(),
      vahanInfo: vahanInfo ?? existingVehicle?.vahanInfo,
    };
    await saveVehicleToDatabase(vehicleRecord);

    showSuccess("Vehicle entry completed successfully");
    // The GRN process starts with the E-way Bill QR scan.
    router.push({
      pathname: "/(inventory)/(grn)/EwayBillEntry" as any,
      params: {
        id: registrationNumber.toUpperCase().replace(/\s+/g, ""),
        registrationNumber: registrationNumber.toUpperCase(),
        vehicleType,
        vehicleStatus,
        ownerName: driverName,
        ownerPhone: driverPhone,
      },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>Vehicle Entry</Text>
            <Text style={styles.headerSub}>Gate Entry System</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.stepRow}>
          {[
            { icon: <CameraIcon color="#fff" width={20} height={20} />, label: "Capture Plate" },
            { icon: <TruckIcon color="#fff" width={20} height={20} />, label: "Classify" },
            { icon: <ShieldNewIcon color="#fff" width={20} height={20} />, label: "Vahan" },
            { icon: <CheckCircleIcon color="#fff" width={20} height={20} />, label: "Review" },
          ].map((step, idx) => (
            <View key={idx} style={styles.stepItem}>
              <View
                style={[
                  styles.stepDot,
                  idx === stepIndex && styles.stepDotActive,
                  idx < stepIndex && styles.stepDotDone,
                  idx === 2 && vahanSkipped && styles.stepDotSkipped,
                ]}
              >
                {typeof step.icon === "string" ? <Ionicons name={step.icon as never} size={16} color="#fff" /> : step.icon}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  idx === stepIndex && styles.stepLabelActive,
                  idx < stepIndex && styles.stepLabelDone,
                  idx === 2 && vahanSkipped && styles.stepLabelSkipped,
                ]}
              >
                {step.label}
              </Text>
              {idx < 3 ? (
                <View style={[styles.stepConnector, idx < stepIndex ? styles.stepConnectorDone : styles.stepConnectorIdle]} />
              ) : null}
            </View>
          ))}
        </View>

        {currentStep === "capture-plate" && (
          <View style={styles.block}>
            <InfoCard title="Vehicle Entry System" body="Capture the vehicle number plate and enter registration details" />
            <View style={styles.card}>
              {plateImage ? (
                <View style={styles.centerGap}>
                  <Image source={{ uri: plateImage }} style={styles.platePreview} />
                  {isDetecting ? (
                    <View style={styles.inlineCenter}>
                      <ActivityIndicator size="small" color="#2563eb" />
                      <Text style={styles.infoText}>Detecting number plate...</Text>
                    </View>
                  ) : null}
                  {detectionData && !isDetecting ? (
                    <View style={styles.detectBox}>
                      <Text style={styles.detectTitle}>Auto-Detected</Text>
                      <Text style={styles.detectSub}>Confidence: {Math.round(detectionData.confidence * 100)}%</Text>
                    </View>
                  ) : null}
                  <Pressable
                    style={styles.outlineBtn}
                    onPress={() => {
                      setPlateImage(null);
                      setDetectionData(null);
                      setRegistrationNumber("");
                      setVehicleType(null);
                    }}
                    disabled={isDetecting}
                  >
                    <Text style={styles.outlineBtnText}>Recapture</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.centerGap}>
                  <View style={styles.cameraCircle}>
                    <Ionicons name="camera" size={32} color="#9CA3AF" />
                  </View>
                  <Pressable style={styles.linkBtn} onPress={handleImageCapture}>
                    <Text style={styles.linkBtnTitle}>Capture Number Plate Photo</Text>
                    <Text style={styles.linkBtnSub}>Camera will auto-detect vehicle type</Text>
                  </Pressable>
                </View>
              )}
            </View>

            <InputLabel label="Registration Number *" />
            {detectionData ? (
              <View style={styles.autoFilledWrap}>
                <Ionicons name="flash" size={12} color="#16a34a" />
                <Text style={styles.autoFilledText}>Auto-filled</Text>
              </View>
            ) : null}
            <TextInput
              value={registrationNumber}
              onChangeText={(v: string) => setRegistrationNumber(v.toUpperCase())}
              placeholder="e.g., TN 01 AB 1234"
              style={styles.input}
            />
            {existingVehicle ? (
              <View style={styles.greenNote}>
                <Text style={styles.greenNoteTitle}>Vehicle Recognized - Visit #{existingVehicle.visitCount + 1}</Text>
                <Text style={styles.greenNoteBody}>Last visit: {new Date(existingVehicle.lastVisit).toLocaleString()}</Text>
              </View>
            ) : null}

            <PrimaryButton
              text={isDetecting ? "Detecting..." : "Continue"}
              onPress={handlePlateCapture}
              disabled={!registrationNumber || registrationNumber.length < 8 || isDetecting}
            />
          </View>
        )}

        {currentStep === "classify-vehicle" && (
          <View style={styles.block}>
            <InfoCard
              title="Classify Vehicle"
              body={
                detectionData
                  ? "Vehicle type detected by camera. Mark as known or unknown"
                  : "Verify vehicle type and mark as known or unknown"
              }
            />
            <View style={styles.grayCard}>
              <Text style={styles.metaLabel}>Registration Number</Text>
              <Text style={styles.metaValue}>{registrationNumber}</Text>
            </View>

            <View style={styles.inlineLabelRow}>
              <InputLabel label="Vehicle Type *" />
              {detectionData ? (
                <View style={styles.cameraDetectBadge}>
                  <Ionicons name="flash" size={12} color="#16a34a" />
                  <Text style={styles.cameraDetectBadgeText}>Camera Detection</Text>
                </View>
              ) : null}
            </View>
            {detectionData ? (
              <View style={styles.selectedCard}>
                <View style={styles.selectedCardRow}>
                  <View style={styles.selectedCardTextWrap}>
                    <Text style={styles.selectedCardText}>{vehicleType}</Text>
                    <Text style={styles.selectedCardSub}>Detected by camera system</Text>
                  </View>
                  <CheckCircleIcon color="#16a34a" width={24} height={24} />
                </View>
              </View>
            ) : (
              <View style={styles.twoCol}>
                <SelectableCard label="2-Wheeler" selected={vehicleType === "2-wheeler"} onPress={() => setVehicleType("2-wheeler")} sub="Regular supplier" icon={<CheckCircleIcon color="#16a34a" width={24} height={24} />} />
                <SelectableCard label="4-Wheeler" selected={vehicleType === "4-wheeler"} onPress={() => setVehicleType("4-wheeler")} sub="First time/unverified" icon={<AlertCircleIcon color="#f59e0b" width={24} height={24} />} />
              </View>
            )}

            <InputLabel label="Vehicle Status *" />
            <View style={styles.twoCol}>
              <SelectableCard
                label="Non-GRN Vehicle"
                selected={vehicleStatus === "non-grn"}
                onPress={() => setVehicleStatus("non-grn")}
                green
                sub="Regular supplier"
                icon={<CheckCircleIcon color="#16a34a" width={24} height={24} />}
              />
              <SelectableCard
                label="GRN Vehicle"
                selected={vehicleStatus === "grn"}
                onPress={() => setVehicleStatus("grn")}
                amber
                sub="First time/unverified"
                icon={<AlertCircleIcon color={vehicleStatus === "grn" ? "#d97706" : "#9ca3af"} width={24} height={24} />}
              />
            </View>

            {existingVehicle ? (
              <View style={styles.warnCard}>
                <Text style={styles.warnTitle}>Previously Registered Vehicle</Text>
                <Text style={styles.warnBody}>Type: {existingVehicle.vehicleType}</Text>
                <Text style={styles.warnBody}>Status: {existingVehicle.vehicleStatus}</Text>
                <Text style={styles.warnBody}>Previous visits: {existingVehicle.visitCount}</Text>
              </View>
            ) : null}

            {vehicleType && vehicleStatus ? (
              <InfoCard
                title="Vahan Verification Required"
                body={
                  existingVehicle
                    ? requiresVahan
                      ? vehicleStatus === "non-grn"
                        ? "Unknown 4-wheeler requires verification on every visit"
                        : "Verification required for this visit"
                      : vehicleType === "2-wheeler"
                      ? "2-wheeler already verified. No repeat verification needed."
                      : "Known 4-wheeler already verified. No repeat verification needed."
                    : "First-time vehicle entry requires Vahan verification"
                }
              />
            ) : null}

            <View style={styles.row}>
              <OutlineButton text="Back" onPress={() => setCurrentStep("capture-plate")} fullWidth />
              <PrimaryButton
                text={requiresVahan ? "Verify with Vahan" : "Continue"}
                onPress={handleVehicleClassification}
                disabled={!vehicleType || !vehicleStatus}
                rightIcon={<Ionicons name="chevron-forward" size={18} color="#fff" />}
              />
            </View>
          </View>
        )}

        {currentStep === "vahan-verification" && (
          <View style={styles.block}>
            <InfoCard title="Vahan Verification" body="Verifying vehicle details with government database" />
            <View style={styles.grayCard}>
              <Text style={styles.metaLabel}>Registration Number</Text>
              <Text style={styles.metaValue}>{registrationNumber}</Text>
            </View>

            {vahanInfo ? (
              <View style={styles.block}>
                <View style={styles.successBanner}>
                  <Ionicons name="checkmark-circle" size={18} color="#16a34a" />
                  <Text style={styles.successBannerText}>Verification Successful</Text>
                </View>
                <View style={styles.card}>
                <Text style={styles.sectionTitle}>Vehicle Details</Text>
                <KV label="Owner Name" value={vahanInfo.ownerName} />
                <KV label="Vehicle Class" value={vahanInfo.vehicleClassDescription} />
                <KV label="Maker/Model" value={vahanInfo.makerModel} />
                <KV label="Fuel Type" value={vahanInfo.fuelType} />
                <KV label="RC Status" value={vahanInfo.rcStatus} />
                <KV label="Insurance Valid Till" value={vahanInfo.insuranceUpto} />
                <KV label="Fitness Valid Till" value={vahanInfo.fitnessUpto} />
                <PrimaryButton text="Continue to Review" onPress={() => setCurrentStep("review")} />
              </View>
              </View>
            ) : (
              <PrimaryButton
                text={isVerifying ? "Verifying..." : "Start Verification"}
                onPress={handleVahanVerification}
                disabled={isVerifying}
              />
            )}
            <OutlineButton text="Back" onPress={() => setCurrentStep("classify-vehicle")} disabled={isVerifying} />
          </View>
        )}

        {currentStep === "review" && (
          <View style={styles.block}>
            <InfoCard
              title="Ready for Entry"
              body={
                vehicleType === "4-wheeler" && vehicleStatus === "grn"
                  ? "Enter driver information for GRN 4-wheeler"
                  : "Review vehicle details and complete entry"
              }
              green
            />
            <View style={styles.card}>
              <KV label="Registration Number" value={registrationNumber} />
              <KV label="Vehicle Type" value={vehicleType ?? "-"} />
              <KV label="Vehicle Status" value={vehicleStatus ?? "-"} />
              <KV label="Visit Count" value={`#${existingVehicle ? existingVehicle.visitCount + 1 : 1}`} />
              {vahanInfo ? <KV label="Owner Name" value={vahanInfo.ownerName} /> : null}
            </View>

            <InputLabel label="Driver Name *" />
            <TextInput value={driverName} onChangeText={setDriverName} placeholder="Enter driver name" style={styles.input} />
            <InputLabel label="Driver Phone Number *" />
            <TextInput
              value={driverPhone}
              onChangeText={setDriverPhone}
              keyboardType="phone-pad"
              maxLength={10}
              placeholder="Enter 10-digit phone number"
              style={styles.input}
            />

            <View style={styles.row}>
              <OutlineButton
                text="Back"
                onPress={() => setCurrentStep(requiresVahan ? "vahan-verification" : "classify-vehicle")}
                fullWidth
              />
              <PrimaryButton text="Complete Entry" onPress={handleComplete} disabled={!driverName || driverPhone.length !== 10} />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function InfoCard({ title, body, green }: { title: string; body: string; green?: boolean }) {
  return (
    <View style={[styles.infoCard, green ? styles.infoCardGreen : styles.infoCardBlue]}>
      <Text style={[styles.infoCardTitle, green ? styles.greenText : styles.blueText]}>{title}</Text>
      <Text style={[styles.infoCardBody, green ? styles.greenSub : styles.blueSub]}>{body}</Text>
    </View>
  );
}

function InputLabel({ label }: { label: string }) {
  return <Text style={styles.label}>{label}</Text>;
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={styles.kvValue}>{value}</Text>
    </View>
  );
}

function PrimaryButton({
  text,
  onPress,
  disabled,
  rightIcon,
}: {
  text: string;
  onPress: () => void;
  disabled?: boolean;
  rightIcon?: React.ReactNode;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.primaryBtn, disabled && styles.disabled]}>
      <View style={styles.primaryBtnInner}>
        <Text style={styles.primaryBtnText}>{text}</Text>
        {rightIcon}
      </View>
    </Pressable>
  );
}

function OutlineButton({
  text,
  onPress,
  disabled,
  fullWidth,
}: {
  text: string;
  onPress: () => void;
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[styles.outlineBtn, fullWidth && styles.outlineBtnFull, disabled && styles.disabled]}
    >
      <Text style={styles.outlineBtnText}>{text}</Text>
    </Pressable>
  );
}

function SelectableCard({
  label,
  selected,
  onPress,
  amber,
  green,
  sub,
  icon,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  amber?: boolean;
  green?: boolean;
  sub?: string;
  icon?: React.ReactNode;
}) {
  const selectedCardStyle = amber ? styles.selectAmber : green ? styles.selectGreen : styles.selectBlue;
  const selectedTextStyle = amber ? styles.selectAmberText : green ? styles.selectGreenText : styles.selectBlueText;

  return (
    <Pressable onPress={onPress} style={[styles.selectCard, selected && selectedCardStyle]}>
      {icon}
      <Text style={[styles.selectText, selected && selectedTextStyle]}>{label}</Text>
      <Text style={styles.selectTextSub}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f9fafb" },
  header: { backgroundColor: "#1d4ed8", paddingHorizontal: 16, paddingVertical: 12 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconButton: { padding: 6, borderRadius: 8 },
  headerTitle: { color: "#fff", fontWeight: "700", fontSize: 20 },
  headerSub: { color: "#dbeafe", fontSize: 13, marginTop: 2 },
  content: { padding: 16, paddingBottom: 28 },
  stepRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 16 },
  stepItem: { alignItems: "center", flex: 1 },
  stepDot: { width: 34, height: 34, borderRadius: 99, backgroundColor: "#d1d5db", alignItems: "center", justifyContent: "center" },
  stepDotActive: { backgroundColor: "#2563eb" },
  stepDotDone: { backgroundColor: "#22c55e" },
  stepDotSkipped: { backgroundColor: "#9ca3af" },
  stepLabel: { marginTop: 5, fontSize: 11, color: "#9ca3af" },
  stepLabelActive: { color: "#2563eb", fontWeight: "600" },
  stepLabelDone: { color: "#16a34a" },
  stepLabelSkipped: { color: "#6b7280" },
  stepConnector: { position: "absolute", height: 2, width: "65%", right: "-33%", top: 16, borderRadius: 99 },
  stepConnectorIdle: { backgroundColor: "#e5e7eb" },
  stepConnectorDone: { backgroundColor: "#22c55e" },
  block: { gap: 12 },
  infoCard: { borderRadius: 12, padding: 12, borderWidth: 1 },
  infoCardBlue: { backgroundColor: "#eff6ff", borderColor: "#bfdbfe" },
  infoCardGreen: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
  infoCardTitle: { fontWeight: "600", marginBottom: 4 },
  infoCardBody: { fontSize: 13, lineHeight: 18 },
  blueText: { color: "#1e3a8a" },
  blueSub: { color: "#1d4ed8" },
  greenText: { color: "#166534" },
  greenSub: { color: "#15803d" },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 12 },
  grayCard: { backgroundColor: "#f3f4f6", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#e5e7eb" },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: "#111827", marginBottom: 8 },
  label: { fontSize: 13, fontWeight: "600", color: "#374151" },
  inlineLabelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  autoFilledWrap: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: -6, marginBottom: 2 },
  autoFilledText: { color: "#16a34a", fontSize: 12, fontWeight: "500" },
  cameraDetectBadge: { flexDirection: "row", alignItems: "center", gap: 4 },
  cameraDetectBadgeText: { color: "#16a34a", fontSize: 12, fontWeight: "600" },
  input: { height: 44, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 10, paddingHorizontal: 12, backgroundColor: "#fff" },
  row: { flexDirection: "row", gap: 8 },
  primaryBtn: { flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: "#2563eb", alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
  primaryBtnInner: { flexDirection: "row", alignItems: "center", gap: 6 },
  primaryBtnText: { color: "#fff", fontWeight: "600" },
  outlineBtn: { minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: "#d1d5db", alignItems: "center", justifyContent: "center", paddingHorizontal: 12, backgroundColor: "#fff" },
  outlineBtnFull: { flex: 1 },
  outlineBtnText: { color: "#374151", fontWeight: "600" },
  disabled: { opacity: 0.5 },
  centerGap: { alignItems: "center", gap: 10 },
  platePreview: { width: "100%", height: 140, borderRadius: 10, resizeMode: "cover" },
  inlineCenter: { flexDirection: "row", alignItems: "center", gap: 8 },
  infoText: { color: "#2563eb", fontWeight: "600" },
  detectBox: { width: "100%", borderRadius: 10, padding: 10, backgroundColor: "#f0fdf4", borderWidth: 1, borderColor: "#bbf7d0", alignItems: "center" },
  detectTitle: { color: "#166534", fontWeight: "600" },
  detectSub: { color: "#15803d", fontSize: 12, marginTop: 2 },
  cameraCircle: { width: 64, height: 64, borderRadius: 999, backgroundColor: "#f3f4f6", alignItems: "center", justifyContent: "center" },
  linkBtn: { alignItems: "center" },
  linkBtnTitle: { color: "#2563eb", fontWeight: "600" },
  linkBtnSub: { color: "#6b7280", fontSize: 12, marginTop: 4 },
  greenNote: { borderWidth: 1, borderColor: "#bbf7d0", backgroundColor: "#f0fdf4", borderRadius: 10, padding: 10 },
  greenNoteTitle: { color: "#166534", fontSize: 13, fontWeight: "600" },
  greenNoteBody: { color: "#15803d", fontSize: 12, marginTop: 3 },
  warnCard: { borderWidth: 1, borderColor: "#fcd34d", backgroundColor: "#fffbeb", borderRadius: 10, padding: 10 },
  warnTitle: { color: "#92400e", fontWeight: "600", fontSize: 13, marginBottom: 4 },
  warnBody: { color: "#b45309", fontSize: 12, marginBottom: 2 },
  successBanner: {
    borderWidth: 1,
    borderColor: "#bbf7d0",
    backgroundColor: "#f0fdf4",
    borderRadius: 10,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  successBannerText: { color: "#166534", fontWeight: "600", fontSize: 13 },
  twoCol: { flexDirection: "row", gap: 8 },
  selectCard: { flex: 1, minHeight: 80, borderWidth: 2, borderColor: "#e5e7eb", borderRadius: 10, alignItems: "center", justifyContent: "center", padding: 8, backgroundColor: "#fff", gap: 8 },
  selectBlue: { borderColor: "#2563eb", backgroundColor: "#eff6ff" },
  selectGreen: { borderColor: "#16a34a", backgroundColor: "#f0fdf4" },
  selectAmber: { borderColor: "#d97706", backgroundColor: "#fffbeb" },
  selectText: { color: "#4b5563", textAlign: "center", fontWeight: "600", fontSize: 13 },
  selectBlueText: { color: "#1d4ed8" },
  selectGreenText: { color: "#14532d" },
  selectAmberText: { color: "#92400e" },
  selectedCard: { borderRadius: 10, borderWidth: 2, borderColor: "#2563eb", backgroundColor: "#eff6ff", padding: 12 },
  selectedCardRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  selectedCardTextWrap: { flex: 1 },
  selectedCardText: { color: "#1e3a8a", fontWeight: "700", fontSize: 16 },
  selectedCardSub: { color: "#1d4ed8", marginTop: 4, fontSize: 12 },
  kvRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8, gap: 12 },
  kvLabel: { color: "#6b7280", fontSize: 13 },
  kvValue: { color: "#111827", fontSize: 13, fontWeight: "600", flexShrink: 1, textAlign: "right" },
  metaLabel: { color: "#6b7280", fontSize: 12 },
  metaValue: { color: "#111827", marginTop: 4, fontWeight: "700", fontSize: 18 },
  selectTextSub: { color: "#6b7280", fontSize: 12 },
});
