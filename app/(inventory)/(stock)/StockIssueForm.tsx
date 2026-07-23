import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CameraIcon,
  TrendingDownIcon,
  UploadIcon,
  UserIcon,
  XIcon
} from '@/components/svg';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Dropdown from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { router, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, BackHandler, Image, Modal, Platform, TextInput as RNTextInput, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { docuploadAPI, stockIssueAPI } from '@/services/api/postAPI';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { useUserContext } from '@/context/UserContext';
import { selectByKey } from '@/services/sqlitedb/db';
import { ensureLocationEnabled } from '@/utils/location';


interface StockIssueFormProps {
  onBack?: () => void;
  onSubmit?: () => void;
  itemName?: string;
  availableStock?: number;
}

interface BatchOption {
  id: string;
  batchId: string;
  location: string;
  available: number;
  unit: string;
}



interface RefNo {
  omissuebasicid: string;
  docid: string;
  docdate: string;
}

interface RefNo {
  OMISSUEBASICID: string;
  DOCID: string;
  DOCUMENTDATE: string;
  REQUESTQTY: string;
  EMPID: string;
  OMISSUEDETAILID: string
}

interface Employee {
  empmastid: string;
  empname: string;
}

interface DropdownOption {
  label: string;
  value: string;
}

export default function StockIssueForm({ onBack, onSubmit, availableStock, itemName: propItemName }: StockIssueFormProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUserContext();

  const { itemName: paramItemName, itemId, closing, received, issued, projectId, locationId } = useLocalSearchParams();
  const displayName = propItemName || (paramItemName as string) || 'Stock Issue';
  const [displayStock, setDisplayStock] = useState(
    availableStock !== undefined ? availableStock : Number(closing) || 0
  );
  const [displayUnit, setDisplayUnit] = useState('MT');
  console.log('displayName', displayName);
  console.log('itemId', itemId);
  console.log('closing', closing);
  console.log('received', received);
  console.log('issued', issued);
  console.log('projectId', projectId);
  console.log('locationId', locationId);
  const { branchId } = useLocalSearchParams();
  console.log('branchId', branchId);

  const [selectedBatch, setSelectedBatch] = useState('');
  const [quantity, setQuantity] = useState('');
  // const [rate, setRate] = useState('');


  const [issueTo, setIssueTo] = useState('');
  const [workOrderNo, setWorkOrderNo] = useState('');
  const [selectedRefData, setSelectedRefData] = useState<RefNo | null>(null);
  const [projectArea, setProjectArea] = useState('');
  const [requestedBy, setRequestedBy] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [purpose, setPurpose] = useState('');
  const [remarks, setRemarks] = useState('');
  const [issuePhoto, setIssuePhoto] = useState<{ uri: string; name: string; type: 'camera' | 'document' } | null>(null);
  const [personPhoto, setPersonPhoto] = useState<{ uri: string; name: string; type: 'camera' | 'document' } | null>(null);
  const [photoPickerTarget, setPhotoPickerTarget] = useState<'issue' | 'person' | null>(null);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);


  const [toLocations, setToLocations] = useState<DropdownOption[]>([]);
  const [workOrders, setWorkOrders] = useState<DropdownOption[]>([]);
  const [allRefDatas, setAllRefDatas] = useState<RefNo[]>([]);
  const [itemQuantity, setItemQuantity] = useState(0);

  useEffect(() => {
    if (!user?.mailid || !user?.rolename || !projectId || !locationId || !itemId) {
      return;
    }

    const pid = Array.isArray(projectId) ? projectId[0] : projectId;
    const lid = Array.isArray(locationId) ? locationId[0] : locationId;
    const iid = Array.isArray(itemId) ? itemId[0] : itemId;

    try {
      const rows = selectByKey('select_stock_issue_Unit_list', [
        user.mailid,
        user.rolename,
        user.rolename,
        user.mailid,
        pid,
        lid,
      ]) as { ID?: string; id?: string; CLOSING?: number; closing?: number; UNIT?: string; unit?: string }[];

      const match = rows?.find((row) => String(row.ID ?? row.id) === String(iid));
      if (match) {
        setDisplayStock(Number(match.CLOSING ?? match.closing) || 0);
        setDisplayUnit(String(match.UNIT ?? match.unit ));
      }
    } catch (error) {
      console.error('Error fetching stock unit:', error);
    }
  }, [user?.mailid, user?.rolename, projectId, locationId, itemId]);

  useEffect(() => {
    if (projectId) {
      const pid = Array.isArray(projectId) ? projectId[0] : projectId;
      const results = selectByKey('select_stock_issue_tolocation', [pid]);
      if (results && results.length > 0) {
        setToLocations(results.map((item: any) => ({
          label: item.LOCID || 'Unknown Location',
          value: item.LOCDETAILSID ? String(item.LOCDETAILSID) : ''
        })));
      }
    }
  }, [projectId]);

  useEffect(() => {
    if (branchId && locationId && issueTo && itemId) {
      const bid = Array.isArray(branchId) ? branchId[0] : branchId;
      const fid = Array.isArray(locationId) ? locationId[0] : locationId;
      const tid = issueTo;
      const iid = Array.isArray(itemId) ? itemId[0] : itemId;

      console.log('Ref Nos with:', { bid, fid, tid, iid });

      const results = selectByKey('select_stock_issue_refno', [bid, fid, tid, iid]) as RefNo[];

      console.log('Ref No Results:', results);
      if (results && results.length > 0) {
        setAllRefDatas(results);
        setWorkOrders(results.map((item, index) => ({
          label: `${item.DOCID} - ${item.REQUESTQTY}` || 'Unknown Order',
          value: item.OMISSUEBASICID || ''
        })));
      } else {
        setAllRefDatas([]);
        setWorkOrders([]);
      }
    } else {
      setAllRefDatas([]);
      setWorkOrders([]);
    }
  }, [branchId, locationId, issueTo, itemId]);

  // useEffect(() => {
  //   if (projectId) {
  //     setEmployees([]);
  //     setSelectedEmployeeId('');
  //     setRequestedBy('');
  //     return;
  //   }
  //   try {

  //     const rows = selectByKey('select_stock_issue_Employee_request_By_filter', [projectId]) as Employee[];
  //     console.log('rows', rows);
  //     setEmployees(rows ?? []);
  //     if (rows && rows.length > 0) {
  //       setSelectedEmployeeId(String(rows[0].empmastid));
  //       setRequestedBy(rows[0].empname);
  //     }
  //   } catch (error) {
  //     console.error('Error fetching employees:', error);
  //     setEmployees([]);
  //   }
  // }, [projectId]);

  useEffect(() =>{
    getEmployees();
  },[]);

  const getEmployees = () => {
    const rows = selectByKey('select_stock_issue_Employee_request_By_filter', [projectId]) as Employee[];
    setEmployees(rows ?? []);
  };

  useEffect(() => {
    const backAction = () => {
      if (router.canGoBack()) {
        router.back();
        return true;
      }
      return false;
    };
    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      backAction
    );
    return () => backHandler.remove();
  }, []);

  const batches: BatchOption[] = [
    { id: '1', batchId: 'B-12', location: 'Warehouse A', available: 64, unit: 'MT' },
    { id: '2', batchId: 'B-11', location: 'Yard 1', available: 38.5, unit: 'MT' },
    { id: '3', batchId: 'B-10', location: 'Warehouse B', available: 22.5, unit: 'MT' }
  ];

  const selectedBatchData = batches.find(b => b.id === selectedBatch);

  const formatDocDate = (dateString: string) => {
    const d = new Date(dateString);

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);

    return `${day}-${month}-${year}`;
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    Alert.alert(type === 'success' ? 'Success' : 'Error', message);
  };

  const addPhoto = (photo: { uri: string; name: string; type: 'camera' | 'document' }, target: 'issue' | 'person') => {
    if (target === 'person') {
      setPersonPhoto(photo);
    } else {
      setIssuePhoto(photo);
    }
  };

  const captureLocationForCamera = async (): Promise<{
    latitude: number;
    longitude: number;
  } | null> => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();

      if (status !== 'granted') {
        const { status: requestStatus } =
          await Location.requestForegroundPermissionsAsync();
        if (requestStatus !== 'granted') {
          console.warn('Location permission denied');
          return null;
        }
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      setLatitude(coords.latitude);
      setLongitude(coords.longitude);
      return coords;
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  };

  const handlePhotoCameraSelect = async () => {
    const target = photoPickerTarget;
    setPhotoPickerTarget(null);
    if (!target) return;
    try {
      const networkState = await NetInfo.fetch();
      const isOnline = networkState.isConnected ?? false;

      if (isOnline) {
        const cameraLocation = await captureLocationForCamera();
        if (!cameraLocation) {
          const locationEnabled = await ensureLocationEnabled();
          if (!locationEnabled) return;
          showToast('Could not get your location. Please enable location and try again.', 'error');
          return;
        }
      }

      const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
      if (cameraStatus.status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant camera permissions to take photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const fileName = `StockIssue_${Date.now()}.jpg`;
        addPhoto({ uri: asset.uri, name: fileName, type: 'camera' }, target);
      }
    } catch (error) {
      console.log('Camera Error:', error);
      Alert.alert('Error', 'Unable to capture photo. Please try again.');
    }
  };

  const handlePhotoGallerySelect = async () => {
    const target = photoPickerTarget;
    setPhotoPickerTarget(null);
    if (!target) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant media library permissions to select files.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      const fileName = asset.fileName || `StockIssue_${Date.now()}.jpg`;
      addPhoto({ uri: asset.uri, name: fileName, type: 'camera' }, target);
    }
  };

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const handlePhotoPdfSelect = async () => {
    const target = photoPickerTarget;
    setPhotoPickerTarget(null);
    if (!target) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (!result.canceled && result.assets?.length > 0) {
        const asset = result.assets[0];
        if (asset.size && asset.size > MAX_FILE_SIZE) {
          const sizeMB = (asset.size / (1024 * 1024)).toFixed(2);
          Alert.alert('File Too Large', `Selected file is ${sizeMB} MB.\nMaximum allowed size is 5MB.`);
          return;
        }
        const fileUri = Platform.OS === 'android' ? asset.uri : asset.uri.replace('file://', '');
        addPhoto({ uri: fileUri, name: asset.name || `StockIssue_${Date.now()}.pdf`, type: 'document' }, target);
      }
    } catch (error) {
      console.log('PDF Pick Error:', error);
      Alert.alert('Error', 'Unable to select document.');
    }
  };

  const handleSubmit = async () => {
    // Check if location is enabled
    const isLocationEnabled = await ensureLocationEnabled();
    if (!isLocationEnabled) return;

    // Validation
    // if (!selectedBatch) {
    //   showToast('Please select a batch', 'error');
    //   return;
    // }
    if (!quantity || parseFloat(quantity) <= 0) {
      showToast('Please enter valid quantity', 'error');
      return;
    }
    // if (selectedBatchData && parseFloat(quantity) > selectedBatchData.available) {
    //   showToast('Quantity exceeds available stock', 'error');
    //   return;
    // }
    if (!issueTo) {
      showToast('Please select issue to location', 'error');
      return;
    }
    if (!workOrderNo) {
      showToast('Please select ref number', 'error');
      return;
    }
    if (!selectedEmployeeId) {
      showToast('Please select requested by field', 'error');
      return;
    }

    const now = new Date();
    const created_on_iso = now.toISOString().slice(0, 19).replace("T", " ");
    const ist = now.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour12: false,
    });

    const [datePart] = created_on_iso.split(" ");
    const timePart = ist.split(", ")[1] || "";
    const [year, month, day] = datePart.split("-");
    const shortYear = year.slice(-2); // Use 2-digit year to match SQL TO_DATE 'DD-MM-YY'

    // const created_on = `${day}/${month}/${shortYear}  ${timePart}`;
    const created_on = `${day}/${month}/${year} ${timePart}`;

    const docdate = `${day}-${month}-${shortYear}`;
    console.log("selectedRefData?.DOCUMENTDATE", selectedRefData?.DOCUMENTDATE)
    const prodorddate = selectedRefData?.DOCUMENTDATE ? formatDocDate(selectedRefData?.DOCUMENTDATE) : "";

    console.log('remarks state at submit:', JSON.stringify(remarks));

    const issueData = {
      projid: Number(Array.isArray(projectId) ? projectId[0] : projectId) || 0,
      branchid: Number(Array.isArray(branchId) ? branchId[0] : branchId) || 0,
      docdate: docdate,
      flocid: Number(Array.isArray(locationId) ? locationId[0] : locationId) || 0,
      floctype: "BUILDING",
      tlocid: Number(issueTo) || 0,
      requestno: selectedRefData?.OMISSUEBASICID || "",
      missuebasicid: 0,
      prodordno: selectedRefData?.OMISSUEBASICID || "",
      prodorddate: prodorddate || "",
      created_by: user?.mailid || "",
      created_on: created_on,
      is_cancelled: "F",
      missuedetailid: selectedRefData?.OMISSUEDETAILID || "",
      empid: Number(selectedEmployeeId) || 0,
      docupload: "",
      docuploadfilename: "",
      docupload2: "",
      docuploadfilename2: "",
      narration: remarks,
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      details: [
        {
          itemid: Number(Array.isArray(itemId) ? itemId[0] : itemId) || 0,
          reqqty: Number(quantity),
          qty: Number(quantity),
          tqty: Number(quantity),
          // rate: Number(rate),
          amount: Number(quantity)
        }
      ]
    };



    console.log('Stock Issue Payload:', JSON.stringify(issueData, null, 2));

    setIsSubmitting(true);
    try {
      const uploadedDocs: { filename: string; objectid: string; docdesc: string }[] = [];
      let docupload = "";
      let docuploadfilename = "";
      let docupload2 = "";
      let docuploadfilename2 = "";

      const [issueUploadResult, personUploadResult] = await Promise.all([
        issuePhoto
          ? docuploadAPI(issuePhoto.uri, issuePhoto.name, user?.mailid || "", "stock_issue")
          : Promise.resolve(null),
        personPhoto
          ? docuploadAPI(personPhoto.uri, personPhoto.name, user?.mailid || "", "stock_issue")
          : Promise.resolve(null),
      ]);

      if (issueUploadResult) {
        docupload = issueUploadResult.fileId;
        docuploadfilename = issueUploadResult.fileName;
        uploadedDocs.push({
          filename: issueUploadResult.fileName,
          objectid: issueUploadResult.fileId,
          docdesc: 'STOCK ISSUE DOCUMENT',
        });
      }

      if (personUploadResult) {
        docupload2 = personUploadResult.fileId;
        docuploadfilename2 = personUploadResult.fileName;
        uploadedDocs.push({
          filename: personUploadResult.fileName,
          objectid: personUploadResult.fileId,
          docdesc: 'MATERIAL TAKING PERSON',
        });
      }

      const finalPayload = {
        ...issueData,
        docupload,
        docuploadfilename,
        docupload2,
        docuploadfilename2,
        documents: uploadedDocs,
      };

      console.log('Stock Issue Payload:', JSON.stringify(finalPayload, null, 2));

      const response = await stockIssueAPI(finalPayload);
      if (response) {
        showToast('Stock issue request submitted successfully!');
        if (onSubmit) {
          onSubmit();
        } else {
          router.back();
        }
      } else {
        showToast('Failed to submit stock issue request. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error submitting stock issue:', error);
      showToast('An error occurred while submitting the request.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const onChangeQuantity = (value: string) => {
    if (Number(value) > itemQuantity) {
      showToast('Quantity exceeds available stock', 'error');
      return;
    }
    setQuantity(value);
  }

  const onChangeRefNumber = (item: any) => {
    setItemQuantity(Number(item.REQUESTQTY) as number);
  }


  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Issue Stock</Text>
            <Text style={styles.headerSubtitle}>{displayName}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom }]}>
        {/* Available Stock Info */}
        <Card style={styles.stockCard}>
          <View style={styles.stockCardContent}>
            <View>
              <Text style={styles.stockLabel}>Available Stock</Text>
              <Text style={styles.stockValue}>{displayStock} {displayUnit}</Text>
            </View>
            <TrendingDownIcon width={40} height={40} color="rgba(255, 255, 255, 0.3)" />
          </View>
        </Card>

        {/* Issue Details Form */}
        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Issue Details</Text>

          <View style={styles.formFields}>
            {/* Batch Selection */}
            {/* <View>
              <Text style={styles.label}>
                Select Batch <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={batches.map(b => ({
                  label: `Batch ${b.batchId} - ${b.location} (${b.available} ${b.unit} available)`,
                  value: b.id
                }))}
                value={selectedBatch}
                onSelect={(item) => setSelectedBatch(item.value as string)}
                placeholder="Choose batch"
              />
            </View> */}

            {/* Issue To */}
            <View>
              <Text style={styles.label}>
                Issue To <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={toLocations}
                value={issueTo}
                onSelect={(item) => {
                  setIssueTo(item.value as string);
                  setWorkOrderNo('');
                  console.log('issueTo', item.value);
                }}
                placeholder="Select location"
              />
            </View>

            {/* Ref No */}
            <View>
              <Text style={styles.label}>
                Ref Number <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={workOrders.length > 0 ? workOrders : [{ label: 'No data found', value: '__no_data__' }]}
                value={workOrderNo}
                onSelect={(item) => {
                  if (item.value === '__no_data__') return;
                  setWorkOrderNo(item.value as string);
                  onChangeRefNumber(allRefDatas.find(r => r.OMISSUEBASICID === item.value));
                  const selected = allRefDatas.find(r => r.OMISSUEBASICID === item.value);
                  setSelectedRefData(selected || null);
                }}
                placeholder={issueTo && workOrders.length === 0 ? 'No data found' : 'Select Ref Number'}
                disabled={!issueTo || workOrders.length === 0}
              />
            </View>

            {/* Quantity */}
            <View>
              <Text style={styles.label}>
                Quantity to Issue <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.quantityContainer}>
                <RNTextInput
                  placeholder="Enter quantity"
                  value={quantity}
                  // onChangeText={setQuantity}
                  onChangeText={(value: string) => { onChangeQuantity(value) }}
                  style={styles.quantityInput}
                  keyboardType="numeric"
                />
                {/* <Text style={styles.quantityUnit}>MT</Text> */}
              </View>
              {selectedBatchData && (
                <Text style={styles.helpText}>
                  Available: {selectedBatchData.available} {selectedBatchData.unit}
                </Text>
              )}
            </View>





            {/* Project Area */}
            {/* <View>
              <Text style={styles.label}>
                Project Area / Block <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={[
                  { label: 'Block A - Foundation', value: '101' },
                  { label: 'Block B - Construction', value: '102' },
                  { label: 'Block C - Finishing', value: '103' },
                  { label: 'TIDEL Park - Main Building', value: '104' },
                  { label: 'Admin Wing', value: '105' }
                ]}
                value={projectArea}
                onSelect={(item) => setProjectArea(item.value as string)}
                placeholder="Select project area"
              />

            </View> */}


            {/* Rate */}
            {/* <View>
              <Text style={styles.label}>
                Rate <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.quantityContainer}>
                <RNTextInput
                  placeholder="Enter Rate"
                  value={rate}
                  onChangeText={setRate}
                  style={styles.quantityInput}
                  keyboardType="numeric"
                />

              </View>

            </View> */}

            {/* Requested By */}
            <View>
              <Text style={styles.label}>
                Requested By <Text style={styles.required}>*</Text>
              </Text>
              <Dropdown
                data={employees.map(emp => ({
                  label: emp.empname,
                  value: String(emp.empmastid),
                }))}
                value={selectedEmployeeId}
                onSelect={(item) => {
                  setSelectedEmployeeId(String(item.value));
                  setRequestedBy(item.label); // Store the name for display if needed
                }}
                placeholder="Select Employee"
              />
            </View>

            {/* Purpose */}
            <View>
              <Text style={styles.label}>Purpose / Usage</Text>
              <Dropdown
                data={[
                  { label: 'Construction Work', value: 'construction' },
                  { label: 'Reinforcement', value: 'reinforcement' },
                  { label: 'Foundation Work', value: 'foundation' },
                  { label: 'Structural Work', value: 'structural' },
                  { label: 'Repair & Maintenance', value: 'repair' },
                  { label: 'Other', value: 'other' }
                ]}
                value={purpose}
                onSelect={(item) => setPurpose(item.value as string)}
                placeholder="Select purpose"
              />
            </View>

            {/* Remarks */}
            <View>
              <Text style={styles.label}>Remarks / Notes</Text>
              <RNTextInput
                placeholder="Enter any additional notes..."
                value={remarks}
                onChangeText={setRemarks}
                style={styles.textarea}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>
        </Card>

        {/* Photo Documentation — single file only */}
        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Photo Documentation</Text>
          <Text style={styles.photoSubtitle}>Capture a photo of material being issued (optional)</Text>

          <View style={styles.photoGrid}>
            {issuePhoto ? (
              <View style={styles.photoItem}>
                {issuePhoto.type === 'camera' ? (
                  <Image source={{ uri: issuePhoto.uri }} style={styles.photoPreview} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="document-text" size={32} color="#9CA3AF" />
                    <Text style={styles.pdfLabel} numberOfLines={1}>{issuePhoto.name}</Text>
                  </View>
                )}
                <TouchableOpacity
                  onPress={() => setIssuePhoto(null)}
                  style={styles.photoRemove}
                >
                  <XIcon width={16} height={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setPhotoPickerTarget('issue')}
                style={styles.photoAdd}
              >
                <CameraIcon width={32} height={32} color="#9CA3AF" />
                <Text style={styles.photoAddText}>Add Photo/PDF</Text>
              </TouchableOpacity>
            )}
          </View>
        </Card>

        {/* Material Taking Person Photo — single file only */}
        <Card style={styles.formCard}>
          <Text style={styles.formTitle}>Material Taking Person Photo</Text>
          <Text style={styles.photoSubtitle}>Capture a photo of the material-taking person (optional)</Text>

          <View style={styles.photoGrid}>
            {personPhoto ? (
              <View style={styles.photoItem}>
                {personPhoto.type === 'camera' ? (
                  <Image source={{ uri: personPhoto.uri }} style={styles.photoPreview} />
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Ionicons name="document-text" size={32} color="#9CA3AF" />
                    <Text style={styles.pdfLabel} numberOfLines={1}>{personPhoto.name}</Text>
                  </View>
                )}
                <TouchableOpacity
                  onPress={() => setPersonPhoto(null)}
                  style={styles.photoRemove}
                >
                  <XIcon width={16} height={16} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setPhotoPickerTarget('person')}
                style={styles.photoAdd}
              >
                <CameraIcon width={32} height={32} color="#9CA3AF" />
                <Text style={styles.photoAddText}>Add Photo/PDF</Text>
              </TouchableOpacity>
            )}
          </View>
        </Card>

        {/* Important Note */}
        <Card style={styles.noteCard}>
          <View style={styles.noteContent}>
            <AlertCircleIcon width={20} height={20} color="#2563EB" />
            <View>
              <Text style={styles.noteTitle}>Important Note</Text>
              <Text style={styles.noteText}>
                Stock will be deducted from inventory after approval. Ensure all details are accurate before submitting.
              </Text>
            </View>
          </View>
        </Card>

        {/* Submit Button */}
        <Button
          onPress={handleSubmit}
          style={styles.submitButton}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <TrendingDownIcon width={20} height={20} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Submit Issue Request</Text>
            </>
          )}
        </Button>
      </ScrollView>

      {/* Photo Selection Modal */}
      <Modal
        visible={photoPickerTarget !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setPhotoPickerTarget(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPhotoPickerTarget(null)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Documentation</Text>
              <TouchableOpacity onPress={() => setPhotoPickerTarget(null)}>
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Select an option to upload documentation</Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalButton} onPress={handlePhotoCameraSelect}>
                <View style={[styles.modalIconContainer, { backgroundColor: '#E0F2FE' }]}>
                  <CameraIcon width={24} height={24} color="#0284C7" />
                </View>
                <View>
                  <Text style={styles.modalButtonText}>Take Photo</Text>
                  <Text style={styles.modalButtonSubtext}>Use camera to capture</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalButton} onPress={handlePhotoGallerySelect}>
                <View style={[styles.modalIconContainer, { backgroundColor: '#F0FDF4' }]}>
                  <UploadIcon width={24} height={24} color="#16A34A" />
                </View>
                <View>
                  <Text style={styles.modalButtonText}>From Gallery</Text>
                  <Text style={styles.modalButtonSubtext}>Choose existing photo</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.modalButton} onPress={handlePhotoPdfSelect}>
                <View style={[styles.modalIconContainer, { backgroundColor: '#FEF2F2' }]}>
                  <UploadIcon width={24} height={24} color="#DC2626" />
                </View>
                <View>
                  <Text style={styles.modalButtonText}>Upload PDF</Text>
                  <Text style={styles.modalButtonSubtext}>Select a PDF document</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#004080',
    padding: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 8,
    gap: 8,
  },
  stockCard: {
    padding: 8,
    backgroundColor: '#004080',
    borderRadius: 12,
  },
  stockCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stockLabel: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  stockValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 4,
  },
  formCard: {
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  formTitle: {
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  formFields: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 6,
  },
  required: {
    color: '#DC2626',
  },
  quantityContainer: {
    position: 'relative',
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingRight: 48,
    height: 44,
    fontSize: 14,
  },
  quantityUnit: {
    position: 'absolute',
    right: 12,
    top: 14,
    fontSize: 14,
    color: '#9CA3AF',
  },
  helpText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  inputWithIcon: {
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    top: 14,
    zIndex: 10,
  },
  textarea: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 6,
    padding: 12,
    fontSize: 14,
    textAlignVertical: 'top',
    minHeight: 80,
    backgroundColor: '#FFFFFF',
    color: '#1F2937',
  },
  inputWithPadding: {
    paddingLeft: 40,
  },
  photoSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoItem: {
    position: 'relative',
    width: 100,
    height: 100,
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoRemove: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 24,
    height: 24,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoAdd: {
    width: 100,
    height: 100,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoAddText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
    width: 100,
    textAlign: 'center',
    alignItems: 'center',
    justifyContent: 'center',


  },
  noteCard: {
    padding: 12,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  noteContent: {
    flexDirection: 'row',
    gap: 8,
  },
  noteIcon: {
    marginTop: 2,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  noteText: {
    fontSize: 12,
    color: '#1E40AF',
  },
  submitButton: {
    height: 48,
    backgroundColor: '#004080',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 16,
  },
  photoPreview: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  pdfLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 4,
    paddingHorizontal: 4,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 24,
  },
  modalButtons: {
    gap: 12,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  modalIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  modalButtonSubtext: {
    fontSize: 12,
    color: '#6B7280',
  },
});
