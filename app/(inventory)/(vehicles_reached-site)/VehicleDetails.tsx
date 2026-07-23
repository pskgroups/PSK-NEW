import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, router } from "expo-router";
import { useEffect } from "react";

export default function VehicleDetailsScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    registrationNumber?: string;
    vehicleType?: string;
    vehicleStatus?: string;
    visitCount?: string;
    lastVisit?: string;
    ownerName?: string;
    ownerPhone?: string;
    registrationDate?: string;
    vehicleCategory?: string;
    permanentAddress?: string;
  }>();

  const vehicleType = params.vehicleType === "2-wheeler" ? "2-wheeler" : "4-wheeler";
  const vehicleStatus = params.vehicleStatus === "non-grn" ? "non-grn" : "grn";
  const visitCount = Number(params.visitCount ?? 0);
  const lastVisit = params.lastVisit ? new Date(params.lastVisit) : new Date();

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

  const goToPOSelection = () => {
    // The GRN process starts with the E-way Bill QR scan (same as courier/walk-in);
    // the vehicle details are passed through EwayBillEntry → PO-Selection → CreateGRN.
    router.push({
      pathname: "/(inventory)/(grn)/EwayBillEntry" as any,
      params: {
        id: params.id ?? "",
        registrationNumber: params.registrationNumber ?? "",
        vehicleType,
        vehicleStatus,
        ownerName: params.ownerName ?? "",
        ownerPhone: params.ownerPhone ?? "",
        registrationDate: params.registrationDate ?? "",
        vehicleCategory: params.vehicleCategory ?? "",
        permanentAddress: params.permanentAddress ?? "",
      },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>
          <View style={styles.headerTextWrap}>
            <Text style={styles.regTitle}>{params.registrationNumber ?? "Vehicle"}</Text>
            <Text style={styles.subtitle}>Vehicle Details</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.overviewRow}>
            <View
              style={[
                styles.vehicleIconWrap,
                vehicleType === "2-wheeler" ? styles.iconBlueBg : styles.iconPurpleBg,
              ]}
            >
              {vehicleType === "2-wheeler" ? (
                <MaterialCommunityIcons name="bicycle" size={30} color="#2563eb" />
              ) : (
                <MaterialCommunityIcons name="truck" size={30} color="#7c3aed" />
              )}
            </View>

            <View style={styles.overviewInfo}>
              <View style={styles.typeAndPill}>
                <Text style={styles.typeText}>{vehicleType}</Text>
                <View
                  style={[
                    styles.statusPill,
                    vehicleStatus === "non-grn" ? styles.pillGreenBg : styles.pillAmberBg,
                  ]}
                >
                  <Ionicons
                    name={vehicleStatus === "non-grn" ? "checkmark-circle" : "alert-circle"}
                    size={15}
                    color={vehicleStatus === "non-grn" ? "#15803d" : "#b45309"}
                  />
                  <Text
                    style={[
                      styles.statusPillText,
                      vehicleStatus === "non-grn" ? styles.pillGreenText : styles.pillAmberText,
                    ]}
                  >
                    {vehicleStatus === "non-grn" ? "Non-GRN Vehicle" : "GRN Vehicle"}
                  </Text>
                </View>
              </View>

              <View style={styles.metaGrid}>
                <View style={styles.metaCell}>
                  <Text style={styles.metaLabel}>Total Visits</Text>
                  <Text style={styles.metaValue}>{visitCount}</Text>
                </View>
                <View style={styles.metaCell}>
                  <Text style={styles.metaLabel}>Last Visit</Text>
                  <Text style={styles.metaValue}>{lastVisit.toLocaleDateString()}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {vehicleStatus === "grn" && (
          <View
            style={[
              styles.card,
              styles.grnCard,
              styles.grnAmberCard,
            ]}
          >
            <View style={styles.grnContent}>

              {vehicleType !== "2-wheeler" && (
                <View style={styles.noticeRow}>
                  <Ionicons
                    name="alert-circle"
                    size={20}
                    color="#d97706"
                    style={styles.noticeIcon}
                  />
                  <View style={styles.noticeTextWrap}>
                    <Text style={styles.noticeTitle}>GRN Commercial Vehicle</Text>
                    <Text style={styles.noticeBody}>
                      This commercial vehicle is marked as GRN vehicle. Please proceed to create GRN
                      for material receipt.
                    </Text>
                  </View>
                </View>
              )}

              <Pressable
                onPress={goToPOSelection}
                style={[styles.grnButton, styles.grnYellowBtn]}
              >
                <Ionicons
                  name="document-text-outline"
                  size={20}
                  color="#003366"
                />
                <Text style={[styles.grnButtonText, styles.grnYellowBtnText]}>
                  Start GRN Process
                </Text>
              </Pressable>
              {vehicleType === "2-wheeler" && (
                <View style={styles.noticeRow}>
                  <MaterialCommunityIcons
                    name="bicycle"
                    size={20}
                    color="#2563eb"
                    style={styles.noticeIcon}
                  />
                  <View style={styles.noticeTextWrap}>
                    <Text style={styles.twoWheelerTitle}>2-Wheeler Entry</Text>
                    <Text style={styles.twoWheelerBody}>
                      This Two Wheeler vehicle is marked as GRN vehicle. Please proceed to
                      create GRN for material receipt.
                    </Text>
                  </View>
                </View>
              )}

              {vehicleType !== "2-wheeler" && (
                <Text style={styles.grnFooter}>
                  GRN is available for commercial vehicles only
                </Text>
              )}

            </View>
          </View>
        )}

        {/* {vehicleType === "2-wheeler" && (
          <View style={[styles.card, styles.twoWheelerInfoCard]}>
            <View style={styles.noticeRow}>
              <MaterialCommunityIcons name="bicycle" size={20} color="#2563eb" style={styles.noticeIcon} />
              <View style={styles.noticeTextWrap}>
                <Text style={styles.twoWheelerTitle}>2-Wheeler Entry</Text>
                <Text style={styles.twoWheelerBody}>
                  This Two Wheeler vehicle is marked as GRN vehicle. Please proceed to create GRN for material receipt.
                </Text>
              </View>
            </View>
          </View>
        )} */}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  header: {
    backgroundColor: "#003366",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButton: {
    padding: 6,
    borderRadius: 8,
  },
  headerTextWrap: {
    flex: 1,
  },
  regTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "600",
    letterSpacing: 0.25,
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    marginTop: 2,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 14,
  },
  overviewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  vehicleIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBlueBg: {
    backgroundColor: "#dbeafe",
  },
  iconPurpleBg: {
    backgroundColor: "#ede9fe",
  },
  overviewInfo: {
    flex: 1,
  },
  typeAndPill: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  typeText: {
    color: "#4B5563",
    fontSize: 13,
    fontWeight: "500",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    minHeight: 28,
  },
  pillGreenBg: {
    backgroundColor: "#dcfce7",
  },
  pillAmberBg: {
    backgroundColor: "#fef3c7",
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "600",
  },
  pillGreenText: {
    color: "#15803d",
  },
  pillAmberText: {
    color: "#b45309",
  },
  metaGrid: {
    flexDirection: "row",
    gap: 14,
  },
  metaCell: {
    flex: 1,
  },
  metaLabel: {
    color: "#6B7280",
    fontSize: 11,
    marginBottom: 2,
  },
  metaValue: {
    color: "#111827",
    fontWeight: "600",
    fontSize: 14,
  },
  grnCard: {
    borderWidth: 2,
  },
  grnAmberCard: {
    backgroundColor: "#fffbeb",
    borderColor: "#fcd34d",
  },
  grnBlueCard: {
    backgroundColor: "#eff6ff",
    borderColor: "#93c5fd",
  },
  grnContent: {
    gap: 12,
  },
  noticeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  noticeIcon: {
    marginTop: 1,
  },
  noticeTextWrap: {
    flex: 1,
  },
  noticeTitle: {
    color: "#78350f",
    fontSize: 13,
    fontWeight: "600",
  },
  noticeBody: {
    color: "#92400e",
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
  grnButton: {
    height: 48,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  grnYellowBtn: {
    backgroundColor: "#FFC107",
  },
  grnBlueBtn: {
    backgroundColor: "#003366",
  },
  grnButtonText: {
    fontSize: 16,
    fontWeight: "600",
  },
  grnYellowBtnText: {
    color: "#003366",
  },
  grnBlueBtnText: {
    color: "#ffffff",
  },
  grnFooter: {
    color: "#6B7280",
    fontSize: 12,
    textAlign: "center",
  },
  twoWheelerInfoCard: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  twoWheelerTitle: {
    color: "#1e3a8a",
    fontSize: 13,
    fontWeight: "600",
  },
  twoWheelerBody: {
    color: "#1d4ed8",
    fontSize: 12,
    marginTop: 4,
    lineHeight: 18,
  },
});
