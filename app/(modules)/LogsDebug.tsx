import React, { useCallback, useEffect, useState } from 'react';
import { Alert, ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ClipboardListIcon, ChevronDownIcon } from '@/components/svg';
import {
  exportDatabase,
  getPendingChangelog,
  getSQLiteDbInfo,
  getSQLiteTableNames,
  getSQLiteTablesWithCounts,
  type SQLiteTableCount,
  type PendingChangelogRow,
} from '@/services/sqlitedb/db';
import { Colors } from '@/constants/Colors';

const ROWS_PER_LOG = 20;

export default function LogsDebug() {
  const router = useRouter();

  const [dbInfo] = useState(() => getSQLiteDbInfo());

  const [tablesTotal, setTablesTotal] = useState<number>(0);
  const [tablesOpen, setTablesOpen] = useState(false);
  const [tablesLoading, setTablesLoading] = useState(false);
  const [tablesCounts, setTablesCounts] = useState<SQLiteTableCount[]>([]);

  const [logsLoading, setLogsLoading] = useState(false);
  const [logs, setLogs] = useState<PendingChangelogRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const names = await getSQLiteTableNames();
        if (!cancelled) setTablesTotal(names.length);
      } catch {
        // ignore and keep defaults
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLogsLoading(true);
      try {
        const rows = await getPendingChangelog(ROWS_PER_LOG);
        if (!cancelled) setLogs(rows);
      } catch (e) {
        if (!cancelled) setLogs([]);
      } finally {
        if (!cancelled) setLogsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleTables = useCallback(async () => {
    if (tablesOpen) {
      setTablesOpen(false);
      return;
    }

    setTablesLoading(true);
    try {
      const all = await getSQLiteTablesWithCounts();
      setTablesCounts(all);
      setTablesOpen(true);
    } catch {
      setTablesCounts([]);
      setTablesOpen(true);
    } finally {
      setTablesLoading(false);
    }
  }, [tablesOpen]);

  const onExportDb = useCallback(async () => {
    try {
      const exportPath = await exportDatabase();
      Alert.alert('DB Export Started', `Exported to:\n${exportPath}`);
    } catch (e) {
      Alert.alert('DB Export Failed', 'Could not export the database.');
    }
  }, []);

  return (
    <View style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <View style={styles.headerTitleRow}>
            <ClipboardListIcon width={18} height={18} color={Colors.white} />
            <Text style={styles.title}>Debug Logs</Text>
          </View>
          <Text style={styles.subtitle}>SQLite tables, counts & export</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* DB Info */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>DB Info</Text>
          <View style={styles.row}>
            <Text style={styles.label}>1. DB Path</Text>
            <Text style={styles.value} numberOfLines={4}>
              {dbInfo.dbPath}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>2. DB Name</Text>
            <Text style={styles.value}>{dbInfo.dbName}</Text>
          </View>

          <TouchableOpacity onPress={onExportDb} style={styles.exportBtn}>
            <Text style={styles.exportBtnText}>Export DB</Text>
          </TouchableOpacity>
        </View>

        {/* Tables Accordion */}
        <View style={styles.card}>
          <View style={[styles.rowBetween, { marginBottom: 8 }]}>
            <Text style={styles.sectionTitle}>3. Tables Count</Text>
            <Text style={styles.pill}>{tablesTotal} tables</Text>
          </View>

          <TouchableOpacity onPress={toggleTables} style={styles.accordionHeader}>
            <Text style={styles.accordionHeaderText}>
              {tablesOpen ? 'Hide Tables' : 'Show Tables'}
            </Text>
            <ChevronDownIcon
              width={18}
              height={18}
              color={Colors.gray500}
              style={{ transform: [{ rotate: tablesOpen ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>

          {tablesOpen && (
            <View style={{ marginTop: 8 }}>
              {tablesLoading ? (
                <View style={styles.center}>
                  <ActivityIndicator size="small" color={Colors.gray500} />
                  <Text style={styles.hint}>Loading table counts...</Text>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  {tablesCounts.length === 0 ? (
                    <Text style={styles.hint}>No table counts found.</Text>
                  ) : (
                    tablesCounts.map((t) => (
                      <View key={t.tableName} style={styles.tableRow}>
                        <Text style={styles.tableName} numberOfLines={1}>
                          {t.tableName}
                        </Text>
                        <Text style={styles.tableCount}>{t.rowCount}</Text>
                      </View>
                    ))
                  )}
                </View>
              )}
            </View>
          )}
        </View>

        {/* Logs List */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Logs List (Pending Sync)</Text>
          {logsLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="small" color={Colors.gray500} />
              <Text style={styles.hint}>Loading changelog...</Text>
            </View>
          ) : logs.length === 0 ? (
            <Text style={styles.hint}>No pending changelog records found.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {logs.map((l) => (
                <View key={`${l.TABLENAME}-${l.RECORDID}`} style={styles.tableRow}>
                  <Text style={styles.tableName} numberOfLines={1}>
                    {l.TABLENAME}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                    <Text style={styles.tableCount}>{l.RECORDID}</Text>
                    <Text style={styles.tableSub}>{l.RECTYPE}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 48,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: { color: Colors.white, fontWeight: '600', fontSize: 12 },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { color: Colors.white, fontSize: 16, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 2 },
  content: { padding: 12, gap: 12, paddingBottom: 24 },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, marginBottom: 6 },
  row: { gap: 4, marginBottom: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 12, color: Colors.gray500, fontWeight: '600' },
  value: { fontSize: 13, color: Colors.gray800, lineHeight: 18 },
  exportBtn: {
    marginTop: 6,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  exportBtnText: { color: Colors.white, fontSize: 14, fontWeight: '700' },
  pill: { backgroundColor: Colors.gray100, color: Colors.gray800, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, fontSize: 12 },
  accordionHeader: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accordionHeaderText: { color: Colors.gray800, fontSize: 13, fontWeight: '700' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12 },
  hint: { fontSize: 12, color: Colors.gray500 },
  tableRow: {
    borderWidth: 1,
    borderColor: Colors.gray200,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  tableName: { flex: 1, fontSize: 13, fontWeight: '700', color: Colors.gray800 },
  tableCount: { fontSize: 13, fontWeight: '800', color: Colors.primary },
  tableSub: { fontSize: 12, color: Colors.gray500, fontWeight: '600', maxWidth: 80 },
});

