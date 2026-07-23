import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { useMemo } from 'react';

interface Permission {
  MOBAPPUSERDETAILID: string;
  MODULENAME: string;
  USERROLE: string;
  TAB: string;
  MOBACTION: string;
  VISIBLEYN: string;
  // Also support lowercase for compatibility
  mobappuserdetailid?: string;
  modulename?: string;
  userrole?: string;
  tab?: string;
  mobaction?: string;
  visibleyn?: string;
}

const TABS = {
  HOME: 'HOME',
  BILLS: 'BILL',
  PREAMBLE: 'PREAMBLE',
  TASKS: 'TASK',
  HINDRANCE: 'HINDRANCE',
  REPORTS: 'REPORTS',
} as const;

// Mapping of nav items to their tab names and action codes
const NAV_TAB_MAPPING = {
  bills: { tab: 'BILL', action: 'B-TAB' },
  preamble: { tab: 'PREAMBLE', action: 'P-TAB' },
  tasks: { tab: 'TASK', action: 'T-TAB' },
  hindrance: { tab: 'HINDRANCE', action: 'HD-TAB' },
  reports: { tab: 'REPORTS', action: 'R-TAB' },
  home: { tab: 'HOME', action: 'H-TAB' },
} as const;

/**
 * Hook to fetch and manage role-based UI permissions
 * Returns a set of allowed actions for the current user's role
 */
export function useRolePermissions() {
  const { user } = useUserContext();
  const syncCounter = useSyncListener();

  // Fetch permissions from database
  const permissions = useMemo(() => {
    if (!user?.rolename) return [];
    
    const perms = selectByKey('select_screen_permissions', [user?.rolename]) as Permission[];
    
    // Check if no records were returned from database
    if (!perms || perms.length === 0) {
      return [];
    }
    
    // Filter to only include permissions where VISIBLEYN='T'
    // Handle both uppercase VISIBLEYN and lowercase visibleyn from database
    return perms.filter(perm => {
      const visibleyn = perm.VISIBLEYN || (perm as any).visibleyn;
      return visibleyn === 'T';
    });
  }, [user?.rolename, syncCounter]);

  // Check if user has no permissions (no records found in database)
  const hasNoPermissions = useMemo(() => {
    if (!user?.rolename) return false;
    
    const perms = selectByKey('select_screen_permissions', [user?.rolename]) as Permission[];
    return !perms || perms.length === 0;
  }, [user?.rolename, syncCounter]);
  
  // Create a set of allowed actions grouped by tab
  const permissionsByTab = useMemo(() => {
    const grouped: Record<string, Set<string>> = {
      HOME: new Set(),
      BILL: new Set(),
      PREAMBLE: new Set(),
      TASK: new Set(),
      HINDRANCE: new Set(),
      REPORTS: new Set(),
    };

    permissions.forEach((perm) => {
      const tab = (perm.TAB || perm.tab || 'HOME').toUpperCase();
      if (!grouped[tab]) {
        grouped[tab] = new Set();
      }
      const action = perm.MOBACTION || perm.mobaction;
      if (action) {
        grouped[tab].add(action.toUpperCase());
      }
    });

    return grouped;
  }, [permissions]);

  // Helper function to check if an action is allowed (tab may be any module tab from DB, e.g. DIRECT PURCHASE)
  const hasPermission = (tab: string, action: string): boolean => {
    return permissionsByTab[tab.toUpperCase()]?.has(action.toUpperCase()) ?? false;
  };

  // Helper function to check if a nav item should be visible
  const isNavItemVisible = (navItem: keyof typeof NAV_TAB_MAPPING): boolean => {
    const mapping = NAV_TAB_MAPPING[navItem];
    if (!mapping) return false;
    return hasPermission(mapping.tab as keyof typeof TABS, mapping.action);
  };

  return {
    permissions,
    permissionsByTab,
    hasPermission,
    isNavItemVisible,
    TABS,
    NAV_TAB_MAPPING,
  };
}

