import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate, isOverdue, parseDate } from '@/utils/date';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, FlatList, Image, InteractionManager, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import CalendarIcon from '../../../../components/svg/CalendarIcon';
import CheckCircle2Icon from '../../../../components/svg/CheckCircle2Icon';
import CheckIcon from '../../../../components/svg/CheckIcon';
import SearchIcon from '../../../../components/svg/SearchIcon';
import { Badge } from '../../../../components/ui/badge';
import { Card } from '../../../../components/ui/card';
import { Bill, Task, TaskStatus } from '../../../../types';
import { useLocalSearchParams, useRouter } from 'expo-router';
import ArrowLeftIcon from '../../../../components/svg/ArrowLeftIcon';


interface ReportsTaskListProps {
  initialSearchQuery?: string;
  onSearchQuerySet?: () => void;
}

type JobTypeFilter = 'Bill Followup' | 'Hindrance' | 'Preamble' | 'Adhoc';

export default function ReportsTaskList({ initialSearchQuery, onSearchQuerySet }: ReportsTaskListProps) {
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();
  const router = useRouter();
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  const [parentFilter, setParentFilter] = useState<JobTypeFilter>('Bill Followup');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery || '');
  const [displayCount, setDisplayCount] = useState(10);
  const filterScrollViewRef = useRef<ScrollView>(null);
  const parentFilterScrollViewRef = useRef<ScrollView>(null);
  const { projid } = useLocalSearchParams<{ projid: string }>();
  
  // Get user data from context
  const { user } = useUserContext();
  const projidFilter = projid ?? '';
  const tasks: Task[] = selectByKey('select_tasklist_reports', [
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mobilenumber,
    user?.mailid,
    projidFilter,
    projidFilter !== "" ? "" : "All Projects",
    taskId,
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mobilenumber,
    user?.mailid,
    projidFilter,
    projidFilter !== "" ? "" : "All Projects",
    taskId,
  ]);
  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]);

  // console.log('tasks', tasks);
  // console.log('tasks', user?.rolename, user?.rolename, user?.mobilenumber, user?.mailid);

  // console.log('tasks', tasks);
  // console.log(user?.mailid, user?.rolename, user?.mobilenumber, user?.rolename);
  
  // Filter tasks by search query (for parent filter counts - excludes parent and status filters)
  const searchFilteredAllTasks = tasks.filter(task => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = searchQuery === '' ||
      (task.title?.toLowerCase() || '').includes(searchLower) ||
      (task.description?.toLowerCase() || '').includes(searchLower) ||
      (task.billId?.toLowerCase() || '').includes(searchLower) ||
      (task.projectId?.toLowerCase() || '').includes(searchLower) ||
      (task.assignedTo?.toLowerCase() || '').includes(searchLower) ||
      (task.assignedBy?.toLowerCase() || '').includes(searchLower);

    return matchesSearch;
  });

  // Filter tasks by parent filter (jobtype)
  const tasksByJobType = tasks.filter(task => {
    const taskJobType = (task as any).jobtype?.toUpperCase() || '';
    
    switch (parentFilter) {
      case 'Bill Followup':
        return taskJobType === 'BILL FOLLOWUP';
      case 'Hindrance':
        return taskJobType === 'BILL REQUISITES';
      case 'Preamble':
        return taskJobType === 'PREAMBLE';
      case 'Adhoc':
        return taskJobType === 'ADHOC';
      default:
        return false;
    }
  });

  // Filter tasks by parent filter and search (for count calculation - excludes status filter)
  const searchFilteredTasks = tasksByJobType.filter(task => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = searchQuery === '' ||
      (task.title?.toLowerCase() || '').includes(searchLower) ||
      (task.description?.toLowerCase() || '').includes(searchLower) ||
      (task.billId?.toLowerCase() || '').includes(searchLower) ||
      (task.projectId?.toLowerCase() || '').includes(searchLower) ||
      (task.assignedTo?.toLowerCase() || '').includes(searchLower) ||
      (task.assignedBy?.toLowerCase() || '').includes(searchLower);

    return matchesSearch;
  });

  // Calculate status counts from search-filtered tasks
  const statusCounts = {
    all: searchFilteredTasks.length,
    pending: searchFilteredTasks.filter(t => t.status === 'PENDING').length,
    ongoing: searchFilteredTasks.filter(t => t.status === 'IN-PROGRESS').length,
    completed: searchFilteredTasks.filter(t => t.status === 'COMPLETED').length,
  };

  // Filter tasks by parent filter, search, and status (for display)
  const filteredTasks = searchFilteredTasks.filter(task => {
    const matchesStatus = statusFilter === 'all' || task.status === statusFilter;
    return matchesStatus;
  });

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

  // Handle initial search query from navigation
  useEffect(() => {
    if (initialSearchQuery !== undefined) {
      setSearchQuery(initialSearchQuery);
      // Notify parent that search query has been set (clear it so it doesn't persist)
      if (onSearchQuerySet) {
        // Use setTimeout to avoid calling during render
        setTimeout(() => onSearchQuerySet(), 0);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSearchQuery]); // Run when initialSearchQuery changes

  // Reset display count when filter or search changes
  useEffect(() => {
    setDisplayCount(10);
  }, [statusFilter, searchQuery, parentFilter]);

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

  // Scroll to show selected parent filter when it changes
  useEffect(() => {
    if (parentFilterScrollViewRef.current) {
      // Use InteractionManager for smooth animation after interactions complete
      InteractionManager.runAfterInteractions(() => {
        requestAnimationFrame(() => {
          parentFilterScrollViewRef.current?.scrollTo({ x: 0, animated: true });
        });
      });
    }
  }, [parentFilter]);

  // Get paginated tasks
  const paginatedTasks = filteredTasks.slice(0, displayCount);
  const hasMore = filteredTasks.length > displayCount;

  // Base parent filter buttons (counts based on search-filtered tasks)
  const baseParentFilterButtons: { key: JobTypeFilter; label: string; count: number }[] = [
    { key: 'Bill Followup', label: 'Bill Followup', count: searchFilteredAllTasks.filter(t => ((t as any).jobtype?.toUpperCase() || '') === 'BILL FOLLOWUP').length },
    { key: 'Hindrance', label: 'Hindrance', count: searchFilteredAllTasks.filter(t => ((t as any).jobtype?.toUpperCase() || '') === 'BILL REQUISITES').length },
    { key: 'Preamble', label: 'Preamble', count: searchFilteredAllTasks.filter(t => ((t as any).jobtype?.toUpperCase() || '') === 'PREAMBLE').length },
    { key: 'Adhoc', label: 'Adhoc', count: searchFilteredAllTasks.filter(t => ((t as any).jobtype?.toUpperCase() || '') === 'ADHOC').length },
  ];

  // Reorder: Selected filter first, then remaining filters
  const selectedParentFilterButton = baseParentFilterButtons.find(btn => btn.key === parentFilter);
  const parentFilterButtons = selectedParentFilterButton
    ? [selectedParentFilterButton, ...baseParentFilterButtons.filter(btn => btn.key !== parentFilter)]
    : baseParentFilterButtons;

  const priorityConfig: Record<string, { bgColor: string; textColor: string }> = {
    Priority: { bgColor: '#FEE2E2', textColor: '#991B1B' }, // Light red
    Regular: { bgColor: '#DBEAFE', textColor: '#1E40AF' }, // Light blue
    Legal: { bgColor: '#E0E7FF', textColor: '#4338CA' }, // Light indigo
  };

  // Base filter buttons (excluding 'all')
  const baseFilterButtons = [
    { key: 'PENDING', label: 'Not Started', count: statusCounts.pending, color: '#CA8A04' },
    { key: 'IN-PROGRESS', label: 'In Progress', count: statusCounts.ongoing, color: '#EA580C' },
    { key: 'COMPLETED', label: 'Completed', count: statusCounts.completed, color: '#16A34A' },
  ];

  // Reorder: All first, then selected filter (if not 'all'), then remaining filters
  const selectedFilterButton = statusFilter !== 'all'
    ? baseFilterButtons.find(btn => btn.key === statusFilter)
    : null;

  const filterButtons = [
    { key: 'all', label: 'All', count: statusCounts.all, color: '#003366' },
    ...(selectedFilterButton ? [selectedFilterButton] : []),
    ...baseFilterButtons.filter(btn => btn.key !== statusFilter),
  ];


  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={20} height={20} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>Tasks</Text>
          </View>
            <TouchableOpacity
              onPress={() => router.push({ pathname: '/(modules)/billtrack'})}
              activeOpacity={0.7}
            >
              <Image
                source={require('../../../../assets/images/psk_logo.png')}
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

        {/* Parent Filter Buttons */}
        <View style={styles.headerParentFilters}>
          <ScrollView 
            ref={parentFilterScrollViewRef}
            horizontal 
            showsHorizontalScrollIndicator={false}
          >
            <View style={styles.filterRow}>
              {parentFilterButtons.map((btn) => (
                <TouchableOpacity
                  key={btn.key}
                  onPress={() => {
                    setParentFilter(btn.key);
                    setStatusFilter('all'); // Reset status filter when parent changes
                  }}
                  style={[
                    styles.parentFilterButton,
                    parentFilter === btn.key && styles.parentFilterButtonActive,
                  ]}
                  activeOpacity={0.7}
                >
                  <View style={styles.filterButtonContent}>
                    {parentFilter === btn.key && (
                      <CheckIcon width={14} height={14} color="#FFFFFF" />
                    )}
                    <Text style={[
                      styles.parentFilterButtonText,
                      parentFilter === btn.key && styles.parentFilterButtonTextActive,
                    ]}>
                      {btn.label} ({btn.count})
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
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

        {/* Sub Filter Buttons (Status) */}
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
                  onPress={() => setStatusFilter(btn.key as TaskStatus | 'all')}
                  style={[
                    styles.filterButton,
                    statusFilter === btn.key && { backgroundColor: btn.color },
                  ]}
                  activeOpacity={0.7}
                >
                  <View style={styles.filterButtonContent}>
                    {statusFilter === btn.key && (
                      <CheckIcon width={14} height={14} color="#FFFFFF" />
                    )}
                    <Text style={[
                      styles.filterButtonText,
                      statusFilter === btn.key && styles.filterButtonTextActive,
                    ]}>
                      {btn.label} ({btn.count})
                    </Text>
                  </View>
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
            const relatedBill = bills.find(b => b.id === task.billId);
            const dueDate = parseDate(task.dueDate);
            const taskIsOverdue =
              dueDate ? isOverdue(task.dueDate) && task.status !== 'COMPLETED' : false;

            const priorityStyle = priorityConfig[task.priority];

            const getStatusColor = () => {
              const statusButton = baseFilterButtons.find(btn => btn.key === task.status);
              return statusButton?.color || '#6B7280'; // Default gray if status not found
            };

            const getIndicatorColor = () => {
              // Use status color for indicator bar
              return getStatusColor();
            };


            return (
              <TouchableOpacity
                onPress={() => router.push({
                  pathname: '/(billtrack)/(tasks)/TaskDetail',
                  params: { taskId: task.id }
                })}
                activeOpacity={0.7}
              >
                <Card style={styles.taskCard}>

                  <View style={styles.taskCardContent}>

                    <View style={[styles.priorityIndicator, { backgroundColor: getIndicatorColor() }]} />

                    <View style={styles.flex1}>

                      <View style={styles.taskHeader}>
                        <View style={styles.flex1}>
                         {task.title && <Text style={styles.taskTitle}>{task.title}</Text>}
                          <Text style={styles.taskRelated}>
                            Related to: {task.projectId || 'N/A'}
                          </Text>
                          <Text style={styles.taskBillNo}>
                            Bill No.: {task.billId || 'N/A'}
                          </Text>
                        </View>
                        <Badge
                          variant={task.status === 'COMPLETED' ? 'default' : 'secondary'}
                          style={{ backgroundColor: getStatusColor() }}
                        >
                          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '500' }}>
                            {/* {initcap(task.status)} */}
                            {task.status === 'COMPLETED' ? 'Completed' : task.status === 'IN-PROGRESS' ? 'In Progress' : 'Not Started'}
                          </Text>
                        </Badge>
                      </View>

                      <Text style={styles.taskDescription}>{task.description}</Text>


                      <View style={styles.metaRow}>
                        <View style={[styles.priorityPill, { backgroundColor: priorityStyle.bgColor }]}>
                          <Text style={[styles.priorityText, { color: priorityStyle.textColor }]}>
                            {task.priority}
                          </Text>
                        </View>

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
          }}
          contentContainerStyle={styles.taskListContent}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
          onEndReached={() => {
            if (hasMore) {
              setDisplayCount(prev =>
                Math.min(prev + 10, filteredTasks.length)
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
                  Loading more... ({paginatedTasks.length} of {filteredTasks.length})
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
            const priorityStyle = priorityConfig[task.priority];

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
                        <View style={[styles.priorityPill, { backgroundColor: priorityStyle.bgColor }]}>
                          <Text style={[styles.priorityText, { color: priorityStyle.textColor }]}>
                            {task.priority}
                          </Text>
                        </View>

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
    backgroundColor: '#F9FAFB',
  },
  header: {
    padding: 12,
    paddingLeft: 16,
    paddingBottom: 10,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#004080',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    padding: 2,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  headerParentFilters: {
    marginTop: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF', 
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.7)',
  },
  content: {
    flex: 1,
    padding: 8,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1F2937',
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
    flexDirection: 'row',
    gap: 6,
  },
  filterButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  parentFilterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  parentFilterButtonActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderColor: 'rgba(255,255,255,0.5)',
  },
  parentFilterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.8)',
  },
  parentFilterButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  taskCard: {
    padding: 16,
    marginBottom: 8,
  },
  taskCardContent: {
    flexDirection: 'row',
    gap: 12,
  },
  priorityIndicator: {
    width: 4,
    borderRadius: 2,
    minHeight: 80,
  },
  flex1: {
    flex: 1,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  taskRelated: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  taskBillNo: {
    fontSize: 12,
    color: '#6B7280',
  },
  taskDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  priorityPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '500',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  overdueText: {
    color: '#DC2626',
  },
  assignmentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  assignmentText: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  loadingMoreContainer: {
    padding: 16,
    alignItems: 'center',
  },
  loadingMoreText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  icon: {
    width: 90,
    height: 90,
  },
});