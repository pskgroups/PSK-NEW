import { useUserContext } from "@/context/UserContext";
import { useSyncListener } from "@/hooks/useSyncListener";
import { selectByKey } from "@/services/sqlitedb/db";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  BackHandler,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AlertTriangleIcon from "@/components/svg/AlertTriangleIcon";
import ArrowLeftIcon from "@/components/svg/ArrowLeftIcon";
import SearchIcon from "@/components/svg/SearchIcon";
import XIcon from "@/components/svg/XIcon";
import { Card } from "@/components/ui/card";
import { useLocalSearchParams, useRouter } from "expo-router";

interface StaffRoleRow {
  roleName: string;
  totalStaff: number;
  presentStaff: number;
}

interface StaffOnProject {
  project: string;
  staffRoles: StaffRoleRow[];
}

function StaffRoleTable({ staffRoles }: { staffRoles: StaffRoleRow[] }) {
  return (
    <View style={styles.staffTable}>
      <View style={styles.staffTableHeaderRow}>
        <Text style={[styles.staffTableHeaderText, styles.staffTableRoleCol]}>
          Role Name
        </Text>
        <Text
          style={[
            styles.staffTableHeaderText,
            styles.staffTableCountCol,
            styles.staffTableCountText,
          ]}
        >
          Total Staff
        </Text>
        <Text
          style={[
            styles.staffTableHeaderText,
            styles.staffTableCountCol,
            styles.staffTableCountText,
          ]}
        >
          Present Staff
        </Text>
      </View>

      {staffRoles.length > 0 ? (
        staffRoles.map((role, index) => (
          <View
            key={`${role.roleName}-${index}`}
            style={[
              styles.staffTableRow,
              index % 2 === 1 && styles.staffTableRowAlt,
            ]}
          >
            <Text
              style={[styles.staffTableCellText, styles.staffTableRoleCol]}
              numberOfLines={2}
            >
              {role.roleName}
            </Text>
            <Text
              style={[
                styles.staffTableCellText,
                styles.staffTableCountCol,
                styles.staffTableCountText,
              ]}
            >
              {role.totalStaff}
            </Text>
            <Text
              style={[
                styles.staffTableCellText,
                styles.staffTableCountCol,
                styles.staffTableCountText,
              ]}
            >
              {role.presentStaff}
            </Text>
          </View>
        ))
      ) : (
        <View style={styles.staffTableRow}>
          <Text style={[styles.staffTableEmptyText, styles.staffTableRoleCol]}>
            No staff data available
          </Text>
          <Text
            style={[
              styles.staffTableCellText,
              styles.staffTableCountCol,
              styles.staffTableCountText,
            ]}
          >
            -
          </Text>
          <Text
            style={[
              styles.staffTableCellText,
              styles.staffTableCountCol,
              styles.staffTableCountText,
            ]}
          >
            -
          </Text>
        </View>
      )}
    </View>
  );
}

export default function StaffOnProjectList() {
  const { user } = useUserContext();
  const syncCounter = useSyncListener();
  const router = useRouter();
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const [searchQuery, setSearchQuery] = useState("");
  const [displayCount, setDisplayCount] = useState(10);

  const projectFilter = useMemo(() => {
    const id = Array.isArray(projectId) ? projectId[0] : projectId;
    return !id || id === "" ? "All Projects" : id;
  }, [projectId]);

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
  }, [router]);

  const projects: StaffOnProject[] = useMemo(() => {
    if (!user?.mailid) {
      return [];
    }

    const staffRows = selectByKey("select_staff_on_project_list", [
      user.mailid,
      projectFilter,
      projectFilter,
      user.rolename,
      user.rolename,
      user.mailid,
    ]);

    const staffByProject = new Map<string, StaffRoleRow[]>();
    (staffRows || []).forEach((row: Record<string, string | number>) => {
      const project = String(row.PROJECT ?? row.project ?? "");
      const roleName = String(row.ROLENAME ?? row.rolename ?? "Not Assigned");
      const totalStaff = Number(row.TOTALSTAFF ?? row.totalstaff ?? 0);
      const presentStaff = Number(row.PRESENTSTAFF ?? row.presentstaff ?? 0);

      if (!staffByProject.has(project)) {
        staffByProject.set(project, []);
      }
      staffByProject.get(project)!.push({
        roleName,
        totalStaff,
        presentStaff,
      });
    });

    return Array.from(staffByProject.entries()).map(([project, staffRoles]) => ({
      project,
      staffRoles,
    }));
  }, [user?.mailid, user?.rolename, projectFilter, syncCounter]);

  const filteredProjects = projects.filter((project) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      searchQuery === "" ||
      (project.project?.toLowerCase() || "").includes(searchLower)
    );
  });

  useEffect(() => {
    setDisplayCount(10);
  }, [searchQuery]);

  const paginatedProjects = filteredProjects.slice(0, displayCount);
  const hasMore = filteredProjects.length > displayCount;

  return (
    <View style={styles.container}>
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
            <Text style={styles.headerTitle}>Staff on Project</Text>
            {/* <Text style={styles.headerSubtitle}>
              {filteredProjects.length} Total Staff on Projects
            </Text> */}
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <SearchIcon width={20} height={20} color="#9CA3AF" />
          <TextInput
            placeholder="Search project id..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery("")}
              style={styles.clearButton}
              activeOpacity={0.7}
            >
              <XIcon width={16} height={16} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={paginatedProjects}
          keyExtractor={(item, index) => `${item.project}-${index}`}
          renderItem={({ item: project }) => (
            <Card style={styles.projectCard}>
              <View style={styles.projectCardContent}>
                <View
                  style={[
                    styles.typeIndicator,
                    { backgroundColor: "#004080" },
                  ]}
                />

                <View style={styles.flex1}>
                  <View style={styles.projectHeader}>
                    <Text style={styles.projectTitle}>
                      Project Id: {project.project || "Not Available"}
                    </Text>
                  </View>

                  <StaffRoleTable staffRoles={project.staffRoles} />
                </View>
              </View>
            </Card>
          )}
          contentContainerStyle={styles.projectListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount((prev) =>
                Math.min(prev + 10, filteredProjects.length)
              );
            }
          }}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <AlertTriangleIcon width={48} height={48} color="#10B981" />
              <Text style={styles.emptyTitle}>No projects found</Text>
            </Card>
          }
          ListFooterComponent={
            <>
              {hasMore ? (
                <View style={styles.loadingMoreContainer}>
                  <Text style={styles.loadingMoreText}>
                    Loading more... ({paginatedProjects.length} of{" "}
                    {filteredProjects.length})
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
  clearButton: {
    padding: 4,
    marginLeft: 4,
  },
  projectListContent: {
    paddingBottom: 53,
  },
  projectCard: {
    padding: 16,
    marginBottom: 8,
  },
  projectCardContent: {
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
  projectHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  projectTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  staffTable: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 8,
    overflow: "hidden",
    marginTop: 4,
  },
  staffTableHeaderRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#F3F4F6",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  staffTableHeaderText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#374151",
  },
  staffTableRoleCol: {
    flex: 2,
    paddingRight: 8,
  },
  staffTableCountCol: {
    flex: 1,
    minWidth: 72,
  },
  staffTableCountText: {
    textAlign: "center",
  },
  staffTableRow: {
    flexDirection: "row",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
    alignItems: "center",
  },
  staffTableRowAlt: {
    backgroundColor: "#F9FAFB",
  },
  staffTableCellText: {
    fontSize: 12,
    color: "#1F2937",
  },
  staffTableEmptyText: {
    fontSize: 12,
    color: "#9CA3AF",
    fontStyle: "italic",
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
