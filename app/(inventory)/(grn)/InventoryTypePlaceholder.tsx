import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Placeholder screen for the upcoming inventory types
 * (Machinery / Rental Materials / Agency Based / Site to Site Transfer).
 * Reference screens and data will be provided later — this keeps the
 * navigation and type selection in place until then.
 */
export default function InventoryTypePlaceholder() {
  const params = useLocalSearchParams<{ typeId?: string; typeName?: string }>();
  const insets = useSafeAreaInsets();
  const typeName = params.typeName || 'Inventory Type';

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{typeName}</Text>
          <Text style={styles.headerSub}>Inventory receipt</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <Ionicons name="construct-outline" size={44} color="#003366" />
        </View>
        <Text style={styles.title}>{typeName}</Text>
        <Text style={styles.text}>
          This inventory type is under development. The entry screens and data
          for this process will be added in an upcoming version.
        </Text>
        <View style={styles.noteCard}>
          <Ionicons name="information-circle-outline" size={18} color="#1d4ed8" />
          <Text style={styles.noteText}>
            For now, please use PO Based Inventory for goods received against purchase orders.
          </Text>
        </View>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Back to Inventory Types</Text>
        </TouchableOpacity>
      </View>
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
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 14 },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 999,
    backgroundColor: '#e0e7ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 20, fontWeight: '700', color: '#111827', textAlign: 'center' },
  text: { fontSize: 14, color: '#6b7280', textAlign: 'center', lineHeight: 21 },
  noteCard: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  noteText: { flex: 1, fontSize: 12, color: '#1e40af' },
  backBtn: {
    marginTop: 8,
    backgroundColor: '#003366',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 28,
  },
  backBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
