import type React from "react";
import { useMemo, useState, useEffect, useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, BackHandler } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { initDB, selectByKey } from "@/services/sqlitedb/db";

export interface VehicleRecord {
  id: string;
  registrationNumber: string;
  vehicleType: "2-wheeler" | "4-wheeler";
  vehicleStatus: "non-grn" | "grn";
  verifiedStatus?: string;
  driverName?: string;
  driverPhone?: string;
  visitCount: number;
  lastVisit: string;
  hasActiveGRN?: boolean;
  grnNumber?: string;
  registrationDate?: string;
  vehicleCategory?: string;
  permanentAddress?: string;
  ownerName?: string;
  ownerPhone?: string;
}

// const mockVehicles: VehicleRecord[] = [
//   {
//     id: "V001",
//     registrationNumber: "TN 01 AB 1234",
//     vehicleType: "4-wheeler",
//     vehicleStatus: "non-grn",
//     visitCount: 15,
//     lastVisit: "2026-04-09T10:30:00",
//     hasActiveGRN: false,
//   },
//   {
//     id: "V002",
//     registrationNumber: "TN 09 CD 5678",
//     vehicleType: "2-wheeler",
//     vehicleStatus: "non-grn",
//     visitCount: 8,
//     lastVisit: "2026-04-09T09:15:00",
//     hasActiveGRN: false,
//   },
//   {
//     id: "V003",
//     registrationNumber: "KA 05 MN 9876",
//     vehicleType: "4-wheeler",
//     vehicleStatus: "grn",
//     visitCount: 2,
//     lastVisit: "2026-04-09T11:45:00",
//   },
//   {
//     id: "V004",
//     registrationNumber: "MH 02 EF 5432",
//     vehicleType: "4-wheeler",
//     vehicleStatus: "grn",
//     visitCount: 1,
//     lastVisit: "2026-04-09T08:20:00",
//     hasActiveGRN: false,
//   },
//   {
//     id: "V005",
//     registrationNumber: "DL 01 XY 2345",
//     vehicleType: "2-wheeler",
//     vehicleStatus: "non-grn",
//     visitCount: 5,
//     lastVisit: "2026-04-08T14:30:00",
//   },
//   {
//     id: "V006",
//     registrationNumber: "TN 22 BC 7890",
//     vehicleType: "4-wheeler",
//     vehicleStatus: "grn",
//     visitCount: 1,
//     lastVisit: "2026-04-09T13:00:00",
//   },
// ];

export default function VehicleDashboardScreen() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "grn" | "non-grn">("all");
  const [filterType, setFilterType] = useState<"all" | "2-wheeler" | "4-wheeler">("all");
  const [isLoading, setIsLoading] = useState(true);
  const [dashStats, setDashStats] = useState({
    total: 0,
    nongrn: 0,
    grn: 0,
    today: 0
  });
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [showTodayOnly, setShowTodayOnly] = useState(false);


  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        // router.back();
        router.replace("/(inventory)/(dashboard)/SiteInventory");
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

  useEffect(() => {
    console.log('filterStatus changed:', filterStatus);
  }, [filterStatus]);

  const fetchVehicles = useCallback(async () => {
    try {
      setIsLoading(true);
      await initDB();

      const mappedStatus = filterStatus === 'all' ? 'All Status' : filterStatus === 'grn' ? 'GRN' : 'NON-GRN';
      const mappedType = filterType === 'all' ? 'All Types' : filterType === '2-wheeler' ? 'Two Wheeler' : 'Four Wheeler';

      // Fetch vehicles list
      const results = selectByKey('select_vehicle_entry_grn', [mappedStatus, mappedStatus, mappedType, mappedType]);

      // console.log(results,"!!!!!!!!!!!!!!!!!!!!!!")

      console.log('Results:', JSON.stringify(results, null, 2));

      // console.log

      // console.log('🚗 Vehicles fetched:::::::::::::::;;', results);


      const mappedVehicles: VehicleRecord[] = results.map((row: any) => {

        console.log('🚘 Mapped Vehicle:', row);

        console.log("ROW DATA:", JSON.stringify(row, null, 2));

        // console.log("GRN TYPE>>>>>>>>>>>>>>>>>>>>.", row.grntype);



        const status =
          String(row.grntype || '').trim().toUpperCase() === 'GRN'
            ? 'grn'
            : 'non-grn';

        console.log(
          'Plate:',
          row.number_plate,
          'GRN Type:',
          row.grntype,
          'Status:',
          status
        );

        const grnType = String(row.grntype || '')
          .trim()
          .toUpperCase();

        return {
          id: row.unique_id,
          registrationNumber:
            row.number_plate?.trim() ||
            row.vehicle_number?.trim() ||
            row.regno?.trim() ||
            "Data Not Found",
          vehicleType:
            row.vehicletype === 'Two Wheeler'
              ? '2-wheeler'
              : '4-wheeler',
          // vehicleStatus:
          //   row.grntype === 'GRN'
          //     ? 'grn'
          //     : 'non-grn',
          vehicleStatus:
            grnType === 'GRN'
              ? 'grn'
              : 'non-grn',
          // Use the entry's own Vahan flag (verified_status from the query).
          // The old owner_name/registration_date null-check wrongly showed
          // "not verified" for freshly verified vehicles whose RC details
          // had not synced back from the server yet.
          verifiedStatus: row.verified_status || '',
          visitCount: Number(row.totalvisit || 0),
          lastVisit: row.created_at ?? '',
          ownerName: row.owner_name ?? '',
          ownerPhone: '',
          registrationDate: row.registration_date ?? '',
          vehicleCategory: row.vehicle_category ?? '',
          permanentAddress: row.permanent_address ?? '',
        };
      });
      setVehicles(mappedVehicles);

      // Fetch dashboard stats
      const statsResults = selectByKey('select_vehicle_entry_dash_status', []);

      console.log('📊 Dashboard stats:', statsResults);

      if (statsResults && statsResults.length > 0) {
        const stats = statsResults[0];
        setDashStats({
          total: Number(stats.total || 0),
          nongrn: Number(stats.nongrn || 0),
          grn: Number(stats.grn || 0),
          today: Number(stats.todayvisit || 0),
        });
      }
    } catch (error) {
      console.error('❌ [VehicleDashboard] Error fetching vehicles:', error);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus, filterType]);

  useFocusEffect(
    useCallback(() => {
      fetchVehicles();
    }, [fetchVehicles])
  );

  useEffect(() => {
    fetchVehicles();
  }, [filterStatus, filterType]);

  // const filteredVehicles = useMemo(
  //   () =>
  //     vehicles.filter((vehicle) => {
  //       const lowerQuery = searchQuery.toLowerCase();
  //       const matchesSearch =
  //         vehicle.registrationNumber.toLowerCase().includes(lowerQuery) ||
  //         vehicle.driverName?.toLowerCase().includes(lowerQuery);
  //       const matchesStatus = filterStatus === "all" || vehicle.vehicleStatus === filterStatus;
  //       const matchesType = filterType === "all" || vehicle.vehicleType === filterType;

  //       return Boolean(matchesSearch && matchesStatus && matchesType);
  //     }),
  //   [filterStatus, filterType, searchQuery]
  // );

  const lowerSearch = String(searchQuery ?? '').toLowerCase();



  const filteredVehicles = vehicles.filter((vehicle) => {
    const matchesSearch =
      vehicle.registrationNumber
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      vehicle.ownerName
        ?.toLowerCase()
        .includes(searchQuery.toLowerCase());

    const matchesStatus =
      filterStatus === "all" ||
      vehicle.vehicleStatus === filterStatus;

    const matchesType =
      filterType === "all" ||
      vehicle.vehicleType === filterType;

    // Today's filter
    const matchesToday = showTodayOnly
      ? new Date(vehicle.lastVisit).toDateString() ===
      new Date().toDateString()
      : true;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesType &&
      matchesToday
    );
  });

  console.log(
    "GRN LIST COUNT:",
    filteredVehicles.filter(v => v.vehicleStatus === "grn").length
  );

  const uniqueGrn = new Set(
    filteredVehicles
      .filter(v => v.vehicleStatus === "grn")
      .map(v => v.registrationNumber)
  );

  console.log("UNIQUE GRN:", uniqueGrn.size);
  // const totalVehicles = mockVehicles.length;
  // const knownVehicles = mockVehicles.filter((v) => v.vehicleStatus === "grn").length;
  // const unknownVehicles = mockVehicles.filter((v) => v.vehicleStatus === "non-grn").length;
  // const todayVisits = mockVehicles.filter(
  //   (v) => new Date(v.lastVisit).toDateString() === new Date().toDateString()
  // ).length;

  const goToVehicleDetails = (vehicle: VehicleRecord) => {

    router.push({
      pathname: "/(inventory)/(vehicles_reached-site)/VehicleDetails",
      params: {
        id: vehicle.id,
        registrationNumber: vehicle.registrationNumber,
        vehicleType: vehicle.vehicleType,
        vehicleStatus: vehicle.vehicleStatus,
        visitCount: String(vehicle.visitCount),
        lastVisit: vehicle.lastVisit,
        ownerName: vehicle.ownerName,
        ownerPhone: vehicle.ownerPhone,
        registrationDate: vehicle.registrationDate,
        vehicleCategory: vehicle.vehicleCategory,
        permanentAddress: vehicle.permanentAddress,
      },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={() => router.push("/(inventory)/(dashboard)/SiteInventory")} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </Pressable>
          <View>
            <Text style={styles.title}>Vehicle Management</Text>
            <Text style={styles.subtitle}>Track all site entries</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color="#93a3b8" style={styles.searchIcon} />
          <TextInput
            placeholder="Search by vehicle number"
            placeholderTextColor="#BFD0E0"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.statsGrid}>
          <View style={styles.statsRow}>
            <Pressable
              style={[styles.statCard, styles.statBlue]}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterStatus("all");
                setFilterType("all");
              }}
            >
              <View style={styles.statIconWrap}>
                <MaterialCommunityIcons name="truck" size={20} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.statValue}>{dashStats.total}</Text>
                <Text style={styles.statLabel}>Total Vehicles</Text>
              </View>
            </Pressable>

            <Pressable
              style={[styles.statCard, styles.statGreen]}
              onPress={() => {
                setShowTodayOnly(true);
                setFilterStatus("all");
                setFilterType("all");
              }}
            >
              <View style={styles.statIconWrap}>
                <Ionicons name="trending-up" size={20} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.statValue}>{dashStats.today}</Text>
                <Text style={styles.statLabel}>Today's Visits</Text>
              </View>
            </Pressable>
          </View>

          <View style={styles.statsRow}>
            <Pressable
              style={[styles.statCard, styles.statEmerald]}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterStatus("non-grn");
                setFilterType("all");
              }}
            >
              <View style={styles.statIconWrap}>
                <Ionicons name="checkmark-circle" size={20} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.statValue}>{dashStats.nongrn}</Text>
                <Text style={[styles.statLabel, { fontSize: 11 }]}>Non-GRN Vehicles</Text>
              </View>
            </Pressable>

            <Pressable
              style={[styles.statCard, styles.statAmber]}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterStatus("grn");
                setFilterType("all");
              }}
            >
              <View style={styles.statIconWrap}>
                <Ionicons name="alert-circle" size={20} color="#ffffff" />
              </View>
              <View>
                <Text style={styles.statValue}>{dashStats.grn}</Text>
                <Text style={styles.statLabel}>GRN Vehicles</Text>
              </View>
            </Pressable>
          </View>
        </View>

        <Pressable style={styles.primaryButton}
          onPress={() => router.push("/(inventory)/(vehicles_reached-site)/VehicleEntryScreen")}
        >
          <Ionicons name="add" size={20} color="#003366" />
          <Text style={styles.primaryButtonText}>New Vehicle Entry</Text>
        </Pressable>

        {/* <Pressable style={styles.primaryButton}
          onPress={() => router.push("/(inventory)/(vehicles_reached-site)/VehicleArrivalReport" as any)}
        >
          <Ionicons name="document-text-outline" size={20} color="#003366" />
          <Text style={styles.primaryButtonText}>Vehicle Arrival Report</Text>
        </Pressable> */}

        <View style={styles.filterSection}>
          <View style={styles.filterHeader}>
            <Ionicons name="filter" size={16} color="#4B5563" />
            <Text style={styles.filterTitle}>Filter by:</Text>
          </View>

          <View style={styles.chipsRow}>
            <FilterChip
              label="All Status"
              active={filterStatus === "all"}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterStatus("all");
              }}
            />
            <FilterChip
              label="Non-GRN"
              active={filterStatus === "non-grn"}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterStatus("non-grn");
              }}
              icon="checkmark-circle"
              activeColor="#16a34a"
            />
            <FilterChip
              label="GRN"
              active={filterStatus === "grn"}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterStatus("grn");
              }}
              icon="alert-circle"
              activeColor="#d97706"
            />
          </View>

          <View style={styles.chipsRow}>
            <FilterChip
              label="All Types"
              active={filterType === "all"}
              onPress={() => setFilterType("all")}
            />
            <FilterChip
              label="2-Wheeler"
              active={filterType === "2-wheeler"}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterType("2-wheeler");
              }}
              icon="bicycle"
            />
            <FilterChip
              label="4-Wheeler"
              active={filterType === "4-wheeler"}
              onPress={() => {
                setShowTodayOnly(false);
                setFilterType("4-wheeler");
              }}
              icon="car"
            />
          </View>
        </View>

        <View style={styles.listSection}>
          <Text style={styles.listTitle}>Vehicles ({filteredVehicles.length})</Text>
          <ScrollView
            style={styles.vehiclesScroll}
            contentContainerStyle={styles.vehiclesScrollContent}
            showsVerticalScrollIndicator
          >
            {filterStatus === "non-grn" && filteredVehicles.length > 0 && (
              <View style={styles.infoBanner}>
                <Ionicons name="alert-circle" size={20} color="#d97706" />
                <View style={styles.infoTextWrap}>
                  <Text style={styles.infoBannerTitle}>Unknown Vehicles</Text>
                  <Text style={styles.infoBannerBody}>
                    Click on any unknown vehicle to verify Vahan details and start the GRN process
                  </Text>
                </View>
              </View>
            )}

            {filteredVehicles.length === 0 ? (
              <View style={styles.emptyCard}>
                <MaterialCommunityIcons name="truck" size={42} color="#9CA3AF" />
                <Text style={styles.emptyText}>No vehicles found</Text>
                <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
              </View>
            ) : (
              filteredVehicles.map((vehicle, index) => {

                // console.log('🚘 Vehicle:::::::::::::::', vehicle);
                return (

                  <Pressable
                    key={index}
                    style={styles.vehicleCard}
                    onPress={() => goToVehicleDetails(vehicle)}
                  >
                    <View
                      style={[
                        styles.vehicleIconWrap,
                        vehicle.vehicleType === "2-wheeler" ? styles.iconBlueBg : styles.iconPurpleBg,
                      ]}
                    >
                      {vehicle.vehicleType === "2-wheeler" ? (
                        <MaterialCommunityIcons name="bicycle" size={22} color="#2563eb" />
                      ) : (
                        <MaterialCommunityIcons name="truck" size={22} color="#7c3aed" />
                      )}
                    </View>

                    <View style={styles.vehicleInfo}>
                      <View style={styles.vehicleHeaderRow}>
                        <Text style={styles.regNo}>{vehicle.registrationNumber}</Text>
                        <View
                          style={[
                            styles.statusPill,
                            vehicle.vehicleStatus === "non-grn"
                              ? styles.statusPillGreen
                              : styles.statusPillAmber,
                          ]}
                        >
                          <Ionicons
                            name={vehicle.vehicleStatus === "non-grn" ? "checkmark-circle" : "alert-circle"}
                            size={12}
                            color={vehicle.vehicleStatus === "non-grn" ? "#15803d" : "#b45309"}
                          />
                          <Text
                            style={[
                              styles.statusPillText,
                              vehicle.vehicleStatus === "non-grn"
                                ? styles.statusPillTextGreen
                                : styles.statusPillTextAmber,
                            ]}
                          >
                            {vehicle.vehicleStatus === "non-grn" ? "Non-GRN" : "GRN"}
                          </Text>


                        </View>
                      </View>
                      {vehicle.verifiedStatus ? (
                        <View
                          style={{
                            backgroundColor: '#fee2e2',
                            paddingHorizontal: 8,
                            paddingVertical: 3,
                            borderRadius: 8,
                            marginTop: 4,
                          }}
                        >
                          <Text
                            style={{
                              color: '#dc2626',
                              fontSize: 11,
                              fontWeight: '600',
                            }}
                          >
                            {vehicle.verifiedStatus}
                          </Text>
                        </View>
                      ) : null}
                      <Text style={styles.vehicleTypeText}>
                        {vehicle.vehicleType === "2-wheeler" ? "2-Wheeler" : "4-Wheeler"}
                      </Text>

                      <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                          <Ionicons name="time-outline" size={12} color="#6b7280" />
                          <Text style={styles.metaText}>{new Date(vehicle.lastVisit).toLocaleDateString()}</Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Ionicons name="calendar-outline" size={12} color="#6b7280" />
                          <Text style={styles.metaText}>{vehicle.visitCount} visits</Text>
                        </View>
                      </View>
                    </View>

                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                  </Pressable>
                )
              })

            )}
          </ScrollView>
        </View>
      </View>
    </View>
  );
}

interface FilterChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  activeColor?: string;
}

function FilterChip({ label, active, onPress, icon, activeColor = "#003366" }: FilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active ? { backgroundColor: activeColor, borderColor: activeColor } : styles.chipInactive]}
    >
      {icon ? <Ionicons name={icon} size={13} color={active ? "#ffffff" : "#4B5563"} /> : null}
      <Text style={[styles.chipText, active ? styles.chipTextActive : styles.chipTextInactive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  header: {
    backgroundColor: "#003366",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
  },
  iconButton: {
    padding: 6,
    borderRadius: 8,
  },
  title: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "600",
  },
  subtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
    marginTop: 2,
  },
  searchWrap: {
    position: "relative",
    justifyContent: "center",
  },
  searchIcon: {
    position: "absolute",
    left: 10,
    zIndex: 1,
  },
  searchInput: {
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    backgroundColor: "rgba(255,255,255,0.1)",
    color: "#ffffff",
    paddingLeft: 34,
    paddingRight: 12,
  },
  content: {
    flex: 1,
    padding: 16,
    gap: 16,
  },
  listSection: {
    flex: 1,
  },
  vehiclesScroll: {
    flex: 1,
    // marginBottom: 10,
  },
  vehiclesScrollContent: {
    paddingBottom: 30,
  },
  statsGrid: {
    gap: 10,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statCard: {
    flex: 1,
    minWidth: 0,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statBlue: {
    backgroundColor: "#1d4ed8",
  },
  statGreen: {
    backgroundColor: "#15803d",
  },
  statEmerald: {
    backgroundColor: "#059669",
  },
  statAmber: {
    backgroundColor: "#d97706",
  },
  statIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  statValue: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "700",
  },
  statLabel: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
  },
  primaryButton: {
    height: 46,
    borderRadius: 12,
    backgroundColor: "#FFC107",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  primaryButtonText: {
    color: "#003366",
    fontSize: 16,
    fontWeight: "600",
  },
  filterSection: {
    gap: 8,
  },
  filterHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  filterTitle: {
    color: "#374151",
    fontWeight: "600",
    fontSize: 13,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  chipInactive: {
    backgroundColor: "#ffffff",
    borderColor: "#d1d5db",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "500",
  },
  chipTextActive: {
    color: "#ffffff",
  },
  chipTextInactive: {
    color: "#374151",
  },
  listTitle: {
    fontSize: 19,
    color: "#1f2937",
    fontWeight: "600",
    marginBottom: 10,
  },
  infoBanner: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fde68a",
    backgroundColor: "#fffbeb",
    padding: 10,
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  infoTextWrap: {
    flex: 1,
    gap: 3,
  },
  infoBannerTitle: {
    color: "#78350f",
    fontWeight: "600",
    fontSize: 13,
  },
  infoBannerBody: {
    color: "#92400e",
    fontSize: 12,
    lineHeight: 16,
  },
  emptyCard: {
    borderRadius: 12,
    paddingVertical: 30,
    alignItems: "center",
    backgroundColor: "#ffffff",
  },
  emptyText: {
    color: "#4B5563",
    marginTop: 10,
    fontSize: 15,
  },
  emptySubtext: {
    color: "#6B7280",
    marginTop: 3,
    fontSize: 13,
  },
  vehicleCard: {
    borderRadius: 12,
    backgroundColor: "#ffffff",
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 12,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  vehicleIconWrap: {
    width: 48,
    height: 48,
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
  vehicleInfo: {
    flex: 1,
  },
  vehicleHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  regNo: {
    fontSize: 15,
    color: "#111827",
    fontWeight: "700",
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    minHeight: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  statusPillGreen: {
    backgroundColor: "#dcfce7",
  },
  statusPillAmber: {
    backgroundColor: "#fef3c7",
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "600",
  },
  statusPillTextGreen: {
    color: "#15803d",
  },
  statusPillTextAmber: {
    color: "#b45309",
  },
  vehicleTypeText: {
    color: "#4B5563",
    fontSize: 13,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    color: "#6B7280",
    fontSize: 12,
  },
});
