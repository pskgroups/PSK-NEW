import React, { useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ChevronDownIcon from '../svg/ChevronDownIcon';

interface AccordionItemProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  onToggle?: (isOpen: boolean) => void;
  headerActions?: React.ReactNode;
}

export function AccordionItem({ title, children, defaultOpen = false, onToggle, headerActions }: AccordionItemProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    const newState = !isOpen;
    setIsOpen(newState);
    onToggle?.(newState);
  };

  return (
    <View style={styles.accordionItem}>
      <View style={styles.accordionHeaderContainer}>
        <TouchableOpacity
          style={styles.accordionHeader}
          onPress={toggle}
          activeOpacity={0.7}
        >
          <Text style={styles.accordionTitle} numberOfLines={1} ellipsizeMode="tail">
            {title}
          </Text>
        </TouchableOpacity>
        {headerActions && (
          <View style={styles.accordionHeaderActions} onStartShouldSetResponder={() => true}>
            {headerActions}
          </View>
        )}
        <TouchableOpacity
          onPress={toggle}
          activeOpacity={0.7}
          style={styles.chevronButton}
        >
          <View style={[styles.chevron, isOpen && styles.chevronOpen]}>
            <ChevronDownIcon width={20} height={20} color="#6B7280" />
          </View>
        </TouchableOpacity>
      </View>
      {isOpen && (
        <View style={styles.accordionContent}>
          {children}
        </View>
      )}
    </View>
  );
}

interface AccordionProps {
  children: React.ReactNode;
}

export function Accordion({ children }: AccordionProps) {
  return <View style={styles.accordion}>{children}</View>;
}

const styles = StyleSheet.create({
  accordion: {
    gap: 8,
  },
  accordionItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  accordionHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  accordionHeader: {
    flex: 1,
    padding: 12,
    paddingRight: 8,
  },
  accordionHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  accordionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  chevronButton: {
    padding: 12,
    paddingLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chevron: {
    transform: [{ rotate: '0deg' }],
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  accordionContent: {
    padding: 12,
  },
});

