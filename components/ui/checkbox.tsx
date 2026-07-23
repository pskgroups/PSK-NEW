import {
    View,
    Text,
    Pressable,
    StyleSheet,
  } from 'react-native';


export function Checkbox({
    checked,
    onToggle,
    label,
  }: {
    checked: boolean;
    onToggle: (v: boolean) => void;
    label: string;
  }) {
    return (
      <Pressable style={styles.checkRow} onPress={() => onToggle(!checked)}>
        <View style={[styles.checkBox, checked && styles.checkBoxOn]}>
          {checked ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
        <Text style={styles.checkLabel}>{label}</Text>
      </Pressable>
    );
  }

  const styles = StyleSheet.create({
    checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
    checkBox: {
        width: 22,
        height: 22,
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#003366',
        alignItems: 'center',
        justifyContent: 'center',
      },
      checkBoxOn: { backgroundColor: '#003366' },
      checkMark: { color: '#fff', fontSize: 12, fontWeight: '800' },
      checkLabel: { fontSize: 14, color: '#374151', flex: 1 },
  });