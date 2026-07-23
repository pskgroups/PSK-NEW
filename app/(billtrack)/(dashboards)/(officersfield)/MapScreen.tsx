import { selectByKey } from "@/services/sqlitedb/db";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  BackHandler,
} from "react-native";
import MapView, { Marker, UrlTile } from "react-native-maps";
import AlertTriangleIcon from "../../../../components/svg/AlertTriangleIcon";
import ArrowLeftIcon from "../../../../components/svg/ArrowLeftIcon";
import MapPinIcon from "../../../../components/svg/MapPinIcon";
import SearchIcon from "../../../../components/svg/SearchIcon";
import { useRouter } from "expo-router";
import { formatDate, formatTime12h } from "@/utils/date";

interface locations {
  id: number;
  latitude: number;
  longitude: number;
  created_on: string;
  created_by: string;
  empid: string;
  empname: string;
}


export default function MultiPinMapFit() {
  /* data */
  const rawLocations = selectByKey("select_officers_in_field", []) || [];

  const locations: locations[] = rawLocations
    .map((row: any, index: number) => {
      const latitude = Number(row.latitude);
      const longitude = Number(row.longitude);

      return {
        id: Number(row.id ?? index),
        latitude,
        longitude,
        created_on: String(row.created_on ?? ""),
        created_by: String(row.created_by ?? ""),
        empid: String(row.empid ?? ""),
        empname: String(row.empname ?? ""),
      };
    })
    .filter(
      (loc) =>
        Number.isFinite(loc.latitude) &&
        Number.isFinite(loc.longitude)
    );

  console.log("🔍 [MAP] Locations:", locations);
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [search, setSearch] = useState("");

  // modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<locations | null>(null);

  // Filter locations based on search text
  const filteredLocations = useMemo(() => {
    if (!search.trim()) return locations;

    return locations.filter(
      (loc) =>
        loc.empid.toLowerCase().includes(search.toLowerCase()) ||
        loc.empname.toLowerCase().includes(search.toLowerCase()),
    );
  }, [search, locations]);

  // Fit map to filtered markers
  useEffect(() => {
    if (filteredLocations.length > 0) {
      setTimeout(() => {
        mapRef.current?.fitToCoordinates(
          filteredLocations.map((l) => ({
            latitude: l.latitude,
            longitude: l.longitude,
          })),
          {
            edgePadding: { top: 120, right: 80, bottom: 80, left: 80 },
            animated: true,
          },
        );
      }, 300);
    }
  }, [filteredLocations]);

  const openDetailsModal = (item: locations) => {
    setSelectedEmp(item);
    setModalVisible(true);
  };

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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon
              width={24}
              height={24}
              color="rgba(255,255,255,0.9)"
            />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>Officer in Field</Text>
            <Text style={styles.headerSubtitle}>
              {locations.length} Total Officers
            </Text>
          </View>
          <AlertTriangleIcon
            width={32}
            height={32}
            color="rgba(255,255,255,0.7)"
          />
        </View>
      </View>

      {/* Search - Only show if there's data */}
      {locations.length > 0 && (
        <View style={styles.searchContainer}>
          <SearchIcon width={20} height={20} color="#9CA3AF" />
          <TextInput
            placeholder="Search Name, location..."
            placeholderTextColor="#9CA3AF"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>
      )}

      {/* Map or Empty State */}
      {locations.length > 0 ? (
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: 13.0310463,
            longitude: 80.2789301,
            latitudeDelta: 8,
            longitudeDelta: 8,
          }}
        >
          <UrlTile
            urlTemplate="https://cartodb-basemaps-a.global.ssl.fastly.net/light_all/{z}/{x}/{y}.png"
            maximumZ={19}
          />

          {filteredLocations.map((loc) => (
            <Marker
              key={loc.empid}
              coordinate={{ latitude: loc.latitude, longitude: loc.longitude }}
              title={loc.empname}
              onPress={() => openDetailsModal(loc)}
            />
          ))}
        </MapView>
      ) : (
        <View style={styles.emptyStateContainer}>
            <MapPinIcon width={64} height={64} color="#004080" />
          <Text style={styles.emptyStateText}>No data found</Text>
          <Text style={styles.emptyStateSubtext}>
            No officers are currently in the field
          </Text>
        </View>
      )}

      {/* Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Employee Details</Text>

            {selectedEmp && (
              <>
                <Text style={styles.modalText}>
                  Employee Code : {selectedEmp.empid}
                </Text>
                <Text style={styles.modalText}>
                  Employee Name : {selectedEmp.empname}
                </Text>
                <Text style={styles.modalText}>
                  Entry Time : {formatDate(selectedEmp.created_on)} {formatTime12h(selectedEmp.created_on)}
                </Text>
              </>
            )}

            <Pressable
              style={styles.closeBtn}
              onPress={() => setModalVisible(false)}
            >
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalBox: {
    backgroundColor: "#fff",
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  },
  modalText: {
    fontSize: 16,
    marginVertical: 4,
  },
  closeBtn: {
    marginTop: 20,
    backgroundColor: "#004080",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  closeText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: "#004080",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  flex1: {
    flex: 1,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    marginTop: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1F2937",
    marginLeft: 8,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 32,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#374151",
    marginTop: 16,
    textAlign: "center",
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 8,
    textAlign: "center",
  },
});
 