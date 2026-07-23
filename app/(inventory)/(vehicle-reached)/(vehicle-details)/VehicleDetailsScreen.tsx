import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, StatusBar, Platform, BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircleIcon, ArrowLeftIcon, BikeIcon, CheckCircleIcon, FileTextIcon, ShieldIcon, TruckIcon } from '@/components/svg';
import { initDB, selectByKey } from '@/services/sqlitedb/db';

interface VehicleRecord {
  id: string;
  registrationNumber: string;
  vehicleType: '2-wheeler' | '4-wheeler';
  vehicleStatus: 'non-grn' | 'grn';
  driverName?: string;
  driverPhone?: string;
  visitCount: number;
  lastVisit: string;
  hasActiveGRN?: boolean;
  grnNumber?: string;
}

interface VehicleDetailsProps {
  vehicle: VehicleRecord;
  onBack: () => void;
  onStartGRN?: (vehicle: VehicleRecord) => void;
}

export default function VehicleDetails() {
  const router = useRouter();
  const params = useLocalSearchParams<{ vehicle?: string }>();
  const parsedVehicle = React.useMemo<VehicleRecord | null>(() => {
    if (!params.vehicle || typeof params.vehicle !== 'string') return null;
    try {
      return JSON.parse(params.vehicle) as VehicleRecord;
    } catch {
      return null;
    }
  }, [params.vehicle]);

  const [vehicleDetails, setVehicleDetails] = useState<VehicleRecord | null>(parsedVehicle);
  const [isLoading, setIsLoading] = useState(true);

  const fetchVehicleDetails = useCallback(async () => {
    if (!parsedVehicle) return;

    try {
      setIsLoading(true);
      await initDB();

      const mappedStatus = parsedVehicle.vehicleStatus === 'grn' ? 'GRN' : 'Non-GRN';
      const mappedType = parsedVehicle.vehicleType === '4-wheeler' ? 'Four Wheeler' : 'Two Wheeler';

      const results = selectByKey('select_vehicle_entry_grn_detail', [
        parsedVehicle.registrationNumber,
        mappedStatus,
        mappedType
      ]);
      console.log('✅ [VehicleDetails] Vehicle details:', results);

      if (results && results.length > 0) {
        const row = results[0];
        setVehicleDetails({
          ...parsedVehicle,
          visitCount: Number(row.totalvisit || 0),
          lastVisit: row.lastdate || parsedVehicle.lastVisit,
          vehicleType: row.vehicletype === 'Two Wheeler' ? '2-wheeler' : '4-wheeler',
          vehicleStatus: row.grntype === 'Non-GRN' ? 'non-grn' : 'grn',
        });
      }
    } catch (error) {
      console.error('❌ [VehicleDetails] Error fetching vehicle details:', error);
    } finally {
      setIsLoading(false);
    }
  }, [parsedVehicle]);

  useEffect(() => {
    fetchVehicleDetails();
  }, [fetchVehicleDetails]);

  const [onStartGRN, setOnStartGRN] = useState<VehicleRecord | null>(parsedVehicle);

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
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



  if (!vehicleDetails) {
    return (
      <View style={styles.screen}>
        <StatusBar barStyle="light-content" backgroundColor="#003366" />
        <View style={styles.header}>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.8}>
              <ArrowLeftIcon color="#fff" width={24} height={24} />
            </TouchableOpacity>
            <View style={styles.headerInfo}>
              <Text style={styles.headerTitle}>Vehicle Details</Text>
              <Text style={styles.headerSub}>No vehicle data found</Text>
            </View>
          </View>
        </View>
        <View style={styles.emptyWrap}>
          <ShieldIcon color="#9CA3AF" width={42} height={42} />
          <Text style={styles.emptyTitle}>Vehicle not found</Text>
          <TouchableOpacity style={styles.backToListBtn} onPress={() => router.back()}>
            <Text style={styles.backToListText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  const isTwoWheeler = vehicleDetails.vehicleType === '2-wheeler';
  const isNonGrn = vehicleDetails.vehicleStatus === 'non-grn';
  const isFourWheeler = vehicleDetails.vehicleType === '4-wheeler';

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#003366" />

      <View style={styles.header}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.8}>
            <ArrowLeftIcon color="#fff" width={24} height={24} />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>{vehicleDetails.registrationNumber}</Text>
            <Text style={styles.headerSub}>Vehicle Details</Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.overviewRow}>
            <View style={[styles.iconWrap, { backgroundColor: isTwoWheeler ? '#DBEAFE' : '#EDE9FE' }]}>
              {isTwoWheeler ? <BikeIcon color="#2563EB" width={32} height={32} /> : <TruckIcon color="#7C3AED" width={32} height={32} />}
            </View>

            <View style={styles.flex1}>
              <View style={styles.typeStatusRow}>
                <Text style={styles.vehicleType}>{vehicleDetails.vehicleType}</Text>
                <View style={[styles.statusPill, isNonGrn ? styles.statusNonGrn : styles.statusGrn]}>
                  {isNonGrn ? <CheckCircleIcon color="#15803D" width={14} height={14} /> : <AlertCircleIcon color="#B45309" width={14} height={14} />}
                  <Text style={[styles.statusText, isNonGrn ? styles.statusNonGrnText : styles.statusGrnText]}>
                    {isNonGrn ? 'Non-GRN Vehicle' : 'GRN Vehicle'}
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View>
                  <Text style={styles.statLabel}>Total Visits</Text>
                  <Text style={styles.statValue}>{vehicleDetails.visitCount}</Text>
                </View>
                <View>
                  <Text style={styles.statLabel}>Last Visit</Text>
                  <Text style={styles.statValue}>
                    {vehicleDetails.lastVisit && vehicleDetails.lastVisit !== 'None'
                      ? new Date(vehicleDetails.lastVisit).toLocaleDateString()
                      : 'N/A'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {onStartGRN && isFourWheeler ? (
          <View
            style={[
              styles.card,
              styles.grnCard,
              isNonGrn ? styles.grnCardBlue : styles.grnCardAmber,
            ]}
          >
            {!isNonGrn ? (
              <View style={styles.grnInfoRow}>
                <AlertCircleIcon color="#D97706" width={20} height={20} />
                <View style={styles.flex1}>
                  <Text style={styles.grnInfoTitle}>GRN Commercial Vehicle</Text>
                  <Text style={styles.grnInfoBody}>
                    This commercial vehicle is marked as GRN vehicle. Please proceed to create GRN for material receipt.
                  </Text>
                </View>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.grnButton, isNonGrn ? styles.grnButtonBlue : styles.grnButtonAmber]}
              onPress={() => {
                setOnStartGRN(vehicleDetails);
                router.push({
                  pathname: '/(inventory)/(vehicle-reached)/(vehicle-details)/POSelectionScreen',
                  params: {
                    vehicle: JSON.stringify(vehicleDetails),
                    receiptMode: 'vehicle',
                  },
                });
              }}
              activeOpacity={0.9}
            >
              <FileTextIcon color={isNonGrn ? '#fff' : '#003366'} width={20} height={20} />
              <Text style={[styles.grnButtonText, isNonGrn ? styles.grnButtonTextBlue : styles.grnButtonTextAmber]}>
                {isNonGrn ? 'Start New GRN' : 'Start GRN Process'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.grnHint}>GRN is available for commercial vehicles only</Text>
          </View>
        ) : null}

        {isTwoWheeler ? (
          <View style={[styles.card, styles.twoWheelerInfo]}>
            <View style={styles.grnInfoRow}>
              <BikeIcon color="#2563EB" width={20} height={20} />
              <View style={styles.flex1}>
                <Text style={styles.twoWheelerTitle}>2-Wheeler Entry</Text>
                <Text style={styles.twoWheelerBody}>
                  This is a 2-wheeler entry. GRN creation is only available for commercial vehicles (4-wheelers) delivering materials to the site.
                </Text>
              </View>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

// export default function VehicleDetailsScreen() {
//   const router = useRouter();
//   const params = useLocalSearchParams<{ vehicle?: string }>();

//   const parsedVehicle = React.useMemo<VehicleRecord | null>(() => {
//     if (!params.vehicle || typeof params.vehicle !== 'string') return null;
//     try {
//       return JSON.parse(params.vehicle) as VehicleRecord;
//     } catch {
//       return null;
//     }
//   }, [params.vehicle]);

//   if (!parsedVehicle) {
//     return (
//       <View style={styles.screen}>
//         <StatusBar barStyle="light-content" backgroundColor="#003366" />
//         <View style={styles.header}>
//           <View style={styles.headerRow}>
//             <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.8}>
//               <ArrowLeftIcon color="#fff" width={24} height={24} />
//             </TouchableOpacity>
//             <View style={styles.headerInfo}>
//               <Text style={styles.headerTitle}>Vehicle Details</Text>
//               <Text style={styles.headerSub}>No vehicle data found</Text>
//             </View>
//           </View>
//         </View>
//         <View style={styles.emptyWrap}>
//           <ShieldIcon color="#9CA3AF" width={42} height={42} />
//           <Text style={styles.emptyTitle}>Vehicle not found</Text>
//           <TouchableOpacity style={styles.backToListBtn} onPress={() => router.back()}>
//             <Text style={styles.backToListText}>Go Back</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     );
//   }

//   return (
//     <VehicleDetails
//       vehicle={parsedVehicle}
//       onBack={() => router.back()}
//       onStartGRN={(vehicle) =>
//         // router.push({
//         //   pathname: '/grn-creation',
//         //   params: { vehicleData: JSON.stringify(vehicle) },
//         // })
//       }
//     />
//   );
// }

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F9FAFB' },
  header: {
    backgroundColor: '#003366',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 8 : 44,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backButton: { padding: 4, borderRadius: 8 },
  headerInfo: { flex: 1 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '600', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  content: { padding: 16, gap: 16, paddingBottom: 28 },
  card: { backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: '#E5E7EB', padding: 16 },
  overviewRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  iconWrap: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  flex1: { flex: 1 },
  typeStatusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 10 },
  vehicleType: { fontSize: 14, fontWeight: '500', color: '#4B5563' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  statusNonGrn: { backgroundColor: '#DCFCE7' },
  statusGrn: { backgroundColor: '#FEF3C7' },
  statusText: { fontSize: 13, fontWeight: '500' },
  statusNonGrnText: { color: '#15803D' },
  statusGrnText: { color: '#B45309' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  statLabel: { fontSize: 12, color: '#6B7280' },
  statValue: { fontSize: 15, fontWeight: '600', color: '#111827', marginTop: 2 },
  grnCard: { borderWidth: 2 },
  grnCardAmber: { backgroundColor: '#FFFBEB', borderColor: '#FCD34D' },
  grnCardBlue: { backgroundColor: '#EFF6FF', borderColor: '#93C5FD' },
  grnInfoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 12 },
  grnInfoTitle: { fontSize: 13, fontWeight: '600', color: '#78350F' },
  grnInfoBody: { fontSize: 12, color: '#B45309', marginTop: 4, lineHeight: 17 },
  grnButton: {
    height: 48,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  grnButtonBlue: { backgroundColor: '#003366' },
  grnButtonAmber: { backgroundColor: '#FFC107' },
  grnButtonText: { fontSize: 16, fontWeight: '600' },
  grnButtonTextBlue: { color: '#fff' },
  grnButtonTextAmber: { color: '#003366' },
  grnHint: { fontSize: 12, color: '#6B7280', textAlign: 'center', marginTop: 10 },
  twoWheelerInfo: { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
  twoWheelerTitle: { fontSize: 13, fontWeight: '600', color: '#1E3A8A' },
  twoWheelerBody: { fontSize: 12, color: '#1D4ED8', marginTop: 4, lineHeight: 17 },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: '#374151' },
  backToListBtn: { marginTop: 8, backgroundColor: '#003366', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 8 },
  backToListText: { color: '#fff', fontWeight: '600' },
});
