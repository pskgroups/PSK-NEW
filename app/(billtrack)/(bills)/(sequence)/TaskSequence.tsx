import { PhoneIcon } from '@/components/svg';
import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
import { getCallableNumber } from '@/utils/phone';
import React, { useEffect, useState } from 'react';
import { BackHandler, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ArrowLeftIcon from '../../../../components/svg/ArrowLeftIcon';
import CalendarIcon from '../../../../components/svg/CalendarIcon';
import ChevronDownIcon from '../../../../components/svg/ChevronDownIcon';
import ChevronRightIcon from '../../../../components/svg/ChevronRightIcon';
import FileTextIcon from '../../../../components/svg/FileTextIcon';
import UserIcon from '../../../../components/svg/UserIcon';
import { Button } from '../../../../components/ui/button';
import { Card } from '../../../../components/ui/card';
import { Bill, BillTask } from '../../../../types';
import { useRouter, useLocalSearchParams } from 'expo-router';

export default function TaskSequence() {
  // Listen to sync events to refresh data when sync completes
  const router = useRouter();
  const { billId } = useLocalSearchParams<{ billId: string }>();
  const syncCounter = useSyncListener();
  
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  
  // Get user data from context
  const { user } = useUserContext();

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

  // Fetch bill data to get project name and bill number
  const bills: Bill[] = selectByKey('select_bills', [user?.mailid, user?.rolename, user?.rolename, user?.mailid]);
  const bill = bills.find(b => b.id === billId);

  const billTasks: BillTask[] = (selectByKey('select_bill_tasklist', [user?.mailid, billId, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber]) as BillTask[] || []).sort((a, b) => {
    // Sort by taskSequence (convert to number if possible, otherwise string comparison)
    const seqA = a.taskSequence ? (isNaN(Number(a.taskSequence)) ? a.taskSequence : Number(a.taskSequence)) : 0;
    const seqB = b.taskSequence ? (isNaN(Number(b.taskSequence)) ? b.taskSequence : Number(b.taskSequence)) : 0;
    
    if (typeof seqA === 'number' && typeof seqB === 'number') {
      return seqA - seqB;
    }
    return String(seqA).localeCompare(String(seqB));
  });

  // console.log('billTasks', billTasks);
  // console.log('user', user);
  // Calculate completed and pending task counts
  const completedCount = billTasks.filter(task => {
    const status = task.taskStatus?.toUpperCase() || '';
    return status.includes('COMPLETED');
  }).length;
  
  const pendingCount = billTasks.filter(task => {
    const status = task.taskStatus?.toUpperCase() || '';
    return status.includes('PENDING') ||  status.includes('COMPLETED') ||
           (status.includes('IN-PROGRESS') || status.includes('IN PROGRESS'));
  }).length;

  // Task status color mapping
  const getTaskStatusColors = (status: string) => {
    const normalizedStatus = status?.toUpperCase() || '';
    if (normalizedStatus.includes('PENDING')) {
      return { bgColor: '#FEF3C7', textColor: '#92400E' }; // Yellow
    }
    if (normalizedStatus.includes('IN-PROGRESS') || normalizedStatus.includes('IN PROGRESS')) {
      return { bgColor: '#FED7AA', textColor: '#9A3412' }; // Orange
    }
    if (normalizedStatus.includes('COMPLETED')) {
      return { bgColor: '#D1FAE5', textColor: '#065F46' }; // Green
    }
    // Default
    return { bgColor: '#F3F4F6', textColor: '#374151' };
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeftIcon width={24} height={24} color="rgba(255,255,255,0.9)" />
          </TouchableOpacity>
          <View style={styles.flex1}>
            <Text style={styles.headerTitle}>Bill Sequence List</Text>
            {bill && (
              <>
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {bill.projectName || 'N/A'}
                </Text>
                {bill.billNumber && (
                  <Text style={styles.headerBillNumber} numberOfLines={1}>
                    Bill: {bill.billNumber}
                  </Text>
                )}
              </>
            )}
            {!bill && (
              <Text style={styles.headerSubtitle}>{billTasks.length} tasks</Text>
            )}
          </View>
          <View style={styles.taskCountBadge}>
            <Text style={styles.taskCountText}>{completedCount}/{pendingCount}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {billTasks.length > 0 ? (
            billTasks.map((task) => {
              const statusColors = getTaskStatusColors(task.taskStatus);
              const taskLabel = task.taskId || `Task ${task.taskSequence || 'N/A'}`;
              const isOpen = openTaskId === task.id;

              return (
                <Card key={task.id} style={styles.taskCard}>
                  <TouchableOpacity
                    onPress={() => setOpenTaskId(isOpen ? null : task.id)}
                    style={styles.taskHeader}
                    activeOpacity={0.7}
                  >
                    <View style={styles.taskHeaderLeft}>
                      <View style={styles.taskSequenceBadge}>
                        <Text style={styles.taskSequenceText}>{task.taskSequence || 'N/A'}</Text>
                      </View>
                      <View style={styles.taskHeaderInfo}>
                        <Text style={styles.taskLabel}>{taskLabel}</Text>
                        <View style={[styles.taskStatusBadge, { backgroundColor: statusColors.bgColor }]}>
                          <Text style={[styles.taskStatusText, { color: statusColors.textColor }]}>
                            {task.taskStatus || ''}
                          </Text>
                        </View>
                      </View>
                    </View>
                    {isOpen ? (
                      <ChevronDownIcon width={20} height={20} color="#6B7280" />
                    ) : (
                      <ChevronRightIcon width={20} height={20} color="#6B7280" />
                    )}
                  </TouchableOpacity>

                  {isOpen && (
                    <View style={styles.taskDetails}>
                      {task.dueDate && (
                        <View style={styles.taskDetailRow}>
                          <View style={styles.taskDetailLabel}>
                            <CalendarIcon width={14} height={14} color="#6B7280" />
                            <Text style={styles.taskDetailLabelText}>Due Date</Text>
                          </View>
                          <Text style={styles.taskDetailValue}>{formatDate(task.dueDate)}</Text>
                        </View>
                      )}

                      {task.taskAllocatedTo && (
                        <View style={styles.taskDetailRow}>
                          <View style={styles.taskDetailLabel}>
                            <UserIcon width={14} height={14} color="#6B7280" />
                            <Text style={styles.taskDetailLabelText}>Allocated To</Text>
                          </View>
                          <View style={styles.taskDetailValueRow}>
                            {task.taskMobileNumber && (
                              <TouchableOpacity
                                onPress={() => {
                                  const callableNumber = getCallableNumber(task.taskMobileNumber);
                                  if (callableNumber) {
                                    Linking.openURL(`tel:${callableNumber}`);
                                  }
                                }}
                                style={styles.callIconButton}
                                activeOpacity={0.7}
                              >
                                <PhoneIcon width={16} height={16} color="#2563EB" />
                              </TouchableOpacity>
                            )}
                            {task.taskMobileNumber ? (
                              <TouchableOpacity
                                onPress={() => {
                                  const callableNumber = getCallableNumber(task.taskMobileNumber);
                                  if (callableNumber) {
                                    Linking.openURL(`tel:${callableNumber}`);
                                  }
                                }}
                                activeOpacity={0.7}
                              >
                                <Text style={styles.taskDetailValue}>{task.taskAllocatedTo}</Text>
                              </TouchableOpacity>
                            ) : (
                              <Text style={styles.taskDetailValue}>{task.taskAllocatedTo}</Text>
                            )}
                          </View>
                        </View>
                      )}

                      {task.taskAllocatedBy && (
                        <View style={styles.taskDetailRow}>
                          <View style={styles.taskDetailLabel}>
                            <UserIcon width={14} height={14} color="#6B7280" />
                            <Text style={styles.taskDetailLabelText}>Allocated By</Text>
                          </View>
                          <Text style={styles.taskDetailValue}>{task.taskAllocatedBy}</Text>
                        </View>
                      )}

                      {task.id && (
                        <View style={styles.viewTaskDetailContainer}>
                          <Button
                            variant="outline"
                            onPress={() => router.push({
                              pathname: '/(billtrack)/(tasks)/TaskDetail',
                              params: { taskId: task.id }
                            })}
                            style={styles.viewTaskDetailButton}
                          >
                            <FileTextIcon width={16} height={16} color="#374151" />
                            <Text style={styles.viewTaskDetailText}>View Task Detail</Text>
                            <ChevronRightIcon width={16} height={16} color="#374151" />
                          </Button>
                        </View>
                      )}
                    </View>
                  )}
                </Card>
              );
            })
          ) : (
            <Card style={styles.emptyCard}>
              <Text style={styles.emptyText}>No tasks found for this bill</Text>
            </Card>
          )}
        </View>
      </ScrollView>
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
    backgroundColor: '#004080',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 2,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  headerBillNumber: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    marginTop: 2,
  },
  taskCountBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskCountText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollContent: {
    flex: 1,
  },
  content: {
    padding: 8,
  },
  taskCard: {
    padding: 16,
    marginBottom: 8,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  taskSequenceBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#003366',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskSequenceText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  taskHeaderInfo: {
    flex: 1,
    gap: 8,
  },
  taskLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  taskStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  taskStatusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  taskDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  taskDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskDetailLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  taskDetailLabelText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  taskDetailValue: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '500',
  },
  taskDetailValueRow: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  callButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callIconButton: {
    padding: 4,
    marginRight: 4,
  },
  viewTaskDetailContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  viewTaskDetailButton: {
    width: '100%',
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  viewTaskDetailText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});
