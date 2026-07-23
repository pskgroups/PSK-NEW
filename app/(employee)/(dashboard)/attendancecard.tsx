import BellIcon from '@/components/svg/BellIcon';
import HomeIcon from '@/components/svg/HomeIcon';
import { useUserContext } from '@/context/UserContext';
import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

const formatCurrentDateTime = (date: Date): string => {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours24 = date.getHours();
  const minutes = pad(date.getMinutes());
  const hours12 = hours24 % 12 || 12;
  const period = hours24 >= 12 ? 'pm' : 'am';
  return `${day}/${month}/${year} ${hours12}.${minutes} ${period}`;
};

export default function EmployeeDashboard() {
  const { user } = useUserContext();
  const router = useRouter();
  const notificationsNavLockedRef = React.useRef(false);
  const modulesNavLockedRef = React.useRef(false);
  const [currentDateTime, setCurrentDateTime] = React.useState(() => formatCurrentDateTime(new Date()));

  React.useEffect(() => {
    const updateDateTime = () => setCurrentDateTime(formatCurrentDateTime(new Date()));
    updateDateTime();
    const timer = setInterval(updateDateTime, 60_000);
    return () => clearInterval(timer);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      notificationsNavLockedRef.current = false;
      modulesNavLockedRef.current = false;
      setCurrentDateTime(formatCurrentDateTime(new Date()));

      const backAction = () => {
        router.replace({
          pathname: '/(employee)/(dashboard)/employee',
        });
        return true;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );

      return () => backHandler.remove();
    }, [router])
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            {/* <Text style={styles.headerTitle}>Employee Dashboard</Text> */}
            <Text style={styles.headerSubtitle}>
              Welcome back, {user?.firstname}
            </Text>
            <Text style={styles.headerSubtitle}>
              Today's Date: {currentDateTime}
            </Text>
          </View>

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.modulesButton}
              onPress={() => {
                if (modulesNavLockedRef.current) return;
                modulesNavLockedRef.current = true;
                router.replace({
                  pathname: '/(employee)/(dashboard)/employee',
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
          >
            <Text style={styles.statValue}>12</Text>
            <Text style={styles.statLabel}>Present Days</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statCard}
          >
            <Text style={styles.statValue}>1</Text>
            <Text style={styles.statLabel}>Absent Days</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push({
              pathname: '/(employee)/(attendance)/attendancephoto',
            })}
            activeOpacity={0.7}
          >
            <Text style={styles.statLabel}>Regular Attendance</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.statCard}
            onPress={() => router.push({
              pathname: '/(employee)/(attendance)/officalattendance',
            })}
            activeOpacity={0.7}
          >
            <Text style={styles.statLabel}>Offical Attendance</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          <TouchableOpacity
            style={styles.statCard}
          >
            <Text style={styles.statLabel}>My Month Report</Text>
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
    gap: 8,
    marginTop: 4,
    marginBottom: 8,
  },

  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
  },

  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
  },

  statValue: {
    // marginTop: 20,
    fontSize: 25,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
  },

  content: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});
