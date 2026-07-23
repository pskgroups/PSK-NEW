import { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import { initDB, selectByKey } from '@/services/sqlitedb/db';

/**
 * Vehicle Arrival Report — searchable log of Known (our) and Ignored vehicles
 * that arrived at site, with arrival date & time and the number-plate photo.
 */

type CategoryFilter = 'ALL' | 'KNOWN' | 'IGNORED' | 'GRN';

interface ArrivalRow {
  VEHICLEARRIVALLOGID: string;
  vchno: string | null;
  category: string | null;
  arrivedon: string | null;
  photouri: string | null;
  ownername: string | null;
  makermodel: string | null;
  fueltype: string | null;
  vehicleclass: string | null;
  drivername: string | null;
  drivermobile: string | null;
  created_by: string | null;
  remarks: string | null;
}

export default function VehicleArrivalReport() {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [rows, setRows] = useState<ArrivalRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (searchText: string, cat: CategoryFilter) => {
    try {
      await initDB();
      const pattern = searchText.trim() ? `%${searchText.trim()}%` : '%%';
      const data = selectByKey('select_vehicle_arrival_log', [
        pattern, pattern, cat, cat,
      ]) as ArrivalRow[];
      setRows(data ?? []);
    } catch (e) {
      console.error('Failed to load vehicle arrival report:', e);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load(search, category);
    }, [load, search, category])
  );

  const renderItem = ({ item }: { item: ArrivalRow }) => {
    const cat = String(item.category).toUpperCase();
    const isKnown = cat === 'KNOWN';
    const isGrn = cat === 'GRN';
    return (
      <View style={styles.card}>
        <View style={styles.cardRow}>
          {item.photouri ? (
            <Image source={{ uri: item.photouri }} style={styles.photo} />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder]}>
              <Ionicons name="car-outline" size={26} color="#9ca3af" />
            </View>
          )}
          <View style={{ flex: 1 }}>
            <View style={styles.topRow}>
              <Text style={styles.plate}>{item.vchno || '—'}</Text>
              <View style={[styles.badge, isKnown ? styles.badgeKnown : isGrn ? styles.badgeGrn : styles.badgeIgnored]}>
                <Text style={[styles.badgeText, isKnown ? styles.badgeTextKnown : isGrn ? styles.badgeTextGrn : styles.badgeTextIgnored]}>
                  {isKnown ? 'KNOWN' : isGrn ? 'GRN' : 'IGNORED'}
                </Text>
              </View>
            </View>
            <Text style={styles.arrival}>
              🕐 {item.arrivedon ? dayjs(item.arrivedon).format('DD MMM YYYY, hh:mm A') : '—'}
            </Text>
            {!!item.ownername && <Text style={styles.meta}>Owner: {item.ownername}</Text>}
            {!!item.makermodel && <Text style={styles.meta}>{item.makermodel}</Text>}
            {!!item.drivername && (
              <Text style={styles.meta}>
                Driver: {item.drivername}
                {item.drivermobile ? ` · ${item.drivermobile}` : ''}
              </Text>
            )}
            {!!item.remarks && <Text style={styles.remarks}>📝 {item.remarks}</Text>}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconButton}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Vehicle Arrival Report</Text>
            <Text style={styles.headerSub}>Known & ignored vehicles reached at site</Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color="#94a3b8" style={styles.searchIcon} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search by number plate..."
            placeholderTextColor="#cbd5e1"
            autoCapitalize="characters"
            style={styles.searchInput}
          />
        </View>

        <View style={styles.chipRow}>
          {(['ALL', 'KNOWN', 'IGNORED', 'GRN'] as CategoryFilter[]).map((c) => (
            <Pressable
              key={c}
              onPress={() => setCategory(c)}
              style={[styles.chip, category === c && styles.chipActive]}
            >
              <Text style={[styles.chipText, category === c && styles.chipTextActive]}>
                {c === 'ALL' ? 'All' : c === 'KNOWN' ? 'Known (Our)' : c === 'GRN' ? 'GRN' : 'Ignored'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(i) => i.VEHICLEARRIVALLOGID}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Ionicons name="car-sport-outline" size={44} color="#d1d5db" />
              <Text style={styles.emptyTitle}>No vehicle arrivals found</Text>
              <Text style={styles.emptyText}>
                Vehicles marked as Known or Ignored during gate entry will appear here.
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f3f4f6' },
  header: { backgroundColor: '#1d4ed8', paddingHorizontal: 14, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  iconButton: { padding: 4 },
  headerTitle: { color: '#fff', fontSize: 19, fontWeight: '700' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 2 },
  searchWrap: { position: 'relative', justifyContent: 'center' },
  searchIcon: { position: 'absolute', left: 10, zIndex: 1 },
  searchInput: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    borderRadius: 10,
    height: 42,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingLeft: 34,
    paddingRight: 12,
    color: '#fff',
  },
  chipRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  chipActive: { backgroundColor: '#fff' },
  chipText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: '#1d4ed8' },
  listContent: { padding: 12, paddingBottom: 30 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cardRow: { flexDirection: 'row', gap: 12 },
  photo: { width: 84, height: 64, borderRadius: 8, backgroundColor: '#f3f4f6' },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  plate: { fontSize: 16, fontWeight: '700', color: '#111827' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeKnown: { backgroundColor: '#dcfce7' },
  badgeIgnored: { backgroundColor: '#f3f4f6' },
  badgeGrn: { backgroundColor: '#fef3c7' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  badgeTextKnown: { color: '#166534' },
  badgeTextIgnored: { color: '#4b5563' },
  badgeTextGrn: { color: '#92400e' },
  arrival: { fontSize: 13, color: '#1d4ed8', fontWeight: '600', marginTop: 4 },
  meta: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  remarks: { fontSize: 12, color: '#92400e', marginTop: 4, fontStyle: 'italic' },
  empty: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 30, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#374151' },
  emptyText: { fontSize: 13, color: '#6b7280', textAlign: 'center' },
});
