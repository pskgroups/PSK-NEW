import { useSyncListener } from '@/hooks/useSyncListener';
import { runForceSync } from '@/services/forceSyncFunc';
import { syncScheduler } from '@/services/sqlitedb/SyncScheduler';
import { syncService } from '@/services/sqlitedb/SyncService';
import NetInfo from '@react-native-community/netinfo';
import * as Application from 'expo-application';
import * as Location from 'expo-location';
import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Platform, StyleSheet, View } from 'react-native';
import LoadingIndicator from '../components/ui/LoadingIndicator';
import { initDB } from '../services/sqlitedb/db';
import { doAppLogout } from '../utils/logout';
import { sessionManager } from '../utils/sessionManager';
import { isSessionValid } from '../utils/storage';
import LoginScreen from './(auth)/LoginScreen';
import Modules, { type ModulesHandle } from './(modules)/modules';
import Profile from './(profile)/Profile';

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [deviceId, setDeviceId] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [isCheckingPermissions, setIsCheckingPermissions] = useState(true);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const interval = 1;
  const loginInProgressRef = useRef(false);
  const modulesRef = useRef<ModulesHandle>(null);
  const params = useLocalSearchParams<{ logout?: string }>();
  const syncCounter = useSyncListener();

  const handleLogout = useCallback(async () => {
    setIsCheckingPermissions(false);
    setPermissionsGranted(true);
    await doAppLogout();
    setIsLoggedIn(false);
    setShowProfile(false);
    loginInProgressRef.current = false;    
  }, []);

  useEffect(() => {
    if (params.logout === '1') {
      handleLogout();
    }
  }, [params.logout, handleLogout]);

  useEffect(() => {
    getDeviceId().then(id => {
      console.log('Device ID:', id);
      setDeviceId(id);
      // ScreenCapture.preventScreenCaptureAsync();
      // return () => {
      //   ScreenCapture.allowScreenCaptureAsync();
      // };
    });
  }, []);

  const getDeviceId = async (): Promise<string> => {
    if (Platform.OS === 'android') {
      return Application.getAndroidId();
    } else {
      const iosId = await Application.getIosIdForVendorAsync();
      const iosIdObj = iosId as any;
      if (iosIdObj && typeof iosIdObj === 'object') {
        return iosIdObj.id || iosIdObj.identifier || iosIdObj.uuid ||
          iosIdObj.vendorId || JSON.stringify(iosIdObj);
      } else if (typeof iosId === 'string') {
        return iosId;
      } else {
        return `ios-${Date.now()}`;
      }
    }
  };

  /* ===============================
     PERMISSION HANDLING
  =============================== */
  // Location permission is not requested on app launch — uncomment below to re-enable.
  // useEffect(() => {
  //   const requestPermissions = async () => {
  //     try {
  //       const locationSettings = await Location.getForegroundPermissionsAsync();
  //       let locationStatus = locationSettings.status;

  //       if (locationStatus !== 'granted') {
  //         const { status } = await Location.requestForegroundPermissionsAsync();
  //         locationStatus = status;
  //       }

  //       if (locationStatus === 'granted') {
  //         setPermissionsGranted(true);
  //         setIsCheckingPermissions(false);
  //       } else {
  //         setIsCheckingPermissions(false);
  //         Alert.alert(
  //           'Permissions Required',
  //           'This app requires location permissions to function properly. Please grant these permissions and restart the app.',
  //           [
  //             {
  //               text: 'OK',
  //               onPress: () => {
  //                 BackHandler.exitApp();
  //               },
  //             },
  //           ],
  //           { cancelable: false }
  //         );
  //       }
  //     } catch (error) {
  //       console.error('Error requesting permissions:', error);
  //       setIsCheckingPermissions(false);
  //       Alert.alert(
  //         'Permission Error',
  //         'Failed to request permissions. The app will close.',
  //         [
  //           {
  //             text: 'OK',
  //             onPress: () => {
  //               BackHandler.exitApp();
  //             },
  //           },
  //         ],
  //         { cancelable: false }
  //       );
  //     }
  //   };

  //   requestPermissions();
  // }, []);

  /* ===============================
     LOGIN & SYNC
  =============================== */
  const handleLogin = useCallback(async () => {
    // Prevent duplicate login calls
    if (loginInProgressRef.current || isLoggedIn) {
      console.log('⚠️ Login already in progress or user already logged in');
      return;
    }

    loginInProgressRef.current = true;
    setIsLoggedIn(true);
    setIsSyncing(true);

    try {
      // Initialize database
      await initDB();

      // Perform initial sync and wait for it to complete
      await syncService.sync(deviceId as string);

      // Start background sync scheduler after initial sync completes
      // Skip initial sync since we just completed one
      // Also check if scheduler is already running to prevent duplicate starts
      if (!syncScheduler.getStatus()) {
        syncScheduler.start(deviceId as string, interval, true);
      } else {
        console.log('⚠️ Sync scheduler already running, skipping start');
      }

      // Start session checking after login
      sessionManager.startSessionCheck(60000);
    } catch (error) {
      console.error('❌ Initial sync failed:', error);
      // Still start the scheduler even if initial sync fails
      // Don't skip initial sync here since the initial sync failed
      if (!syncScheduler.getStatus()) {
        syncScheduler.start(deviceId as string, interval, false);
      } else {
        console.log('⚠️ Sync scheduler already running, skipping start');
      }
      sessionManager.startSessionCheck(60000);
    } finally {
      setIsSyncing(false);
      loginInProgressRef.current = false;
    }
  }, [deviceId, interval, isLoggedIn]);

  /* ===============================
     SESSION MANAGEMENT
  =============================== */
  const [hasActiveSession, setHasActiveSession] = useState<boolean | null>(null);

  useEffect(() => {
    // Set logout callback for session manager
    sessionManager.setLogoutCallback(handleLogout);

    // Check session validity on app startup (don't auto-login, just check)
    const checkInitialSession = async () => {
      // Only check if permissions are granted
      // if (!permissionsGranted) {
      //   return;
      // }

      // Double-check guards before proceeding
      if (isLoggedIn || loginInProgressRef.current) {
        setIsCheckingSession(false);
        return;
      }

      try {
        const isValid = await isSessionValid();

        // Check guards again after async operation
        if (isLoggedIn || loginInProgressRef.current) {
          setIsCheckingSession(false);
          return;
        }

        // Set session status (don't auto-login)
        setHasActiveSession(isValid);

        if (isValid && isLoggedIn) {
          // Session expired while logged in, trigger logout
          await handleLogout();
        }
      } catch (error) {
        console.error('Error checking initial session:', error);
        setHasActiveSession(false);
      } finally {
        setIsCheckingSession(false);
      }
    };

    // Check session after permissions are granted
    // Only check if not already logged in and not already checking
    // if (permissionsGranted && isCheckingSession && !isLoggedIn && !loginInProgressRef.current) {
    //   checkInitialSession();
    // }
    if (isCheckingSession && !isLoggedIn && !loginInProgressRef.current) {
      checkInitialSession();
    }

    // Start periodic session checking (every 60 seconds)
    if (isLoggedIn) {
      sessionManager.startSessionCheck(60000);
    }

    // Cleanup: stop session checking and clear callback
    return () => {
      sessionManager.stopSessionCheck();
      sessionManager.clearLogoutCallback();
    };
  }, [permissionsGranted, isLoggedIn, handleLogout, handleLogin, isCheckingSession]);

  /* ===============================
     CLEANUP SCHEDULER
  =============================== */
  useEffect(() => {
    return () => {
      if (syncScheduler.getStatus()) {
        syncScheduler.stop();
      }
    };
  }, []);

  const handleOpenProfile = useCallback(() => {
    setShowProfile(true);
  }, []);

  const handleCloseProfile = useCallback(() => {
    setShowProfile(false);
  }, []);

  const handleRequestExit = useCallback(() => {
    Alert.alert(
      'Exit App',
      'Are you sure you want to exit?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Exit', onPress: () => BackHandler.exitApp() },
      ]
    );
  }, []);

  useEffect(() => {
    const backAction = () => {
      if (showProfile) {
        handleCloseProfile();
        return true;
      }
      if (isLoggedIn) {
        const result = modulesRef.current?.handleBack();
        if (result === 'navigated') return true;
        if (result === 'list') {
          handleRequestExit();
          return true;
        }
      }
      return false;
    };
    const handler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => handler.remove();
  }, [isLoggedIn, showProfile, handleCloseProfile, handleRequestExit]);

  // Sync pending offline POST records when connectivity is restored
  useEffect(() => {
    if (!isLoggedIn) return;

    let wasOffline = false;

    NetInfo.fetch().then((state) => {
      if (!state.isConnected) {
        wasOffline = true;
      } else {
        void runForceSync();
      }
    });

    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        if (wasOffline) {
          wasOffline = false;
          void runForceSync();
        }
      } else {
        wasOffline = true;
      }
    });

    return unsubscribe;
  }, [isLoggedIn]);

  // Sync pending offline POST records after background ERP sync
  useEffect(() => {
    if (isLoggedIn && syncCounter > 0) {
      void runForceSync();
    }
  }, [isLoggedIn, syncCounter]);

  // Show loading while checking permissions
  // if (isCheckingPermissions) {
  //   return (
  //     <View style={styles.container}>
  //       <LoadingIndicator visible={true} message="Requesting permissions..." size="small" />
  //     </View>
  //   );
  // }

  // Block app if permissions are not granted
  // if (!permissionsGranted) {
  //   return (
  //     <View style={styles.container}>
  //       <LoadingIndicator visible={true} message="Permissions required. Please grant permissions to continue." size="small" />
  //     </View>
  //   );
  // }

  // Show loading while checking session
  if (isCheckingSession) {
    return (
      <View style={styles.container}>
        <LoadingIndicator visible={true} message="Loading..." size="small" />
      </View>
    );
  }

  // Show loading indicator while syncing
  if (isSyncing) {
    return (
      <View style={styles.container}>
        <LoadingIndicator visible={true} message="Syncing data..." size="small" />
      </View>
    );
  }
  
  if (!isLoggedIn) {
    return <LoginScreen onLogin={handleLogin} hasActiveSession={hasActiveSession ?? false} />;
  }


  if (showProfile) {
    return (
      <View style={styles.container}>
        <Profile />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Modules
        ref={modulesRef}
        onOpenProfile={handleOpenProfile}
        onLogout={handleLogout}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
});