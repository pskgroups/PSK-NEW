import React from 'react';
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AmountConfig } from '../../utils/storage';
import CheckIcon from '../svg/CheckIcon';
import SettingsIcon from '../svg/SettingsIcon';

interface AmountConfigModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (config: AmountConfig) => void;
  selectedConfig: AmountConfig;
}

export function AmountConfigModal({
  visible,
  onClose,
  onSelect,
  selectedConfig,
}: AmountConfigModalProps) {
  const [scaleAnim] = React.useState(new Animated.Value(0));

  React.useEffect(() => {
    if (visible) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }).start();
    } else {
      scaleAnim.setValue(0);
    }
  }, [visible]);

  const handleSelect = (config: AmountConfig) => {
    onSelect(config);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <Animated.View
          style={[
            styles.modalContainer,
            {
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
            {/* Icon Container */}
            <View style={styles.iconContainer}>
              <SettingsIcon width={36} height={36} color="#004080" />
            </View>

            {/* Title */}
            <Text style={styles.modalTitle}>Amount Configuration</Text>

            {/* Message */}
            <Text style={styles.modalMessage}>
              Select how you want to display amounts
            </Text>

            {/* Options */}
            <View style={styles.optionsContainer}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  selectedConfig === 'lakhs' && styles.optionButtonSelected,
                ]}
                onPress={() => handleSelect('lakhs')}
                activeOpacity={0.7}
              >
                <View style={styles.optionContent}>
                  <Text
                    style={[
                      styles.optionText,
                      selectedConfig === 'lakhs' && styles.optionTextSelected,
                    ]}
                  >
                    Lakhs (L)
                  </Text>
                  <Text
                    style={[
                      styles.optionSubtext,
                      selectedConfig === 'lakhs' && styles.optionSubtextSelected,
                    ]}
                  >
                    1 L = ₹1,00,000
                  </Text>
                </View>
                {selectedConfig === 'lakhs' && (
                  <View style={styles.checkIconContainer}>
                    <CheckIcon width={20} height={20} color="#004080" />
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.optionButton,
                  selectedConfig === 'crore' && styles.optionButtonSelected,
                ]}
                onPress={() => handleSelect('crore')}
                activeOpacity={0.7}
              >
                <View style={styles.optionContent}>
                  <Text
                    style={[
                      styles.optionText,
                      selectedConfig === 'crore' && styles.optionTextSelected,
                    ]}
                  >
                    Crore (Cr)
                  </Text>
                  <Text
                    style={[
                      styles.optionSubtext,
                      selectedConfig === 'crore' && styles.optionSubtextSelected,
                    ]}
                  >
                    1 Cr = ₹1,00,00,000
                  </Text>
                </View>
                {selectedConfig === 'crore' && (
                  <View style={styles.checkIconContainer}>
                    <CheckIcon width={20} height={20} color="#004080" />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            {/* Cancel Button */}
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    shadowColor: '#004080',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E0E7FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#C7D2FE',
    alignSelf: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  modalMessage: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 22,
  },
  optionsContainer: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    minHeight: 70,
  },
  optionButtonSelected: {
    borderColor: '#004080',
    backgroundColor: '#E0E7FF',
  },
  optionContent: {
    flex: 1,
    marginRight: 12,
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  optionTextSelected: {
    color: '#004080',
  },
  optionSubtext: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  optionSubtextSelected: {
    color: '#004080',
  },
  checkIconContainer: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    letterSpacing: 0.2,
  },
});

