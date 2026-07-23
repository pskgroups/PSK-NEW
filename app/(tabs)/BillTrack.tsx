import { AlertTriangleIcon, BarChart3Icon, FileTextIcon, ListTodoIcon, ProcessIcon } from '@/components/svg';
import { useRolePermissions } from '@/hooks/useRolePermissions';
import { useSyncListener } from '@/hooks/useSyncListener';
import React, { useMemo } from 'react';
import { Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

type NavItem = 'bills' | 'preamble' | 'tasks' | 'reports' | 'hindrance';

interface BottomNavProps {
  activeTab: NavItem | null;
  onTabChange: (tab: NavItem) => void;
}

export default function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const syncCounter = useSyncListener();
  const { width: SCREEN_WIDTH } = Dimensions.get('window');
  const IS_SMALL_SCREEN = SCREEN_WIDTH < 360;
  const { isNavItemVisible } = useRolePermissions();

  // Filter nav items based on user permissions
  const allNavItems = [
    { id: 'bills' as NavItem, icon: FileTextIcon, label: 'Bills' },
    { id: 'preamble' as NavItem, icon: ProcessIcon, label: 'Preamble' },
    { id: 'tasks' as NavItem, icon: ListTodoIcon, label: 'Tasks' },
    { id: 'hindrance' as NavItem, icon: AlertTriangleIcon, label: 'Hindrance' },
    { id: 'reports' as NavItem, icon: BarChart3Icon, label: 'Reports' },
  ];

  // Filter nav items based on user permissions
  const navItems = useMemo(() => {
    return allNavItems.filter(item => isNavItemVisible(item.id));
  }, [isNavItemVisible]);

  const iconSize = useMemo(() => IS_SMALL_SCREEN ? 20 : 24, [IS_SMALL_SCREEN]);
  const fontSize = useMemo(() => IS_SMALL_SCREEN ? 9 : 11, [IS_SMALL_SCREEN]);

  const dynamicStyles = useMemo(() => ({
    navRow: {
      ...styles.navRow,
      paddingHorizontal: IS_SMALL_SCREEN ? 4 : 8,
    },
    navItem: {
      ...styles.navItem,
      paddingVertical: IS_SMALL_SCREEN ? 6 : 8,
      paddingHorizontal: IS_SMALL_SCREEN ? 2 : 4,
    },
    navLabel: {
      ...styles.navLabel,
      marginTop: IS_SMALL_SCREEN ? 2 : 4,
    },
    activeIndicator: {
      ...styles.activeIndicator,
      width: IS_SMALL_SCREEN ? 32 : 48,
    },
  }), [IS_SMALL_SCREEN]);

  return (
    <View style={styles.container}>
      <View style={dynamicStyles.navRow}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab !== null && activeTab === item.id;

          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => onTabChange(item.id)}
              style={dynamicStyles.navItem}
              activeOpacity={0.7}
            >
              <Icon
                width={iconSize}
                height={iconSize}
                color={isActive ? '#003366' : '#6B7280'}
              />
              <Text style={[dynamicStyles.navLabel, isActive && styles.navLabelActive, { fontSize }]}>
                {item.label}
              </Text>
              {isActive && <View style={dynamicStyles.activeIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingBottom: 4,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    minWidth: 0,
  },
  navLabel: {
    color: '#6B7280',
    textAlign: 'center',
    includeFontPadding: false,
  },
  navLabelActive: {
    color: '#003366',
    fontWeight: '500',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    height: 3,
    backgroundColor: '#003366',
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    alignSelf: 'center',
  },
});