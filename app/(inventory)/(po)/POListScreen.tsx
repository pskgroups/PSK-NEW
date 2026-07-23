import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ArrowLeftIcon from "../../../components/svg/ArrowLeftIcon";
import Building2Icon from "../../../components/svg/Building2Icon";
import CalendarIcon from "../../../components/svg/CalendarIcon";
import DownloadIcon from "../../../components/svg/DownloadIcon";
import FileTextIcon from "../../../components/svg/FileTextIcon";
import FilterIcon from "../../../components/svg/FilterIcon";
import PackageIcon from "../../../components/svg/PackageIcon";
import SearchIcon from "../../../components/svg/SearchIcon";
import TruckIcon from "../../../components/svg/TruckIcon";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Input } from "../../../components/ui/input";
import { VehicleDetails } from "../../../services/VahanService";
import VehicleInfoPopup from "./VehicleInfoPopup";

interface POListScreenProps {
  onBack: () => void;
  onSelectPO?: (poId: string, vehicleData?: VehicleDetails) => void;
}

export default function POListScreen({ onBack, onSelectPO }: POListScreenProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedPO, setSelectedPO] = useState<string | null>(null);
  const [showVehiclePopup, setShowVehiclePopup] = useState(false);
  const [selectedPOForGRN, setSelectedPOForGRN] = useState<string | null>(null);

  const purchaseOrders = [
    { id: "PO-2034", poNumber: "PO/2025/2034", supplier: "ABC Steel Suppliers", supplierGST: "27AABCU9603R1ZM", orderDate: "2025-01-05", deliveryDate: "2025-01-15", status: "In Transit", totalValue: "₹5,45,000", items: 5, site: "Site A - Building 1", vehicleNumber: "MH12AB1234", materials: [{ name: "TMT Steel Bars 12mm", qty: 500, unit: "Kg", rate: 65 }, { name: "TMT Steel Bars 16mm", qty: 300, unit: "Kg", rate: 68 }] },
    { id: "PO-2035", poNumber: "PO/2025/2035", supplier: "XYZ Cement Co.", supplierGST: "29AAGCC7409R1ZN", orderDate: "2025-01-08", deliveryDate: "2025-01-18", status: "Pending", totalValue: "₹3,20,000", items: 3, site: "Site B - Foundation", vehicleNumber: "DL8CAB5678", materials: [{ name: "OPC 53 Grade Cement", qty: 200, unit: "Bags", rate: 420 }] },
    { id: "PO-2036", poNumber: "PO/2025/2036", supplier: "BuildTech Materials", supplierGST: "27AAHCB2985R1ZP", orderDate: "2025-01-02", deliveryDate: "2025-01-12", status: "Delivered", totalValue: "₹8,75,000", items: 8, site: "Site A - Building 2", vehicleNumber: "GJ01CD9012", materials: [{ name: "Ready Mix Concrete M25", qty: 50, unit: "Cu.M", rate: 5500 }] },
    { id: "PO-2037", poNumber: "PO/2025/2037", supplier: "Prime Hardware Pvt Ltd", supplierGST: "29AABCP1234R1ZQ", orderDate: "2025-01-10", deliveryDate: "2025-01-20", status: "Approved", totalValue: "₹2,15,000", items: 12, site: "Site C - Interior", vehicleNumber: "KA05MN3456", materials: [{ name: "Electrical Conduits", qty: 200, unit: "Mtrs", rate: 85 }] },
  ];

  const filteredPOs = purchaseOrders.filter(po => {
    const matchesSearch = po.poNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      po.supplier.toLowerCase().includes(searchTerm.toLowerCase()) ||
      po.site.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || po.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusStyle = (status: string) => {
    if (status === "Delivered" || status === "Approved") return styles.statusApproved;
    if (status === "In Transit" || status === "Partially Delivered") return styles.statusInTransit;
    return styles.statusPending;
  };

  const handlePOClick = (poId: string) => setSelectedPO(selectedPO === poId ? null : poId);

  const handleCreateGRN = (poId: string) => {
    const po = purchaseOrders.find(p => p.id === poId);
    if (po?.vehicleNumber) { setSelectedPOForGRN(poId); setShowVehiclePopup(true); }
    else if (onSelectPO) { onSelectPO(poId); }
  };

  const handleVehicleProceed = (vehicleData: VehicleDetails) => {
    setShowVehiclePopup(false);
    if (selectedPOForGRN && onSelectPO) { onSelectPO(selectedPOForGRN, vehicleData); }
  };

  const selectedPOData = selectedPOForGRN ? purchaseOrders.find(po => po.id === selectedPOForGRN) : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={onBack}><ArrowLeftIcon width={24} height={24} color="#fff" /></TouchableOpacity>
          <View style={styles.flex1}><Text style={styles.headerTitle}>Purchase Orders</Text><Text style={styles.headerSubtitle}>{filteredPOs.length} orders found</Text></View>
        </View>
        <View style={styles.searchContainer}>
          <View style={styles.searchIcon}><SearchIcon width={16} height={16} color="#6b7280" /></View>
          <Input placeholder="Search by PO, Supplier, or Site..." value={searchTerm} onChangeText={setSearchTerm} style={styles.searchInput} />
        </View>
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity style={styles.filterSelect}>
          <Text style={styles.filterText}>{statusFilter === "all" ? "All Status" : statusFilter}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}><FilterIcon width={16} height={16} color="#6b7280" /></TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}><DownloadIcon width={16} height={16} color="#6b7280" /></TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        {filteredPOs.map(po => (
          <Card key={po.id} style={styles.poCard}>
            <TouchableOpacity onPress={() => handlePOClick(po.id)} style={styles.poContent}>
              <View style={styles.poHeader}>
                <View style={styles.flex1}>
                  <View style={styles.poTitleRow}><FileTextIcon width={16} height={16} color="#003366" /><Text style={styles.poNumber}>{po.poNumber}</Text></View>
                  <Text style={styles.supplierText}>{po.supplier}</Text>
                </View>
                <Badge style={getStatusStyle(po.status)}><Text style={styles.badgeText}>{po.status}</Text></Badge>
              </View>
              <View style={styles.poMeta}>
                <View style={styles.metaRow}><CalendarIcon width={12} height={12} color="#6b7280" /><Text style={styles.metaText}>Delivery: {po.deliveryDate}</Text></View>
                <View style={styles.metaRow}><PackageIcon width={12} height={12} color="#6b7280" /><Text style={styles.metaText}>{po.items} items</Text></View>
              </View>
              <View style={styles.metaRow}><Building2Icon width={12} height={12} color="#6b7280" /><Text style={styles.metaText}>{po.site}</Text></View>
              <View style={styles.poFooter}>
                <Text style={styles.poValue}>{po.totalValue}</Text>
                <Button size="sm" style={styles.createGrnBtn} onPress={() => handleCreateGRN(po.id)}>
                  <View style={styles.buttonContent}><TruckIcon width={12} height={12} color="#111827" /><Text style={styles.createGrnText}>Create GRN</Text></View>
                </Button>
              </View>
            </TouchableOpacity>

            {selectedPO === po.id && (
              <View style={styles.expandedSection}>
                <View style={styles.expandedBlock}><Text style={styles.expandedLabel}>Supplier Details</Text><Text style={styles.expandedValue}>{po.supplier}</Text><Text style={styles.expandedMeta}>GST: {po.supplierGST}</Text></View>
                <View style={styles.expandedBlock}><Text style={styles.expandedLabel}>Order Information</Text>
                  <View style={styles.orderGrid}><View><Text style={styles.expandedMeta}>Order Date</Text><Text style={styles.expandedValue}>{po.orderDate}</Text></View><View><Text style={styles.expandedMeta}>Delivery Date</Text><Text style={styles.expandedValue}>{po.deliveryDate}</Text></View></View>
                </View>
                <View style={styles.expandedBlock}><Text style={styles.expandedLabel}>Materials ({po.materials.length})</Text>
                  {po.materials.map((m, i) => (
                    <View key={i} style={styles.materialCard}><View style={styles.flex1}><Text style={styles.materialName}>{m.name}</Text><Text style={styles.materialMeta}>Qty: {m.qty} {m.unit}</Text></View><Text style={styles.materialRate}>₹{m.rate}/{m.unit}</Text></View>
                  ))}
                </View>
                <View style={styles.buttonRow}>
                  <Button variant="outline" style={styles.halfButton}><View style={styles.buttonContent}><FileTextIcon width={12} height={12} color="#111827" /><Text style={styles.outlineText}>View PO</Text></View></Button>
                  <Button variant="outline" style={styles.halfButton} onPress={() => handleCreateGRN(po.id)}><View style={styles.buttonContent}><TruckIcon width={12} height={12} color="#111827" /><Text style={styles.outlineText}>Create GRN</Text></View></Button>
                </View>
              </View>
            )}
          </Card>
        ))}
        {filteredPOs.length === 0 && (
          <View style={styles.emptyState}><FileTextIcon width={48} height={48} color="#6b7280" /><Text style={styles.emptyTitle}>No purchase orders found</Text><Text style={styles.emptySubtitle}>Try adjusting your search or filters</Text></View>
        )}
      </ScrollView>

      {showVehiclePopup && selectedPOData?.vehicleNumber && (
        <VehicleInfoPopup vehicleNumber={selectedPOData.vehicleNumber} onClose={() => { setShowVehiclePopup(false); setSelectedPOForGRN(null); }} onProceed={handleVehicleProceed} showProceedButton={true} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  header: { backgroundColor: "#003366", padding: 16 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  flex1: { flex: 1 },
  headerTitle: { fontSize: 20, fontWeight: "600", color: "#fff" },
  headerSubtitle: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginTop: 4 },
  searchContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 6, paddingHorizontal: 12 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, borderWidth: 0 },
  filterRow: { flexDirection: "row", padding: 16, gap: 12, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e5e7eb" },
  filterSelect: { flex: 1, height: 40, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 6, justifyContent: "center", paddingHorizontal: 12 },
  filterText: { fontSize: 14, color: "#6b7280" },
  filterButton: { width: 40, height: 40, borderWidth: 1, borderColor: "#d1d5db", borderRadius: 6, alignItems: "center", justifyContent: "center" },
  scrollView: { flex: 1 },
  contentContainer: { padding: 16, paddingBottom: 80 },
  poCard: { marginBottom: 12, padding: 0, overflow: "hidden" },
  poContent: { padding: 16 },
  poHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  poTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  poNumber: { fontSize: 14, fontWeight: "500", color: "#111827" },
  supplierText: { fontSize: 14, color: "#6b7280" },
  statusApproved: { backgroundColor: "#16a34a" },
  statusInTransit: { backgroundColor: "#ffa000" },
  statusPending: { backgroundColor: "#6b7280" },
  badgeText: { color: "#fff", fontSize: 12 },
  poMeta: { flexDirection: "row", gap: 16, marginBottom: 8 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaText: { fontSize: 12, color: "#6b7280" },
  poFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 },
  poValue: { fontSize: 16, fontWeight: "500", color: "#003366" },
  createGrnBtn: { backgroundColor: "#ffa000" },
  buttonContent: { flexDirection: "row", alignItems: "center", gap: 8 },
  createGrnText: { fontSize: 12, color: "#111827", fontWeight: "500" },
  expandedSection: { borderTopWidth: 1, borderTopColor: "#e5e7eb", backgroundColor: "rgba(243,244,246,0.3)", padding: 16 },
  expandedBlock: { marginBottom: 16 },
  expandedLabel: { fontSize: 12, color: "#6b7280", marginBottom: 8 },
  expandedValue: { fontSize: 14, color: "#111827" },
  expandedMeta: { fontSize: 12, color: "#6b7280" },
  orderGrid: { flexDirection: "row", gap: 24 },
  materialCard: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#fff", borderRadius: 8, padding: 12, marginBottom: 8 },
  materialName: { fontSize: 14, color: "#111827" },
  materialMeta: { fontSize: 12, color: "#6b7280", marginTop: 2 },
  materialRate: { fontSize: 14, color: "#003366" },
  buttonRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  halfButton: { flex: 1 },
  outlineText: { fontSize: 12, color: "#111827" },
  emptyState: { alignItems: "center", paddingVertical: 48 },
  emptyTitle: { fontSize: 16, color: "#111827", marginTop: 12 },
  emptySubtitle: { fontSize: 14, color: "#6b7280", marginTop: 4 },
});