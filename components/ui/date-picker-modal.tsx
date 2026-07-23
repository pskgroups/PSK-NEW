import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import ChevronLeftIcon from '../svg/ChevronLeftIcon';
import ChevronRightIcon from '../svg/ChevronRightIcon';

export interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (date: string) => void;
  selectedDate?: string; // YYYY-MM-DD
  title?: string;
  minimumDate?: Date;
  maximumDate?: Date;
}

export function DatePickerModal({
  visible,
  onClose,
  onSelect,
  selectedDate,
  title = 'Select Date',
  minimumDate,
  maximumDate,
}: DatePickerModalProps) {
  /* ===============================
     CONSTANTS
  =============================== */
  const months = useMemo(
    () => [
      'January','February','March','April','May','June',
      'July','August','September','October','November','December',
    ],
    []
  );

  const weekDays = useMemo(
    () => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    []
  );

  const today = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  /* ===============================
     STATE
  =============================== */
  const [currentMonth, setCurrentMonth] = useState<Date>(
    selectedDate ? new Date(selectedDate) : new Date()
  );

  const [selectedDateState, setSelectedDateState] =
    useState<Date | null>(
      selectedDate ? new Date(selectedDate) : null
    );

  /* ===============================
     SYNC PROP → STATE
  =============================== */
  useEffect(() => {
    if (selectedDate) {
      const d = new Date(selectedDate);
      d.setHours(0, 0, 0, 0);
      setSelectedDateState(d);
      setCurrentMonth(
        new Date(d.getFullYear(), d.getMonth(), 1)
      );
    } else {
      // When parent clears selectedDate (e.g. after successful submit),
      // we must also clear the internal picker state; otherwise the
      // previous date remains selected visually.
      setSelectedDateState(null);
      setCurrentMonth(new Date());
    }
  }, [selectedDate]);

  /* ===============================
     DATE HELPERS
  =============================== */
  const getDaysInMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();

  const getFirstDayOfMonth = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), 1).getDay();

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
    if (!selectedDateState) return false;
    return (
      day === selectedDateState.getDate() &&
      currentMonth.getMonth() ===
        selectedDateState.getMonth() &&
      currentMonth.getFullYear() ===
        selectedDateState.getFullYear()
    );
  };

  const isDisabled = (day: number) => {
    const d = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    d.setHours(0, 0, 0, 0);

    if (minimumDate) {
      const min = new Date(minimumDate);
      min.setHours(0, 0, 0, 0);
      if (d < min) return true;
    }

    if (maximumDate) {
      const max = new Date(maximumDate);
      max.setHours(0, 0, 0, 0);
      if (d > max) return true;
    }

    return false;
  };

  /* ===============================
     MONTH NAVIGATION
  =============================== */
  const canNavigateToPreviousMonth = () => {
    // If minimumDate is provided, check against it
    if (minimumDate) {
      const prevMonth = new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() - 1,
        1
      );

      const minMonth = new Date(
        minimumDate.getFullYear(),
        minimumDate.getMonth(),
        1
      );

      return prevMonth >= minMonth;
    }

    return true;
  };

  const handlePreviousMonth = () => {
    if (!canNavigateToPreviousMonth()) return;
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() - 1,
        1
      )
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(
        currentMonth.getFullYear(),
        currentMonth.getMonth() + 1,
        1
      )
    );
  };

  /* ===============================
     ACTIONS
  =============================== */
  const handleDaySelect = (day: number) => {
    const d = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      day
    );
    d.setHours(0, 0, 0, 0);
    setSelectedDateState(d);
  };

  const handleConfirm = () => {
    if (!selectedDateState) return;

    // SAFE (no timezone bug)
    const formatted =
      `${selectedDateState.getFullYear()}-` +
      `${String(selectedDateState.getMonth() + 1).padStart(2, '0')}-` +
      `${String(selectedDateState.getDate()).padStart(2, '0')}`;

    onSelect(formatted);
    onClose();
  };

  /* ===============================
     CALENDAR GRID
  =============================== */
  const calendarDays = useMemo(() => {
    const days: (number | null)[] = [];
    const firstDay = getFirstDayOfMonth(currentMonth);
    const daysInMonth = getDaysInMonth(currentMonth);

    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);

    return days;
  }, [currentMonth]);

  /* ===============================
     RENDER
  =============================== */
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />

        <View style={styles.content}>
          {/* Header */}
          {/* <View style={styles.header}>
            <View style={styles.headerTitle}>
              <Calendar size={20} color="#004080" />
              <Text style={styles.title}>{title}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={22} color="#6B7280" />
            </TouchableOpacity>
          </View> */}

          {/* Month Navigation */}
          <View style={styles.monthNavigation}>
            <TouchableOpacity
              onPress={handlePreviousMonth}
              disabled={!canNavigateToPreviousMonth()}
              style={[
                styles.navButton,
                !canNavigateToPreviousMonth() &&
                  styles.navDisabled,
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

          {/* Week Header */}
          <View style={styles.weekRow}>
            {weekDays.map((d) => (
              <Text key={d} style={styles.weekText}>
                {d}
              </Text>
            ))}
          </View>

          {/* Calendar */}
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
                        isSelected(day) &&
                          styles.selectedText,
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

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancel}
              onPress={onClose}
            >
              <Text>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirm,
                !selectedDateState &&
                  styles.confirmDisabled,
              ]}
              disabled={!selectedDateState}
              onPress={handleConfirm}
            >
              <Text style={styles.confirmText}>
                Confirm
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ===============================
   STYLES
=============================== */
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '90%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '600' },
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
  },
  weekText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    color: '#6B7280',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 12,
  },
  day: {
    width: '14.28%',
    aspectRatio: 1,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dayButton: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
  },
  dayText: { fontSize: 14 },
  today: { backgroundColor: '#FEF3C7' },
  selected: {
    backgroundColor: '#004080',
  },
  selectedText: { color: '#fff', fontWeight: '600' },
  disabled: { opacity: 0.3 },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancel: {
    flex: 1,
    padding: 12,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    borderRadius: 8,
  },
  confirm: {
    flex: 1,
    padding: 12,
    backgroundColor: '#004080',
    alignItems: 'center',
    borderRadius: 8,
  },
  confirmDisabled: { backgroundColor: '#D1D5DB' },
  confirmText: { color: '#fff', fontWeight: '600' },
});
