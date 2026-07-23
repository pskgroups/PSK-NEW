import { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUserContext } from '@/context/UserContext';
import { seedIstSampleData } from '@/services/sqlitedb/istSampleData';

/**
 * Site to Site Transfer — home.
 *
 * Flow: Site 1 requests material (Inter Project Request) → Site 2 issues it
 * (Inter Project Issues, stock OUT) → Site 1 receives it (Inter Project
 * Receipt — the GRN process, starting from e-way bill + site transfer
 * delivery challan; items come from the issue list, not a PO). Stock reduces
 * at the issuing site and comes in as stock inward at the receiving site.
 */

const OPTIONS = [
  {
    id: 'request',
    title: 'Inter Project Request',
    description: 'Ask another site for material — item list with quantity and due date.',
    icon: 'send-outline' as const,
    color: '#003366',
    bg: '#eff6ff',
    route: '/(inventory)/(site-transfer)/InterProjectRequest',
    step: 'STEP 1 · REQUESTING SITE',
  },
  {
    id: 'issues',
    title: 'Inter Project Issues',
    description: 'Issue material against a request from another site. Reduces your site stock.',
    icon: 'log-out-outline' as const,
    color: '#b45309',
    bg: '#fffbeb',
    route: '/(inventory)/(site-transfer)/InterProjectIssues',
    step: 'STEP 2 · ISSUING SITE',
  },
  {
    id: 'receipt',
    title: 'Inter Project Receipt (GRN)',
    description: 'Receive issued material — starts the GRN with e-way bill & site transfer delivery challan. Items come from the issue list.',
    icon: 'download-outline' as const,
    color: '#15803d',
    bg: '#f0fdf4',
    route: '/(inventory)/(site-transfer)/InterProjectReceipt',
    step: 'STEP 3 · RECEIVING SITE',
  },
];

export default function SiteTransferHome() {
  const insets = useSafeAreaInsets();
  const { user } = useUserContext();

  // Seed the SAMPLE SITE A/B test data (idempotent) so the flow can be tried
  // end-to-end before the server sync provides real inter-project documents.
  // useEffect(() => {
  //   seedIstSampleData(user?.mailid);
  // }, [user?.mailid]);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Site to Site Transfer</Text>
          <Text style={styles.headerSub}>Request → Issue → Receipt (GRN)</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 30 }}>
        <View style={styles.flowCard}>
          <Ionicons name="git-compare-outline" size={18} color="#003366" />
          <Text style={styles.flowText}>
            Site 1 requests → Site 2 issues (stock out) → Site 1 receives as stock inward via GRN.
          </Text>
        </View>

        {OPTIONS.map((o) => (
          <TouchableOpacity
            key={o.id}
            style={[styles.card, { backgroundColor: o.bg, borderColor: o.color }]}
            activeOpacity={0.75}
            onPress={() => router.push(o.route as any)}
          >
            <View style={[styles.iconWrap, { backgroundColor: o.color }]}>
              <Ionicons name={o.icon} size={26} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.stepBadge, { color: o.color }]}>{o.step}</Text>
              <Text style={[styles.cardTitle, { color: o.color }]}>{o.title}</Text>
              <Text style={styles.cardDesc}>{o.description}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
          </TouchableOpacity>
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
  flowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: 10,
    padding: 12,
  },
  flowText: { flex: 1, fontSize: 12, color: '#1e40af', lineHeight: 17 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderRadius: 14,
    padding: 14,
  },
  iconWrap: { width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  stepBadge: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  cardTitle: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  cardDesc: { fontSize: 12, color: '#6b7280', marginTop: 3, lineHeight: 17 },
});
