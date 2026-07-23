import { UserIcon } from "@/components/svg";
import { useUserContext } from "@/context/UserContext";
import { useSyncListener } from "@/hooks/useSyncListener";
import { selectByKey } from "@/services/sqlitedb/db";
import { formatDate } from "@/utils/date";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  BackHandler,
} from "react-native";
import ArrowLeftIcon from "../../../../components/svg/ArrowLeftIcon";
import CalendarIcon from "../../../../components/svg/CalendarIcon";
import CheckCircle2Icon from "../../../../components/svg/CheckCircle2Icon";
import SearchIcon from "../../../../components/svg/SearchIcon";
import { Badge } from "../../../../components/ui/badge";
import { Card } from "../../../../components/ui/card";
import { AbsentOfficer } from "../../../../types";
import { useRouter } from "expo-router";

export default function AbsentOfficersList() {
  // Listen to sync events to refresh data when sync completes
  useSyncListener();

  const [searchQuery, setSearchQuery] = useState("");
  const [displayCount, setDisplayCount] = useState(10);
  const filterScrollViewRef = useRef<ScrollView>(null);
  const { user } = useUserContext();
  const router = useRouter();
  const absentOfficers: AbsentOfficer[] =
    selectByKey("select_absent_officers", []) || [];

  //   const checking = selectByKey("select_check", []) || [];

  //   console.log("Checking Data: ", checking);

  //     // Verify if data is coming
  //   console.log("✅ Checking Data Length:", checking.length);
  //   console.log("✅ Checking Data:", checking);
  //   if (checking.length === 0) {
  //     console.warn("⚠️ No checking data found - verify select_check query");
  //   }
  const filteredEscalations = absentOfficers.filter((absentOfficers) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      searchQuery === "" ||
      (absentOfficers.empname?.toLowerCase() || "").includes(searchLower);
    return matchesSearch;
  });

  // console.log(absentOfficers);

  // Reset display count when search changes
  useEffect(() => {
    setDisplayCount(10);
  }, [searchQuery]);

  // Get paginated escalations
  const paginatedEscalations = filteredEscalations.slice(0, displayCount);
  const hasMore = filteredEscalations.length > displayCount;

  const typeConfig: Record<string, { bgColor: string; textColor: string }> = {
    BILL: { bgColor: "#FEE2E2", textColor: "#991B1B" },
    TASK: { bgColor: "#DBEAFE", textColor: "#1E40AF" },
    HINDRANCE: { bgColor: "#E0E7FF", textColor: "#4338CA" },
  };

  const getTypeConfig = (type: string) => {
    return (
      typeConfig[type?.toUpperCase()] || {
        bgColor: "#F3F4F6",
        textColor: "#6B7280",
      }
    );
  };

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
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon
              width={24}
              height={24}
              color="rgba(255,255,255,0.9)"
            />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>Absent Officers</Text>
            <Text style={styles.headerSubtitle}>
              {filteredEscalations.length} Total
            </Text>
          </View>
          <UserIcon width={32} height={32} color="rgba(255,255,255,0.7)" />
        </View>
      </View>

      <View style={styles.content}>
        {/* Search */}
        <View style={styles.searchContainer}>
          <SearchIcon width={20} height={20} color="#9CA3AF" />
          <TextInput
            placeholder="Search absent officers..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        {/* Escalation List */}
        <FlatList
          data={paginatedEscalations}
          keyExtractor={(item) => item.id}
          renderItem={({ item: absentOfficers }) => {
            const typeStyle = getTypeConfig(absentOfficers.empname);

            return (
              <Card style={styles.escalationCard}>
                <View style={styles.escalationCardContent}>
                  {/* Type Indicator */}
                  <View
                    style={[
                      styles.typeIndicator,
                      { backgroundColor: "#DC2626" },
                    ]}
                  />

                  <View style={styles.flex1}>
                    {/* Header */}
                    <View style={styles.escalationHeader}>
                      <View style={styles.flex1}>
                        <Text style={styles.escalationTitle}>
                          {absentOfficers.empid || "Project Not Available"}
                        </Text>
                        {/* <Text style={styles.escalationTaskId}>Task ID: {escalation.title || 'N/A'}</Text> */}
                      </View>
                      {absentOfficers.empname && (
                        <Badge
                          variant="secondary"
                          style={{
                            backgroundColor: "#DC2626",
                            borderColor: "#DC2626",
                            borderWidth: 1,
                          }}
                        >
                          <Text
                            style={[styles.typeBadgeText, { color: "#FFFFFF" }]}
                          >
                            Leave
                          </Text>
                        </Badge>
                      )}
                    </View>

                    {/* Project Name */}
                    <View style={styles.reasonContainer}>
                      <Text style={styles.reasonLabel}>Name:</Text>
                      <Text style={styles.reasonText}>
                        {absentOfficers.empname || "Not Available"}
                      </Text>
                    </View>

                    {/* Project Name */}
                    <View style={styles.reasonContainer}>
                      <Text style={styles.reasonLabel}>Assigned Tasks:</Text>
                      <Text style={styles.reasonText}>
                        {absentOfficers.taskdetails || "Not Available"}
                      </Text>
                    </View>

                    {/* Reason */}
                    {/* <View style={styles.reasonContainer}>
                      <Text style={styles.reasonLabel}>Name:</Text>
                      <Text style={styles.reasonText}>
                        {absentOfficers.empname || "Not Available"}
                      </Text>
                    </View> */}

                    {/* Meta Info */}
                    <View style={styles.metaRow}>
                      <View style={styles.metaItem}>
                        <CalendarIcon width={12} height={12} color="#6B7280" />
                        <Text style={styles.metaText}>
                          {formatDate(absentOfficers.docdate)}
                        </Text>
                      </View>
                      <Text style={styles.metaText}>
                        By: {absentOfficers.firstname || "N/A"}
                      </Text>
                    </View>
                  </View>
                </View>
              </Card>
            );
          }}
          contentContainerStyle={styles.escalationListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount((prev) =>
                Math.min(prev + 10, filteredEscalations.length),
              );
            }
          }}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <CheckCircle2Icon width={48} height={48} color="#10B981" />
              <Text style={styles.emptyTitle}>No Absent Officers</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery.trim() 
                  ? "No officers found matching your search" 
                  : "All officers are present and available"}
              </Text>
            </Card>
          }
          ListFooterComponent={
            <>
              {hasMore ? (
                <View style={styles.loadingMoreContainer}>
                  <Text style={styles.loadingMoreText}>
                    Loading more... ({paginatedEscalations.length} of{" "}
                    {filteredEscalations.length})
                  </Text>
                </View>
              ) : null}
              <View style={styles.bottomPadding} />
            </>
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: "#004080",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flex: 1,
    padding: 8,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#1F2937",
    marginLeft: 8,
  },
  escalationListContent: {
    paddingBottom: 53,
  },
  escalationCard: {
    padding: 16,
    marginBottom: 8,
  },
  escalationCardContent: {
    flexDirection: "row",
    gap: 12,
  },
  typeIndicator: {
    width: 4,
    borderRadius: 2,
    minHeight: 80,
  },
  flex1: {
    flex: 1,
  },
  escalationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  escalationTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  escalationTaskId: {
    fontSize: 12,
    color: "#6B7280",
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: "500",
  },
  reasonContainer: {
    marginBottom: 8,
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 12,
    color: "#6B7280",
  },
  remarksContainer: {
    marginBottom: 0,
  },
  remarksLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 4,
  },
  remarksText: {
    fontSize: 12,
    color: "#6B7280",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: "#6B7280",
  },
  emptyCard: {
    padding: 32,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6B7280",
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: "#9CA3AF",
  },
  loadingMoreContainer: {
    padding: 16,
    alignItems: "center",
  },
  loadingMoreText: {
    fontSize: 12,
    color: "#6B7280",
    fontStyle: "italic",
  },
  bottomPadding: {
    height: 80,
  },
});
