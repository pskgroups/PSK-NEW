import BellIcon from '@/components/svg/BellIcon';
import HomeIcon from '@/components/svg/HomeIcon';
import { useUserContext } from '@/context/UserContext';
import React, { useEffect } from 'react';
import { BackHandler, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

export default function EmployeeDashboard() {
  const { user } = useUserContext();
  const router = useRouter();
  const notificationsNavLockedRef = React.useRef(false);
  const modulesNavLockedRef = React.useRef(false);

  useFocusEffect(
    React.useCallback(() => {
      notificationsNavLockedRef.current = false;
      modulesNavLockedRef.current = false;
    }, [])
  );

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.push({
          pathname: '/(modules)/modules',
        });
        return true;
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Employee Dashboard</Text>
            <Text style={styles.headerSubtitle}>
              Welcome back, {user?.firstname}
            </Text>
          </View>

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => {
                if (notificationsNavLockedRef.current) return;
                notificationsNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(notifications)/NotificationsList',
                });
              }}
              activeOpacity={0.7}
            >
              <BellIcon width={20} height={20} color="#ffffff" />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>8</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modulesButton}
              onPress={() => {
                if (modulesNavLockedRef.current) return;
                modulesNavLockedRef.current = true;
                router.push({
                  pathname: '/(modules)/modules',
                });
              }}
              activeOpacity={0.7}
            >
              <HomeIcon width={20} height={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push({
              pathname: '/(employee)/(dashboard)/attendancecard',
            })}
            activeOpacity={0.7}
          >
            <Text style={styles.statLabel}>Attendance Verify (Under Development)</Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.content} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  header: {
    padding: 12,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },

  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#ffffff',
  },

  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },

  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  modulesButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },

  notificationBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },

  statCard: {
    width: (Dimensions.get('window').width - 48) / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },

  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },

  content: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});
