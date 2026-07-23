import { useSyncListener } from '@/hooks/useSyncListener';
import { runForceSync } from '@/services/forceSyncFunc';
import * as Application from 'expo-application';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ArrowLeftIcon from '../../components/svg/ArrowLeftIcon';
import Building2Icon from '../../components/svg/Building2Icon';
import HomeIcon from '../../components/svg/HomeIcon';
import LogOutIcon from '../../components/svg/LogOutIcon';
import MailIcon from '../../components/svg/MailIcon';
import RefreshCwIcon from '../../components/svg/RefreshCwIcon';
import SettingsIcon from '../../components/svg/SettingsIcon';
import { AmountConfigModal } from '../../components/ui/amount-config-modal';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { useAmountConfigContext } from '../../context/AmountConfigContext';
import { logoutApi } from '../../services/api/postAPI';
import { exportDatabaseForSeed, selectByKey } from '../../services/sqlitedb/db';
import { LoginUser } from '../../types';
import { AmountConfig, getTokens, getUser, isSessionValid } from '../../utils/storage';
import { router } from 'expo-router';
import { useUserContext } from '@/context/UserContext';
import { clearPushToken, getPushToken } from '@/utils/pushtokenStorage';
import { APP_VERSION_NAME } from '@/constants/appInfo';
import { BUILD_INFO } from '@/constants/buildInfo';

/** Redirect to index with logout param; index runs handleLogout() (clearTokens, scheduler stop, state update). */
const LOGOUT_REDIRECT = '/?logout=1';

export default function Profile() {
  const performLogout = useCallback(async () => {
    router.replace(LOGOUT_REDIRECT);
  }, []);

  const syncCounter = useSyncListener();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showAmountConfigModal, setShowAmountConfigModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string>('');
  const { amountConfig, updateAmountConfig } = useAmountConfigContext();
  const apiPostUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  const [isShowDev, setIsShowDev] = useState(false);
  const { user } = useUserContext();
  const [isExportingDb, setIsExportingDb] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const lastSyncTime = selectByKey('select_last_sync_time', [])[0]?.created_on || '';

  // Get app information
  const appInfo = {
    appName: Application.applicationName,
    version: Application.nativeApplicationVersion,
    buildNumber: Application.nativeBuildVersion,
  };

  useEffect(() => {
    if (apiPostUrl == 'https://mobdev.techsigaram.com/api/dev') {
      setIsShowDev(true);
    }
  }, [apiPostUrl]);
  // Role display mapping
  // const roleDisplayMap = {
  //   md: {
  //     department: 'Executive Management',
  //   },
  //   'bill-in-charge': {
  //     department: 'Field Operations',
  //   },
  //   liaison: {
  //     department: 'Government Relations',
  //   },
  // };

  // Fetch user data on mount
  // useEffect(() => {
  //   const loadUserData = async () => {
  //     try {
  //       const userData = await getUser();
  //       setUser(userData);
  //     } catch (error) {
  //       console.error('Error loading user data:', error);
  //     }
  //   };

  //   loadUserData();
  // }, []);

  // Handle back button press
  useEffect(() => {
    const backAction = () => {
      // Check if session exists (async check)
      isSessionValid().then((sessionExists) => {
        if (!sessionExists) {
          performLogout();
        }
      }).catch(() => {
        performLogout();
      });

      // Always prevent default back behavior
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

    return () => backHandler.remove();
  }, [performLogout]);

  // Error State Component
  // const ErrorState = () => (
  //   <View style={styles.errorContainer}>
  //     <AlertCircleIcon width={48} height={48} color="#EF4444" />
  //     <Text style={styles.errorTitle}>Failed to load profile</Text>
  //     <Text style={styles.errorMessage}>{error}</Text>
  //     <TouchableOpacity style={styles.retryButton} onPress={refetch}>
  //       <RefreshCwIcon width={16} height={16} color="#FFFFFF" />
  //       <Text style={styles.retryButtonText}>Retry</Text>
  //     </TouchableOpacity>
  //   </View>
  // );

  // Show error state
  // if (error || !user) {
  //   return (
  //     <View style={styles.container}>
  //       <View style={styles.header}
  //       >
  //         <Text style={styles.headerTitle}>Profile</Text>
  //         <Text style={styles.headerSubtitle}>Account & Settings</Text>
  //       </View>
  //       <ErrorState />
  //     </View>
  //   );
  // }

  // Extract initials from user name
  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  // Get user's full name
  const getUserFullName = () => {
    if (!user) return 'User';
    const firstName = user.firstname || '';
    return `${firstName}`.trim() || user.mailid?.toLowerCase() || 'User';
  };

  // Get user's email
  const getUserEmail = () => {
    return user?.mailid?.toLowerCase() || user?.mailid?.toLowerCase() || 'No email';
  };

  // Get employee ID from user ID
  const getUserRole = () => {
    if (!user) return 'User';
    return user.rolename?.toUpperCase() || 'User';
  };

  // Handle amount config selection
  const handleAmountConfigSelect = async (config: AmountConfig) => {
    try {
      await updateAmountConfig(config);
    } catch (error) {
      console.error('Error saving amount config:', error);
    }
  };

  const handleForceSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      await runForceSync({ onStatus: setSyncStatus });
    } finally {
      setIsSyncing(false);
    }
  }, []);


  // Sync pending offline POST records when background ERP sync completes
  useEffect(() => {
    if (syncCounter > 0) {
      void handleForceSync();
    }
  }, [syncCounter, handleForceSync]);

  // const handleConfirmLogout = useCallback(async () => {
  //   if (isLoggingOut) return;

  //   // 🔥 Force loader render first
  //   setIsLoggingOut(true);

  //   // 🔥 Give React time to render loader
  //   await new Promise(resolve => setTimeout(resolve, 150));

  //   try {
  //     // 🔹 Get latest stored user
  //     const currentUser = await getUser();

  //     // 🔹 Get saved tokens
  //     const savedTokens = await getTokens();

  //     console.log('CURRENT USER 👉', currentUser);
  //     console.log('SAVED TOKENS 👉', savedTokens);

  //     const token = savedTokens?.accessToken || '';
  //     const username =
  //       currentUser?.mailid ||
  //       currentUser?.mailid ||
  //       '';

  //     console.log('LOGOUT REQUEST 👉', {
  //       token,
  //       username,
  //     });

  //     // 🔹 Call logout API
  //     const logoutResponse = await logoutApi(token, username);

  //     console.log('LOGOUT RESPONSE 👉', logoutResponse);

  //     // 🔥 Allow UI updates
  //     await new Promise(resolve => setTimeout(resolve, 300));

  //     // 🔹 Continue app logout flow
  //     await performLogout();

  //   } catch (error) {
  //     console.error('Logout failed:', error);
  //   } finally {
  //     // 🔥 ALWAYS RESET UI
  //     setIsLoggingOut(false);
  //   }
  // }, [isLoggingOut, performLogout]);




  const handleConfirmLogout = useCallback(async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    await new Promise(resolve => setTimeout(resolve, 150));

    try {
      const currentUser = await getUser();
      const savedTokens = await getTokens();

      console.log("CURRENT USER 👉", currentUser);
      console.log("SAVED TOKENS 👉", savedTokens);

      const token = savedTokens?.accessToken || "";

      const username =
        currentUser?.mailid ||
        "";

      console.log("LOGOUT REQUEST 👉", {
        token,
        username,
      });

      // 🔹 Get existing push token
      const existingPushToken = await getPushToken();

      console.log("📲 Removing Push Token:", existingPushToken);

      // 🔹 Logout API
      const logoutResponse = await logoutApi(token, username);

      console.log("LOGOUT RESPONSE 👉", logoutResponse);

      // 🔹 Clear locally stored push token
      await clearPushToken();

      // 🔹 Clear all auth/user/session data
      await performLogout();

    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, performLogout]);

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, []);

  // Get role display info
  // const roleDisplay = roleDisplayMap[userRole];

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        {/* <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity> */}
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Profile</Text>
          <Text style={styles.headerSubtitle}>Account & Settings</Text>
        </View>
        <TouchableOpacity
          style={styles.modulesButton}
          onPress={() => router.push('/(modules)/modules')}
          activeOpacity={0.7}
        >
          <HomeIcon width={20} height={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Info Card - Displaying User Data */}
        <Card style={styles.userCard}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {getInitials(getUserFullName())}
              </Text>
            </View>

            <View style={styles.userDetails}>
              <View style={styles.userNameRow}>
                <Text style={styles.userName}>{getUserFullName()}</Text>
                {isShowDev && (
                  <>
                    <View style={styles.userNameRowSpacer} />
                    <Badge variant="secondary" style={styles.devBadge}>
                      <Text style={styles.devText}>DEV</Text>
                    </Badge>
                    {/* <Text style={styles.devText}>DEV</Text> */}
                  </>
                )}
              </View>
              <Text style={styles.userDepartment}>{user?.rolename?.toUpperCase()}</Text>
            </View>
          </View>

          <View style={styles.separator} />

          <View style={styles.contactInfo}>
            {/* Email */}
            <View style={styles.contactItem}>
              <MailIcon width={16} height={16} color="#6B7280" />
              <Text style={styles.contactText}>{getUserEmail()}</Text>
            </View>

            {/* Department */}
            <View style={styles.contactItem}>
              <Building2Icon width={16} height={16} color="#6B7280" />
              <Text style={styles.contactText}>{user?.rolename?.toUpperCase()}</Text>
            </View>

            {/* Employee ID */}
            {/* <View style={styles.contactItem}>
              <BriefcaseIcon width={16} height={16} color="#6B7280" />
              <Text style={styles.contactText}>
                Employee ID: {getEmployeeId()}
              </Text>
            </View> */}
          </View>
        </Card>

        {/* Amount Configuration */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <SettingsIcon width={20} height={20} color="#003366" />
              <Text style={styles.cardTitle}>Amount Configuration</Text>
            </View>
            <Badge variant="secondary" style={styles.activeBadge}>
              {amountConfig === 'lakhs' ? 'Lakhs' : 'Crore'}
            </Badge>
          </View>

          <Text style={styles.syncText}>
            Current format: {amountConfig === 'lakhs' ? 'Lakhs (L)' : 'Crore (Cr)'}
          </Text>

          <Button
            variant="outline"
            style={styles.syncButton}
            onPress={() => setShowAmountConfigModal(true)}
          >
            <SettingsIcon width={16} height={16} color="#003366" />
            <Text style={styles.syncButtonText}>Change Format</Text>
          </Button>
        </Card>

        {/* ERP Sync Status */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <RefreshCwIcon width={20} height={20} color="#003366" />
              <Text style={styles.cardTitle}>ERP Sync Status</Text>
            </View>
            <Badge variant="secondary" style={styles.activeBadge}>Active</Badge>
          </View>

          <Text style={styles.syncText}>
            {`Last synced: ${lastSyncTime}`}
          </Text>

          {/* "Force Sync Now" removed as agreed — sync runs automatically.
              The Offline Sync Report shows pending entries and confirms syncing. */}
          <Button
            variant="outline"
            style={styles.syncButton}
            onPress={() => router.push('/(modules)/OfflineSyncReport' as any)}
          >
            <Text style={styles.syncButtonText}>📄 Offline Sync Report (All Modules)</Text>
          </Button>
        </Card>

        {/* Dev: Export DB for seed build (only when dev API) */}
        {isShowDev && (
          <Card style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Seed build</Text>
              <Badge variant="secondary" style={styles.devBadge}>DEV</Badge>
            </View>
            <Text style={styles.syncText}>
              Export current DB to use as bundled seed. Save the file as assets/databases/app.db then build.
            </Text>
            <Button
              variant="outline"
              style={styles.syncButton}
              onPress={async () => {
                setIsExportingDb(true);
                try {
                  await exportDatabaseForSeed();
                } catch (e) {
                  console.error('Export DB failed:', e);
                } finally {
                  setIsExportingDb(false);
                }
              }}
              disabled={isExportingDb}
            >
              <Text style={styles.syncButtonText}>
                {isExportingDb ? 'Exporting…' : 'Export DB for seed build'}
              </Text>
            </Button>
          </Card>
        )}

        {/* App Info */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>App Information</Text>

          <View style={styles.appInfo}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Version</Text>
              <Text style={styles.infoValue}>1.0.87</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Build</Text>
              <Text style={styles.infoValue}>{BUILD_INFO.buildNumber}</Text>
            </View>
            <View style={styles.separator} />
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Built On</Text>
              <Text style={styles.infoValue}>{BUILD_INFO.builtAt}</Text>
            </View>
          </View>

          <View style={styles.linkButtons}>
            <Button variant="outline" size="sm" style={styles.linkButton}>
              <Text style={styles.linkButtonText}>Privacy Policy</Text>
            </Button>
            <Button variant="outline" size="sm" style={styles.linkButton}>
              <Text style={styles.linkButtonText}>Terms of Service</Text>
            </Button>
            <Button variant="outline" size="sm" style={styles.linkButton}>
              <Text style={styles.linkButtonText}>Help & Support</Text>
            </Button>
          </View>
        </Card>

        {/* Logout */}
        <Button variant="destructive" style={styles.logoutButton} onPress={() => setShowLogoutModal(true)}>
          <LogOutIcon width={20} height={20} color="#FFFFFF" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Button>

        {/* Branding */}
        <View style={styles.branding}>
          <Text style={styles.brandingText}>
            🔗 Powered by
          </Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://pskgroup.com/')}>
            <Text style={styles.copyright}>
              © {new Date().getFullYear()} PSK Engineering Construction and Co.,
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Logout confirmation modal - inline UI, no animation; Pressable for reliable first-tap */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isLoggingOut) setShowLogoutModal(false);
        }}
        statusBarTranslucent
      >
        <View style={styles.logoutModalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            disabled={isLoggingOut}
            onPress={() => {
              if (!isLoggingOut) setShowLogoutModal(false);
            }}
          />
          <View style={styles.logoutModalContainer} pointerEvents="box-none">
            <View style={styles.logoutModalIconContainer}>
              <LogOutIcon width={36} height={36} color="#EF4444" />
            </View>
            <Text style={styles.logoutModalTitle}>Logout</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to logout?
            </Text>
            <View style={styles.logoutModalButtonRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.logoutModalBtn,
                  styles.logoutModalCancelBtn,
                  pressed && !isLoggingOut && { opacity: 0.8 },
                ]}
                disabled={isLoggingOut}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.logoutModalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.logoutModalBtn,
                  styles.logoutModalConfirmBtn,
                  isLoggingOut && styles.logoutModalConfirmBtnDisabled,
                  pressed && !isLoggingOut && { opacity: 0.8 },
                ]}
                disabled={isLoggingOut}
                onPress={handleConfirmLogout}
              >
                {isLoggingOut ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.logoutModalConfirmText}>OK</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Amount Configuration Modal */}
      <AmountConfigModal
        visible={showAmountConfigModal}
        onClose={() => setShowAmountConfigModal(false)}
        onSelect={handleAmountConfigSelect}
        selectedConfig={amountConfig}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerContent: {
    flex: 1,
  },
  modulesButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 8,
  },
  userCard: {
    padding: 12,
    marginBottom: 8,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#004080',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  userDetails: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  userNameRowSpacer: {
    flex: 1,
  },
  devText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  devBadge: {
    backgroundColor: '#dc2626',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  roleBadge: {
    fontSize: 14,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 8,
    alignSelf: 'flex-start',
  },
  userDepartment: {
    fontSize: 14,
    color: '#6B7280',
  },
  separator: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 8,
  },
  contactInfo: {
    gap: 12,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  contactText: {
    fontSize: 14,
    color: '#374151',
  },
  card: {
    padding: 12,
    marginBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  activeBadge: {
    backgroundColor: '#D1FAE5',
  },
  syncText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 40,
  },
  syncButtonText: {
    fontSize: 14,
    color: '#003366',
  },
  appInfo: {
    marginTop: 8,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  linkButtons: {
    gap: 8,
  },
  linkButton: {
    height: 36,
  },
  linkButtonText: {
    fontSize: 12,
    color: '#6B7280',
  },
  logoutButton: {
    height: 48,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  branding: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  brandingText: {
    fontSize: 12,
    color: '#6B7280',
  },
  brandingHighlight: {
    color: '#003366',
    fontWeight: '500',
  },
  copyright: {
    fontSize: 12,
    color: '#004080',
    marginTop: 4,
    textDecorationLine: 'underline',
  },
  // Error state styles
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  errorTitle: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  errorMessage: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#004080',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // Logout modal (inline)
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  logoutModalContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  logoutModalIconContainer: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#FECACA',
    alignSelf: 'center',
  },
  logoutModalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  logoutModalMessage: {
    fontSize: 15,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 28,
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  logoutModalButtonRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  logoutModalBtn: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  logoutModalCancelBtn: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  logoutModalConfirmBtn: {
    backgroundColor: '#EF4444',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  logoutModalConfirmBtnDisabled: {
    opacity: 0.8,
  },
  logoutModalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
    letterSpacing: 0.2,
  },
  logoutModalConfirmText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});