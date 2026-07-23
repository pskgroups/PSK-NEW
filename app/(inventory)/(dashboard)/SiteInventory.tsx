import BarChart3Icon from '@/components/svg/BarChart3Icon';
import BellIcon from '@/components/svg/BellIcon';
import ClipboardCheckIcon from '@/components/svg/ClipboardCheckIcon';
import ClipboardListIcon from '@/components/svg/ClipboardListIcon';
import HomeIcon from '@/components/svg/HomeIcon';
import ProcessIcon from '@/components/svg/ProcessIcon';
import PlusIcon from '@/components/svg/PlusIcon';
import ReceiptIcon from '@/components/svg/ReceiptIcon';
import RefreshCwIcon from '@/components/svg/RefreshCwIcon';
import TrendingUpIcon from '@/components/svg/TrendingUpIcon';
import TruckIcon from '@/components/svg/TruckIcon';
import { Button } from '@/components/ui/button';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { countHeldGrnsAssignedTo } from '@/services/sqlitedb/grnHold';
import React, { useEffect, useState } from 'react';
import { BackHandler, Dimensions, Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { CameraIcon, ClockIcon, MoveRightIcon, PackageIcon } from '@/components/svg';
import { useRolePermissions } from "@/hooks/useRolePermissions";
import AssignTaskDialog from '@/app/(billtrack)/(dashboards)/AssignTaskDialog';
import { DashboardStats } from "@/types";

export interface InventoryDashboardStats {
  approved: number;
  appending: number;
  tpo: number;
  pegrn: number;
  todaygrn: number;
  todaypo: number;
  totalgrn: number;
  totalpo: number;
}

export default function SiteInventory() {
  const { user } = useUserContext();
  const { hasPermission } = useRolePermissions();
  const router = useRouter();
  const syncCounter = useSyncListener();
  const pendingGrnNavLockedRef = React.useRef(false);
  const approvedTodayNavLockedRef = React.useRef(false);
  const awaitingApprovalNavLockedRef = React.useRef(false);
  const tpoNavLockedRef = React.useRef(false);
  const newGrnNavLockedRef = React.useRef(false);
  const newVehicleNavLockedRef = React.useRef(false);
  const materialInwardNavLockedRef = React.useRef(false);
  const approvalsNavLockedRef = React.useRef(false);
  const reportsNavLockedRef = React.useRef(false);
  const invoiceMatchingNavLockedRef = React.useRef(false);
  const directPurchaseNavLockedRef = React.useRef(false);
  const qualityInspectionNavLockedRef = React.useRef(false);
  const storeManagementNavLockedRef = React.useRef(false);
  const rentalMaterialsNavLockedRef = React.useRef(false);
  const notificationsNavLockedRef = React.useRef(false);
  const modulesNavLockedRef = React.useRef(false);
  const [rentalMaterialsModal, setRentalMaterialsModal] = useState(false);
  const [reportsModal, setReportsModal] = useState(false);
  const [showAssignTask, setShowAssignTask] = useState(false);

  // Held-GRN visibility: only PM/GM/MD/AGM manage held GRNs; other roles
  // (site accountant / site engineer) see the entry only when one is assigned to them.
  const HELD_GRN_MANAGER_ROLES = ['PM ROLE', 'GM ROLE', 'GMT ROLE', 'MD ROLE', 'AGM ROLE'];
  const isHeldGrnManager = HELD_GRN_MANAGER_ROLES.includes((user?.rolename ?? '').trim().toUpperCase());
  const [assignedHeldCount, setAssignedHeldCount] = useState(0);
  useFocusEffect(
    React.useCallback(() => {
      if (isHeldGrnManager || !user?.mailid) return;
      try {
        setAssignedHeldCount(countHeldGrnsAssignedTo(user.mailid));
      } catch {
        setAssignedHeldCount(0);
      }
    }, [isHeldGrnManager, user?.mailid, syncCounter])
  );
  const canSeeHeldGrns = isHeldGrnManager || assignedHeldCount > 0;

  // Vehicles arrived today (Known / Ignored / GRN) — shown on the dashboard card.
  const [vehiclesArrivedToday, setVehiclesArrivedToday] = useState(0);
  useFocusEffect(
    React.useCallback(() => {
      try {
        const rows = selectByKey('select_vehicle_arrivals_today_count', []) as Array<{ cnt: number }>;
        setVehiclesArrivedToday(Number(rows?.[0]?.cnt ?? 0));
      } catch {
        setVehiclesArrivedToday(0);
      }
    }, [syncCounter])
  );

  const closeRentalMaterialsModal = () => setRentalMaterialsModal(false);
  const closeReportsModal = () => setReportsModal(false);

  // const navigateToRentalMaterials = (openIdle?: boolean) => {
  //   if (rentalMaterialsNavLockedRef.current) return;
  //   rentalMaterialsNavLockedRef.current = true;
  //   closeRentalMaterialsModal();
  //   router.push({
  //     pathname: '/(inventory)/(rental-material)/RentalItems',
  //     ...(openIdle ? { params: { openIdle: '1' } } : {}),
  //   });
  // };

  useFocusEffect(
    React.useCallback(() => {
      pendingGrnNavLockedRef.current = false;
      approvedTodayNavLockedRef.current = false;
      awaitingApprovalNavLockedRef.current = false;
      tpoNavLockedRef.current = false;
      newGrnNavLockedRef.current = false;
      newVehicleNavLockedRef.current = false;
      materialInwardNavLockedRef.current = false;
      approvalsNavLockedRef.current = false;
      reportsNavLockedRef.current = false;
      invoiceMatchingNavLockedRef.current = false;
      directPurchaseNavLockedRef.current = false;
      qualityInspectionNavLockedRef.current = false;
      storeManagementNavLockedRef.current = false;
      rentalMaterialsNavLockedRef.current = false;
      notificationsNavLockedRef.current = false;
      modulesNavLockedRef.current = false;
    }, [])
  );

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        // router.back();
        router.push({
          pathname: '/(modules)/modules',
        })
        return true; // prevent default behavior
      }
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );

    return () => backHandler.remove();
  }, []);

  const [dashboardStats, setDashboardStats] = React.useState<InventoryDashboardStats>({
    approved: 0,
    appending: 0,
    tpo: 0,
    pegrn: 0,
    todaygrn: 0,
    todaypo: 0,
    totalgrn: 0,
    totalpo: 0,
  });

  React.useEffect(() => {
    if (user) {
      const baseStats = selectByKey('select_inventory_dashboard_stats', [
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};

      const todayGrnStats = selectByKey('select_inventory_dashboard_today_grn', [
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};

      const todayPoStats = selectByKey('select_inventory_dashboard_today_pos', [
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};

      const totalGrnStats = selectByKey('select_inventory_dashboard_total_grn', [
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};

      const totalPoStats = selectByKey('select_inventory_dashboard_total_pos', [
        user?.mailid, user?.rolename, user?.rolename, user?.mailid,
      ])[0] || {};

      setDashboardStats({
        ...baseStats,
        todaygrn: Number(todayGrnStats?.todaygrn ?? 0),
        todaypo: Number(todayPoStats?.todaypo ?? 0),
        totalgrn: Number(totalGrnStats?.totalgrn ?? 0),
        totalpo: Number(totalPoStats?.totalpo ?? 0),
      });
    }
  }, [user, syncCounter]);

  const dashboardStatsAdhoc: DashboardStats = selectByKey('select_dashboardstats', [
    user?.rolename, user?.rolename, user?.mailid, user?.mailid,
    'All Projects', 'All Projects', user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    'All Projects', 'All Projects',
    user?.mailid, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber,
    'All Projects', 'All Projects', 'All Projects', 'All Projects', user?.mailid,
    user?.rolename, user?.rolename, user?.mailid,
  ])[0] || {};



  // const inventoryCheck = selectByKey('select_inventory_check', [
  //   user?.mailid, user?.rolename, user?.rolename, user?.mailid,
  // ]);

  // console.log(inventoryCheck);

  // const poCheck = selectByKey('select_po_check', []);

  // console.log(poCheck);

  // const getUserName = () =>
  //   user?.firstname && user?.lastname
  //     ? `${user.firstname} ${user.lastname}`
  //     : user?.firstname || 'User';

  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Site Inventory</Text>
            <Text style={styles.headerSubtitle}>
              Welcome back, {user?.firstname}
            </Text>
          </View>

          <View style={styles.headerButtons}>
            <TouchableOpacity
              style={styles.notificationButton}
              // onPress={props.onNavigateToNotifications}
              onPress={() => {
                if (notificationsNavLockedRef.current) return;
                notificationsNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(notifications)/NotificationsList',
                })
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
              // onPress={() => props.onNavigateToModules?.()}
              onPress={() => {
                if (modulesNavLockedRef.current) return;
                modulesNavLockedRef.current = true;
                router.push({
                  pathname: '/(modules)/modules',
                })
              }}
              activeOpacity={0.7}
            >
              <HomeIcon width={20} height={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Stats Grid */}
        <View style={styles.statsGrid}>
          {hasPermission('HOME', 'H-IPENPO') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={props.onNavigateToPendingGRNs}
              onPress={() => {
                if (pendingGrnNavLockedRef.current) return;
                pendingGrnNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(dashboard)/PendingGRNsList',
                });
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{dashboardStats.pegrn}</Text>
              <Text style={styles.statLabel}>Pending PO</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-IAPPTDAY') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={props.onNavigateToApprovedToday}
              onPress={() => {
                if (approvedTodayNavLockedRef.current) return;
                approvedTodayNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(dashboard)/ApprovedTodayList',
                })
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{dashboardStats.approved}</Text>
              <Text style={styles.statLabel}>Approved Today</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-IAWAAPP') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={props.onNavigateToAwaitingApproval}
              onPress={() => {
                if (awaitingApprovalNavLockedRef.current) return;
                awaitingApprovalNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(dashboard)/AwaitingApprovalList',
                })
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{dashboardStats.appending}</Text>
              <Text style={styles.statLabel}>Awaiting Approval</Text>
            </TouchableOpacity>
          )}

          {hasPermission('HOME', 'H-TODAYGRN') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={props.onNavigateToPOArrivalsToday}
              onPress={() => {
                if (tpoNavLockedRef.current) return;
                tpoNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(dashboard)/TodayGRNList',
                })
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{dashboardStats.todaygrn}</Text>
              <Text style={styles.statLabel}>Today GRN</Text>
            </TouchableOpacity>
            )}

          {hasPermission('HOME', 'H-IPOATDAY') && (
            <TouchableOpacity
              style={styles.statCard}
              // onPress={props.onNavigateToPOArrivalsToday}
              onPress={() => {
                if (tpoNavLockedRef.current) return;
                tpoNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(dashboard)/POArrivalsTodayList',
                })
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{dashboardStats.tpo}</Text>
              <Text style={styles.statLabel}>PO Arrivals Today</Text>
            </TouchableOpacity>
          )}        

            {/* <TouchableOpacity
              style={styles.statCard}
              // onPress={props.onNavigateToPOArrivalsToday}
              onPress={() => {
                if (tpoNavLockedRef.current) return;
                tpoNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(dashboard)/POArrivalsTodayList',
                })
              }}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{dashboardStats.todaypo}</Text>
              <Text style={styles.statLabel}>Today PO's</Text>
            </TouchableOpacity> */}

            {hasPermission('HOME', 'H-TOTALGRN') && (
              <TouchableOpacity
                style={styles.statCard}
                // onPress={props.onNavigateToPOArrivalsToday}
                onPress={() => {
                  if (tpoNavLockedRef.current) return;
                  tpoNavLockedRef.current = true;
                  router.push({
                    pathname: '/(inventory)/(dashboard)/TotalGRNList',
                  })
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.statValue}>{dashboardStats.totalgrn}</Text>
                <Text style={styles.statLabel}>Total GRN</Text>
              </TouchableOpacity>
            )}

            {hasPermission('HOME', 'H-TOTALPO') && (
              <TouchableOpacity
                style={styles.statCard}
                // onPress={props.onNavigateToPOArrivalsToday}
                onPress={() => {
                  if (tpoNavLockedRef.current) return;
                  tpoNavLockedRef.current = true;
                  router.push({
                    pathname: '/(inventory)/(dashboard)/TotalPoList',
                  })
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.statValue}>{dashboardStats.totalpo}</Text>
                <Text style={styles.statLabel}>Total PO's</Text>
              </TouchableOpacity>
            )}

          {hasPermission('HOME', 'H-ADC TASK') && (
            <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push({
                pathname: '/(billtrack)/(dashboards)/(adhoc)/AdhocTaskList',
                params:{
                  moduleType: 'INVENTORY',
                }
              })}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>
                {dashboardStatsAdhoc.pendingAdhoc}/
                <Text style={{ fontSize: 15 }}>
                  {dashboardStatsAdhoc.completedAdhoc}
                  </Text>
              </Text>
              <Text style={styles.statLabel}>Adhoc Tasks</Text>
            </TouchableOpacity>
          )}

            {/* Vehicles arrived today (replaces the old Group Photo Verify card) */}
            {/* <TouchableOpacity
              style={styles.statCard}
              onPress={() => router.push('/(inventory)/(vehicles_reached-site)/VehicleArrivalReport' as any)}
              activeOpacity={0.7}
            >
              <Text style={styles.statValue}>{vehiclesArrivedToday}</Text>
              <Text style={styles.statLabel}>Vehicles Arrived Today</Text>
            </TouchableOpacity> */}

        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* NEW GRN BUTTON */}
          {(hasPermission('HOME', 'H-IGRN') || hasPermission('HOME', 'H-ASSADTASK')) && (
            <View style={styles.assignButtonRow}>
              {hasPermission('HOME', 'H-IGRN') && (
                <Button
                  style={[styles.assignButton, styles.assignButtonHalf]}
                  // onPress={props.onNavigateToGRNCreation}
                  onPress={() => {
                    if (newGrnNavLockedRef.current) return;
                    newGrnNavLockedRef.current = true;
                    // Inventory TYPE is selected first (PO based / machinery / rental / agency / site transfer)
                    router.push('/(inventory)/(grn)/InventoryTypeSelection' as any)
                  }}
                >
                  <View style={styles.assignButtonContent}>
                    <PlusIcon width={20} height={20} color="#ffffff" />
                    <Text style={styles.assignButtonText} numberOfLines={1}>Create New GRN</Text>
                  </View>
                </Button>
              )}

              {hasPermission('HOME', 'H-ASSADTASK') && (
                <Button
                  style={[styles.assignButton, styles.assignButtonHalf]}
                  onPress={() => setShowAssignTask(true)}
                >
                  <View style={styles.assignButtonContent}>
                    <PlusIcon width={20} height={20} color="#ffffff" />
                    <Text style={styles.assignButtonText} numberOfLines={1}>Assign Adhoc Task</Text>
                  </View>
                </Button>
              )}
            </View>
          )}

          {/* HELD GRNs — visible to every role with GRN permission (site accountants
              hold their own GRNs). The list inside still restricts what each role sees. */}
          {/* {hasPermission('HOME', 'H-IGRN') && (
            <TouchableOpacity
              style={styles.heldGrnButton}
              activeOpacity={0.7}
              onPress={() => router.push({ pathname: '/(inventory)/(grn)/HeldGRNList' as any })}
            >
              <Text style={styles.heldGrnButtonText}>⏸  Held GRNs</Text>
            </TouchableOpacity>
          )} */}


          {hasPermission('HOME', 'H-IVEHSITE') && (
            <Button
              style={styles.newVehicleButton}
              // onPress={props.onNavigateToGRNCreation}
              // onPress={() => {
              //   router.push({
              //     pathname: '/(inventory)/(vehicle-reached)/VehicleManagement',
              //   })
              // }}
              onPress={() => {
                if (newVehicleNavLockedRef.current) return;
                newVehicleNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(vehicles_reached-site)/VehicleManagementDashboard',
                })
              }}
            >
              <View style={styles.assignButtonContent}>
                <CameraIcon width={20} height={20} color="#ffffff" />
                <Text style={styles.assignButtonText}>Vehicles Reached at site</Text>
              </View>
            </Button>
          )}

          {/* QUICK ACTIONS */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>

            <View style={styles.actionsGrid}>
              {hasPermission('HOME', 'H-IMATEINW') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToMaterialInward}
                  onPress={() => {
                    if (materialInwardNavLockedRef.current) return;
                    materialInwardNavLockedRef.current = true;
                    router.push({
                      pathname: '/(inventory)/(material-inward)/MaterialInward',
                    })
                  }}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#10B981' }]}>
                    <TrendingUpIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>GRN Register</Text>
                </TouchableOpacity>
              )}

              {hasPermission('HOME', 'H-IAPPROVALS') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToApprovals}
                  onPress={() => {
                    if (approvalsNavLockedRef.current) return;
                    approvalsNavLockedRef.current = true;
                    router.push({
                      pathname: '/(inventory)/(approvals)/ApprovalQueue',
                    })
                  }}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#3B82F6' }]}>
                    <ClipboardListIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Approvals</Text>
                </TouchableOpacity>
              )}

              {hasPermission('HOME', 'H-IREPORT') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  onPress={() => setReportsModal(true)}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#6366F1' }]}>
                    <BarChart3Icon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Reports</Text>
                </TouchableOpacity>
              )}

              {hasPermission('HOME', 'H-IINVOICE') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToInvoiceMatching}
                  onPress={() => {
                    if (invoiceMatchingNavLockedRef.current) return;
                    invoiceMatchingNavLockedRef.current = true;
                    router.push({
                      pathname: '/(inventory)/(invoice-matching)/InvoiceMatching',
                    })
                  }}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#F59E0B' }]}>
                    <RefreshCwIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Invoice Match</Text>
                </TouchableOpacity>
              )}

              {hasPermission('HOME', 'H-IDIPURC') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToDirectStockList}
                  onPress={() => {
                    if (directPurchaseNavLockedRef.current) return;
                    directPurchaseNavLockedRef.current = true;
                    router.push({
                      pathname: '/(inventory)/(direct-purchase)/DirectStockList',
                    })
                  }}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#14B8A6' }]}>
                    <ReceiptIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Direct Purchase</Text>
                </TouchableOpacity>
              )}

              {hasPermission('HOME', 'H-IQC') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToQualityInspection}
                  onPress={() => {
                    if (qualityInspectionNavLockedRef.current) return;
                    qualityInspectionNavLockedRef.current = true;
                    router.push({
                      pathname: '/(inventory)/(inspection)/QualityInspectionList',
                    })
                  }}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#C69708' }]}>
                    <ClipboardCheckIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Quality Inspection</Text>
                </TouchableOpacity>
              )}

              {/* <TouchableOpacity 
                style={styles.actionCard} 
                onPress={props.onNavigateToWarehouseManagement}
              >
                <View style={[styles.actionIconContainer, { backgroundColor: '#64748B' }]}>
                  <HomeIcon width={18} height={18} color="#FFFFFF" />
                </View>
                <Text style={styles.actionLabel}>Warehouse</Text>
              </TouchableOpacity> */}

              {hasPermission('HOME', 'H-ISTORES') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToStoreManagement}
                  onPress={() => {
                    if (storeManagementNavLockedRef.current) return;
                    storeManagementNavLockedRef.current = true;
                    router.push({
                      pathname: '/(inventory)/(store)/StoreManagement',
                    })
                  }}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#8B5CF6' }]}>
                    <TruckIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Store Management</Text>
                </TouchableOpacity>
              )}


              {hasPermission('HOME', 'H-IRENTAL') && (
                <TouchableOpacity
                  style={styles.actionCard}
                  // onPress={props.onNavigateToRentalMaterials}
                  onPress={() => setRentalMaterialsModal(true)}
                >
                  <View style={[styles.actionIconContainer, { backgroundColor: '#64748B' }]}>
                    <ProcessIcon width={18} height={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.actionLabel}>Rental Materials</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

        </View>
      </ScrollView>
      <AssignTaskDialog
        open={showAssignTask}
        onClose={() => setShowAssignTask(false)}
        moduleType="INVENTORY"
      />
      <Modal
        visible={rentalMaterialsModal}
        transparent
        animationType="fade"
        onRequestClose={closeRentalMaterialsModal}
        statusBarTranslucent
      >
        <View style={styles.rentalModalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeRentalMaterialsModal}
          />
          <View style={styles.rentalModalCard}>
            <Text style={styles.rentalModalTitle}>Rental Materials</Text>
            <Text style={styles.rentalModalSubtitle}>Choose an option to continue</Text>

            <TouchableOpacity
              style={styles.rentalModalOption}
              activeOpacity={0.7}
              onPress={() => {
                setRentalMaterialsModal(false);
                router.push({
                  pathname: '/(inventory)/(rental-material)/RentalItems'
                })
              }}
            >
              <View style={[styles.rentalModalOptionIcon, { backgroundColor: '#004080' }]}>
                <PackageIcon width={22} height={22} color="#FFFFFF" />
              </View>
              <View style={styles.rentalModalOptionText}>
                <View style={styles.rentalModalOptionTitleRow}>
                  <Text style={styles.rentalModalOptionTitle}>Site Wise Search</Text>
                  <MoveRightIcon width={22} height={22} color="#004080" />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rentalModalOption}
              activeOpacity={0.7}
              onPress={() => {
                setRentalMaterialsModal(false);
                router.push({
                  pathname: '/(inventory)/(rental-material)/RentalMaterialsItemWise'
                })
              }}
            >
              <View style={[styles.rentalModalOptionIcon, { backgroundColor: '#D97706' }]}>
                <ClockIcon width={22} height={22} color="#FFFFFF" />
              </View>
              <View style={styles.rentalModalOptionText}>
                <View style={styles.rentalModalOptionTitleRow}>
                  <Text style={styles.rentalModalOptionTitle}>Items Wise Search</Text>
                  <MoveRightIcon width={22} height={22} color="#004080" />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rentalModalCancel}
              activeOpacity={0.7}
              onPress={closeRentalMaterialsModal}
            >
              <Text style={styles.rentalModalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      <Modal
        visible={reportsModal}
        transparent
        animationType="fade"
        onRequestClose={closeReportsModal}
        statusBarTranslucent
      >
        <View style={styles.rentalModalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={closeReportsModal}
          />
          <View style={styles.rentalModalCard}>
            <Text style={styles.rentalModalTitle}>Reports</Text>
            <Text style={styles.rentalModalSubtitle}>Choose a report type to continue</Text>

            <TouchableOpacity
              style={styles.rentalModalOption}
              activeOpacity={0.7}
              onPress={() => {
                closeReportsModal();
                if (reportsNavLockedRef.current) return;
                reportsNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(reports)/itemviewstock',
                });
              }}
            >
              <View style={[styles.rentalModalOptionIcon, { backgroundColor: '#6366F1' }]}>
                <PackageIcon width={22} height={22} color="#FFFFFF" />
              </View>
              <View style={styles.rentalModalOptionText}>
                <View style={styles.rentalModalOptionTitleRow}>
                  <Text style={styles.rentalModalOptionTitle}>Item Wise Search</Text>
                  <MoveRightIcon width={22} height={22} color="#004080" />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rentalModalOption}
              activeOpacity={0.7}
              onPress={() => {
                closeReportsModal();
                if (reportsNavLockedRef.current) return;
                reportsNavLockedRef.current = true;
                router.push({
                  pathname: '/(inventory)/(reports)/InventoryReports',
                });
              }}
            >
              <View style={[styles.rentalModalOptionIcon, { backgroundColor: '#004080' }]}>
                <BarChart3Icon width={22} height={22} color="#FFFFFF" />
              </View>
              <View style={styles.rentalModalOptionText}>
                <View style={styles.rentalModalOptionTitleRow}>
                  <Text style={styles.rentalModalOptionTitle}>Party Wise Search</Text>
                  <MoveRightIcon width={22} height={22} color="#004080" />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.rentalModalCancel}
              activeOpacity={0.7}
              onPress={closeReportsModal}
            >
              <Text style={styles.rentalModalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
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
    fontSize: 28,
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

  statValue: {
    // marginTop: 20,
    fontSize: 25,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
  },

  scrollView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    // paddingBottom: 53,
  },

  content: {
    padding: 8,
    paddingBottom: 8,
  },

  assignButtonRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },

  assignButton: {
    height: 52,
    backgroundColor: '#A64E4E',
    marginBottom: 8,
  },

  assignButtonHalf: {
    flex: 1,
    marginBottom: 0,
  },

  newVehicleButton: {
    height: 52,
    backgroundColor: '#F5A623',
    marginBottom: 8,
  },

  heldGrnButton: {
    height: 48,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  heldGrnButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#9A3412',
  },

  assignButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  assignButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },

  section: {
    marginBottom: 8,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1F2937',
  },

  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  actionCard: {
    width: '48%',
    height: 80,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  actionIconContainer: {
    width: 35,
    height: 35,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },

  actionLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#004080',
    textAlign: 'center',
  },

  rentalModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  rentalModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },

  rentalModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
  },

  rentalModalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },

  rentalModalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginBottom: 12,
    backgroundColor: '#F9FAFB',
  },

  rentalModalOptionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },

  rentalModalOptionText: {
    flex: 1,
    minWidth: 0,
  },

  rentalModalOptionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },

  rentalModalOptionTitle: {
    flex: 1,
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#004080',
  },

  rentalModalOptionDesc: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },

  rentalModalCancel: {
    marginTop: 4,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginHorizontal: 12,
  },

  rentalModalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
  },
});
