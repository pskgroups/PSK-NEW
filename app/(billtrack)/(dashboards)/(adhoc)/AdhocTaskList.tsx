import { useUserContext } from "@/context/UserContext";
import { useSyncListener } from "@/hooks/useSyncListener";
import { selectByKey } from "@/services/sqlitedb/db";
import { formatDate, isOverdue, parseDate } from "@/utils/date";
import { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  InteractionManager,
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
import { AdhocTask, Bill, TaskStatus } from "../../../../types";
import { useLocalSearchParams, useRouter } from "expo-router";

interface AdhocTaskListProps {
  projectName?: string;
}

export default function AdhocTaskList() {
  const { moduleType } = useLocalSearchParams();
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [displayCount, setDisplayCount] = useState(10);
  const filterScrollViewRef = useRef<ScrollView>(null);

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

  // Get user data from context
  const { user } = useUserContext();
  const tasks: AdhocTask[] = selectByKey("select_adhoc_tasklist", [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
    user?.mobilenumber,
  ]);
  const bills: Bill[] = selectByKey("select_bills", [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
  ]);

  // Filter tasks by search (for count calculation - excludes status filter)
  const searchFilteredTasks = tasks.filter((task) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      searchQuery === "" ||
      (task.title?.toLowerCase() || "").includes(searchLower) ||
      (task.description?.toLowerCase() || "").includes(searchLower) ||
      (task.billId?.toLowerCase() || "").includes(searchLower) ||
      (task.projectId?.toLowerCase() || "").includes(searchLower) ||
      (task.assignedTo?.toLowerCase() || "").includes(searchLower) ||
      (task.assignedBy?.toLowerCase() || "").includes(searchLower);

    return matchesSearch;
  });

  // Calculate status counts from search-filtered tasks
  const statusCounts = {
    all: searchFilteredTasks.length,
    pending: searchFilteredTasks.filter((t) => t.status === "PENDING").length,
    ongoing: searchFilteredTasks.filter((t) => t.status === "IN-PROGRESS")
      .length,
    completed: searchFilteredTasks.filter((t) => t.status === "COMPLETED")
      .length,
  };

  // Filter tasks by search and status (for display)
  const filteredTasks = searchFilteredTasks.filter((task) => {
    const matchesStatus =
      statusFilter === "all" || task.status === statusFilter;
    return matchesStatus;
  });

  // Reset display count when filter or search changes
  useEffect(() => {
    setDisplayCount(10);
  }, [statusFilter, searchQuery]);

  // Scroll to show selected filter when it changes
  useEffect(() => {
    if (filterScrollViewRef.current) {
      // Use InteractionManager for smooth animation after interactions complete
      InteractionManager.runAfterInteractions(() => {
        requestAnimationFrame(() => {
          filterScrollViewRef.current?.scrollTo({ x: 0, animated: true });
        });
      });
    }
  }, [statusFilter]);

  // Get paginated tasks
  const paginatedTasks = filteredTasks.slice(0, displayCount);
  const hasMore = filteredTasks.length > displayCount;

  // Base filter buttons (excluding 'all')
  const baseFilterButtons = [
    {
      key: "PENDING",
      label: "Not Started",
      count: statusCounts.pending,
      color: "#CA8A04",
    },
    {
      key: "IN-PROGRESS",
      label: "In Progress",
      count: statusCounts.ongoing,
      color: "#EA580C",
    },
    {
      key: "COMPLETED",
      label: "Completed",
      count: statusCounts.completed,
      color: "#16A34A",
    },
  ];

  // Reorder: All first, then selected filter (if not 'all'), then remaining filters
  const selectedFilterButton =
    statusFilter !== "all"
      ? baseFilterButtons.find((btn) => btn.key === statusFilter)
      : null;

  const filterButtons = [
    { key: "all", label: "All", count: statusCounts.all, color: "#003366" },
    ...(selectedFilterButton ? [selectedFilterButton] : []),
    ...baseFilterButtons.filter((btn) => btn.key !== statusFilter),
  ];

  // Get the subtitle text based on selected filter
  const getSubtitleText = () => {
    if (statusFilter === "all") {
      return `${filteredTasks.length} Total Tasks`;
    }
    const selectedFilter = baseFilterButtons.find(
      (btn) => btn.key === statusFilter,
    );
    const filterLabel = selectedFilter?.label || statusFilter;
    return `${filteredTasks.length} ${filterLabel} Tasks`;
  };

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
            <Text style={styles.headerTitle}>Adhoc Tasks</Text>
            <Text style={styles.headerSubtitle}>{getSubtitleText()}</Text>
          </View>
            <TouchableOpacity onPress={() => {
              if (moduleType === 'BILL') {
                router.push({
                  pathname: '/(modules)/billtrack',
                });
              } else if (moduleType === 'INVENTORY') {
                router.push({
                  pathname: '/(inventory)/(dashboard)/SiteInventory',
                });
              } else if (moduleType === 'TENDER') {
                router.push({
                  pathname: '/(tender)/TenderDashboard',
                });
              } else if (moduleType === 'SITE EXPENSES') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/ExecutiveDashboard',
                });
              } else if (moduleType === 'PM ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/ProjectManagerDashboard',
                });
              } else if (moduleType === 'AGM ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/AGMDashboard',
                });
              } else if (moduleType === 'GM ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/TechnicalGMDashboard',
                });
              } else if (moduleType === 'P & M ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/ProjectGMDashboard',
                });
              } else if (moduleType === 'ERP AUDIT ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/ERPAuditorDashboard',
                });
              } else if (moduleType === 'ADMINSTRATIVE ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/HOAdminDashboard',
                });
              } else if (moduleType === 'ACCOUNTS ROLE') {
                router.push({
                  pathname: '/(site-expense)/(dashboard)/HOAccountantDashboard',
                });
              }
              else {
                router.push({
                  pathname: '/(modules)/modules',
                });
              }
            }}>
              <Image
                source={require("../../../../assets/images/psk_logo.png")}
                style={styles.icon}
                resizeMode="contain"
              />
            </TouchableOpacity>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{statusCounts.pending}</Text>
            <Text style={styles.statLabel}>Not Started</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>{statusCounts.ongoing}</Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>{statusCounts.completed}</Text>
            <Text style={styles.statLabel}>Completed</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        {/* Search */}
        <View style={styles.searchContainer}>
          <SearchIcon width={20} height={20} color="#9CA3AF" />
          <TextInput
            placeholder="Search tasks, bills, projects..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        {/* Filter Buttons */}
        <Card style={styles.filterCard}>
          <ScrollView
            ref={filterScrollViewRef}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            <View style={styles.filterRow}>
              {filterButtons.map((btn) => (
                <TouchableOpacity
                  key={btn.key}
                  onPress={() => setStatusFilter(btn.key as TaskStatus | "all")}
                  style={[
                    styles.filterButton,
                    statusFilter === btn.key && { backgroundColor: btn.color },
                  ]}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterButtonText,
                      statusFilter === btn.key && styles.filterButtonTextActive,
                    ]}
                  >
                    {btn.label} ({btn.count})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </Card>

        {/* Task List */}

        <FlatList
          data={paginatedTasks}
          keyExtractor={(item) => item.id}
          renderItem={({ item: task }) => {
            const relatedBill = bills.find((b) => b.id === task.billId);
            const dueDate = parseDate(task.dueDate);
            const taskIsOverdue = dueDate
              ? isOverdue(task.dueDate) && task.status !== "COMPLETED"
              : false;

            const getStatusColor = () => {
              if (task.status === "COMPLETED") return "#16A34A";
              if (task.status === "IN-PROGRESS") return "#F97316";
              return "#EAB308";
            };

            const getIndicatorColor = () => {
              // Use status color for indicator bar
              return getStatusColor();
            };

            return (
              <TouchableOpacity
                onPress={() => router.push({
                  pathname: '/(billtrack)/(tasks)/TaskDetail',
                  params: { taskId: task.id, moduleType: moduleType }
                })}
                activeOpacity={0.7}
                // disabled={true}
              >
                <Card style={styles.taskCard}>
                  <View style={styles.taskCardContent}>
                    <View
                      style={[
                        styles.priorityIndicator,
                        { backgroundColor: getIndicatorColor() },
                      ]}
                    />

                    <View style={styles.flex1}>
                      <View style={styles.taskHeader}>
                        <View style={styles.flex1}>
                          <Text style={styles.taskTitle}>{task.title}</Text>
                          <Text style={styles.taskRelated}>
                            Related to: {task.projectId || "N/A"}
                          </Text>
                          {/* <Text style={styles.taskBillNo}>
                            Bill No.: {task.billId || 'N/A'}
                          </Text> */}
                        </View>
                        <Badge
                          variant={
                            task.status === "COMPLETED"
                              ? "default"
                              : "secondary"
                          }
                          style={{ backgroundColor: getStatusColor() }}
                        >
                          {task.status === "COMPLETED"
                            ? "Completed"
                            : task.status === "IN-PROGRESS"
                              ? "In Progress"
                              : "Not Started"}
                        </Badge>
                      </View>

                      <Text style={styles.taskDescription}>
                        {task.description}
                      </Text>

                      <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                          <CalendarIcon
                            width={12}
                            height={12}
                            color={taskIsOverdue ? "#DC2626" : "#6B7280"}
                          />
                          <Text
                            style={[
                              styles.metaText,
                              taskIsOverdue && styles.overdueText,
                            ]}
                          >
                            Due {formatDate(task.dueDate)}
                            {taskIsOverdue && " - Overdue"}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.assignmentRow}>
                        <Text style={styles.assignmentText}>
                          Assigned to: {task.assignedTo}
                        </Text>
                        <Text style={styles.assignmentText}>
                          By: {task.assignedBy}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={styles.taskListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount((prev) =>
                Math.min(prev + 10, filteredTasks.length),
              );
            }
          }}
          onEndReachedThreshold={0.6}
          ListEmptyComponent={
            <Card style={styles.emptyCard}>
              <CheckCircle2Icon width={48} height={48} color="#10B981" />
              <Text style={styles.emptyTitle}>No tasks found</Text>
              <Text style={styles.emptySubtitle}>All caught up!</Text>
            </Card>
          }
          ListFooterComponent={
            hasMore ? (
              <View style={styles.loadingMoreContainer}>
                <Text style={styles.loadingMoreText}>
                  Loading more... ({paginatedTasks.length} of{" "}
                  {filteredTasks.length})
                </Text>
              </View>
            ) : null
          }
        />

        {/*   <ScrollView 
          style={styles.taskListScroll} 
          contentContainerStyle={styles.taskListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
          onScroll={({ nativeEvent }) => {
            const { layoutMeasurement, contentOffset, contentSize } = nativeEvent;
            const isCloseToBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - 20;
            
            if (isCloseToBottom && hasMore) {
              // Load 10 more items
              setDisplayCount(prev => Math.min(prev + 10, filteredTasks.length));
            }
          }}
          scrollEventThrottle={400}
        >
          {paginatedTasks.map((task) => {
            const relatedBill = bills.find(b => b.id === task.billId);
            
            const dueDate = parseDate(task.dueDate);
            const taskIsOverdue = dueDate ? isOverdue(task.dueDate) && task.status !== 'COMPLETED' : false;

            const getStatusColor = () => {
              if (task.status === 'COMPLETED') return '#16A34A';
              if (task.status === 'IN-PROGRESS') return '#F97316';
              return '#EAB308';
            };

            const getIndicatorColor = () => {
              // Use status color for indicator bar
              return getStatusColor();
            };

            return (
              <TouchableOpacity
                key={task.id}
                onPress={() => onNavigateToTask(task.id)}
                activeOpacity={0.7}
              >
                <Card style={styles.taskCard}>
                  <View style={styles.taskCardContent}>
                  
                    <View style={[styles.priorityIndicator, { backgroundColor: getIndicatorColor() }]} />

                    <View style={styles.flex1}>
                   
                      <View style={styles.taskHeader}>
                        <View style={styles.flex1}>
                          <Text style={styles.taskTitle}>{task.title}</Text>
                          <Text style={styles.taskRelated}>
                            Related to: {task.projectId || 'N/A'}
                          </Text>
                          <Text style={styles.taskBillNo}>
                            Bill No.: {task.billId || 'N/A'}
                          </Text>
                        </View>
                        <Badge
                          variant={task.status === 'COMPLETED' ? 'default' : 'secondary'}
                          style={{ backgroundColor: getStatusColor()}}
                        >
                          {initcap(task.status)}
                        </Badge>
                      </View>

                      <Text style={styles.taskDescription}>{task.description}</Text>

                 
                      <View style={styles.metaRow}>
                        <View style={styles.metaItem}>
                          <CalendarIcon width={12} height={12} color={taskIsOverdue ? '#DC2626' : '#6B7280'} />
                          <Text style={[styles.metaText, taskIsOverdue && styles.overdueText]}>
                            Due {formatDate(task.dueDate)}
                            {taskIsOverdue && ' - Overdue'}
                          </Text>
                        </View>
                      </View>
  <View style={styles.assignmentRow}>
                        <Text style={styles.assignmentText}>Assigned to: {task.assignedTo}</Text>
                        <Text style={styles.assignmentText}>By: {task.assignedBy}</Text>
                      </View>
                    </View>
                  </View>
                </Card>
              </TouchableOpacity>
            );
          })}

          {paginatedTasks.length === 0 && (
            <Card style={styles.emptyCard}>
              <CheckCircle2Icon width={48} height={48} color="#10B981" />
              <Text style={styles.emptyTitle}>No tasks found</Text>
              <Text style={styles.emptySubtitle}>All caught up!</Text>
            </Card>
          )}

        
          {hasMore && paginatedTasks.length > 0 && (
            <View style={styles.loadingMoreContainer}>
              <Text style={styles.loadingMoreText}>
                Loading more... ({paginatedTasks.length} of {filteredTasks.length})
              </Text>
            </View>
          )}

        </ScrollView> */}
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
    paddingBottom: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: "#004080",
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    // marginBottom: 16,
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  flex1: {
    flex: 1,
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
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  statCard: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
  },
  statValue: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
    marginTop: 6,
  },
  statLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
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
  taskListScroll: {
    flex: 1,
  },
  taskListContent: {
    paddingBottom: 53,
  },
  filterCard: {
    padding: 8,
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    backgroundColor: "#FFFFFF",
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#374151",
  },
  filterButtonTextActive: {
    color: "#FFFFFF",
  },
  taskCard: {
    padding: 16,
    marginBottom: 8,
  },
  taskCardContent: {
    flexDirection: "row",
    gap: 12,
  },
  priorityIndicator: {
    width: 4,
    borderRadius: 2,
    minHeight: 80,
  },
  taskHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1F2937",
    marginBottom: 4,
  },
  taskRelated: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 6,
  },
  taskBillNo: {
    fontSize: 12,
    color: "#6B7280",
  },
  taskDescription: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 12,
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
  overdueText: {
    color: "#DC2626",
  },
  assignmentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  assignmentText: {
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
  icon: {
    width: 90,
    height: 90,
  },
});
