import { useEffect, useMemo, useState } from "react";
import { Alert, ActivityIndicator, BackHandler, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useUserContext } from "@/context/UserContext";
import { selectByKey } from "@/services/sqlitedb/db";
import { DropdownModal } from "@/components/ui/dropdown-modal";

interface POItem {
  id: string;
  itemCode: string;
  itemName: string;
  orderedQty: number;
  receivedQty: number;
  pendingQty: number;
  unit: string;
  rate: number;
  category: string;
  weighmntyn: string;
  unitmastid: string;
}

interface PurchaseOrder {
  id: string;
  poNumber: string;
  poDate: string;
  vendor: string;
  totalValue: number;
  status: "Open" | "Partial" | "Closed";
  items: POItem[];
  branchId?: string;
  projId?: string;
  partyId?: string;
}

// Mock data removed as we are using real data

export default function POSelectionScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    registrationNumber?: string;
    vehicleType?: string;
    vehicleStatus?: string;
    ownerName?: string;
    ownerPhone?: string;
    registrationDate?: string;
    vehicleCategory?: string;
    permanentAddress?: string;
    receiptMode?: string;
    fromNewVehicle?: string;
    // Vendor derived from the e-way bill GST (EwayBillEntry screen)
    partymastid?: string;
    partyid?: string;
    // E-way bill + delivery challan data (passed through to CreateGRN)
    gstNumber?: string;
    ewayBillNumber?: string;
    ewayBillDate?: string;
    ewayBillValidity?: string;
    ewaybillPhotoUri?: string;
    ewaybillPhotoName?: string;
    deliveryBillNumber?: string;
    deliveryBillDate?: string;
    deliveryBillPhotoUri?: string;
    deliveryBillPhotoName?: string;
  }>();
  const { user } = useUserContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showItemSelection, setShowItemSelection] = useState(false);
  const [backnavigation, setBacknavigation] = useState(params.receiptMode);
  const [fromNewVehicle, setFromNewVehicle] = useState(params.fromNewVehicle);
  // When the vendor is already known from the e-way bill GST, lock it (no party selection needed).
  const vendorLockedFromEway = Boolean(params.partymastid);

  // Filter States
  const [projects, setProjects] = useState<Array<{ id: string; projectName: string }>>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [showProjectPicker, setShowProjectPicker] = useState(false);

  const [vendors, setVendors] = useState<Array<{ partymastid: string; partyid: string }>>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>(params.partymastid ?? "");
  const [showVendorPicker, setShowVendorPicker] = useState(false);

  const [poList, setPoList] = useState<PurchaseOrder[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Accumulated items from multiple POs
  const [accumulatedItems, setAccumulatedItems] = useState<any[]>([]);

  // Load projects
  useEffect(() => {
    if (user?.mailid && user?.rolename) {
      try {
        const projectList = selectByKey("select_create_grn_po_projid_filter", [
          user.mailid,
          user.rolename,
          user.rolename,
          user.mailid,
        ]) as Array<{ id: string; projectName: string }>;
        setProjects(projectList || []);
        // If the user is mapped to only one project, select it automatically.
        if (projectList?.length === 1) {
          setSelectedProjectId(projectList[0].id);
        }
      } catch (error) {
        console.error("Error loading projects:", error);
      }
    }
  }, [user]);

  // Load vendors
  useEffect(() => {
    try {
      const vendorList = selectByKey("select_grn_vendor_list", []) as Array<{
        partymastid: string;
        partyid: string;
      }>;
      setVendors(vendorList || []);
    } catch (error) {
      console.error("Error loading vendors:", error);
    }
  }, []);

  // Load POs based on filters
  useEffect(() => {
    if (user?.mailid && user?.rolename && selectedProjectId && selectedVendorId) {
      loadPOs();
    }
  }, [selectedProjectId, selectedVendorId, searchQuery]);

  const loadPOs = () => {
    setIsLoading(true);
    const searchPattern = searchQuery.trim() ? `%${searchQuery.trim()}%` : "%%";

    try {
      const params = [
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        selectedProjectId, selectedVendorId,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        selectedProjectId, selectedVendorId,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        selectedProjectId, selectedVendorId,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        selectedProjectId, selectedVendorId,
        searchPattern, searchPattern, searchPattern,
        100, 0 // limit and offset
      ];

      const items = selectByKey("select_create_grn_po_details_for_filter", params) as any[];

      // Group items by PO Number
      const groupedPOs: Record<string, PurchaseOrder> = {};
      items?.forEach((item) => {
        if (!groupedPOs[item.poNumber]) {
          groupedPOs[item.poNumber] = {
            id: item.poId,
            poNumber: item.poNumber,
            poDate: item.poDate,
            vendor: item.vendor,
            totalValue: item.net || 0,
            status: "Open", // Default status as query returns pending items
            branchId: item.branchId,
            projId: item.projId,
            partyId: item.partyId,
            items: [],
          };
        }
        groupedPOs[item.poNumber].items.push({
          id: item.id,
          itemCode: item.itemmasterid || "", // Using itemmasterid for itemCode
          itemName: item.materialName, // itemid is aliased as materialName in query
          orderedQty: item.orderedQty,
          receivedQty: item.orderedQty - item.balanceQty,
          pendingQty: item.balanceQty,
          unit: item.unit,
          rate: item.unitPrice,
          category: item.category, 
          weighmntyn: item.weighmntyn,
          unitmastid: item.unitmastid,
        });
      });
      setPoList(Object.values(groupedPOs));
    } catch (error) {
      console.error("Error loading POs:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPOs = poList;
  console.log('filteredPOs:', filteredPOs);

  const handlePOSelect = (po: PurchaseOrder) => {
    setSelectedPO(po);
    setShowItemSelection(true);
    // Pre-select the items already chosen for this PO (basket), so revisiting a PO
    // shows the previous selection instead of resetting it.
    const alreadyChosen = accumulatedItems.filter((i) => i.poId === po.id).map((i) => i.id);
    setSelectedItems(new Set(alreadyChosen));
  };

  const handleItemToggle = (itemId: string) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  // Build the fully-hydrated item objects for the current PO's checked items.
  const buildCurrentPOItems = () => {
    if (!selectedPO) return [] as any[];
    return selectedPO.items
      .filter((item) => selectedItems.has(item.id))
      .map((item) => ({
        ...item,
        poId: selectedPO.id,
        poNumber: selectedPO.poNumber,
        vendor: selectedPO.vendor,
        projId: selectedPO.projId,
        branchId: selectedPO.branchId,
        partyId: selectedPO.partyId,
        poDate: selectedPO.poDate,
        totalValue: selectedPO.totalValue,
        status: selectedPO.status,
      }));
  };

  // Merge the current PO's selection into the basket, replacing any earlier
  // items from the same PO (so toggling on a re-visit stays consistent).
  const mergeCurrentIntoBasket = () => {
    const currentList = buildCurrentPOItems();
    const withoutThisPO = accumulatedItems.filter((i) => i.poId !== selectedPO?.id);
    return [...withoutThisPO, ...currentList];
  };

  // "Add Another PO" — bank the current selection and return to the PO list.
  const handleAddAnotherPO = () => {
    if (selectedItems.size === 0) {
      Alert.alert("Select items", "Please select at least one item from this PO first.");
      return;
    }
    const merged = mergeCurrentIntoBasket();
    setAccumulatedItems(merged);
    setShowItemSelection(false);
    setSelectedPO(null);
    setSelectedItems(new Set());
  };

  // Proceed to GRN with everything in the basket (plus the current PO if open).
  const handleProceed = () => {
    const finalItemsList = selectedPO ? mergeCurrentIntoBasket() : accumulatedItems;
    if (finalItemsList.length === 0) return;
    navigateToGRN(finalItemsList);
  };

  // Distinct PO count currently in the basket (excludes the open PO's live edits).
  const basketPOCount = useMemo(
    () => new Set(accumulatedItems.map((i) => i.poId)).size,
    [accumulatedItems],
  );

  const navigateToGRN = (itemsList: any[]) => {

    debugger;
    if (itemsList.length === 0) return;

    const firstItem = itemsList[0];
    // #9 — when items come from more than one PO, mark the header PO as MULTIPLE.
    // Each item still carries its own poId/poNumber for grouping & submission.
    const distinctPOs = new Set(itemsList.map((i) => i.poNumber));
    const headerPoNumber = distinctPOs.size > 1 ? "MULTIPLE" : firstItem.poNumber;
    let category = '';
    if (firstItem.category === 'bulk-material') {
      category = 'bulk-material';
    } else if (firstItem.category === 'steel') {
      category = 'steel';
    } else if (firstItem.category === 'cement-bags') {
      category = 'cement-bags';
    } else if (firstItem.category === 'timber') {
      category = 'timber';
    } else if (firstItem.category === 'hardware') {
      category = 'hardware';
    }else {
      category = firstItem.category;
    }
    router.push({
      pathname: "/(inventory)/(vehicles_reached-site)/CreateGRN",
      params: {
        poId: firstItem.poId, // Note: CreateGRN might need adjustment if it expects single PO info here
        poNumber: headerPoNumber,
        vendor: firstItem.vendor,
        id: params.id ?? "",
        registrationNumber: params.registrationNumber ?? "",
        vehicleType: params.vehicleType ?? "",
        vehicleStatus: params.vehicleStatus ?? "",
        selectedItems: JSON.stringify(itemsList),
        category: category,
        ownerName: params.ownerName ?? "",
        ownerPhone: params.ownerPhone ?? "",
        registrationDate: params.registrationDate ?? "",
        vehicleCategory: params.vehicleCategory ?? "",
        permanentAddress: params.permanentAddress ?? "",
        fromNewGRN: "true",
        receiptMode: params.receiptMode ?? "",
        projId: firstItem.projId ?? selectedProjectId ?? "",
        fromNewVehicle: fromNewVehicle ?? "",
        // E-way bill + delivery challan data captured before PO selection
        gstNumber: params.gstNumber ?? "",
        ewayBillNumber: params.ewayBillNumber ?? "",
        ewayBillDate: params.ewayBillDate ?? "",
        ewayBillValidity: params.ewayBillValidity ?? "",
        ewaybillPhotoUri: params.ewaybillPhotoUri ?? "",
        ewaybillPhotoName: params.ewaybillPhotoName ?? "",
        deliveryBillNumber: params.deliveryBillNumber ?? "",
        deliveryBillDate: params.deliveryBillDate ?? "",
        deliveryBillPhotoUri: params.deliveryBillPhotoUri ?? "",
        deliveryBillPhotoName: params.deliveryBillPhotoName ?? "",
      },
    });
  };

  const getStatusColors = (status: PurchaseOrder["status"]) => {
    if (status === "Open") return { bg: "#dcfce7", text: "#15803d" };
    if (status === "Partial") return { bg: "#fef9c3", text: "#a16207" };
    return { bg: "#f3f4f6", text: "#374151" };
  };

  // Hardware back behaves exactly like the in-app back arrow — closes the
  // item-selection view first, then leaves the screen (no loop).
  // NOTE: this hook must stay ABOVE the early return below (React hooks rule).
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (showItemSelection) {
        setShowItemSelection(false);
        return true;
      }
      if (backnavigation === "COURIER" || backnavigation === "WALKIN" || fromNewVehicle === "true") {
        router.push("/(inventory)/(grn)/GRNCreation");
      } else if (router.canGoBack()) {
        // #8 — unwind the GRN chain back toward the "Start GRN Process" screen
        // (PO-Selection ← EwayBillEntry ← VehicleDetails) instead of jumping to the Dashboard.
        router.back();
      } else {
        router.push("/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard");
      }
      return true;
    });
    return () => sub.remove();
  }, [showItemSelection, backnavigation, fromNewVehicle]);

  if (showItemSelection && selectedPO) {
    const statusColors = getStatusColors(selectedPO.status);
    return (
      <View style={styles.screen}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <Pressable onPress={() => setShowItemSelection(false)} style={styles.iconButton}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </Pressable>
            <View style={styles.headerTextWrap}>
              <Text style={styles.headerTitle}>Select Material Items</Text>
              <Text style={styles.headerSub}>
                {selectedPO.poNumber} - {selectedPO.vendor}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.contentWithBottom}>
          <View style={[styles.card, styles.poSummaryCard]}>
            <View style={styles.rowSpace}>
              <View>
                <Text style={styles.poCaption}>Purchase Order</Text>
                <Text style={styles.poValue}>{selectedPO.poNumber}</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: statusColors.bg }]}>
                <Text style={[styles.statusPillText, { color: statusColors.text }]}>{selectedPO.status}</Text>
              </View>
            </View>
            <View style={styles.rowGap}>
              <Text style={styles.poMeta}>Date: {selectedPO.poDate ? new Date(selectedPO.poDate).toLocaleDateString() : '-'}</Text>
              <Text style={styles.poMeta}>Value: ₹{(selectedPO.totalValue ?? 0).toLocaleString()}</Text>
            </View>
          </View>

          <View style={styles.selectionInfoCard}>
            <Text style={styles.selectionLabel}>Items Selected</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.selectionValue}>
                {selectedItems.size} (Current PO)
              </Text>
              {accumulatedItems.filter((i) => i.poId !== selectedPO.id).length > 0 && (
                <Text style={styles.accumulatedText}>
                  + {accumulatedItems.filter((i) => i.poId !== selectedPO.id).length} items from {basketPOCount} other PO(s)
                </Text>
              )}
            </View>
          </View>

          <View style={styles.itemsList}>
            {selectedPO.items.map((item) => {
              const isSelected = selectedItems.has(item.id);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleItemToggle(item.id)}
                  style={[styles.card, styles.itemCard, isSelected ? styles.itemCardSelected : styles.itemCardIdle]}
                >
                  <View style={styles.itemTopRow}>
                    <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                      {isSelected ? <Ionicons name="checkmark-circle" size={15} color="#fff" /> : null}
                    </View>
                    <View style={styles.itemContent}>
                      <Text style={styles.itemName}>{item.itemName}</Text>
                      <Text style={styles.itemCode}>{item.itemCode}</Text>
                      <View style={styles.qtyGrid}>
                        <QtyBox title="Ordered" value={`${item.orderedQty} ${item.unit}`} />
                        <QtyBox title="Received" value={`${item.receivedQty} ${item.unit}`} green />
                        <QtyBox title="Pending" value={`${item.pendingQty} ${item.unit}`} orange />
                      </View>
                      <Text style={styles.rateText}>Rate: ₹{(item.rate ?? 0).toLocaleString()} per {item.unit ?? ''}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          {(() => {
            const otherPOItems = accumulatedItems.filter((i) => i.poId !== selectedPO.id).length;
            const totalItems = otherPOItems + selectedItems.size;
            return (
              <View style={styles.bottomRow}>
                <Pressable
                  onPress={handleAddAnotherPO}
                  disabled={selectedItems.size === 0}
                  style={[styles.addPoBtn, selectedItems.size === 0 && styles.addPoBtnDisabled]}
                >
                  <Ionicons name="add" size={18} color={selectedItems.size === 0 ? "#9ca3af" : "#003366"} />
                  <Text style={[styles.addPoBtnText, selectedItems.size === 0 && styles.addPoBtnTextDisabled]}>
                    Add Another PO
                  </Text>
                </Pressable>
                <Pressable
                  onPress={handleProceed}
                  disabled={totalItems === 0}
                  style={[styles.proceedBtn, styles.proceedFlex, totalItems === 0 ? styles.proceedBtnDisabled : styles.proceedBtnActive]}
                >
                  <Text style={[styles.proceedBtnText, totalItems === 0 ? styles.proceedBtnTextDisabled : styles.proceedBtnTextActive]}>
                    Proceed ({totalItems})
                  </Text>
                </Pressable>
              </View>
            );
          })()}
        </View>
      </View>
    );
  }

   const handleBack = () => {

      if(backnavigation === "COURIER" || backnavigation === "WALKIN" || fromNewVehicle === "true"){
        router.push("/(inventory)/(grn)/GRNCreation");
      } else if (router.canGoBack()) {
        // #8 — step back toward the "Start GRN Process" screen instead of the Dashboard.
        router.back();
      } else {
        router.push("/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard");
      }
    };
  

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View style={[styles.headerRow, { marginBottom: 10 }]}>
          <Pressable onPress={() => handleBack()} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>Select Purchase Order</Text>
            <Text style={styles.headerSub}>Choose PO for material receipt</Text>
          </View>
        </View>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color="#94a3b8" style={styles.searchIcon} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search by PO number..."
            placeholderTextColor="#cbd5e1"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.filterContainer}>
          <Pressable
            style={styles.filterButton}
            onPress={() => setShowProjectPicker(true)}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {selectedProjectId
                ? projects.find((p) => p.id === selectedProjectId)?.projectName || "Select Project"
                : "Select Project"}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#fff" />
          </Pressable>

          <Pressable
            style={[styles.filterButton, vendorLockedFromEway && styles.filterButtonLocked]}
            onPress={() => !vendorLockedFromEway && setShowVendorPicker(true)}
            disabled={vendorLockedFromEway}
          >
            <Text style={styles.filterButtonText} numberOfLines={1}>
              {vendorLockedFromEway
                ? params.partyid || "Vendor (from E-way Bill)"
                : selectedVendorId
                  ? vendors.find((v) => v.partymastid === selectedVendorId)?.partyid || "Select Vendor"
                  : "Select Vendor"}
            </Text>
            {vendorLockedFromEway ? (
              <Ionicons name="lock-closed" size={14} color="#fff" />
            ) : (
              <Ionicons name="chevron-down" size={16} color="#fff" />
            )}
          </Pressable>
        </View>
      </View>

      <DropdownModal
        visible={showProjectPicker}
        onClose={() => setShowProjectPicker(false)}
        title="Select Project"
        items={projects.map((p) => ({ label: p.projectName, id: p.id }))}
        onSelect={(item: any) => item && setSelectedProjectId(item.id)}
        selectedValue={selectedProjectId}
      />

      <DropdownModal
        visible={showVendorPicker}
        onClose={() => setShowVendorPicker(false)}
        title="Select Vendor"
        items={vendors.map((v) => ({ label: v.partyid, id: v.partymastid }))}
        onSelect={(item: any) => item && setSelectedVendorId(item.id)}
        selectedValue={selectedVendorId}
      />

      <ScrollView contentContainerStyle={[styles.content, accumulatedItems.length > 0 && { paddingBottom: 96 }]}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#003366" />
            <Text style={styles.loadingText}>Loading purchase orders...</Text>
          </View>
        ) : !selectedProjectId || !selectedVendorId ? (
          <View style={[styles.card, styles.emptyCard]}>
            <Ionicons name="filter" size={44} color="#d1d5db" />
            <Text style={styles.emptyText}>Please select Project and Vendor to view POs</Text>
          </View>
        ) : filteredPOs.length === 0 ? (
          <View style={[styles.card, styles.emptyCard]}>
            <MaterialCommunityIcons name="package-variant" size={44} color="#d1d5db" />
            <Text style={styles.emptyText}>No purchase orders found</Text>
          </View>
        ) : (
          filteredPOs.map((po) => {
            const statusColors = getStatusColors(po.status);
            const inBasketCount = accumulatedItems.filter((i) => i.poId === po.id).length;
            return (
              <Pressable
                key={po.id}
                onPress={() => handlePOSelect(po)}
                style={[styles.card, styles.poCard, inBasketCount > 0 && styles.poCardInBasket]}
              >
                <View style={styles.poTop}>
                  <View style={styles.poLeft}>
                    <View style={styles.poIconWrap}>
                      <Ionicons name="document-text-outline" size={18} color="#fff" />
                    </View>
                    <View>
                      <Text style={styles.poNumber}>{po.poNumber}</Text>
                      <View style={styles.vendorRow}>
                        <Ionicons name="business-outline" size={14} color="#6b7280" />
                        <Text style={styles.vendorText}>{po.vendor}</Text>
                      </View>
                    </View>
                  </View>
                  {inBasketCount > 0 ? (
                    <View style={styles.basketBadge}>
                      <Ionicons name="checkmark-circle" size={14} color="#15803d" />
                      <Text style={styles.basketBadgeText}>{inBasketCount}</Text>
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                  )}
                </View>

                <View style={styles.poMetaGrid}>
                  <MetaCell title="PO Date" value={po.poDate ? new Date(po.poDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) : '-'} />
                  <MetaCell title="Total Value" value={`₹${((po.totalValue ?? 0) / 1000).toFixed(0)}K`} />
                  <MetaCell title="Items" value={`${po.items.length}`} />
                </View>

                <View style={styles.poBottom}>
                  <View style={[styles.statusPill, { backgroundColor: statusColors.bg }]}>
                    <Text style={[styles.statusPillText, { color: statusColors.text }]}>{po.status}</Text>
                  </View>
                  <Text style={styles.tapHint}>Tap to select items</Text>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* #9 — basket bar: proceed with items accumulated across multiple POs */}
      {accumulatedItems.length > 0 && (
        <View style={styles.bottomBar}>
          <View style={styles.basketSummaryRow}>
            <Ionicons name="cart-outline" size={18} color="#003366" />
            <Text style={styles.basketSummaryText}>
              {accumulatedItems.length} item(s) from {basketPOCount} PO(s) — tap a PO to add more
            </Text>
          </View>
          <Pressable onPress={handleProceed} style={[styles.proceedBtn, styles.proceedBtnActive]}>
            <Text style={[styles.proceedBtnText, styles.proceedBtnTextActive]}>
              Proceed to GRN Creation ({accumulatedItems.length} items)
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function QtyBox({ title, value, green, orange }: { title: string; value: string; green?: boolean; orange?: boolean }) {
  return (
    <View
      style={[
        styles.qtyBox,
        green ? styles.qtyGreen : null,
        orange ? styles.qtyOrange : null,
      ]}
    >
      <Text style={[styles.qtyTitle, green ? styles.qtyTitleGreen : orange ? styles.qtyTitleOrange : null]}>{title}</Text>
      <Text style={[styles.qtyValue, green ? styles.qtyValueGreen : orange ? styles.qtyValueOrange : null]}>{value}</Text>
    </View>
  );
}

function MetaCell({ title, value }: { title: string; value: string }) {
  return (
    <View style={styles.metaCell}>
      <Text style={styles.metaTitle}>{title}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f9fafb" },
  header: { backgroundColor: "#003366", paddingHorizontal: 16, paddingVertical: 12 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerTextWrap: { flex: 1 },
  iconButton: { padding: 4, borderRadius: 8 },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "600" },
  headerSub: { color: "rgba(255,255,255,0.8)", fontSize: 13, marginTop: 2 },
  searchWrap: { position: "relative", justifyContent: "center" },
  searchIcon: { position: "absolute", left: 10, zIndex: 1 },
  searchInput: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 10,
    height: 42,
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingLeft: 34,
    paddingRight: 12,
    color: "#fff",
  },
  filterContainer: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  filterButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    height: 40,
  },
  filterButtonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "500",
    flex: 1,
    marginRight: 4,
  },
  filterButtonLocked: {
    backgroundColor: "rgba(34,197,94,0.25)",
    borderColor: "rgba(34,197,94,0.5)",
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#64748b",
    fontSize: 14,
  },
  accumulatedText: {
    color: "#16a34a",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  content: { padding: 16, paddingBottom: 22, gap: 12 },
  contentWithBottom: { padding: 16, paddingBottom: 90, gap: 12 },
  card: { backgroundColor: "#fff", borderRadius: 12, padding: 12 },
  receiptBanner: { backgroundColor: "#faf5ff", borderWidth: 2, borderColor: "#e9d5ff", flexDirection: "row", alignItems: "center", gap: 8 },
  receiptText: { color: "#581c87", fontSize: 13, fontWeight: "600" },
  emptyCard: { alignItems: "center", paddingVertical: 28 },
  emptyText: { marginTop: 10, color: "#6b7280", fontSize: 14 },
  poCard: { borderWidth: 2, borderColor: "#e5e7eb" },
  poTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  poLeft: { flexDirection: "row", gap: 10, flex: 1 },
  poIconWrap: { width: 38, height: 38, borderRadius: 10, backgroundColor: "#003366", alignItems: "center", justifyContent: "center" },
  poNumber: { color: "#111827", fontSize: 15, fontWeight: "600", marginBottom: 4 },
  vendorRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  vendorText: { color: "#4b5563", fontSize: 13, flexShrink: 1 },
  poMetaGrid: { flexDirection: "row", gap: 8, marginBottom: 10 },
  metaCell: { flex: 1, backgroundColor: "#f9fafb", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6 },
  metaTitle: { color: "#6b7280", fontSize: 11 },
  metaValue: { color: "#111827", fontSize: 13, fontWeight: "500", marginTop: 2 },
  poBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  statusPillText: { fontSize: 11, fontWeight: "600" },
  tapHint: { color: "#6b7280", fontSize: 12 },
  poSummaryCard: { backgroundColor: "#eff6ff", borderWidth: 2, borderColor: "#bfdbfe" },
  rowSpace: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 },
  rowGap: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  poCaption: { color: "#1d4ed8", fontSize: 12, marginBottom: 2 },
  poValue: { color: "#1e3a8a", fontSize: 16, fontWeight: "600" },
  poMeta: { color: "#1d4ed8", fontSize: 12 },
  selectionInfoCard: { borderWidth: 1, borderColor: "#e5e7eb", backgroundColor: "#fff", borderRadius: 10, padding: 10, flexDirection: "row", justifyContent: "space-between" },
  selectionLabel: { color: "#4b5563", fontSize: 13 },
  selectionValue: { color: "#003366", fontSize: 20, fontWeight: "700" },
  itemsList: { gap: 10 },
  itemCard: { borderWidth: 2 },
  itemCardSelected: { borderColor: "#003366", backgroundColor: "#eff6ff" },
  itemCardIdle: { borderColor: "#e5e7eb", backgroundColor: "#fff" },
  itemTopRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: "#d1d5db", marginTop: 2, alignItems: "center", justifyContent: "center" },
  checkboxChecked: { backgroundColor: "#003366", borderColor: "#003366" },
  itemContent: { flex: 1 },
  itemName: { color: "#111827", fontSize: 14, fontWeight: "600" },
  itemCode: { color: "#6b7280", fontSize: 11, marginTop: 1, marginBottom: 8 },
  qtyGrid: { flexDirection: "row", gap: 6 },
  qtyBox: { flex: 1, borderRadius: 8, borderWidth: 1, borderColor: "#e5e7eb", backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 6 },
  qtyGreen: { borderColor: "#bbf7d0", backgroundColor: "#f0fdf4" },
  qtyOrange: { borderColor: "#fed7aa", backgroundColor: "#fff7ed" },
  qtyTitle: { color: "#6b7280", fontSize: 10 },
  qtyTitleGreen: { color: "#16a34a" },
  qtyTitleOrange: { color: "#ea580c" },
  qtyValue: { color: "#111827", fontSize: 12, fontWeight: "600", marginTop: 1 },
  qtyValueGreen: { color: "#15803d" },
  qtyValueOrange: { color: "#c2410c" },
  rateText: { marginTop: 8, color: "#4b5563", fontSize: 11 },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    backgroundColor: "#fff",
    padding: 12,
  },
  proceedBtn: { height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  proceedFlex: { flex: 1 },
  proceedBtnActive: { backgroundColor: "#003366" },
  proceedBtnDisabled: { backgroundColor: "#d1d5db" },
  proceedBtnText: { fontSize: 16, fontWeight: "600" },
  proceedBtnTextActive: { color: "#fff" },
  proceedBtnTextDisabled: { color: "#6b7280" },
  bottomRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  addPoBtn: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#003366",
    backgroundColor: "#eff6ff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 14,
  },
  addPoBtnDisabled: { borderColor: "#d1d5db", backgroundColor: "#f3f4f6" },
  addPoBtnText: { color: "#003366", fontSize: 14, fontWeight: "600" },
  addPoBtnTextDisabled: { color: "#9ca3af" },
  poCardInBasket: { borderColor: "#86efac", backgroundColor: "#f0fdf4" },
  basketBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "#dcfce7",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  basketBadgeText: { color: "#15803d", fontSize: 12, fontWeight: "700" },
  basketSummaryRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  basketSummaryText: { flex: 1, color: "#374151", fontSize: 12 },
});
