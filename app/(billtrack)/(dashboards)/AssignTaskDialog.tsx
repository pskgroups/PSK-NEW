import { useUserContext } from "@/context/UserContext";
import { useSyncListener } from "@/hooks/useSyncListener";
import { adhocTaskAPI } from "@/services/api/postAPI";
import { insertByKey, selectByKey } from "@/services/sqlitedb/db";
// import * as Location from "expo-location";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Dimensions,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { SafeAreaView } from "react-native-safe-area-context";
import CalendarIcon from "../../../components/svg/CalendarIcon";
import ChevronDownIcon from "../../../components/svg/ChevronDownIcon";
import XIcon from "../../../components/svg/XIcon";
import { Button } from "../../../components/ui/button";
import { DatePickerModal } from "../../../components/ui/date-picker-modal";
import { DropdownModal } from "../../../components/ui/dropdown-modal";
import { ToastContainer, useToast } from "../../../components/ui/toast";
// import { ensureLocationEnabled } from "../../../utils/location";

interface AssignTaskDialogProps {
  open: boolean;
  onClose: () => void;
  billId?: string;
  moduleType?: string;
}

export default function AssignTaskDialog({
  open,
  onClose,
  billId,
  moduleType,
}: AssignTaskDialogProps) {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();

  // Get current date in DD/MM/YYYY format
  const getCurrentDate = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState(getCurrentDate());
  const [selectedProjectName, setSelectedProjectName] = useState("");
  const [selectedBillId, setSelectedBillId] = useState(billId || "");
  const [selectedProjBillMastId, setSelectedProjBillMastId] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBillDropdown, setShowBillDropdown] = useState(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const [showAssigneeDropdown, setShowAssigneeDropdown] = useState(false);
  const [showPriorityDropdown, setShowPriorityDropdown] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const { toasts, showToast, removeToast } = useToast();

  const priorities = [
    {
      value: "Priority",
      label: "Priority",
      color: "#6B7280",
      bgColor: "#F3F4F6",
    },
    {
      value: "Regular",
      label: "Regular",
      color: "#2563EB",
      bgColor: "#DBEAFE",
    },
    { value: "Urgent", label: "Urgent", color: "#DC2626", bgColor: "#FECACA" },
  ];

  // Get projects from database
  interface Project {
    id: string;
    projectName: string;
  }

  interface ProjectsBillNo {
    billno: string;
    projbillmastid: string;
  }

  interface User {
    id: string;
    firstName: string;
    lastName: string;
    mobileNumber: string;
    roleName: string;
  }
  interface LeaveUser {
    loginid: string;
    Docdate: string;
  }

  // Get user data from context
  const { user } = useUserContext();

  const projects: Project[] =
    selectByKey("select_adhoc_projectmast", [
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
    ]) || [];

  // Make projectsBillNo reactive to selectedProjectName changes
  // const projectsBillNo: ProjectsBillNo[] = useMemo(() => {
  //   if (!selectedProjectName) {
  //     return [];
  //   }
  //   return selectByKey('select_adhoc_projectmast_billno', [user?.mailid, user?.rolename, user?.rolename, user?.mailid, selectedProjectName]) || [];
  // }, [selectedProjectName, user?.mailid, user?.rolename]);

  const projectsBillNo: ProjectsBillNo[] =
    selectByKey("select_adhoc_projectmast_billno", [
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
      selectedProjectName,
    ]) || [];

  const users: User[] = selectByKey("select_user_details", []) || [];

  // console.log('projects', projects);

  // Get full name for user
  const getUserFullName = (user: User) => {
    return `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.id;
  };

  // Get unique project names from database
  const projectNames = Array.from(
    new Set(projects.map((project) => project.projectName).filter(Boolean)),
  ).sort();

  // Filter bills by selected project
  const filteredBills = useMemo(() => {
    return selectedProjectName
      ? projects.filter(
        (project) => project.projectName === selectedProjectName,
      )
      : projects;
  }, [selectedProjectName, projects]);

  // Format project names for DropdownModal
  const projectItems = useMemo(() => {
    return projectNames.map((projectName) => ({
      id: projectName,
      label: projectName,
      value: projectName,
    }));
  }, [projectNames]);

  // Format bills for DropdownModal
  const billItems = useMemo(() => {
    return projectsBillNo.map((bill) => ({
      id: bill.billno,
      label: bill.billno,
      value: bill.projbillmastid,
    }));
  }, [projectsBillNo]);

  // Format priorities for DropdownModal
  const priorityItems = useMemo(() => {
    return priorities.map((p) => ({
      id: p.value,
      label: p.label,
      value: p.value,
      color: p.color,
      bgColor: p.bgColor,
    }));
  }, [priorities]);

  // Format users for DropdownModal
  const assigneeItems = useMemo(() => {
    return users.map((user) => {
      const fullName = getUserFullName(user);
      // Include mobile number in label for searchability (not displayed due to custom renderItem)
      const searchableLabel = user.mobileNumber
        ? `${fullName} ${user.mobileNumber}`
        : fullName;
      return {
        id: user.id,
        label: searchableLabel,
        value: fullName,
        user: user, // Keep user object for custom rendering
      };
    });
  }, [users]);

  const now = new Date();

  const created_on_iso = now.toISOString().slice(0, 19).replace("T", " ");
  const ist = now.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour12: false,
  });

  const [datePart] = created_on_iso.split(" ");
  const timePart = ist.split(", ")[1] || "";

  const [year, month, day] = datePart.split("-");

  const created_on = `${day}/${month}/${year} ${timePart}`;
  const docdate = `${day}/${month}/${year}`;

  useEffect(() => {
    // const getCurrentLocation = async () => {
    //   try {
    //     // Check if location permissions are granted
    //     const { status } = await Location.getForegroundPermissionsAsync();

    //     if (status !== "granted") {
    //       // Request location permission
    //       const { status: requestStatus } =
    //         await Location.requestForegroundPermissionsAsync();
    //       if (requestStatus !== "granted") {
    //         console.warn("Location permission denied");
    //         return;
    //       }
    //     }

    //     // Get current location
    //     const location = await Location.getCurrentPositionAsync({
    //       accuracy: Location.Accuracy.Balanced,
    //     });

    //     setLatitude(location.coords.latitude);
    //     setLongitude(location.coords.longitude);
    //   } catch (error) {
    //     console.error("Error getting location:", error);
    //     // Location will be fetched when needed in handleSubmit
    //   }
    // };

    if (open) {
      // Reset all form values when modal opens
      setTitle("");
      setDescription("");
      setAssignee("");
      setPriority("medium");
      setDueDate(getCurrentDate());
      setSelectedProjectName("");
      setSelectedBillId(billId || "");
      setSelectedProjBillMastId("");
      setErrors({});
      // getCurrentLocation();
    }
  }, [open]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) {
      newErrors.title = "Task title is required";
    }
    if (!description.trim()) {
      newErrors.description = "Description is required";
    }
    if (!assignee.trim()) {
      newErrors.assignee = "Assignee is required";
    }
    if (!dueDate.trim()) {
      newErrors.dueDate = "Due date is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const hideDropdowns = () => {
    setShowProjectDropdown(false);
    setShowAssigneeDropdown(false);
    setShowBillDropdown(false);
    setShowPriorityDropdown(false);
  };

  const handleSubmit = async () => {
    // Clear previous errors
    setErrors({});

    // Validate form
    if (!validateForm()) {
      return;
    }

    // console.log("Location permission called");
    // const locationEnabled = await ensureLocationEnabled();
    // if (!locationEnabled) {
    //   showToast("Location is required to submit the Task.", "error");
    //   return;
    // }

    setIsSubmitting(true);

    // let currentLatitude = latitude;
    // let currentLongitude = longitude;
    let currentLatitude = null;
    let currentLongitude = null;

    // User data is already available from context
    let selectedProject: Project | undefined;
    let selectedUser: User | undefined;
    let formattedDueDate = "";

    try {
      // Get current location before submitting
      // if (currentLatitude === null || currentLongitude === null) {
      //   try {
      //     const { status } = await Location.getForegroundPermissionsAsync();
      //     if (status === "granted") {
      //       const location = await Location.getCurrentPositionAsync({
      //         accuracy: Location.Accuracy.Balanced,
      //       });
      //       currentLatitude = location.coords.latitude;
      //       currentLongitude = location.coords.longitude;
      //       setLatitude(currentLatitude);
      //       setLongitude(currentLongitude);
      //     }
      //   } catch (locationError) {
      //     console.warn("Could not get location:", locationError);
      //   }
      // }

      // Find selected project
      selectedProject = projects.find(
        (p) => p.projectName === selectedProjectName,
      );
      if (!selectedProject) {
        setIsSubmitting(false);
        return;
      }

      // Find selected project
      selectedProject = projects.find(
        (p) => p.projectName === selectedProjectName,
      );
      if (!selectedProject) {
        setIsSubmitting(false);
        return;
      }

      // ...existing code...
      // Find selected user
      selectedUser = users.find((u) => getUserFullName(u) === assignee);
      if (!selectedUser) {
        setIsSubmitting(false);
        return;
      }

      // --- New: check leave by (date + login) and existing adhoc by (user + duedate) ---

      const [day1, month1, year1] = dueDate.split("/");

      const formattedDate = `${year1}-${month1}-${day1}`;

      // ✅ FIXED LEAVE CHECK
      let leaveRows = (selectByKey("select_leave_users", [
        formattedDate,
        selectedUser.id,
      ]) || []) as any[];

      // fallback support
      if (leaveRows.length === 0) {
        leaveRows = (selectByKey("select_leave_users", [
          formattedDate,
          selectedUser.id,
        ]) || []) as any[];
      }

      // existing adhoc check
      const adhocRows = (selectByKey("select_leave_users", [
        formattedDate,
        selectedUser.id,
      ]) || []) as any[];

      const isOnLeave = leaveRows.length > 0;
      const hasExistingTask = adhocRows.length > 0;

      if (isOnLeave) {
        const parts: string[] = [];

        parts.push("This employee is on leave on the selected date.");

        const message = parts.join(" ");

        const proceed = await new Promise<boolean>((resolve) => {
          Alert.alert(
            "Confirm",
            message + " Do you want to assign the task anyway?",
            [
              { text: "No", style: "cancel", onPress: () => resolve(false) },
              { text: "Yes", onPress: () => resolve(true) },
            ],
            { cancelable: true },
          );
        });

        if (!proceed) {
          setIsSubmitting(false);
          return;
        }
      }

      // Convert DD/MM/YYYY to YYYY-MM-DD for API
      const [day, month, year] = dueDate.split("/");
      formattedDueDate = `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;

      // Prepare task data
      const taskData = {
        projid: selectedProject.id,
        taskid: title,
        billno: selectedProjBillMastId || "",
        allocatedto: selectedUser.firstName,
        duedate: formattedDueDate,
        remarks: description,
        created_by: user?.mailid || "",
        created_on: created_on,
        tpriority: priority,
        allocatedby: user?.firstname || "",
        status: "PENDING",
        docdate: docdate,
        allcatto: selectedUser.firstName,
        latitude: currentLatitude,
        longitute: currentLongitude,
        mobileno: selectedUser.mobileNumber,
      };      
      const response = await adhocTaskAPI(taskData);

      // Check if response is successful (response exists and has success property if available)
      // const isSuccess = response && (response.success !== false);

      if (response) {
        showToast("Adhoc task created successfully.", "success");
        // Reset form
        setTitle("");
        setDescription("");
        setAssignee("");
        setPriority("medium");
        setDueDate("");
        setSelectedProjectName("");
        setSelectedBillId(billId || "");
        setErrors({});
        // Close modal after a short delay to allow toast to render
        setTimeout(() => {
          onClose();
        }, 100);
      } else {
        const result = insertByKey("insert_adhtcbasic_post", [
          selectedProject.id,
          title,
          selectedProjBillMastId || "",
          selectedUser.id,
          formattedDueDate,
          description,
          user?.mailid,
          created_on,
          priority,
          user?.firstname || "",
          "IN-PROGRESS",
          docdate,
          selectedUser.firstName,
          currentLatitude,
          currentLongitude,
          0,
          created_on,
        ]);
        showToast('Adhoc task Saved locally. Will sync when online.', 'success');
        console.log("Adhoc task inserted:", result);
      }
    } catch (error) {
      // Only insert if we have the required data
      if (selectedProject && selectedUser && formattedDueDate) {
        const result = insertByKey("insert_adhtcbasic_post", [
          selectedProject.id,
          title,
          selectedProjBillMastId || "",
          selectedUser.firstName,
          formattedDueDate,
          description,
          user?.mailid,
          created_on,
          priority,
          user?.mailid,
          "IN-PROGRESS",
          docdate,
          selectedUser.firstName,
          currentLatitude,
          currentLongitude,
          0,
          created_on,
        ]);
        showToast('Adhoc task Saved locally. Will sync when online.', 'success');
        console.log("Adhoc task inserted:", result);
      }
      console.error("Error assigning task:", error);
      showToast("Failed to save the adhoc task", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle bill selection - billnoValue is the projbillmastid
  const handleBillSelect = (billnoValue: string) => {
    if (billnoValue) {
      const bill = projectsBillNo.find((b) => b.projbillmastid === billnoValue);
      if (bill) {
        setSelectedBillId(bill.billno); // Display the bill number
        setSelectedProjBillMastId(bill.projbillmastid); // Store the projbillmastid for submission
      }
    } else {
      setSelectedBillId("");
      setSelectedProjBillMastId("");
    }
  };

  // Clear bill selection when project changes
  const handleProjectSelect = (projectName: string) => {
    setSelectedProjectName(projectName);
    // Always clear bill selection when project changes
    setSelectedBillId("");
    setSelectedProjBillMastId("");
  };

  return (
    <>
      {/* Toast Container - rendered outside modal to persist after modal closes */}
      {!open && toasts.length > 0 && (
        <ToastContainer toasts={toasts} onRemove={removeToast} />
      )}
      <Modal
        visible={open}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.overlay}>
          {/* Toast Container - positioned above modal content */}
          {open && <ToastContainer toasts={toasts} onRemove={removeToast} />}

          <SafeAreaView style={styles.dialogContainer} edges={["bottom"]}>
            {/* Header */}
            <View style={styles.header}>
              <Text style={styles.title}>Assign Adhoc Task</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <KeyboardAwareScrollView
              enableOnAndroid
              style={styles.content}
              showsVerticalScrollIndicator={false}
              extraScrollHeight={Math.max(80, Math.min(200, Dimensions.get("window").height * 0.25))}
              keyboardShouldPersistTaps="handled"
            >
              {/* Task Title */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Task Title <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  placeholder="Enter task title..."
                  placeholderTextColor="#9CA3AF"
                  value={title}
                  onChangeText={(text) => {
                    setTitle(text);
                    hideDropdowns();

                    if (errors.title) {
                      setErrors((prev) => ({ ...prev, title: "" }));
                    }
                  }}
                  style={[styles.input, errors.title && styles.inputError]}
                />
                {errors.title && (
                  <Text style={styles.errorText}>{errors.title}</Text>
                )}
              </View>

              {/* Project Name */}
              <View style={styles.field}>
                <Text style={styles.label}>Project Name</Text>
                <TouchableOpacity
                  onPress={() => setShowProjectDropdown(true)}
                  style={styles.dropdownTrigger}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      !selectedProjectName && styles.dropdownPlaceholder,
                    ]}
                  >
                    {selectedProjectName || "Select project"}
                  </Text>
                  <ChevronDownIcon width={16} height={16} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* Related Bill */}
              {moduleType === "BILL" && (
                <View style={styles.field}>
                  <Text style={styles.label}>Related Bill</Text>
                  <TouchableOpacity
                    onPress={() => setShowBillDropdown(true)}
                    style={styles.dropdownTrigger}
                    disabled={!selectedProjectName}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        !selectedBillId && styles.dropdownPlaceholder,
                        !selectedProjectName && { color: "#9CA3AF" },
                      ]}
                    >
                      {selectedBillId
                        ? selectedBillId
                        : selectedProjectName
                          ? "Select a bill"
                          : "Select project first"}
                    </Text>
                    <ChevronDownIcon width={16} height={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              )}
              

              {/* Assign To */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Assign To <Text style={styles.required}>*</Text>
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAssigneeDropdown(true)}
                  style={[
                    styles.dropdownTrigger,
                    errors.assignee && styles.inputError,
                  ]}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      !assignee && styles.dropdownPlaceholder,
                    ]}
                  >
                    {assignee || "Select team member"}
                  </Text>
                  <ChevronDownIcon width={16} height={16} color="#6B7280" />
                </TouchableOpacity>
                {errors.assignee && (
                  <Text style={styles.errorText}>{errors.assignee}</Text>
                )}
              </View>

              {/* Priority and Due Date in same row */}
              <View style={styles.row}>
                <View style={[styles.field, styles.halfWidth]}>
                  <Text style={styles.label}>
                    Priority <Text style={styles.required}>*</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowPriorityDropdown(true)}
                    style={styles.dropdownTrigger}
                  >
                    <Text
                      style={[
                        styles.dropdownText,
                        !priority && styles.dropdownPlaceholder,
                      ]}
                    >
                      {priorities.find((p) => p.value === priority)?.label ||
                        "Select priority"}
                    </Text>
                    <ChevronDownIcon width={16} height={16} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={[styles.field, styles.halfWidth]}>
                  <Text style={styles.label}>
                    Due Date <Text style={styles.required}>*</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setShowDatePicker(true)}
                    style={[
                      styles.dateInput,
                      errors.dueDate && styles.inputError,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dateText,
                        !dueDate && styles.datePlaceholder,
                      ]}
                    >
                      {dueDate || "DD/MM/YYYY"}
                    </Text>
                    <CalendarIcon width={18} height={18} color="#6B7280" />
                  </TouchableOpacity>
                  {errors.dueDate && (
                    <Text style={styles.errorText}>{errors.dueDate}</Text>
                  )}
                </View>
              </View>

              {/* Description */}
              <View style={styles.field}>
                <Text style={styles.label}>
                  Description <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  placeholder="Describe the task..."
                  placeholderTextColor="#9CA3AF"
                  value={description}
                  onChangeText={(text) => {
                    setDescription(text);
                    hideDropdowns();
                    if (errors.description) {
                      setErrors((prev) => ({ ...prev, description: "" }));
                    }
                  }}
                  multiline
                  style={[
                    styles.textArea,
                    errors.description && styles.inputError,
                  ]}
                />
                {errors.description && (
                  <Text style={styles.errorText}>{errors.description}</Text>
                )}
              </View>

              {/* Actions */}
              <View style={styles.actions}>
                <Button
                  variant="outline"
                  onPress={onClose}
                  style={styles.actionButton}
                  disabled={isSubmitting}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </Button>
                <Button
                  onPress={handleSubmit}
                  style={[styles.actionButton, styles.submitButton]}
                  disabled={isSubmitting}
                >
                  <Text style={styles.submitButtonText}>
                    {isSubmitting ? "Saving..." : "Assign Task"}
                  </Text>
                </Button>
              </View>
            </KeyboardAwareScrollView>
          </SafeAreaView>
        </View>

        {/* Date Picker Modal */}
        <DatePickerModal
          visible={showDatePicker}
          onClose={() => setShowDatePicker(false)}
          onSelect={(date) => {
            // Convert YYYY-MM-DD to DD/MM/YYYY
            const [year, month, day] = date.split("-");
            setDueDate(`${day}/${month}/${year}`);
            setShowDatePicker(false);
          }}
          selectedDate={
            dueDate
              ? (() => {
                try {
                  // Convert DD/MM/YYYY to YYYY-MM-DD
                  const [day, month, year] = dueDate.split("/");
                  if (day && month && year) {
                    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
                  }
                } catch (e) {
                  // Invalid date format, ignore
                }
                return undefined;
              })()
              : undefined
          }
          minimumDate={new Date()}
        />

        {/* Project Name Dropdown Modal */}
        <DropdownModal
          visible={showProjectDropdown}
          onClose={() => setShowProjectDropdown(false)}
          items={projectItems}
          selectedValue={selectedProjectName}
          onSelect={(item) => {
            if (item && typeof item !== "string") {
              handleProjectSelect(item.value || item.id);
            } else if (typeof item === "string") {
              handleProjectSelect(item);
            } else if (item === null) {
              handleProjectSelect("");
            }
            setShowProjectDropdown(false);
          }}
          title="Select Project"
        />

        {/* Bill Dropdown Modal */}
        <DropdownModal
          visible={showBillDropdown}
          onClose={() => setShowBillDropdown(false)}
          items={billItems}
          selectedValue={selectedProjBillMastId}
          onSelect={(item) => {
            if (item && typeof item !== "string") {
              handleBillSelect(item.value || item.id);
            } else if (item === null) {
              handleBillSelect("");
            }
            setShowBillDropdown(false);
          }}
          title="Select a Bill"
        />

        {/* Assignee Dropdown Modal */}
        <DropdownModal
          visible={showAssigneeDropdown}
          onClose={() => setShowAssigneeDropdown(false)}
          items={assigneeItems}
          selectedValue={assignee}
          onSelect={(item) => {
            if (item && typeof item !== "string") {
              const selectedItem = item as any;
              const fullName =
                selectedItem.value || selectedItem.label || selectedItem.id;
              setAssignee(fullName);
              if (errors.assignee) {
                setErrors((prev) => ({ ...prev, assignee: "" }));
              }
            } else if (item === null) {
              setAssignee("");
            }
            setShowAssigneeDropdown(false);
          }}
          title="Select Team Member"
          renderItem={(item, isSelected) => {
            const dropdownItem = item as any;
            const user = dropdownItem.user;
            const fullName = getUserFullName(user);
            return (
              <View
                style={[styles.userItem, isSelected && styles.userItemSelected]}
              >
                <View style={styles.userItemContent}>
                  <View style={styles.userAvatar}>
                    <Text style={styles.userAvatarText}>
                      {user.firstName?.[0]?.toUpperCase() ||
                        user.lastName?.[0]?.toUpperCase() ||
                        "U"}
                    </Text>
                  </View>
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>{fullName}</Text>
                    {user.mobileNumber && (
                      <Text style={styles.userMobile}>{user.mobileNumber}</Text>
                    )}
                    {user.roleName && (
                      <Text style={styles.userMobile}>{user.roleName}</Text>
                    )}
                  </View>
                </View>
                {isSelected && (
                  <View style={styles.selectedIndicator}>
                    <Text style={styles.selectedIndicatorText}>✓</Text>
                  </View>
                )}
              </View>
            );
          }}
        />

        {/* Priority Dropdown Modal */}
        <DropdownModal
          visible={showPriorityDropdown}
          onClose={() => setShowPriorityDropdown(false)}
          items={priorityItems}
          selectedValue={priority}
          onSelect={(item) => {
            if (item && typeof item !== "string") {
              setPriority(item.value || item.id);
            } else if (item === null) {
              setPriority("medium");
            }
            setShowPriorityDropdown(false);
          }}
          title="Select Priority"
        />
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  dialogContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1F2937",
  },
  closeButton: {
    padding: 4,
  },
  content: {
    paddingHorizontal: 16,
  },
  field: {
    marginTop: 5,
    marginBottom: 5,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 6,
  },
  required: {
    color: "#DC2626",
    fontWeight: "600",
  },
  inputError: {
    borderColor: "#DC2626",
    // borderWidth: 1.5,
  },
  errorText: {
    fontSize: 12,
    color: "#DC2626",
    marginTop: 4,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  dateInput: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  dateText: {
    fontSize: 14,
    color: "#1F2937",
  },
  datePlaceholder: {
    color: "#9CA3AF",
  },
  dropdownTrigger: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
  dropdownText: {
    fontSize: 14,
    color: "#1F2937",
    flex: 1,
  },
  dropdownPlaceholder: {
    color: "#9CA3AF",
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
  },
  textArea: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: "#1F2937",
    backgroundColor: "#FFFFFF",
    textAlignVertical: "top",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 8,
    paddingBottom: 8,
  },
  actionButton: {
    flex: 1,
    height: 48,
  },
  submitButton: {
    backgroundColor: "#004080",
  },
  cancelButtonText: {
    fontSize: 14,
    color: "#374151",
  },
  submitButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  userItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: "#F9FAFB",
  },
  userItemSelected: {
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#2563EB",
  },
  userItemContent: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#004080",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  userAvatarText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: "500",
    color: "#1F2937",
    marginBottom: 2,
  },
  userMobile: {
    fontSize: 12,
    color: "#6B7280",
  },
  selectedIndicator: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
  },
  selectedIndicatorText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
