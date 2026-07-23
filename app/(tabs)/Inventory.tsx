import { useSyncListener } from '@/hooks/useSyncListener';
import React from "react";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import BarChart3Icon from "../../components/svg/BarChart3Icon";
import ClipboardCheckIcon from "../../components/svg/ClipboardCheckIcon";
import FileTextIcon from "../../components/svg/FileTextIcon";
import HomeIcon from "../../components/svg/HomeIcon";
import PackageIcon from "../../components/svg/PackageIcon";

interface BottomNavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function BottomNavigation({ activeTab, onTabChange }: BottomNavigationProps) {
  const syncCounter = useSyncListener();
  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: HomeIcon },
    { id: "grn", label: "GRN", icon: FileTextIcon },
    { id: "inspection", label: "Inspection", icon: ClipboardCheckIcon },
    { id: "store", label: "Store", icon: PackageIcon },
    { id: "reports", label: "Reports", icon: BarChart3Icon },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.navContent}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              onPress={() => onTabChange(tab.id)}
              style={styles.tab}
              activeOpacity={0.7}
            >
              <Icon
                width={20}
                height={20}
                color={isActive ? "#003366" : "#6b7280"}
              />
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    elevation: 8,
    ...Platform.select({
      web: {
        boxShadow: "0 -2px 4px rgba(0, 0, 0, 0.1)",
      },
      default: {},
    }),
  },
  navContent: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  tab: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  tabLabel: {
    fontSize: 12,
    color: "#6b7280",
    marginTop: 4,
  },
  tabLabelActive: {
    color: "#003366",
    fontWeight: "500",
  },
});
