import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Inventory Type selection — first screen of the inventory receipt process.
 *
 * 1. PO Based Inventory      → existing GRN flows (Create New GRN / Vehicles Reached at Site)
 * 2. Machinery Inventory     → placeholder (screens & data to be provided)
 * 3. Rental Materials        → placeholder
 * 4. Agency Based Inventory  → placeholder
 * 5. Site to Site Transfer   → placeholder
 */

interface InventoryType {
  id: string;
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
  ready: boolean;
}

const INVENTORY_TYPES: InventoryType[] = [
  {
    id: 'po',
    title: 'PO Based Inventory',
    description: 'Goods received against a Purchase Order — GRN with e-way bill, PO selection and quality check.',
    icon: 'document-text-outline',
    color: '#003366',
    bg: '#eff6ff',
    ready: true,
  },
  // {
  //   id: 'machinery',
  //   title: 'Machinery Inventory',
  //   description: 'Machinery and equipment received at site.',
  //   icon: 'construct-outline',
  //   color: '#7c3aed',
  //   bg: '#f5f3ff',
  //   ready: true,
  // },
  // {
  //   id: 'rental',
  //   title: 'Rental Materials',
  //   description: 'Rented materials and equipment tracking.',
  //   icon: 'swap-horizontal-outline',
  //   color: '#0f766e',
  //   bg: '#f0fdfa',
  //   ready: true,
  // },
  // {
  //   id: 'agency',
  //   title: 'Agency Based Inventory',
  //   description: 'Materials supplied through agencies.',
  //   icon: 'people-outline',
  //   color: '#c2410c',
  //   bg: '#fff7ed',
  //   ready: true,
  // },
  // {
  //   id: 'site-transfer',
  //   title: 'Site to Site Transfer Inventory',
  //   description: 'Inter project request → issue → receipt (GRN) between project sites.',
  //   icon: 'git-compare-outline',
  //   color: '#be123c',
  //   bg: '#fff1f2',
  //   ready: true,
  // },
];

export default function InventoryTypeSelection() {
  const insets = useSafeAreaInsets();
  // When PO Based is tapped, show its two entry options inline.
  const [expandedPO, setExpandedPO] = useState(false);

  const onSelect = (t: InventoryType) => {
    if (t.id === 'po') {
      setExpandedPO((v) => !v);
      return;
    }
    if (t.id === 'machinery') {
      router.push('/(inventory)/(machinery)/MachineInOut' as any);
      return;
    }
    if (t.id === 'rental') {
      router.push('/(inventory)/(rental-material)/RentalMaterials' as any);
      return;
    }
    if (t.id === 'site-transfer') {
      router.push('/(inventory)/(site-transfer)/SiteTransferHome' as any);
      return;
    }
    if (t.id === 'agency') {
      router.push('/(inventory)/(agency)/AgencyMaterialReceipt' as any);
      return;
    }
    router.push({
      pathname: '/(inventory)/(grn)/InventoryTypePlaceholder' as any,
      params: { typeId: t.id, typeName: t.title },
    });
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Select Inventory Type</Text>
          <Text style={styles.headerSub}>How is this material coming to site?</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 30 }}>
        {INVENTORY_TYPES.map((t) => (
          <View key={t.id}>
            <TouchableOpacity
              style={[styles.card, { backgroundColor: t.bg, borderColor: t.color }]}
              activeOpacity={0.75}
              onPress={() => onSelect(t)}
            >
              <View style={[styles.iconWrap, { backgroundColor: t.color }]}>
                <Ionicons name={t.icon} size={26} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={[styles.cardTitle, { color: t.color }]}>{t.title}</Text>
                  {!t.ready && (
                    <View style={styles.soonBadge}>
                      <Text style={styles.soonText}>COMING SOON</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.cardDesc}>{t.description}</Text>
              </View>
              <Ionicons
                name={t.id === 'po' ? (expandedPO ? 'chevron-up' : 'chevron-down') : 'chevron-forward'}
                size={20}
                color="#9ca3af"
              />
            </TouchableOpacity>

            {/* PO Based → the two existing entry points */}
            {t.id === 'po' && expandedPO && (
              <View style={styles.optionsWrap}>
                <TouchableOpacity
                  style={styles.optionBtn}
                  onPress={() =>
                    router.push({
                      pathname: '/(inventory)/(grn)/GRNCreation',
                      params: { fromNewGRN: 'true' },
                    })
                  }
                >
                  <Ionicons name="add-circle-outline" size={20} color="#fff" />
                  <Text style={styles.optionText}>Create New GRN</Text>
                  <Text style={styles.optionHint}>Courier / walk-in receipt</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.optionBtn, { backgroundColor: '#0f766e' }]}
                  onPress={() =>
                    router.push('/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard' as any)
                  }
                >
                  <Ionicons name="car-outline" size={20} color="#fff" />
                  <Text style={styles.optionText}>Vehicles Reached at Site</Text>
                  <Text style={styles.optionHint}>With vehicle & Vahan check</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f3f4f6' },
  header: {
    backgroundColor: '#003366',
    paddingHorizontal: 14,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: { padding: 4 },
  headerTitle: { color: '#fff', fontSize: 19, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
  },
  iconWrap: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardDesc: { fontSize: 12, color: '#6b7280', marginTop: 3, lineHeight: 17 },
  soonBadge: { backgroundColor: '#e5e7eb', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  soonText: { fontSize: 9, fontWeight: '700', color: '#6b7280' },
  optionsWrap: { gap: 8, marginTop: 8, marginLeft: 20 },
  optionBtn: {
    backgroundColor: '#003366',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  optionHint: { color: 'rgba(255,255,255,0.75)', fontSize: 11, marginLeft: 'auto' },
});
