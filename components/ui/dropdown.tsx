import React, { useRef, useState } from 'react';
import {
  Animated,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import ChevronDownIcon from '@/components/svg/ChevronDownIcon';

interface DropdownItem {
  label: string;
  value: string | number;
}

interface DropdownProps {
  data: DropdownItem[];
  value?: string | number;
  placeholder?: string;
  onSelect: (item: DropdownItem) => void;
  disabled?: boolean;
  containerStyle?: ViewStyle;
  headerStyle?: ViewStyle;
  /** Style for the trigger text (e.g. { color: '#fff' } for light backgrounds) */
  headerTextStyle?: TextStyle;
  /** When true, options open in a centered modal popup instead of inline */
  useModal?: boolean;
  /** Optional icon to show at the left of the trigger (e.g. Filter icon) */
  leftIcon?: React.ReactNode;
  /** Enables search field inside dropdown options */
  searchable?: boolean;
  /** Placeholder text for search field */
  searchPlaceholder?: string;
}

const AnimatedChevron = Animated.createAnimatedComponent(View);

const Dropdown: React.FC<DropdownProps> = ({
  data,
  value,
  placeholder = 'Select option',
  onSelect,
  disabled = false,
  containerStyle,
  headerStyle,
  headerTextStyle,
  useModal = false,
  leftIcon,
  searchable = false,
  searchPlaceholder = 'Search...',
}) => {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggleDropdown = () => {
    if (disabled) return;
    Animated.timing(rotateAnim, {
      toValue: open ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setOpen(!open);
  };

  const closeDropdown = () => {
    Animated.timing(rotateAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
    setSearchQuery('');
    setOpen(false);
  };

  const handleSelect = (item: DropdownItem) => {
    onSelect(item);
    closeDropdown();
  };

  const arrowRotation = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const selectedLabel =
    data.find(item => item.value === value)?.label;
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const filteredData = searchable && normalizedSearch.length > 0
    ? data.filter((item) => item.label.toLowerCase().includes(normalizedSearch))
    : data;

  const optionsList = (
    <View style={styles.dropdown}>
      {searchable && (
        <View style={styles.searchContainer}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={searchPlaceholder}
            placeholderTextColor="#9ca3af"
            style={styles.searchInput}
          />
        </View>
      )}
      <ScrollView
        nestedScrollEnabled
        showsVerticalScrollIndicator={true}
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 8 }}
        keyboardShouldPersistTaps="handled"
      >
        {filteredData.map((item) => (
          <TouchableOpacity
            key={String(item.value)}
            style={styles.item}
            onPress={() => handleSelect(item)}
          >
            <Text style={styles.itemText}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
        {filteredData.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No options found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  return (
    <View style={[styles.container, containerStyle]}>
      <TouchableOpacity
        style={[
          styles.header,
          disabled && styles.disabled,
          headerStyle,
        ]}
        onPress={toggleDropdown}
        activeOpacity={0.7}
      >
        {leftIcon != null && <View style={styles.headerLeftIcon}>{leftIcon}</View>}
        <Text style={[styles.text, headerTextStyle]} numberOfLines={1}>
          {selectedLabel || placeholder}
        </Text>
        <AnimatedChevron style={[styles.headerChevron, { transform: [{ rotate: arrowRotation }] }]}>
          <ChevronDownIcon
            width={16}
            height={16}
            color={typeof headerTextStyle?.color === 'string' ? headerTextStyle.color : '#6b7280'}
          />
        </AnimatedChevron>
      </TouchableOpacity>

      {useModal ? (
        <Modal
          visible={open}
          transparent
          animationType="fade"
          onRequestClose={closeDropdown}
        >
          <TouchableWithoutFeedback onPress={closeDropdown}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback onPress={() => {}}>
                <View style={styles.modalContent}>
                  {optionsList}
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      ) : (
        open && optionsList
      )}
    </View>
  );
};

export default Dropdown;


const styles = StyleSheet.create({
  container: {
    marginVertical: 0,
  },
  header: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    minHeight: 36,
  },
  headerLeftIcon: {
    marginRight: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    minWidth: 0,
  },
  headerChevron: {
    marginLeft: 8,
  },
  dropdown: {
    marginTop: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    maxHeight: 320,
  },
  searchContainer: {
    paddingHorizontal: 10,
    paddingTop: 10,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: '#111827',
    backgroundColor: '#fff',
  },
  scrollView: {
    maxHeight: 320,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 320,
    maxHeight: 340,
  },
  item: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  itemText: {
    fontSize: 15,
  },
  emptyState: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
  },
  disabled: {
    backgroundColor: '#f1f1f1',
  },
});
