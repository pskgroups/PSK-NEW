import { useUserContext } from '@/context/UserContext';
import { useSyncListener } from '@/hooks/useSyncListener';
import { selectByKey } from '@/services/sqlitedb/db';
import { formatMobileNumber, getCallableNumber } from '@/utils/phone';
import React from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Building2Icon from '../../../../components/svg/Building2Icon';
import CheckCircle2Icon from '../../../../components/svg/CheckCircle2Icon';
import CircleIcon from '../../../../components/svg/CircleIcon';
import ClockIcon from '../../../../components/svg/ClockIcon';
import FileTextIcon from '../../../../components/svg/FileTextIcon';
import PhoneIcon from '../../../../components/svg/PhoneIcon';
import UserIcon from '../../../../components/svg/UserIcon';
import XIcon from '../../../../components/svg/XIcon';
import { Card } from '../../../../components/ui/card';
import { BillStage, ContactInfo } from '../../../../types';

interface DepartmentContactSheetProps {
  open: boolean;
  onClose: () => void;
  billNumber: string;
  projectName: string;
  currentStatus: string;
  stages?: BillStage[];
  billContactInfo?: ContactInfo[];
  tenderNumber?: string;
  bankGuaranteeNumber?: string;
}

export default function DepartmentContactSheet({
  open,
  onClose,
  billNumber,
  projectName,
  currentStatus
}: DepartmentContactSheetProps) {
  // Get user data from context
  const { user } = useUserContext();
  // Listen to sync events to refresh data when sync completes
  const syncCounter = useSyncListener();

  const statusColors: Record<string, { bgColor: string; textColor: string; borderColor: string }> = {
    'INITIATED': { bgColor: '#F9FAFB', textColor: '#6B7280', borderColor: '#E5E7EB' },
    'BILL PREPARATION'  : { bgColor: '#FEF3C7', textColor: '#92400E', borderColor: '#FCD34D' },
    'BILL SUBMISSION & PASSING': { bgColor: '#DBEAFE', textColor: '#1E40AF', borderColor: '#93C5FD' },
    'BILL REALISATION': { bgColor: '#EDE9FE', textColor: '#6B21A8', borderColor: '#C4B5FD' },
    // 'PAYMENT': { bgColor: '#D1FAE5', textColor: '#065F46', borderColor: '#6EE7B7' },
  };

  const handleCall = (phone: string) => {
    const callableNumber = getCallableNumber(phone);
    if (callableNumber) {
      Linking.openURL(`tel:${callableNumber}`);
    }
  };

  const billStage: BillStage[] = selectByKey('select_billstage', [user?.mailid, billNumber, projectName, currentStatus, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber]);
  const billContactInfo: ContactInfo[] = selectByKey('select_bill_contactinfo', [user?.mailid, billNumber, projectName, currentStatus, user?.rolename, user?.rolename, user?.mailid, user?.mobilenumber]);


  return (
    <Modal
      visible={open}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerTopRow}>
              <Text style={styles.title}>Bill Processing Details</Text>
              <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                <XIcon width={24} height={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            <View style={styles.headerBottomRow}>
              <Text style={styles.projectName}>Project Name: {projectName}</Text>
              <Text style={styles.billNumber}>Bill Number: {billNumber}</Text>
            </View>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Project Details */}
            {/* {(tenderNumber || bankGuaranteeNumber) && (
              <Card style={styles.card}>
                <View style={styles.sectionHeader}>
                  <FileTextIcon width={16} height={16} color="#003366" />
                  <Text style={styles.sectionTitle}>Project Details</Text>
                </View>
                <View style={styles.detailsList}>
                  {tenderNumber && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Tender Number</Text>
                      <Text style={styles.detailValue}>{tenderNumber}</Text>
                    </View>
                  )}
                  {bankGuaranteeNumber && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Bank Guarantee</Text>
                      <Text style={styles.detailValue}>{bankGuaranteeNumber}</Text>
                    </View>
                  )}
                </View>
              </Card>
            )} */}

            {/* Current Department Contact */}
            {billContactInfo && billContactInfo.length > 0 && billStage && billStage.length > 0 && (
              <Card style={styles.currentDeptCard}>
                <View style={styles.currentDeptHeader}>
                  <View style={styles.sectionHeader}>
                    <Building2Icon width={20} height={20} color="#003366" />
                    <Text style={styles.sectionTitle}>Current Department</Text>
                  </View>
                  {billStage[0]?.status && (
                    <View style={[
                      styles.statusBadge,
                      { backgroundColor: statusColors[billStage[0].status as keyof typeof statusColors]?.bgColor || '#F3F4F6' }
                    ]}>
                      <Text style={[
                        styles.statusBadgeText,
                        { color: statusColors[billStage[0].status as keyof typeof statusColors]?.textColor || '#374151' }
                      ]}>
                        {billStage[0].status.charAt(0).toUpperCase() + billStage[0].status.slice(1)}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.contactListContainer}>
                  {billContactInfo.map((contact, index) => (
                    <View key={contact?.id || `contact-${index}-${contact?.department || ''}`} style={styles.contactCard}>
                      <Text style={styles.deptName}>{contact?.department || 'Not Available'}</Text>

                      <View style={styles.separator} />

                      <View style={styles.contactInfo}>
                        <View style={styles.contactRow}>
                          <UserIcon width={16} height={16} color="#6B7280" />
                          <View style={styles.contactDetails}>
                            <Text style={styles.contactLabel}>Contact Person</Text>
                            <Text style={styles.contactName}>{contact?.name || 'Not Available'}</Text>
                            <Text style={styles.contactDesignation}>{contact?.designation || 'Not Available'}</Text>
                          </View>
                        </View>

                        {contact?.phone && contact.phone !== '0' && (
                          <View style={styles.stageContactPhoneRow}>
                            <View style={styles.stageContactRow}>
                              <PhoneIcon width={14} height={14} color="#004080" />
                              <Text style={styles.stageContactPhoneText}>
                                {formatMobileNumber(contact.phone)}
                              </Text>
                            </View>
                            <TouchableOpacity
                              style={[styles.stageCallButton, { borderColor: '#004080' }]}
                              onPress={() => handleCall(contact.phone)}
                              activeOpacity={0.7}
                            >
                              <Text style={[styles.stageCallButtonText, { color: '#004080' }]}>Call</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              </Card>
            )}

            {/* All Stages Timeline */}
            {billStage && billStage.length > 0 && (
              <Card style={styles.card}>
                <View style={styles.sectionHeader}>
                  <FileTextIcon width={20} height={20} color="#003366" />
                  <Text style={styles.sectionTitle}>Processing Stages</Text>
                </View>

                <View style={styles.timelineContainer}>
                  <ScrollView 
                    style={styles.timelineScrollView}
                    contentContainerStyle={styles.timelineContentContainer}
                    showsVerticalScrollIndicator={true}
                    nestedScrollEnabled={true}
                    scrollEnabled={true}
                  >
                    {billStage.map((stage, index) => {
                      // Only show PENDING, IN-PROGRESS, COMPLETED statuses
                      const status = stage.status;
                      const isCompleted = status === 'COMPLETED';
                      const isInProgress = status === 'IN-PROGRESS';
                      const isPending = status === 'PENDING';
                      
                      // Determine colors based on status
                      const getStatusConfig = () => {
                        if (isCompleted) {
                          return {
                            iconBg: '#D1FAE5',
                            badgeBg: '#F0FDF4',
                            badgeBorder: '#86EFAC',
                            badgeText: '#15803D',
                            lineColor: '#86EFAC',
                            iconColor: '#16A34A',
                          };
                        } else if (isInProgress) {
                          return {
                            iconBg: '#FFF7ED',
                            badgeBg: '#FFF7ED',
                            badgeBorder: '#FDBA74',
                            badgeText: '#C2410C',
                            lineColor: '#E5E7EB',
                            iconColor: '#F97316',
                          };
                        } else if (isPending) {
                          return {
                            iconBg: '#FEFCE8',
                            badgeBg: '#FEFCE8',
                            badgeBorder: '#FDE047',
                            badgeText: '#854D0E',
                            lineColor: '#E5E7EB',
                            iconColor: '#EAB308',
                          };
                        }
                        // Default for other statuses
                        return {
                          iconBg: '#F3F4F6',
                          badgeBg: '#F9FAFB',
                          badgeBorder: '#D1D5DB',
                          badgeText: '#374151',
                          lineColor: '#E5E7EB',
                          iconColor: '#9CA3AF',
                        };
                      };

                      const statusConfig = getStatusConfig();
                      const showStage = isCompleted || isInProgress || isPending;

                      if (!showStage) {
                        return null;
                      }

                      // Get icon color based on status
                      const iconColor = statusConfig.iconColor;

                      // Render appropriate icon based on status
                      const renderIcon = () => {
                        if (isCompleted) {
                          return <CheckCircle2Icon width={20} height={20} color={statusConfig.iconColor} />;
                        } else if (isInProgress) {
                          return <ClockIcon width={20} height={20} color={statusConfig.iconColor} />;
                        } else if (isPending) {
                          return <CircleIcon width={20} height={20} color={statusConfig.iconColor} />;
                        }
                        return <CircleIcon width={20} height={20} color={statusConfig.iconColor} />;
                      };

                      return (
                        <View key={`stage-${index}`} style={styles.timelineItem}>
                          <View style={styles.timelineIconCol}>
                            <View style={[
                              styles.timelineIcon,
                              { backgroundColor: statusConfig.iconBg }
                            ]}>
                              {stage.status === 'COMPLETED' ? (
                                <CheckCircle2Icon width={20} height={20} color={statusConfig.iconColor} />
                              ) : stage.status === 'IN-PROGRESS' ? (
                                <ClockIcon width={20} height={20} color={statusConfig.iconColor} />
                              ) : stage.status === 'PENDING' ? (
                                <ClockIcon width={20} height={20} color={statusConfig.iconColor} />
                              ) : (
                                <CircleIcon width={20} height={20} color={statusConfig.iconColor} />
                              )}
                            </View>
                            {index < billStage.length - 1 && (
                              <View style={[
                                styles.timelineLine,
                                { backgroundColor: statusConfig.lineColor }
                              ]} />
                            )}
                          </View>

                          <View style={styles.timelineContent}>
                            <View style={styles.stageHeader}>
                              <View style={[
                                styles.stageBadge,
                                {
                                  backgroundColor: statusConfig.badgeBg,
                                  borderColor: statusConfig.badgeBorder,
                                }
                              ]}>
                                <Text style={[
                                  styles.stageBadgeText,
                                  { color: statusConfig.badgeText }
                                ]}>{stage.status}
                                </Text>
                              </View>
                            </View>

                            <Text style={styles.stageDeptName}>{stage.taskdescription}</Text>

                            <View style={styles.stageContact}>
                              <View style={styles.stageContactRow}>
                                <UserIcon width={12} height={12} color={iconColor} />
                                <Text style={styles.stageContactText}>
                                  Allocated To: {stage.assignedto}
                                </Text>
                              </View>
                              <View style={styles.stageContactRow}>
                                <UserIcon width={12} height={12} color={iconColor} />
                                <Text style={styles.stageContactText}>
                                  Allocated By: {stage.assignedby}
                                </Text>
                              </View>
                              {stage.mobilenumber && (
                                <View style={styles.stageContactPhoneRow}>
                                  <TouchableOpacity
                                    style={styles.stageContactRow}
                                    onPress={() => handleCall(stage.mobilenumber!)}
                                    activeOpacity={0.7}
                                  >
                                    <PhoneIcon width={14} height={14} color={iconColor} />
                                    <Text style={[styles.stageContactPhoneText, { color: iconColor }]}>
                                      {formatMobileNumber(stage.mobilenumber)}
                                    </Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity
                                    style={[styles.stageCallButton, { borderColor: iconColor }]}
                                    onPress={() => handleCall(stage.mobilenumber!)}
                                    activeOpacity={0.7}
                                  >
                                    <Text style={[styles.stageCallButtonText, { color: iconColor }]}>Call</Text>
                                  </TouchableOpacity>
                                </View>
                              )}
                            </View>
                          </View>
                        </View>
                      );
                    }).filter(item => item !== null)}
                  </ScrollView>
                </View>
              </Card>
            )}

            {(!billStage || billStage.length === 0) && (
              <Card style={styles.emptyCard}>
                <Building2Icon width={48} height={48} color="#D1D5DB" />
                <Text style={styles.emptyText}>No stage information available for this bill</Text>
              </Card>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerBottomRow: {
    gap: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  billNumber: {
    fontSize: 14,
    color: '#6B7280',
  },
  projectName: {
    fontSize: 14,
    color: '#374151',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 16,
    paddingBottom: 1,
  },
  card: {
    padding: 16,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  detailsList: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#1F2937',
  },
  currentDeptCard: {
    padding: 16,
    marginBottom: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 2,
    borderColor: '#BFDBFE',
  },
  currentDeptHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  contactListContainer: {
    marginTop: 12,
  },
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  deptName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 12,
  },
  separator: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginBottom: 12,
  },
  contactInfo: {
    gap: 12,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  contactDetails: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  contactDesignation: {
    fontSize: 12,
    color: '#6B7280',
  },
  contactLink: {
    fontSize: 14,
    color: '#0066CC',
  },
  emailText: {
    fontSize: 12,
  },
  contactValue: {
    fontSize: 14,
    color: '#1F2937',
  },
  docsSection: {
    marginBottom: 12,
  },
  docsLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  docItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  docDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#003366',
  },
  docText: {
    fontSize: 12,
    color: '#374151',
  },
  tasksSection: {
    marginBottom: 12,
  },
  tasksLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  taskText: {
    fontSize: 12,
    color: '#374151',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    color: '#374151',
  },
  timelineContainer: {
    marginTop: 8,
  },
  timelineScrollView: {
    flex: 1,
  },
  timelineContentContainer: {
    paddingBottom: 8,
  },
  timeline: {
    gap: 0,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineIconCol: {
    alignItems: 'center',
    alignSelf: 'stretch',
  },
  timelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  timelineIconCompleted: {
    backgroundColor: '#D1FAE5',
  },
  timelineIconCurrent: {
    backgroundColor: '#DBEAFE',
  },
  timelineIconPending: {
    backgroundColor: '#F3F4F6',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 4,
    minHeight: 20,
  },
  timelineLineCompleted: {
    backgroundColor: '#86EFAC',
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineContentPending: {
    opacity: 0.5,
  },
  stageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  stageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
  },
  stageBadgeCompleted: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  stageBadgeCurrent: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  stageBadgePending: {
    backgroundColor: '#F9FAFB',
    borderColor: '#D1D5DB',
  },
  stageBadgeText: {
    fontSize: 12,
  },
  stageBadgeTextCompleted: {
    color: '#15803D',
  },
  stageBadgeTextCurrent: {
    color: '#1D4ED8',
  },
  stageBadgeTextPending: {
    color: '#6B7280',
  },
  stageDate: {
    fontSize: 12,
    color: '#6B7280',
  },
  stageDeptName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 4,
  },
  stageContact: {
    gap: 2,
  },
  stageContactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stageContactTextContainer: {
    flex: 1,
  },
  stageContactText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 2,
  },
  stageContactPhoneText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  stageContactPhoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  stageCallButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
  stageCallButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  stageSubtasks: {
    marginTop: 8,
    gap: 4,
  },
  stageSubtaskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subtaskDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2563EB',
  },
  subtaskText: {
    fontSize: 12,
    color: '#6B7280',
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 12,
  },
});
