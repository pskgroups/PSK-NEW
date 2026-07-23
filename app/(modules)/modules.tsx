import ModuleCard from '@/components/modules/ModuleCard';
import FileTextIcon from '@/components/svg/FileTextIcon';
import HiIcon from '@/components/svg/HiIcon';
import PackageIcon from '@/components/svg/PackageIcon';
import ReceiptIcon from '@/components/svg/ReceiptIcon';
import UserIcon from '@/components/svg/UserIcon';
import UsersIcon from '@/components/svg/UsersIcon';
import WalletIcon from '@/components/svg/WalletIcon';
import ClipboardListIcon from '@/components/svg/ClipboardListIcon';
import { useUserContext } from '@/context/UserContext';
import { modules as moduleConfigs } from '@/data/mockData';
import { selectByKey } from '@/services/sqlitedb/db';
import { ModuleType } from '@/types';
import { useRouter } from 'expo-router';
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo } from 'react';
import {
  Alert,
  BackHandler,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

const iconMap: Record<string, React.ComponentType<any>> = {
  FileText: FileTextIcon,
  Package: PackageIcon,
  Users: UsersIcon,
  Receipt: ReceiptIcon,
  ClipboardList: ClipboardListIcon,
  Wallet: WalletIcon,
  User: UserIcon,
};

interface Module {
  id: ModuleType;
  name: string;
  icon: React.ComponentType<any>;
  color: string;
  bgColor: string;
}

interface AllowedModules {
  MODULENAME: ModuleType;
}

const modules: Module[] = moduleConfigs.map((config) => ({
  ...config,
  icon: iconMap[config.iconName] || FileTextIcon,
}));

export interface ModulesHandle {
  handleBack: () => 'list' | 'navigated';
}

interface ModulesProps {
  onOpenProfile: () => void;
  onLogout?: () => void;
}

const Modules = forwardRef<ModulesHandle, ModulesProps>(function Modules(
  { onOpenProfile },
  ref
) {
  const { user } = useUserContext();
  const router = useRouter();

  const allowedModules: AllowedModules[] = useMemo(() => {
    return selectByKey('select_screen_permissions', [user?.rolename]);
  }, [user?.rolename]);

  // console.log('allowedModules', allowedModules);

  const handleBack = useCallback(() => 'list', []);

  const showExitConfirm = useCallback(() => {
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
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      showExitConfirm();
      return true;
    });
    return () => sub.remove();
  }, [showExitConfirm]);

  useImperativeHandle(ref, () => ({
    handleBack,
  }), [handleBack]);

  const handleModuleSelect = useCallback((moduleId: ModuleType) => {
    if (moduleId === 'BILL') {
      router.push('/(modules)/billtrack');
    } else if (moduleId === 'INVENTORY') {
        router.push('/(inventory)/(dashboard)/SiteInventory');
    } else if (moduleId === 'TENDER') {
      router.push('/(tender)/TenderDashboard');
    } else if (moduleId === 'SITE EXPENSES') {
      router.push('/(site-expense)/SiteExpenses');
    } else if (moduleId === 'EMPLOYEE_SELF_SERVICE') {
      router.push('/(employee)/(dashboard)/employee');
    }
    else {
      const name = modules.find((m) => m.id === moduleId)?.name ?? 'This module';
      Alert.alert('Coming soon', `${name} is not available yet.`);
    }
  }, [router]);

  const handleModulePress = useCallback(
    async (moduleId: ModuleType, isLocked: boolean) => {
      if (isLocked) return;
      try {
        handleModuleSelect(moduleId);
      } catch {}
    },
    [handleModuleSelect]
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            {user?.firstname && (
              <View style={styles.headerTitleRow}>
                <Text style={styles.headerTitle}>{user?.firstname}</Text>
                <HiIcon width={24} height={24} />
              </View>
            )}
            <Text style={styles.headerSubtitle}>Select a module to continue</Text>
          </View>
          <View style={styles.headerActions}>
            {/* <TouchableOpacity
              onPress={() => router.push('/(modules)/LogsDebug')}
              style={styles.logsButton}
            >
              <ClipboardListIcon width={24} height={24} color="#004080" />
            </TouchableOpacity> */}
            <TouchableOpacity onPress={() => router.push('/(profile)/Profile')} style={styles.profileButton}>
              <UserIcon width={24} height={24} color="#004080" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.modulesGrid}
        showsVerticalScrollIndicator={false}
      >
        {modules.map((module) => {
          const descriptions: Record<string, string> = {
            BILL: 'Track and manage bills efficiently',
            INVENTORY: 'Manage stock and materials',
            WORKFORCE: 'Manage team and resources',
            'SITE EXPENSES': 'Track site expenses and costs',
            TENDER: 'Handle tender processes',
            EMPLOYEE_SELF_SERVICE: 'Access personal information and services',
          };
        let isAllowed =
            allowedModules.length > 0 &&
            allowedModules.some((allowed) => allowed.MODULENAME === module.id);
          let isLocked = !isAllowed;
          // if (module.id === 'EXPENSES') {
          //   isLocked = false;
          //   isAllowed = true;
          // }

          return (
            <ModuleCard
              key={module.id}
              name={module.name}
              Icon={module.icon}
              primaryColor="#004080"
              secondaryColor="#FFFFFF"
              iconColor={module.color}
              iconBgColor={module.bgColor}
              description={descriptions[module.id] || ''}
              locked={isLocked}
              onPress={() => handleModulePress(module.id, isLocked)}
            />
          );
        })}
      </ScrollView>
    </View>
  );
});

export default Modules;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  logsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  modulesGrid: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
});
