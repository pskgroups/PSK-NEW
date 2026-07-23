import {
  AlertCircleIcon,
  ArrowLeftIcon,
  BikeIcon,
  CalendarIcon,
  CameraIcon,
  CheckCircle2Icon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  ClockIcon,
  FileTextIcon,
  MailIcon,
  PackageIcon,
  RefreshCwIcon,
  SearchIcon,
  TruckIcon,
  UploadIcon,
  UserIcon,
  XIcon
} from '@/components/svg';
import dayjs from "dayjs";
import { LinearGradient } from 'expo-linear-gradient';


import { Accordion, AccordionItem } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import * as DocumentPicker from 'expo-document-picker';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { ToastContainer, useToast } from '@/components/ui/toast';
import { GRNResultModal } from '@/components/ui/grn-result-modal';
import { useUserContext } from '@/context/UserContext';
import { docuploadAPI, grnCreationAPI, vahanAPI, vahanConsumptionTrackAPI } from '@/services/api/postAPI';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Platform, Pressable } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams, useRouter } from 'expo-router';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import DateTimePicker from '@react-native-community/datetimepicker';


type GRNStep =
  | 'pickup-details'
  | 'vehicle-verification'
  | 'documents-check'
  | 'material-selection-po'
  | 'bulk-material-challan'
  | 'steel-material-challan'
  | 'cement-weighment'
  | 'cement-site-measurement'
  | 'timber-receipt'
  | 'hardware-receipt'
  | 'material-details'
  | 'quality-check'
  | 'review';

interface MaterialItemWithPO {
  id: string;
  materialName: string;
  description: string;
  orderedQty: number;
  unit: string;
  receivedQty: number;
  balanceQty: number;
  unitPrice: number;
  poId: string;
  poNumber: string;
  vendor: string;
  poDate: string;
  projId: string;
  branchId: string;
  partyId: string;
}

interface SelectedMaterialItem extends MaterialItemWithPO {
  receivingQty?: string;
  rejectedQty?: string;
  qualityStatus?: 'approved' | 'rejected';
  qualityRemarks?: string;
  qcRequired?: 'Yes' | 'No';
  qcLocation?: string;
  qcLocationId?: string;
}

interface VehicleInfo {
  registrationNumber: string;
  ownerName: string;
  vehicleClass: string;
  fuelType: string;
  makerModel: string;
  registrationDate: string;
  vehicleCategory: string;
  permanentAddress: string;
  status: 'verified' | 'not-found' | 'pending';
}

interface DocumentStatus {
  ewayBill: { uploaded: boolean; number: string; validity: string };
  deliveryBill: { uploaded: boolean; number: string };
  weighbridgeSlip: { uploaded: boolean };
}

interface ReceivingLocation {
  id: string;
  locationId: string;
}

interface QCLocation {
  id: string;
  locationId: string;
}

function PrimaryButton({
  children,
  onPress,
  disabled,
  variant = 'primary',
}: {
  children: React.ReactNode;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'green' | 'gray' | 'ghost';
}) {
  const bg =
    variant === 'green'
      ? styles.btnGreen
      : variant === 'gray'
        ? styles.btnGray
        : variant === 'ghost'
          ? styles.btnGhost
          : styles.btnPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        bg,
        disabled && styles.btnDisabled,
        pressed && !disabled && { opacity: 0.9 },
      ]}
    >
      {typeof children === 'string' ? (
        <Text style={styles.btnText}>{children}</Text>
      ) : (
        <View style={styles.btnRow}>{children}</View>
      )}
    </Pressable>
  );
}
type MaterialCategory =
  | 'bulk-material'
  | 'steel'
  | 'cement-bulker'
  | 'cement-bags'
  | 'timber'
  | 'hardware';

interface MaterialItem {
  id: string;
  poNumber: string;
  vendor: string;
  category: MaterialCategory;
  name: string;
  specification: string;
  orderedQty: number;
  unit: string;
  receivedQty: number;
}
interface POData {
  poNumber: string;
  vendor: string;
  poDate: string;
  items: MaterialItem[];
}

interface QualityCheckData {
  dimensionsCheck: boolean;
  damageCheck: boolean;
  brandVerification: boolean;
  quantityVerification: boolean;
  photoDocumentation: boolean;
  remarks: string;
}
const getCurrentDate = () => {
  const today = new Date();
  const day = String(today.getDate()).padStart(2, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const year = today.getFullYear();
  return `${day}/${month}/${year}`;
};
const getYearStartDate = () => {
  const today = new Date(); // current date
  const yearStart = new Date(today.getFullYear(), 0, 1); // Jan 1st
  const dd = String(yearStart.getDate()).padStart(2, "0");
  const mm = String(yearStart.getMonth() + 1).padStart(2, "0");
  const yyyy = yearStart.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};
export default function BikePickUpDetails() {
  const insets = useSafeAreaInsets();
  const [selectedLocation, setSelectedLocation] = useState<string>("");
  const [address, setAddress] = useState<string>("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [expectedDate, setExpectedDate] = useState(getCurrentDate());
  const [activePickerField, setActivePickerField] = useState<'start' | 'end' | null>(null);
  const [startDate, setStartDate] = useState(getYearStartDate());
  const [endDate, setEndDate] = useState(getCurrentDate());
  const [pickupTime, setPickupTime] = useState("10:30 AM");
  const [showTimePicker, setShowTimePicker] = useState(false);

  const params = useLocalSearchParams<{
    id?: string;
    registrationNumber?: string;
    vehicleType?: string;
    vehicleStatus?: string;
    visitCount?: string;
    lastVisit?: string;
    ownerName?: string;
    ownerPhone?: string;
    registrationDate?: string;
    vehicleCategory?: string;
    permanentAddress?: string;
  }>();
  console.log("Received params:", params)
  const vehicleType = params.vehicleType === "2-wheeler" ? "2-wheeler" : "4-wheeler";
  const vehicleStatus = params.vehicleStatus === "non-grn" ? "non-grn" : "grn";

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);

    if (selectedTime) {
      const formattedTime = selectedTime.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });

      setPickupTime(formattedTime);
    }
  };
  const parseDDMMYYYY = (dateStr: string) => {
    const [dd, mm, yyyy] = dateStr.split("-");
    return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  };
  const handleDateSelect = (date: string) => {
    const [year, month, day] = date.split("-");
    const formattedDate = `${day}-${month}-${year}`;
    if (activePickerField === 'start') {
      if (endDate) {
        const newStart = parseDDMMYYYY(formattedDate);
        const existingEnd = parseDDMMYYYY(endDate);

        if (newStart > existingEnd) {
          alert("Start date cannot be after end date");
          return;
        }
      }
      setStartDate(formattedDate);
    }
    if (activePickerField === 'end') {
      if (startDate) {
        const newEnd = parseDDMMYYYY(formattedDate);
        const existingStart = parseDDMMYYYY(startDate);

        if (newEnd < existingStart) {
          alert("End date cannot be before start date");
          return;
        }
      }
      setEndDate(formattedDate);
    }
    setShowDatePicker(false);
    setActivePickerField(null);
  };

  return (
    <View style={[styles.container,]}>

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeftIcon width={22} height={22} color='#FFFFFF' />
        </TouchableOpacity>

        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.title}>Bike/Two-Wheeler Pickup</Text>
          <Text style={styles.subtitle}>Staff collection receipt</Text>
        </View>


      </View>


      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
      >
        <>
          <Card style={styles.infoCard}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <BikeIcon width={28} height={28} />

              <View style={{ marginLeft: 10, flex: 1 }}>
                <Text style={styles.infoTitle}>
                  Bike/Two-Wheeler Pickup
                </Text>

                <Text style={styles.infoDesc}>
                  This mode is for consignments picked up by staff using bike/scooter.
                  Vehicle & staff details act as proof of pickup.
                </Text>
              </View>
            </View>
          </Card>

          <Card style={[styles.card, { marginTop: 16 }]}>
            <Text style={styles.sectionTitle}>
              Pickup Location Details
            </Text>

            <View style={styles.field}>
              <Text style={styles.label}>
                Pickup Location *
              </Text>

              <TouchableOpacity style={styles.dropdown}>
                <Text
                  style={
                    selectedLocation
                      ? styles.value
                      : styles.placeholder
                  }
                >
                  {selectedLocation || "Select pickup location"}
                </Text>

                <ChevronDownIcon width={18} height={18} />
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Pickup Address
              </Text>

              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Enter complete address..."
                placeholderTextColor="#9CA3AF"
                style={styles.textArea}
                multiline
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Courier Service Name
              </Text>

              <Input placeholder="Name of Courier Service" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Consignment No.
              </Text>

              <Input placeholder="Consignment #" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                AWB No.
              </Text>

              <Input placeholder="AWB #" />
            </View>
          </Card>

          <Card style={[styles.card, { marginTop: 16 }]}>
            <View style={styles.field}>
              <Text style={styles.label}>
                Staff Name *
              </Text>

              <Input placeholder="Staff Name" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Role / Designation
              </Text>

              <Input placeholder="Site Engineer, Supervisor, etc." />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Employee ID
              </Text>

              <Input placeholder="Emp ID" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Contact Number
              </Text>

              <Input placeholder="+91 XXXXXXXXXX" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Bike/Two-Wheeler Number *
              </Text>

              <Input placeholder="TN 01 AB 1234" value={params.registrationNumber} />
            </View>
          </Card>

          <Card style={[styles.card, styles.sectionCard]}>
            <Text style={styles.sectionTitle}>
              Pickup Schedule
            </Text>

            <View style={styles.field}>
              <Text style={styles.label}>
                Pickup Date *
              </Text>

              <TouchableOpacity
                style={styles.datePickerButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={styles.dateText}>
                  {expectedDate || "Select pickup date"}
                </Text>

                <CalendarIcon
                  width={18}
                  height={18}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>

            <DatePickerModal
              visible={showDatePicker}
              onClose={() => setShowDatePicker(false)}
              onSelect={(date) => {
                const [year, month, day] = date.split('-');
                setExpectedDate(`${day}/${month}/${year}`);
                setShowDatePicker(false);
              }}
              selectedDate={
                expectedDate
                  ? (() => {
                    const [day, month, year] =
                      expectedDate.split('/');
                    return `${year}-${month}-${day}`;
                  })()
                  : undefined
              }
              minimumDate={new Date()}
            />

            <View style={styles.field}>
              <Text style={styles.label}>
                Pickup Time *
              </Text>

              <TouchableOpacity
                style={styles.datePickerButton}
                onPress={() => setShowTimePicker(true)}
              >
                <Text style={styles.dateText}>
                  {pickupTime || "Select pickup time"}
                </Text>

                <ClockIcon
                  width={18}
                  height={18}
                  color="#6B7280"
                />
              </TouchableOpacity>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Party Name
              </Text>

              <Input placeholder="Name of Sender/supplier" />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>
                Remarks
              </Text>

              <Input placeholder="Any additional info about the pickup" />
            </View>
          </Card>
        </>
        {showTimePicker && (
          <DateTimePicker
            value={new Date()}
            mode="time"
            display={
              Platform.OS === 'ios'
                ? 'spinner'
                : 'default'
            }
            onChange={onTimeChange}
          />
        )}
      </ScrollView>

      {/* FOOTER BUTTON */}
      {/* FOOTER BUTTON */}
      <View style={styles.footer}>
        <Button
          style={styles.continueButton}
          onPress={() => {
            router.push({
              // pathname:"/(inventory)/(grn)/(bikepickup)/BikePickUpDetails",
              pathname: "/(inventory)/(grn)/GRNCreation",
              params: {
                id: params.id ?? "",
                registrationNumber: params.registrationNumber ?? "",
                vehicleType,
                vehicleStatus,
                ownerName: params.ownerName ?? "",
                ownerPhone: params.ownerPhone ?? "",
                registrationDate: params.registrationDate ?? "",
                vehicleCategory: params.vehicleCategory ?? "",
                permanentAddress: params.permanentAddress ?? "",
                receiptMode: "bike",

                // ✅ ADD THIS
                step: "documents-check",
              },
            });
          }}
        >
          <Text style={styles.continueButtonText}>
            Continue
          </Text>
        </Button>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F8FB",
  },
  dateRow: { flexDirection: "row", gap: 8, },
  dateInput: { flex: 1, overflow: 'visible', backgroundColor: 'red' },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#0B3A82",
  },

  title: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },

  subtitle: {
    color: "#CFE3FF",
    fontSize: 12,
    marginTop: 2,
  },

  stepBadge: {
    backgroundColor: "#004080",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },

  stepText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "400",
  },

  progressContainer: {
    backgroundColor: "#0B3A82",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },

  progressTrack: {
    height: 6,
    backgroundColor: "#2B5FB8",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: 6,
    backgroundColor: "#22C55E",
  },

  infoCard: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    borderColor: "#BFDBFE",
  },

  infoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E3A8A",
  },

  infoDesc: {
    fontSize: 12,
    color: "#3B82F6",
    marginTop: 4,
    lineHeight: 16,
  },
  footer: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 10,
  },
  sectionCard: {
    marginTop: 16,
  },

  datePickerButton: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
  },

  dateText: {
    fontSize: 14,
    color: "#111827",
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    gap: 14,
    borderWidth: 1,
    borderColor: "#EEF2F7",

    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 2,
    },

    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
    color: "#111827",
  },

  field: {
    gap: 8,
  },

  label: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "600",
  },

  dropdown: {
    height: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    backgroundColor: "#fff",
  },

  textArea: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    padding: 14,
    textAlignVertical: "top",
    backgroundColor: "#fff",
    fontSize: 14,
    color: "#111827",
  },

  value: {
    color: "#111827",
  },

  placeholder: {
    color: "#9CA3AF",
  },


  continueButton: {
    height: 48,
    backgroundColor: '#003366',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  continueButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    height: 48,
    backgroundColor: '#059669',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
  },

  backButton: {
    height: 48,
    paddingHorizontal: 24,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backButtonText: {
    color: '#111827',
    fontWeight: '600',
  },

  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  addButton: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },

  addButtonText: {
    color: '#1D4ED8',
    fontWeight: '600',
    fontSize: 13,
  },

  itemCard: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 14,
    marginTop: 14,
  },

  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },

  qtyRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-end',
  },

  unitBox: {
    height: 48,
    minWidth: 70,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
  },

  unitText: {
    fontWeight: '600',
    color: '#374151',
  },
  btn: {
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  btnPrimary: {
    backgroundColor: '#003366',
  },
  btnGreen: {
    backgroundColor: '#059669',
  },
  btnGray: {
    backgroundColor: '#E5E7EB',
  },
  btnGhost: {
    backgroundColor: 'transparent',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});