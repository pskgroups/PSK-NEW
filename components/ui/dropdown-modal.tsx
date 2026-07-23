import React, { useEffect, useState } from 'react';
import { DimensionValue, FlatList, KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import XIcon from '../svg/XIcon';

export interface DropdownItem {
  id: string;
  label: string;
  value?: string;
  [key: string]: any;
}

export interface DropdownModalProps {
  visible: boolean;
  onClose: () => void;
  items: DropdownItem[] | string[];
  onSelect: (item: DropdownItem | string | null) => void;
  selectedValue?: string;
  title?: string;
  maxHeight?: DimensionValue;
  width?: DimensionValue;
  renderItem?: (item: DropdownItem | string, isSelected: boolean) => React.ReactNode;
  allowUnselect?: boolean;
  unselectLabel?: string;
  showSearch?: boolean;
}

export function DropdownModal({
  visible,
  onClose,
  items,
  onSelect,
  selectedValue,
  title,
  maxHeight = '80%',
  width = '90%',
  renderItem,
  allowUnselect = true,
  unselectLabel = 'Clear Selection',
  showSearch = true,
}: DropdownModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [displayCount, setDisplayCount] = useState(20);

  // Reset search and pagination when modal closes
  useEffect(() => {
    if (!visible) {
      setSearchQuery('');
      setDisplayCount(20);
    }
  }, [visible]);

  // Reset display count when search changes
  useEffect(() => {
    setDisplayCount(20);
  }, [searchQuery]);

  const isItemSelected = (item: DropdownItem | string): boolean => {
    if (typeof item === 'string') {
      return selectedValue === item;
    }
    return selectedValue === item.id || selectedValue === item.value;
  };

  const handleSelect = (item: DropdownItem | string) => {
    const isSelected = isItemSelected(item);
    // If item is already selected, unselect it by passing null
    if (isSelected && allowUnselect) {
      onSelect(null);
    } else {
      onSelect(item);
    }
    onClose();
  };

  const getItemLabel = (item: DropdownItem | string): string => {
    if (typeof item === 'string') {
      return item;
    }
    return item.label;
  };

  const getItemId = (item: DropdownItem | string): string => {
    if (typeof item === 'string') {
      return item;
    }
    return item.id;
  };

  // Filter items based on search query
  const filteredItems = searchQuery
    ? items.filter((item) => {
      const label = getItemLabel(item).toLowerCase();
      return label.includes(searchQuery.toLowerCase());
    })
    : items;

  // Get paginated items
  const paginatedItems = filteredItems.slice(0, displayCount);
  const hasMore = filteredItems.length > displayCount;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >

        <TouchableOpacity
          style={styles.overlay}
          activeOpacity={1}
          onPress={onClose}
        >
          <View style={[styles.content, { maxHeight, width }]}>
            {title && (
              <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <XIcon width={24} height={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
            )}
            {showSearch && (
              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search..."
                  placeholderTextColor="#9CA3AF"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            )}
            {filteredItems.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No results found</Text>
              </View>
            ) : (
              <FlatList
                data={paginatedItems}
                keyExtractor={(item, index) => {
                  const id = getItemId(item);
                  return id ? id.toString() : index.toString();
                }}
                renderItem={({ item }) => {
                  const isSelected = isItemSelected(item);
                  const itemId = getItemId(item);

                  if (renderItem) {
                    return (
                      <TouchableOpacity
                        onPress={() => handleSelect(item)}
                        style={styles.itemContainer}
                      >
                        {renderItem(item, isSelected)}
                      </TouchableOpacity>
                    );
                  }

                  return (
                    <TouchableOpacity
                      style={[
                        styles.item,
                        isSelected && styles.itemSelected,
                      ]}
                      onPress={() => handleSelect(item)}
                    >
                      <Text
                        style={[
                          styles.itemText,
                          isSelected && styles.itemTextSelected,
                        ]}
                      >
                        {getItemLabel(item)}
                      </Text>

                    </TouchableOpacity>
                  );
                }}
                style={styles.listView}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={true}
                nestedScrollEnabled={true}
                onEndReached={() => {
                  if (hasMore) {
                    setDisplayCount(prev =>
                      Math.min(prev + 20, filteredItems.length)
                    );
                  }
                }}
                onEndReachedThreshold={0.6}
                ListFooterComponent={
                  hasMore ? (
                    <View style={styles.loadingMoreContainer}>
                      <Text style={styles.loadingMoreText}>
                        Loading more... ({paginatedItems.length} of {filteredItems.length})
                      </Text>
                    </View>
                  ) : null
                }
              />
            )}
          </View>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    width: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    marginBottom: 8,
  },
  searchInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#374151',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  listView: {
    maxHeight: '100%',
  },
  listContent: {
    flexGrow: 1,
  },
  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
  },
  loadingMoreContainer: {
    padding: 16,
    alignItems: 'center',
  },
  loadingMoreText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  itemContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  itemSelected: {
    backgroundColor: '#EFF6FF',
  },
  itemText: {
    fontSize: 14,
    color: '#374151',
  },
  itemTextSelected: {
    color: '#1D4ED8',
    fontWeight: '500',
  },
});
