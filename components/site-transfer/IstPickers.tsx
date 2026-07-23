import { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { IstItem, IstSite } from '@/utils/siteTransfer';

/** Shared pickers for the Site-to-Site Transfer screens (Request / Issues / Receipt). */

export function SitePickerModal({
  visible,
  title,
  sites,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  sites: IstSite[];
  onClose: () => void;
  onSelect: (s: IstSite) => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    if (!search.trim()) return sites;
    const q = search.toLowerCase();
    return sites.filter(
      (s) => s.projid?.toLowerCase().includes(q) || s.projectdesc?.toLowerCase().includes(q)
    );
  }, [sites, search]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pickerStyles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={pickerStyles.content}>
          <Text style={pickerStyles.title}>{title}</Text>
          <View style={pickerStyles.searchBox}>
            <Ionicons name="search" size={16} color="#9ca3af" />
            <TextInput
              style={pickerStyles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search project..."
              placeholderTextColor="#9ca3af"
            />
          </View>
          <FlatList
            data={filtered}
            style={{ maxHeight: 340 }}
            keyExtractor={(s) => s.projectmastid}
            renderItem={({ item: s }) => (
              <TouchableOpacity style={pickerStyles.row} onPress={() => onSelect(s)}>
                <View style={{ flex: 1 }}>
                  <Text style={pickerStyles.rowTitle}>{s.projid}</Text>
                  {!!s.projectdesc && (
                    <Text style={pickerStyles.rowSub} numberOfLines={1}>{s.projectdesc}</Text>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={pickerStyles.empty}>No projects found</Text>}
          />
          <TouchableOpacity style={pickerStyles.cancel} onPress={onClose}>
            <Text style={pickerStyles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export function ItemPickerModal({
  visible,
  items,
  onClose,
  onSelect,
}: {
  visible: boolean;
  items: IstItem[];
  onClose: () => void;
  onSelect: (item: IstItem) => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    if (!search.trim()) return items.slice(0, 100);
    const q = search.toLowerCase();
    return items
      .filter((i) => i.ITEMID?.toLowerCase().includes(q) || i.ITEMDESC?.toLowerCase().includes(q))
      .slice(0, 100);
  }, [items, search]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pickerStyles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={pickerStyles.content}>
          <Text style={pickerStyles.title}>Select Item</Text>
          <View style={pickerStyles.searchBox}>
            <Ionicons name="search" size={16} color="#9ca3af" />
            <TextInput
              style={pickerStyles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search item..."
              placeholderTextColor="#9ca3af"
            />
          </View>
          <FlatList
            data={filtered}
            style={{ maxHeight: 340 }}
            keyExtractor={(i) => i.ITEMMASTERID}
            renderItem={({ item: i }) => (
              <TouchableOpacity style={pickerStyles.row} onPress={() => onSelect(i)}>
                <View style={{ flex: 1 }}>
                  <Text style={pickerStyles.rowTitle}>{i.ITEMID}</Text>
                  <Text style={pickerStyles.rowSub} numberOfLines={1}>
                    {i.ITEMDESC} · {i.UNITID}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={pickerStyles.empty}>No items found</Text>}
          />
          <TouchableOpacity style={pickerStyles.cancel} onPress={onClose}>
            <Text style={pickerStyles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/** Generic option picker (request type, material type, transport mode, ...). */
export function OptionPickerModal({
  visible,
  title,
  options,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  options: readonly string[];
  onClose: () => void;
  onSelect: (value: string) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={pickerStyles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={pickerStyles.content}>
          <Text style={pickerStyles.title}>{title}</Text>
          {options.map((o) => (
            <TouchableOpacity key={o} style={pickerStyles.row} onPress={() => onSelect(o)}>
              <Text style={pickerStyles.rowTitle}>{o}</Text>
              <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={pickerStyles.cancel} onPress={onClose}>
            <Text style={pickerStyles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export const pickerStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  content: { width: '90%', maxWidth: 440, backgroundColor: '#fff', borderRadius: 14, padding: 16 },
  title: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 10 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 14, color: '#111827' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  rowTitle: { fontSize: 14, fontWeight: '600', color: '#111827' },
  rowSub: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  cancel: { marginTop: 12, alignItems: 'center', paddingVertical: 10 },
  cancelText: { fontSize: 14, fontWeight: '600', color: '#6b7280' },
  empty: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginVertical: 10 },
});
