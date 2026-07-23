import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ChevronLeftIcon from '../svg/ChevronLeftIcon';
import ChevronRightIcon from '../svg/ChevronRightIcon';

const ROW_H = 25;
const COLUMN_MAX_H = ROW_H * 15;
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

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** `YYYY-MM-DDTHH:mm` (local), same shape as HTML datetime-local value */
export function parseDatetimeLocalValue(s: string): {
  date: Date;
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
} | null {
  const m = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  const mo = parseInt(m[2], 10) - 1;
  const da = parseInt(m[3], 10);
  const h24 = parseInt(m[4], 10);
  const mi = parseInt(m[5], 10);
  if (mo < 0 || mo > 11 || da < 1 || da > 31 || h24 > 23 || mi > 59) return null;
  const date = new Date(y, mo, da);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo ||
    date.getDate() !== da
  ) {
    return null;
  }
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  let hour12 = h24 % 12;
  if (hour12 === 0) hour12 = 12;
  return { date, hour12, minute: mi, period };
}

export function formatDatetimeLocalValue(
  date: Date,
  hour12: number,
  minute: number,
  period: 'AM' | 'PM'
): string {
  const y = date.getFullYear();
  const mo = date.getMonth() + 1;
  const da = date.getDate();
  const h24 = to24h(hour12, period);
  return `${y}-${pad2(mo)}-${pad2(da)}T${pad2(h24)}:${pad2(minute)}`;
}

/** Display like browser datetime-local preview: mm/dd/yyyy, h:mm AM/PM */
export function formatDatetimeLocalDisplay(iso: string): string {
  const p = parseDatetimeLocalValue(iso);
  if (!p) return '';
  const { date, hour12, minute, period } = p;
  const mm = pad2(date.getMonth() + 1);
  const dd = pad2(date.getDate());
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy} ${hour12}:${pad2(minute)} ${period}`;
}

export interface DateTimePickerModalProps {
  visible: boolean;
  onClose: () => void;
  /** `YYYY-MM-DDTHH:mm` or "" — same as `<input type="datetime-local" />` */
  value: string;
  onChange: (value: string) => void;
  minimumDateTime?: Date;
  maximumDateTime?: Date;
}

export function DateTimePickerModal({
  visible,
  onClose,
  value,
  onChange,
  minimumDateTime,
  maximumDateTime,
}: DateTimePickerModalProps) {
  const months = useMemo(
    () => [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    []
  );

  const weekDays = useMemo(
    () => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    []
  );

  const today = useMemo(() => startOfDay(new Date()), []);

  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [hour12, setHour12] = useState(12);
  const [minute, setMinute] = useState(0);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  const minDay = minimumDateTime ? startOfDay(minimumDateTime) : null;
  const maxDay = maximumDateTime ? startOfDay(maximumDateTime) : null;

  const getDaysInMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

  const getFirstDayOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1).getDay();

  useEffect(() => {
    if (!visible) return;
    const parsed = value.trim() ? parseDatetimeLocalValue(value) : null;
    if (parsed) {
      const d0 = startOfDay(parsed.date);
      setSelectedDate(d0);
      setCurrentMonth(new Date(d0.getFullYear(), d0.getMonth(), 1));
      setHour12(parsed.hour12);
      setMinute(parsed.minute);
      setPeriod(parsed.period);
    } else {
      const now = new Date();
      setSelectedDate(null);
      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
      const h = now.getHours();
      const p: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
      let h12 = h % 12;
      if (h12 === 0) h12 = 12;
      setHour12(h12);
      setMinute(now.getMinutes());
      setPeriod(p);
    }
  }, [visible, value]);

  const calendarDays = useMemo(() => {
    const days: (number | null)[] = [];
    const firstDay = getFirstDayOfMonth(currentMonth);
    const daysInMonth = getDaysInMonth(currentMonth);
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);
    return days;
  }, [currentMonth]);

  const isToday = (day: number) => {
    const d = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  };

  const isSelected = (day: number) => {
    if (!selectedDate) return false;
    return (
      day === selectedDate.getDate() &&
      currentMonth.getMonth() === selectedDate.getMonth() &&
      currentMonth.getFullYear() === selectedDate.getFullYear()
    );
  };

  const isDisabled = (day: number) => {
    const d = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    d.setHours(0, 0, 0, 0);
    if (minDay) {
      const min = new Date(minDay);
      min.setHours(0, 0, 0, 0);
      if (d < min) return true;
    }
    if (maxDay) {
      const max = new Date(maxDay);
      max.setHours(0, 0, 0, 0);
      if (d > max) return true;
    }
    return false;
  };

  const canNavigateToPreviousMonth = () => {
    if (!minDay) return true;
    const prevMonth = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth() - 1,
      1
    );
    const minMonth = new Date(minDay.getFullYear(), minDay.getMonth(), 1);
    return prevMonth >= minMonth;
  };

  const handlePreviousMonth = () => {
    if (!canNavigateToPreviousMonth()) return;
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const handleDaySelect = (day: number) => {
    const d = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    d.setHours(0, 0, 0, 0);
    setSelectedDate(d);
  };

  const handleClear = () => {
    onChange('');
    onClose();
  };

  const handleToday = () => {
    const d = startOfDay(new Date());
    if (minDay && d < minDay) return;
    if (maxDay && d > maxDay) return;
    setSelectedDate(d);
    setCurrentMonth(new Date(d.getFullYear(), d.getMonth(), 1));
    const now = new Date();
    const h = now.getHours();
    const p: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    setHour12(h12);
    setMinute(now.getMinutes());
    setPeriod(p);
  };

  const handleDone = () => {
    if (!selectedDate) return;
    let t = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
      to24h(hour12, period),
      minute,
      0,
      0
    );
    if (minimumDateTime && t < minimumDateTime) {
      t = new Date(minimumDateTime.getTime());
    }
    if (maximumDateTime && t > maximumDateTime) {
      t = new Date(maximumDateTime.getTime());
    }
    const y = t.getFullYear();
    const mo = t.getMonth() + 1;
    const da = t.getDate();
    const hh = pad2(t.getHours());
    const mins = pad2(t.getMinutes());
    onChange(`${y}-${pad2(mo)}-${pad2(da)}T${hh}:${mins}`);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          activeOpacity={1}
        />

        <View style={styles.sheet} onStartShouldSetResponder={() => true}>
          <View style={styles.bodyRow}>
            <View style={styles.calendarPane}>
              <View style={styles.monthNavigation}>
                <TouchableOpacity
                  onPress={handlePreviousMonth}
                  disabled={!canNavigateToPreviousMonth()}
                  style={[
                    styles.navButton,
                    !canNavigateToPreviousMonth() && styles.navDisabled,
                  ]}
                >
                  <ChevronLeftIcon width={18} height={18} color="#6B7280" />
                </TouchableOpacity>

                <Text style={styles.monthText}>
                  {months[currentMonth.getMonth()]}{' '}
                  {currentMonth.getFullYear()}
                </Text>

                <TouchableOpacity
                  onPress={handleNextMonth}
                  style={styles.navButton}
                >
                  <ChevronRightIcon width={18} height={18} color="#6B7280" />
                </TouchableOpacity>
              </View>

              <View style={styles.weekRow}>
                {weekDays.map((d) => (
                  <Text key={d} style={styles.weekText}>
                    {d}
                  </Text>
                ))}
              </View>

              <View style={styles.grid}>
                {calendarDays.map((day, i) =>
                  day ? (
                    <View key={i} style={styles.day}>
                      <TouchableOpacity
                        disabled={isDisabled(day)}
                        onPress={() => handleDaySelect(day)}
                        style={[
                          styles.dayButton,
                          isToday(day) && styles.today,
                          isSelected(day) && styles.selected,
                          isDisabled(day) && styles.disabled,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isSelected(day) && styles.selectedText,
                          ]}
                        >
                          {day}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View key={i} style={styles.day} />
                  )
                )}
              </View>

              <View style={styles.clearTodayRow}>
                <TouchableOpacity onPress={handleClear} hitSlop={8}>
                  <Text style={styles.linkBlue}>Clear</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleToday} hitSlop={8}>
                  <Text style={styles.linkBlue}>Today</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.timePane}>
              <View style={styles.timeColumns}>
                <View style={[styles.column, styles.columnDivider]}>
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
                        >
                          <Text
                            style={[
                              styles.cellTxt,
                              sel && styles.cellTxtSelected,
                            ]}
                          >
                            {pad2(h)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                <View style={[styles.column, styles.columnDivider]}>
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
                        >
                          <Text
                            style={[
                              styles.cellTxt,
                              sel && styles.cellTxtSelected,
                            ]}
                          >
                            {pad2(m)}
                          </Text>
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
                    {PERIODS.map((p) => {
                      const sel = period === p;
                      return (
                        <TouchableOpacity
                          key={p}
                          style={[styles.cell, sel && styles.cellSelected]}
                          onPress={() => setPeriod(p)}
                        >
                          <Text
                            style={[
                              styles.cellTxt,
                              sel && styles.cellTxtSelected,
                            ]}
                          >
                            {p}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.doneBtn, !selectedDate && styles.doneDisabled]}
            disabled={!selectedDate}
            onPress={handleDone}
            // activeOpacity={0.9}
          >
            <Text style={styles.doneTxt}>Confirm</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  calendarPane: {
    flex: 6,
    paddingRight: 8,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: '#f3f4f6',
  },
  monthNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  navButton: {
    padding: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
  navDisabled: { opacity: 0.4 },
  monthText: { fontSize: 16, fontWeight: '600' },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#f3f4f6',
  },
  weekText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
  },
  day: {
    width: '14.28%',
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayButton: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 14,
  },
  dayText: { fontSize: 13, color: '#374151', fontWeight: '500' },
  today: { backgroundColor: '#FEF3C7' },
  selected: {
    backgroundColor: '#004080',
  },
  selectedText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.3 },
  clearTodayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#f3f4f6',
    paddingHorizontal: 4,
  },
  linkBlue: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
  timePane: {
    flex: 1,
    paddingLeft: 6,
    minWidth: 80,
  },
  timeColumns: {
    flexDirection: 'row',
    flex: 1,
  },
  column: { flex: 1 },
  columnDivider: {
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: '#e5e7eb',
  },
  cell: {
    height: ROW_H,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 2,
    marginVertical: 1,
  },
  cellSelected: {
    backgroundColor: '#e5e7eb',
  },
  cellTxt: {
    fontSize: 16,
    color: '#111827',
    fontVariant: ['tabular-nums'],
  },
  cellTxtSelected: { fontWeight: '600' },
  doneBtn: {
    marginTop: 10,
    // marginHorizontal: 10,
    // paddingVertical: 10,
    // alignItems: 'center',
  },
  doneDisabled: { opacity: 0.4 },
  doneTxt: {
    lineHeight: 40,
    textAlign: 'center',
    textAlignVertical: 'center',
    alignItems: 'center',
    fontSize: 18,
    color: '#ffffff',
    fontWeight: '600',
    backgroundColor: '#004080',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 5,
  },

});
