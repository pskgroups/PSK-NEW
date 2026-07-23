import NetInfo from "@react-native-community/netinfo";
import CloudOffIcon from "../../../components/svg/CloudOffIcon";
import RefreshCwIcon from "../../../components/svg/RefreshCwIcon";
import WifiIcon from "../../../components/svg/WifiIcon";
import WifiOffIcon from "../../../components/svg/WifiOffIcon";
import React, { useEffect, useState } from "react";
import { Animated, Platform, StyleSheet, Text, View } from "react-native";
import { Button } from "../../../components/ui/button";
import { OfflineService } from "../../../services/OfflineService";

export default function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState<{ pending: number; lastSync: number | null }>({
    pending: 0,
    lastSync: null,
  });
  const [syncing, setSyncing] = useState(false);
  const spinValue = new Animated.Value(0);

  useEffect(() => {
    // Subscribe to network state
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected ?? true;
      setIsOnline(online);
      if (online) {
        handleSync();
      }
    });

    // Load initial sync status
    loadSyncStatus();

    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (syncing) {
      Animated.loop(
        Animated.timing(spinValue, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      spinValue.setValue(0);
    }
  }, [syncing]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const loadSyncStatus = async () => {
    const status = await OfflineService.getSyncStatus();
    setSyncStatus(status);
  };

  const handleSync = async () => {
    if (syncing || !isOnline) return;

    setSyncing(true);
    try {
      await OfflineService.syncPendingActions();
      await OfflineService.updateLastSync();
      await loadSyncStatus();
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      setSyncing(false);
    }
  };

  const formatLastSync = (timestamp: number | null) => {
    if (!timestamp) return 'Never';

    const now = Date.now();
    const diff = now - timestamp;

    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  // Don't show if online and no pending actions
  if (isOnline && syncStatus.pending === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {!isOnline ? (
        <View style={styles.offlineBar}>
          <View style={styles.offlineContent}>
            <WifiOffIcon width={16} height={16} color="#ffffff" />
            <View style={styles.textContainer}>
              <Text style={styles.offlineTitle}>You're offline</Text>
              <Text style={styles.offlineSubtitle}>Changes will sync when connection restored</Text>
            </View>
          </View>
          <CloudOffIcon width={20} height={20} color="#ffffff" />
        </View>
      ) : (
        syncStatus.pending > 0 && (
          <View style={styles.syncBar}>
            <View style={styles.offlineContent}>
              <WifiIcon width={16} height={16} color="#111827" />
              <View style={styles.textContainer}>
                <Text style={styles.syncTitle}>{syncStatus.pending} pending changes</Text>
                <Text style={styles.syncSubtitle}>
                  Last sync: {formatLastSync(syncStatus.lastSync)}
                </Text>
              </View>
            </View>
            <Button
              size="sm"
              variant="secondary"
              onPress={handleSync}
              disabled={syncing}
              style={styles.syncButton}
            >
              <View style={styles.syncButtonContent}>
                <Animated.View style={{ transform: [{ rotate: spin }] }}>
                  <RefreshCwIcon width={12} height={12} color="#111827" />
                </Animated.View>
                <Text style={styles.syncButtonText}>Sync</Text>
              </View>
            </Button>
          </View>
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 40,
  },
  offlineBar: {
    backgroundColor: "#dc2626",
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 5,
    ...Platform.select({
      web: { boxShadow: "0 2px 4px rgba(0, 0, 0, 0.25)" },
      default: {},
    }),
  },
  offlineContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  textContainer: {
    marginLeft: 8,
  },
  offlineTitle: {
    fontSize: 14,
    color: "#ffffff",
    fontWeight: "500",
  },
  offlineSubtitle: {
    fontSize: 12,
    color: "rgba(255, 255, 255, 0.9)",
  },
  syncBar: {
    backgroundColor: "#ffa000",
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    elevation: 5,
    ...Platform.select({
      web: { boxShadow: "0 2px 4px rgba(0, 0, 0, 0.25)" },
      default: {},
    }),
  },
  syncTitle: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "500",
  },
  syncSubtitle: {
    fontSize: 12,
    color: "rgba(17, 24, 39, 0.9)",
  },
  syncButton: {
    height: 32,
    paddingHorizontal: 12,
  },
  syncButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  syncButtonText: {
    fontSize: 12,
    color: "#111827",
    fontWeight: "500",
  },
});
