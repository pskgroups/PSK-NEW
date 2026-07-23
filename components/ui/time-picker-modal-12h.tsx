import React, { useEffect, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import XIcon from '../svg/XIcon';

const ROW_H = 44;
const COLUMN_MAX_H = ROW_H * 6;

/** Display order: 12, then 01–11 (common 12h picker) */
const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

const MINUTES = Array.from({ length: 60 }, (_, i) => i);

const PERIODS: ('AM' | 'PM')[] = ['AM', 'PM'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function to24h(h12: number, period: 'AM' | 'PM'): number {
  if (period === 'AM') return h12 === 12 ? 0 : h12;
  return h12 === 12 ? 12 : h12 + 12;
}

export function formatTime12hEnUS(h12: number, minute: number, period: 'AM' | 'PM'): string {
  const d = new Date(2000, 0, 1, to24h(h12, period), minute, 0, 0);
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function parseTime12hEnUS(s: string): { h12: number; minute: number; period: 'AM' | 'PM' } | null {
  const t = s.trim().replace(/\s+/g, ' ');
  const m = t.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = parseInt(m[2], 10);
  const p = m[3].toUpperCase() as 'AM' | 'PM';
  if (h < 1 || h > 12 || min > 59) return null;
  return { h12: h, minute: min, period: p };
}

export interface TimePickerModal12hProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (timeString: string) => void;
  title?: string;
  /** Existing value e.g. "2:05 PM" */
  initialTime?: string;
}

export function TimePickerModal12h({
  visible,
  onClose,
  onConfirm,
  title = 'Select time',
  initialTime,
}: TimePickerModal12hProps) {
  const [hour12, setHour12] = useState(12);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('PM');

  useEffect(() => {
    if (!visible) return;
    const p = initialTime ? parseTime12hEnUS(initialTime) : null;
    setHour12(p?.h12 ?? 12);
    setMinute(p?.minute ?? 0);
    setPeriod(p?.period ?? 'PM');
  }, [visible, initialTime]);

  const handleDone = () => {
    onConfirm(formatTime12hEnUS(hour12, minute, period));
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.sheet} onStartShouldSetResponder={() => true}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <XIcon width={22} height={22} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.columns}>
            <View style={styles.column}>
              <ScrollView
                style={{ maxHeight: COLUMN_MAX_H }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {HOURS_12.map((h) => {
                  const sel = hour12 === h;
                  return (
                    <TouchableOpacity
                      key={h}
                      style={[styles.cell, sel && styles.cellSelected]}
                      onPress={() => setHour12(h)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.cellText, sel && styles.cellTextSelected]}>{pad2(h)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.column}>
              <ScrollView
                style={{ maxHeight: COLUMN_MAX_H }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {MINUTES.map((m) => {
                  const sel = minute === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[styles.cell, sel && styles.cellSelected]}
                      onPress={() => setMinute(m)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.cellText, sel && styles.cellTextSelected]}>{pad2(m)}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={[styles.column, styles.columnNarrow]}>
              <ScrollView
                style={{ maxHeight: COLUMN_MAX_H }}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {PERIODS.map((p) => {
                  const sel = period === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[styles.cell, sel && styles.cellSelected]}
                      onPress={() => setPeriod(p)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.cellText, sel && styles.cellTextSelected]}>{p}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          <TouchableOpacity style={styles.doneBtn} onPress={handleDone} activeOpacity={0.9}>
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  sheet: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingBottom: 16,
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  closeBtn: { padding: 4 },
  columns: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingTop: 12,
    gap: 4,
  },
  column: {
    flex: 1,
  },
  columnNarrow: {
    flex: 0.75,
  },
  cell: {
    height: ROW_H,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    marginVertical: 2,
  },
  cellSelected: {
    backgroundColor: '#2563EB',
  },
  cellText: {
    fontSize: 18,
    fontWeight: '500',
    color: '#111827',
    fontVariant: ['tabular-nums'],
  },
  cellTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  doneBtn: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#003366',
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
