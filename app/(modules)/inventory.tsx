import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import ApprovalQueue from '../(inventory)/(approvals)/ApprovalQueue';
import GRNApprovalDetail from '../(inventory)/(approvals)/GRNApprovalDetail';
import ApprovedTodayList from '../(inventory)/(dashboard)/ApprovedTodayList';
import AwaitingApprovalList from '../(inventory)/(dashboard)/AwaitingApprovalList';
import PendingGRNsList from '../(inventory)/(dashboard)/PendingGRNsList';
import POArrivalsTodayList from '../(inventory)/(dashboard)/POArrivalsTodayList';
import SiteInventory from '../(inventory)/(dashboard)/SiteInventory';
import DirectStockApproval from '../(inventory)/(direct-purchase)/DirectStockApproval';
import DirectStockDetail from '../(inventory)/(direct-purchase)/DirectStockDetail';
import DirectStockEntry from '../(inventory)/(direct-purchase)/DirectStockEntry';
import DirectStockList from '../(inventory)/(direct-purchase)/DirectStockList';
import BikePickupReceipt from '../(inventory)/(grn)/(bikepickup)/BikePickupReceipt';
import CourierReceipt from '../(inventory)/(grn)/(courier)/CourierReceipt';
import NonVehicleReceipt from '../(inventory)/(grn)/(nonvehicle)/NonVehicleReceipt';
import GRNCreation from '../(inventory)/(grn)/GRNCreation';
import ReceiptModeSelection from '../(inventory)/(grn)/ReceiptModeSelection';
import QualityInspectionDetail from '../(inventory)/(inspection)/QualityInspectionDetail';
// import QualityInspectionEntry from '../(inventory)/(inspection)/QualityInspectionEntry';
import QualityInspectionEntryList from '../(inventory)/(inspection)/QualityInspectionEntryList';
import QualityInspectionList from '../(inventory)/(inspection)/QualityInspectionList';
import InvoiceMatching from '../(inventory)/(invoice-matching)/InvoiceMatching';
import InvoiceMatchingDetail from '../(inventory)/(invoice-matching)/InvoiceMatchingDetail';
import MaterialInward from '../(inventory)/(material-inward)/MaterialInward';
import MaterialInwardDetail from '../(inventory)/(material-inward)/MaterialInwardDetail';
import NotificationsList from '../(inventory)/(notifications)/NotificationsList';
import InventoryReports from '../(inventory)/(reports)/InventoryReports';
import InventoryItemDetail from '../(inventory)/(store)/InventoryItemDetail';
import StockAllocationToBin from '../(inventory)/(stock)/StockAllocationToBin';
import StockIssueApprovalDetail from '../(inventory)/(stock)/StockIssueApprovalDetail';
import StockIssueApprovalQueue from '../(inventory)/(stock)/StockIssueApprovalQueue';
import StockIssueForm from '../(inventory)/(stock)/StockIssueForm';
import StockIssueRequest from '../(inventory)/(stock)/StockIssueRequest';
import StockReturn from '../(inventory)/(stock)/StockReturn';
import StockTransferForm from '../(inventory)/(stock)/StockTransferForm';
import StoreManagement from '../(inventory)/(store)/StoreManagement';
import RentalItems from '../(inventory)/(rental-material)/RentalItems';
import BinDetail from '../(inventory)/(warehouse)/(bin)/BinDetail';
import BinManagement from '../(inventory)/(warehouse)/(bin)/BinManagement';
import WarehouseDetail from '../(inventory)/(warehouse)/WarehouseDetail';
import WarehouseManagement from '../(inventory)/(warehouse)/WarehouseManagement';
import { Document } from '../.../../../types';

type InventoryItemDetailData = {
  itemName: string;
  itemId: string;
  closing: number;
  received: number;
  issued: number;
  projectId: string;
  locationId: string;
};

type ViewState = {
  type: 'home' | 'grn-creation' | 'approval-queue' | 'grn-approval-detail' | 'material-inward' | 'material-inward-detail' | 'direct-stock-list' | 'direct-stock-entry' | 'direct-stock-detail' | 'direct-stock-approval' | 'quality-inspection-list' | 'quality-inspection-entry' | 'quality-inspection-entry-list' | 'quality-inspection-detail' | 'store-management' | 'inventory-item-detail' | 'stock-issue-form' | 'stock-transfer-form' | 'stock-issue-request' | 'stock-issue-approval-queue' | 'stock-issue-approval-detail' | 'stock-return' | 'courier-receipt' | 'non-vehicle-receipt' | 'bike-pickup-receipt' | 'receipt-mode-selection' | 'inventory-reports' | 'invoice-matching' | 'invoice-matching-detail' | 'pending-grns-list' | 'approved-today-list' | 'awaiting-approval-list' | 'po-arrivals-today-list' | 'notifications' | 'warehouse-management' | 'warehouse-detail' | 'bin-management' | 'bin-detail' | 'stock-allocation-to-bin' | 'rental-items';
  data?: string | Document | { docId: string; docName: string } | InventoryItemDetailData | { grnId: string; item: string };
};

interface InventoryProps {
  onBack: () => void;
}

export function Inventory({ onBack }: InventoryProps) {
  const syncCounter = useSyncListener();
  const { user } = useUserContext();
  const [viewState, setViewState] = useState<ViewState>({ type: 'home' });
  const [navigationStack, setNavigationStack] = useState<ViewState[]>([]);

  const getUserName = () => {
    if (user?.firstname && user?.lastname) {
      return `${user.firstname} ${user.lastname}`;
    }
    if (user?.firstname) {
      return user.firstname;
    }
    return 'User';
  };

  // const navigateTo = (newState: ViewState) => {
  //   // Push current state to stack if not home
  //   if (viewState.type !== 'home') {
  //     setNavigationStack(prev => [...prev, viewState]);
  //   }
  //   setViewState(newState);
  // };

  const navigateTo = (newState: ViewState) => {
    // Push current state to stack if not home, and avoid duplicating the top (fixes back showing list twice)
    if (viewState.type !== 'home') {
      setNavigationStack(prev => {
        const top = prev[prev.length - 1];
        const isDuplicate = top?.type === viewState.type && top?.data === viewState.data;
        if (isDuplicate) return prev;
        return [...prev, viewState];
      });
    }
    setViewState(newState);
  };

  const handleBack = () => {
    if (navigationStack.length > 0) {
      // Pop from stack
      const previousState = navigationStack[navigationStack.length - 1];
      setNavigationStack(prev => prev.slice(0, -1));
      setViewState(previousState);
    } else {
      // If stack is empty, go to home or exit
      if (viewState.type === 'home') {
        onBack();
      } else {
        setViewState({ type: 'home' });
      }
    }
  };

  /* ===============================
     HARDWARE / GESTURE BACK
  =============================== */
  useEffect(() => {
    const backAction = () => {
      // If we have navigation history, go back
      if (navigationStack.length > 0) {
        const previousState = navigationStack[navigationStack.length - 1];
        setNavigationStack(prev => prev.slice(0, -1));
        setViewState(previousState);
        return true;
      }

      // If no history, go back to modules screen
      if (viewState.type === 'home') {
        if (onBack) {
          onBack();
          return true;
        }
      } else {
        // If not on home, go to home
        setViewState({ type: 'home' });
        return true;
      }

      return false;
    };

    const handler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => handler.remove();
  }, [viewState, navigationStack, onBack]);

  const handleNavigateToGRNCreation = () => {
    navigateTo({ type: 'grn-creation' });
  };

  const handleGRNComplete = () => {
    setViewState({ type: 'home' });
    setNavigationStack([]);
  };

  const handleNavigateToApprovalQueue = () => {
    navigateTo({ type: 'approval-queue' });
  };

  const handleNavigateToGRNApprovalDetail = (grnId: string) => {
    navigateTo({ type: 'grn-approval-detail', data: grnId });
  };

  const handleNavigateToMaterialInward = () => {
    navigateTo({ type: 'material-inward' });
  };

  const handleNavigateToMaterialInwardDetail = (grnId: string, item: string) => {
    navigateTo({ type: 'material-inward-detail', data: { grnId, item } });
  };

  const handleNavigateToDirectStockList = () => {
    navigateTo({ type: 'direct-stock-list' });
  };

  const handleNavigateToDirectStockEntry = () => {
    navigateTo({ type: 'direct-stock-entry' });
  };

  const handleNavigateToDirectStockDetail = (stockId: string) => {
    navigateTo({ type: 'direct-stock-detail', data: stockId });
  };

  const handleNavigateToDirectStockApproval = (stockId: string) => {
    navigateTo({ type: 'direct-stock-approval', data: stockId });
  };

  const handleNavigateToQualityInspectionList = () => {
    navigateTo({ type: 'quality-inspection-list' });
  };

  const handleNavigateToQualityInspectionEntry = () => {
    navigateTo({ type: 'quality-inspection-entry' });
  };

  const handleNavigateToQualityInspectionEntryList = () => {
    navigateTo({ type: 'quality-inspection-entry-list' });
  };


  const handleNavigateToQualityInspectionDetail = (inspectionId: string) => {
    navigateTo({ type: 'quality-inspection-detail', data: inspectionId });
  };

  const handleNavigateToStoreManagement = () => {
    navigateTo({ type: 'store-management' });
  };

  const handleNavigateToInventoryItemDetail = (data: {
    itemName: string;
    itemId: string;
    closing: number;
    received: number;
    issued: number;
    projectId: string;
    locationId: string;
  }) => {
    navigateTo({ type: 'inventory-item-detail', data });
  };

  const handleNavigateToStockIssueForm = () => {
    navigateTo({ type: 'stock-issue-form' });
  };

  const handleNavigateToStockTransferForm = () => {
    navigateTo({ type: 'stock-transfer-form' });
  };

  const handleNavigateToStockIssueRequest = () => {
    navigateTo({ type: 'stock-issue-request' });
  };

  const handleNavigateToStockIssueApprovalQueue = () => {
    navigateTo({ type: 'stock-issue-approval-queue' });
  };

  const handleNavigateToStockIssueApprovalDetail = (approvalId: string) => {
    navigateTo({ type: 'stock-issue-approval-detail', data: approvalId });
  };

  const handleNavigateToStockReturn = () => {
    navigateTo({ type: 'stock-return' });
  };

  const handleNavigateToCourierReceipt = () => {
    navigateTo({ type: 'courier-receipt' });
  };

  const handleNavigateToNonVehicleReceipt = () => {
    navigateTo({ type: 'non-vehicle-receipt' });
  };

  const handleNavigateToBikePickupReceipt = () => {
    navigateTo({ type: 'bike-pickup-receipt' });
  };

  const handleNavigateToReceiptModeSelection = () => {
    navigateTo({ type: 'receipt-mode-selection' });
  };

  const handleNavigateToInventoryReports = () => {
    navigateTo({ type: 'inventory-reports' });
  };

  const handleNavigateToInvoiceMatching = () => {
    navigateTo({ type: 'invoice-matching' });
  };

  const handleNavigateToInvoiceMatchingDetail = (matchId: string) => {
    navigateTo({ type: 'invoice-matching-detail', data: matchId });
  };

  const handleNavigateToPendingGRNsList = () => {
    navigateTo({ type: 'pending-grns-list' });
  };

  const handleNavigateToApprovedTodayList = () => {
    navigateTo({ type: 'approved-today-list' });
  };

  const handleNavigateToAwaitingApprovalList = () => {
    navigateTo({ type: 'awaiting-approval-list' });
  };

  const handleNavigateToPOArrivalsTodayList = () => {
    navigateTo({ type: 'po-arrivals-today-list' });
  };

  const handleNavigateToNotifications = () => {
    navigateTo({ type: 'notifications' });
  };

  const handleNavigateToWarehouseManagement = () => {
    navigateTo({ type: 'warehouse-management' });
  };

  const handleNavigateToWarehouseDetail = (warehouseId: string) => {
    navigateTo({ type: 'warehouse-detail', data: warehouseId });
  };

  const handleNavigateToBinManagement = () => {
    navigateTo({ type: 'bin-management' });
  };

  const handleNavigateToBinDetail = (binId: string) => {
    navigateTo({ type: 'bin-detail', data: binId });
  };

  const handleNavigateToStockAllocationToBin = (binId: string) => {
    navigateTo({ type: 'stock-allocation-to-bin', data: binId });
  };

  const handleNavigateToRentalMaterials = () => {
    navigateTo({ type: 'rental-items' });
  };

  // Render detail views
  if (viewState.type === 'grn-creation') {
    return <GRNCreation />;
  }

  if (viewState.type === 'approval-queue') {
    return <ApprovalQueue />;
  }

  if (viewState.type === 'grn-approval-detail' && typeof viewState.data === 'string') {
    return <GRNApprovalDetail onBack={handleBack} onApprove={handleGRNComplete} />;
  }

  // if (viewState.type === 'material-inward') {
  //   return <MaterialInward onBack={handleBack} onNavigateToDetail={handleNavigateToMaterialInwardDetail} />;
  // }

  // if (viewState.type === 'material-inward-detail' && typeof viewState.data === 'string') {
  //   return <MaterialInwardDetail grnId={viewState.data} onBack={handleBack} />;
  // }

  if (
    viewState.type === 'material-inward' ||
    viewState.type === 'material-inward-detail'
  ) {
    return (
      <View style={{ flex: 1 }}>
        <MaterialInward
        />

        {viewState.type === 'material-inward-detail' && viewState.data && (() => {
          const d = viewState.data as string | { grnId: string; item: string };
          return (
            <MaterialInwardDetail />
          );
        })()}
      </View>
    );
  }

  if (viewState.type === 'direct-stock-list') {
    return <DirectStockList onBack={handleBack} onNavigateToEntry={handleNavigateToDirectStockEntry} onNavigateToDetail={handleNavigateToDirectStockDetail} onNavigateToApproval={handleNavigateToDirectStockApproval} onNavigateToReceiptModeSelection={handleNavigateToReceiptModeSelection} />;
  }

  if (viewState.type === 'direct-stock-entry') {
    return <DirectStockEntry onBack={handleBack} onSuccess={handleBack} />;
  }

  if (viewState.type === 'direct-stock-detail' && typeof viewState.data === 'string') {
    return <DirectStockDetail onBack={handleBack} onSuccess={handleBack} />;
  }

  if (viewState.type === 'direct-stock-approval' && typeof viewState.data === 'string') {
    return <DirectStockApproval
      // stockId={viewState.data}
      onBack={handleBack}
      onApproveSuccess={() => {
        console.log('Direct stock approved');
        handleBack();
      }}
      onHold={() => {
        console.log('Direct stock held');
        handleBack();
      }}
    />;
  }

  if (viewState.type === 'quality-inspection-list') {
    return <QualityInspectionList />;
  }

  // if (viewState.type === 'quality-inspection-entry') {
  //   return <QualityInspectionEntry onBack={handleBack} onSubmit={handleBack} />;
  // }

  if (viewState.type === 'quality-inspection-entry-list') {
    return <QualityInspectionEntryList onSuccess={handleBack} />;
  }

  if (viewState.type === 'quality-inspection-detail' && typeof viewState.data === 'string') {
    return <QualityInspectionDetail />;
  }

  if (viewState.type === 'store-management') {
    return (
      <StoreManagement
        onNavigateToIssueRequest={handleNavigateToStockIssueRequest}
        onNavigateToIssueRequests={handleNavigateToStockIssueApprovalQueue}
        onNavigateToStockReturn={handleNavigateToStockReturn}
      />
    );
  }

  if (viewState.type === 'inventory-item-detail' && viewState.data && typeof viewState.data === 'object' && 'itemId' in viewState.data && !('docId' in viewState.data)) {
    const detailData = viewState.data as InventoryItemDetailData;
    return (
      <InventoryItemDetail
        itemId={detailData.itemId}
        itemName={detailData.itemName}
        closing={detailData.closing}
        received={detailData.received}
        issued={detailData.issued}
        projectId={detailData.projectId}
        locationId={detailData.locationId}
        onBack={handleBack}
        onIssueStock={() => {
          navigateTo({ type: 'stock-issue-form', data: detailData.itemId });
        }}
        onTransferStock={() => {
          navigateTo({ type: 'stock-transfer-form', data: detailData.itemId });
        }}
      />
    );
  }

  if (viewState.type === 'stock-issue-form') {
    return (
      <StockIssueForm
        itemName={viewState.data as string || ''}
        availableStock={0}
        onBack={handleBack}
        onSubmit={handleBack}
      />
    );
  }

  if (viewState.type === 'stock-transfer-form') {
    return (
      <StockTransferForm
        onBack={handleBack}
        onSubmit={handleBack}
        itemName={viewState.data as string || ''}
        availableStock={0}
      />
    );
  }

  if (viewState.type === 'stock-issue-request') {
    return <StockIssueRequest onBack={handleBack} onSubmit={() => {
      console.log('Stock issue request submitted');
      handleBack();
    }} />;
  }

  if (viewState.type === 'stock-issue-approval-queue') {
    return (
      <StockIssueApprovalQueue
        onBack={handleBack}
        onNavigateToDetail={handleNavigateToStockIssueApprovalDetail}
        onNavigateToNotifications={handleNavigateToNotifications}
      />
    );
  }

  if (viewState.type === 'stock-issue-approval-detail' && typeof viewState.data === 'string') {
    return (
      <StockIssueApprovalDetail
        requestId={viewState.data}
        onBack={handleBack}
        onApprove={handleBack}
        onReject={handleBack}
      />
    );
  }

  if (viewState.type === 'stock-return') {
    return <StockReturn onBack={handleBack} onSubmit={() => {
      console.log('Stock return submitted');
      handleBack();
    }} />;
  }

  if (viewState.type === 'courier-receipt') {
    return <CourierReceipt onBack={handleBack} onComplete={() => handleBack()} />;
  }

  if (viewState.type === 'non-vehicle-receipt') {
    return <NonVehicleReceipt onBack={handleBack} onComplete={() => handleBack()} />;
  }

  if (viewState.type === 'bike-pickup-receipt') {
    return <BikePickupReceipt onBack={handleBack} onComplete={handleBack} />;
  }

  if (viewState.type === 'receipt-mode-selection') {
    return <ReceiptModeSelection
      onBack={handleBack}
      onSelectCourier={handleNavigateToCourierReceipt}
      onSelectNonVehicle={handleNavigateToNonVehicleReceipt}
      onSelectBikePickup={handleNavigateToBikePickupReceipt}
    />;
  }

  if (viewState.type === 'inventory-reports') {
    return <InventoryReports />;
  }

  if (viewState.type === 'invoice-matching') {
    return <InvoiceMatching visible={true} onClose={handleBack} onNavigateToDetail={handleNavigateToInvoiceMatchingDetail} onApply={() => { }} />;
  }

  if (viewState.type === 'invoice-matching-detail' && typeof viewState.data === 'string') {
    return <InvoiceMatchingDetail onApprove={handleBack} onReject={handleBack} />;
  }

  if (viewState.type === 'pending-grns-list') {
    return <PendingGRNsList />;
  }

  if (viewState.type === 'approved-today-list') {
    return <ApprovedTodayList />;
  }

  if (viewState.type === 'awaiting-approval-list') {
    return <AwaitingApprovalList />;
  }

  if (viewState.type === 'po-arrivals-today-list') {
    return <POArrivalsTodayList />;
  }

  if (viewState.type === 'notifications') {
    return (
      <NotificationsList
        onBack={handleBack}
      />
    );
  }

  if (viewState.type === 'warehouse-management') {
    return (
      <WarehouseManagement
        userName="User"
        onBack={handleBack}
        onNavigateToWarehouseDetail={handleNavigateToWarehouseDetail}
        onNavigateToBinManagement={(warehouseId: string) => handleNavigateToBinManagement()}
        onNavigateToStockAllocation={() => handleNavigateToStockAllocationToBin('')}
        onNavigateToInterWarehouseTransfer={() => { }} // TODO: Implement
        onNavigateToWarehouseReports={() => { }} // TODO: Implement
        onNavigateToNotifications={handleNavigateToNotifications}
      />
    );
  }

  if (viewState.type === 'warehouse-detail' && typeof viewState.data === 'string') {
    return (
      <WarehouseDetail
        warehouseId={viewState.data}
        onBack={handleBack}
        onNavigateToBinManagement={() => handleNavigateToBinManagement()}
        onNavigateToBinDetail={handleNavigateToBinDetail}
      />
    );
  }

  if (viewState.type === 'bin-management') {
    return (
      <BinManagement
        warehouseId=""
        onBack={handleBack}
        onNavigateToBinDetail={handleNavigateToBinDetail}
      />
    );
  }

  if (viewState.type === 'bin-detail' && typeof viewState.data === 'string') {
    const binId = viewState.data;
    return (
      <BinDetail
        binId={binId}
        onBack={handleBack}
        onAllocateStock={() => handleNavigateToStockAllocationToBin(binId)}
      />
    );
  }

  if (viewState.type === 'stock-allocation-to-bin') {
    return (
      <StockAllocationToBin
        onBack={handleBack}
        onSuccess={() => {
          console.log('Stock allocation submitted');
          handleBack();
        }}
      />
    );
  }

  if (viewState.type === 'rental-items') {
    return <RentalItems />;
  }

  // Main inventory home view
  return (
    <View style={styles.container}>
      <SiteInventory />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
});

export default function InventoryRoute() {
  const router = useRouter();
  return <Inventory onBack={() => router.back()} />;
}