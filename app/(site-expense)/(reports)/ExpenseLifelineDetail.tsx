import React, { useEffect, useMemo, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeftIcon, CalendarIcon, ClockIcon, HourGlassIcon } from "@/components/svg";
import { selectSiteExpenseByKey } from "@/services/sqlitedb/db";
import { viewdocumentAPI } from "@/services/api/postAPI";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

export default function ExpenseLifelineDetail() {
  const [attachments, setAttachments] = useState<any[]>([]);



  const params = useLocalSearchParams();

  console.log("PARAMS =>", JSON.stringify(params, null, 2));

  console.log(params, ":::::::::::::::::::::::::::::;;")

  const type = (params.type as string) || "Expense";

  const isBudget =
    type?.toLowerCase() === "budget";

  console.log("TYPE =>", type);
  console.log("IS BUDGET =>", isBudget);

  const detailData = useMemo(() => {
    if (!params.item) return null;

    const data =
      typeof params.item === "string"
        ? JSON.parse(params.item)
        : params.item;

    console.log("RAW DATA => ", data);

    /**
     * EXPENSE
     */
    if (!isBudget) {
      return {
        TITLE: data.expenseTypeName || "-",

        CATEGORY:
          data.typesofpay || "-",

        AMOUNT:
          `₹ ${data.amount || 0}`,

        STATUS:
          data.status || "-",

        PROJECT:
          data.projectId || "-",

        DESCRIPTION:
          data.vendorName || "-",

        SUBMITTEDBY:
          data.accountant || "-",

        DESIGNATION:
          data.docid || "-",

        CREATEDON:
          data.date || "-",

        WORKFLOW:
          data.workflow || "",
      };
    }

    /**
     * BUDGET
     */
    return {
      TITLE:
        data.expenseTypeName || "-",

      CATEGORY:
        data.vendorName || "-",

      AMOUNT:
        `₹ ${data.amount || 0}`,

      STATUS:
        data.status || "-",

      PROJECT:
        data.projectId || "-",

      DESCRIPTION:
        data.expenseTypeName || "-",

      SUBMITTEDBY:
        data.firstname || "-",

      DESIGNATION:
        data.docid || "-",

      CREATEDON:
        data.date || "-",

      WORKFLOW:
        data.workflow || "",
    };
  }, [params.item, isBudget]);

  const expenseId = params.expenseId as string | undefined;
  const budgetId = params.budgetId as string | undefined;

  const activeId = isBudget ? budgetId : expenseId;

  console.log(isBudget, "IIIIIIIIIIIII")

  console.log("ACTIVE ID =>", activeId);
  console.log("BUDGET ID =>", budgetId)

  console.log("Expense ID =>", expenseId);
  console.log("DPBasic ID =>", detailData?.DESIGNATION);

  useEffect(() => {
    // console.log("expenseId", expenseId);
// console.log("docid", detailData?.DESIGNATION);
    const loadAttachments = () => {
      const queryKey = isBudget
        ? "select_site_expense_budget_view_doc_api"
        : "select_site_expense_view_doc_api";

      const lookupId = isBudget
        ? budgetId
        : expenseId;

      if (!lookupId) return;

      const result =
        selectSiteExpenseByKey(queryKey, [lookupId]) || [];

      console.log("ATTACHMENT LOOKUP ID =>", lookupId);
      console.log("RAW SQL RESULT =>", result);

      console.log("QUERY =>", queryKey);
      console.log("LOOKUP ID =>", lookupId);

      const mapped = isBudget
        ? result.map((item: any) => ({
          fileName: item.ATTACHFILENAME || "Unnamed file",
          objectId: item.OBJECTID,
          vendor: item.VENDOR || "-",
        }))
        : result.map((item: any) => ({
          fileName: item.docdesc || item.DOCDESC || "Unnamed file",
          // fileName: item.DOCDESC || "Unnamed file",
          objectId: item.OBJECTID,
          vendor: "-",
        }));

      setAttachments(mapped);
    };

    loadAttachments();
  }, [budgetId, expenseId, isBudget]);
  // console.log("Expense ID :", expenseId);
  // console.log('Budget ID :', budgetId)


  /**
   * STATUS COLORS
   */

  console.log(detailData, "%%%%%%%%%%%%%%%%%%%%%%%%%%%")

  const statusConfig = useMemo(() => {
    switch (detailData?.STATUS) {
      case "APPROVED":
        return {
          bg: "#ECFDF5",
          text: "#10B981",
        };

      case "REJECTED":
        return {
          bg: "#FEF2F2",
          text: "#EF4444",
        };

      default:
        return {
          bg: "#FFF7ED",
          text: "#F59E0B",
        };
    }
  }, [detailData?.STATUS]);

  /**
   * COLLA?SE
   */

  const [openSections, setOpenSections] = useState({
    info: true,
    submitted: true,
    description: true,
    attachment: true,
    history: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const renderSectionHeader = (
    icon: any,
    title: string,
    key: keyof typeof openSections
  ) => (
    <Pressable
      style={styles.sectionHeader}
      onPress={() => toggleSection(key)}
    >
      <View style={styles.sectionLeft}>
        <View style={styles.iconBox}>
          <Ionicons name={icon} size={22} color="#0F2B6B" />
        </View>

        <Text style={styles.sectionTitle}>{title}</Text>
      </View>

      <Ionicons
        name={
          openSections[key]
            ? "chevron-up-outline"
            : "chevron-down-outline"
        }
        size={20}
        color="#0F2B6B"
      />
    </Pressable>
  );

  const workflowItems = useMemo(() => {
    if (!detailData?.WORKFLOW) return [];

    /**
     * Budget  -> separated by ","
     * Expense -> separated by ";"
     */
    const separator = isBudget ? "," : ";";

    return detailData.WORKFLOW.split(separator).map((item: string) => {
      let role = "-";
      let status = "PENDING";

      /**
       * EXPENSE FORMAT
       * ROLE|STATUS
       */
      if (item.includes("|")) {
        const parts = item.split("|");

        role = parts[0]?.trim() || "-";
        status = parts[1]?.trim() || "PENDING";
      }

      /**
       * BUDGET FORMAT
       * ROLE-STATUS
       */
      else if (item.includes("-")) {
        const parts = item.split("-");

        status = parts.pop()?.trim() || "PENDING";
        role = parts.join("-").trim() || "-";
      }

      const cleanStatus = status.toUpperCase();

      return {
        role,
        status: cleanStatus,
        active: cleanStatus === "APPROVED",
      };
    });
  }, [detailData?.WORKFLOW, isBudget]);

  const AttachmentItem = ({ fileName, size, onPress }: any) => (
    <View style={styles.attachmentRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.fileName}>{fileName}</Text>
        <Text style={styles.fileSize}>{size}</Text>
      </View>

      <TouchableOpacity style={styles.downloadBtn} onPress={onPress}>
        <Ionicons name="eye-outline" size={20} color="#0F2B6B" />
      </TouchableOpacity>
    </View>
  );

  const handleOpenFile = async (objectId: string, fileName?: string) => {
    try {
      console.log("Opening file:", objectId);

      const blob = await viewdocumentAPI(objectId);

      if (!blob) {
        console.log("No document returned");
        return;
      }

      const reader = new FileReader();

      reader.onloadend = async () => {
        try {
          const base64data = (reader.result as string).split(",")[1];

          const extension =
            fileName?.split(".").pop() || "pdf";

          const localUri =
            FileSystem.cacheDirectory +
            `${Date.now()}.${extension}`;

          await FileSystem.writeAsStringAsync(
            localUri,
            base64data,
            {
              encoding: FileSystem.EncodingType.Base64,
            }
          );

          console.log("Saved file:", localUri);

          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(localUri);
          }
        } catch (err) {
          console.error("File save error:", err);
        }
      };

      reader.readAsDataURL(blob);
    } catch (error) {
      console.error("Open file error:", error);
    }
  };
  return (
    <View style={styles.container}>
      {/* HEADER */}

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeftIcon width={24} height={24} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>
          {isBudget ? "Budget Details" : "Expense Details"}
        </Text>

        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          //   paddingBottom: 40,
        }}
      >
        {/* SUMMARY CARD */}

        <View style={styles.summaryCard}>
          <View style={[styles.topRow,]}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: statusConfig.bg,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8
                },
              ]}
            >

              <HourGlassIcon width={14} height={14} color="#F59E0B" />

              <Text
                style={[
                  styles.statusText,
                  {
                    color: statusConfig.text,
                    // left:10
                  },
                ]}
              >
                {detailData?.STATUS}
              </Text>
            </View>

            <View style={[styles.dateContainer, { flexDirection: 'column' }]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <CalendarIcon width={12} height={12} color="#6B7280" />
                <Text style={styles.dateText}>
                  {detailData?.CREATEDON}
                </Text>
              </View>
            </View>
          </View>

          <Text style={styles.title}>
            {detailData?.TITLE}
          </Text>

          <Text style={styles.subTitle}>
            {detailData?.CATEGORY}
          </Text>

          <Text style={styles.amountLabel}>
            Amount
          </Text>

          <Text style={styles.amount}>
            {detailData?.AMOUNT}
          </Text>

          <View style={styles.divider} />

          <View style={styles.typeRow}>
            <Text style={styles.typeLabel}>
              Type
            </Text>

            <Text style={styles.typeValue}>
              {type}
            </Text>
          </View>
        </View>

        {/* INFO */}

        <View style={styles.sectionCard}>
          {renderSectionHeader(
            "document-text-outline",
            isBudget
              ? "Budget Information"
              : "Expense Information",
            "info"
          )}

          {openSections.info && (
            <View style={styles.sectionContent}>
              <DetailRow
                label="Type"
                value={type}
              />

              <DetailRow
                label="Category"
                value={detailData?.CATEGORY}
              />

              <DetailRow
                label="Project"
                value={detailData?.PROJECT}
              />

              <DetailRow
                label="Date"
                value="12 Jun 2026"
              />
            </View>
          )}
        </View>

        {/* SUBMITTED */}

        <View style={styles.sectionCard}>
          {renderSectionHeader(
            "person-outline",
            isBudget
              ? "Prepared By"
              : "Submitted By",
            "submitted"
          )}

          {openSections.submitted && (
            <View style={styles.sectionContent}>
              <Text style={styles.personName}>
                {detailData?.SUBMITTEDBY}
              </Text>

              <Text style={styles.personRole}>
                {detailData?.DESIGNATION}
              </Text>
            </View>
          )}
        </View>

        {/* DESCRIPTION */}

        <View style={styles.sectionCard}>
          {renderSectionHeader(
            "reader-outline",
            "Description",
            "description"
          )}

          {openSections.description && (
            <View style={[styles.sectionContent, { marginTop: 8 }]}>
              <Text style={styles.description}>
                {detailData?.DESCRIPTION}
              </Text>
            </View>
          )}
        </View>

        {/* ATTACHMENT */}

        <View style={styles.sectionCard}>
          {renderSectionHeader(
            "attach-outline",
            "Attachments",
            "attachment"
          )}

          {openSections.attachment && (
            <View style={[styles.sectionContent, { marginTop: 18 }]}>
              {attachments.length === 0 ? (
                <Text style={{ color: "#6B7280" }}>
                  No attachments found
                </Text>
              ) : (
                attachments.map((file, index) => (
                  <AttachmentItem
                    key={index}
                    fileName={file.fileName}
                    size={file.vendor || "-"}
                    onPress={() =>
                      handleOpenFile(
                        file.objectId,
                        file.fileName
                      )
                    }
                  />
                ))
              )}
            </View>
          )}
        </View>

        {/* APPROVAL */}

        <View style={styles.sectionCard}>
          {renderSectionHeader(
            "time-outline",
            isBudget
              ? "Approval Workflow"
              : "Approval History",
            "history"
          )}

          {openSections.history && (
            <View style={styles.sectionContent}>


              {workflowItems.map((item: any, index: number) => (
                <TimelineItem
                  key={index}
                  title={item.status}
                  person={item.role}
                  active={item.active}
                  isLast={index === workflowItems.length - 1}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
const DetailRow = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>
      {label}
    </Text>

    <Text style={styles.detailValue}>
      {value}
    </Text>
  </View>
);



const TimelineItem = ({
  title,
  person,
  active,
  isLast = false,
}: {
  title: string;
  person: string;
  active: boolean;
  isLast?: boolean;
}) => {

  const status = title?.toUpperCase();

  const isApproved = status === "APPROVED";
  const isPending = status === "PENDING";
  const isRejected = status === "REJECTED";

  const statusColor = isApproved
    ? "#10B981"
    : isPending
      ? "#F59E0B"
      : "#EF4444";

  const statusBg = isApproved
    ? "#ECFDF5"
    : isPending
      ? "#FFF7ED"
      : "#FEF2F2";

  return (
    <View style={styles.stepWrapper}>
      {/* LEFT SIDE */}
      <View style={styles.stepLeft}>

        <View
          style={[
            styles.stepCircle,
            {
              backgroundColor: statusBg,
              borderColor: statusColor,
            },
          ]}
        >

          {isApproved && (
            <Ionicons
              name="checkmark"
              size={12}
              color={statusColor}
            />
          )}

          {isPending && (
            <Ionicons
              name="alert"
              size={12}
              color={statusColor}
            />
          )}

          {isRejected && (
            <Ionicons
              name="close"
              size={12}
              color={statusColor}
            />
          )}
        </View>

        {!isLast && (
          <View
            style={[
              styles.stepLine,
              {
                backgroundColor: statusColor,
                opacity: 0.3,
              },
            ]}
          />
        )}
      </View>

      {/* RIGHT SIDE */}
      <View
        style={[
          styles.stepCard,
          {
            borderColor: statusColor,
            backgroundColor: statusBg,
          },
        ]}
      >
        <Text
          style={[
            styles.stepTitle,
            {
              color: statusColor,
            },
          ]}
        >
          {title.charAt(0) + title.slice(1).toLowerCase()}
        </Text>

        <Text style={styles.stepPerson}>
          {person}
        </Text>
      </View>
    </View>
  );
};
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F4F6",
  },

  header: {
    // height: 58,
    padding: 14,
    backgroundColor: "#002B5B",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    justifyContent: "space-between",
    // marginBottom:20
  },

  headerTitle: {
    color: "#fff",
    // fontSize: 18,
    fontWeight: "700",
  },

  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 12,
    // padding: 18,
    marginBottom: 16,
  },

  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  statusBadge: {
    // paddingHorizontal: 14,
    // paddingVertical: 8,
    padding: 8,
    borderRadius: 20,
    alignSelf: "flex-start",
  },

  statusText: {
    // fontWeight: "700",
    fontSize: 12,
  },

  dateContainer: {
    alignItems: "flex-end",
  },

  dateText: {
    // fontSize: 14,
    // fontWeight: "600",
    color: "#111827",
  },

  timeText: {
    // fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },

  title: {
    // fontSize: 28,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 16,
  },

  subTitle: {
    // fontSize: 16,
    color: "#6B7280",
    marginTop: 6,
  },

  amountLabel: {
    marginTop: 18,
    color: "#6B7280",
    fontWeight: "600",
  },

  amount: {
    // fontSize: 34,
    fontWeight: "800",
    color: "#10B981",
    marginTop: 6,
  },

  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
    marginVertical: 18,
  },

  typeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  typeLabel: {
    color: "#6B7280",
    fontWeight: "600",
  },

  typeValue: {
    fontWeight: "700",
    color: "#111827",
  },

  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    marginBottom: 16,
    padding: 16,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#fff'
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  sectionLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  iconBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  sectionTitle: {
    // fontSize: 18,
    fontWeight: "700",
    color: "#0F2B6B",
  },

  sectionContent: {
    marginTop: 18,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },

  detailLabel: {
    color: "#6B7280",
    fontWeight: "600",
  },

  detailValue: {
    color: "#111827",
    fontWeight: "600",
  },

  personName: {
    // fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginTop: 18
  },

  personRole: {
    marginTop: 6,
    color: "#6B7280",
  },

  description: {
    // fontSize: 15,
    lineHeight: 24,
    color: "#374151",
  },

  attachmentRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  fileName: {
    fontWeight: "600",
    color: "#111827",
  },

  fileSize: {
    color: "#6B7280",
    marginTop: 4,
  },

  downloadBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },

  timelineLeftContainer: {
    width: 24,
    alignItems: "center",
  },

  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#D1D5DB",
    marginTop: 4,
    minHeight: 40,
  },

  timelineItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 22,
  },

  timelineDot: {
    width: 14,
    height: 14,
    borderRadius: 99,
  },

  timelineTitle: {
    fontWeight: "700",
    color: "#111827",
  },

  timelinePerson: {
    marginTop: 4,
    color: "#6B7280",
  },
  stepWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
  },

  stepLeft: {
    width: 30,
    alignItems: "center",
  },

  stepCircle: {
    width: 20,
    height: 20,
    borderRadius: 999,
    borderWidth: 2,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },

  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#D1D5DB",
    marginTop: 4,
    minHeight: 70,
  },

  stepCard: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  stepTitle: {
    fontWeight: "700",
    color: "#111827",
  },

  stepPerson: {
    marginTop: 6,
    color: "#6B7280",
  },
});