import React, { useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { CalendarIcon, ClockIcon, MapPinIcon, AlertCircleIcon, ChevronRightIcon } 
from '@/components/svg';
import { LinearGradient } from 'expo-linear-gradient';
import { selectTenderByKey } from '@/services/sqlitedb/db';

interface Meeting {
  id: string;
  title: string;
  time: string;
  location: string;
  tenderRef: string;
  status: 'urgent' | 'upcoming';
  minutesUntil?: number;
  tenderbasicid: string;
}

export default function MyMeetingsCard() {
  const router = useRouter();
  const todayMeetings: Meeting[] = selectTenderByKey('select_dashboard_tender_meetingtoday', []) || [];

  // console.log('todayMeetings', todayMeetings);

  // const todayMeetings: Meeting[] = [
  //   {
  //     id: 'M001',
  //     title: 'Pre-Bid Meeting',
  //     time: '10:00 AM',
  //     location: 'PWD Head Office',
  //     tenderRef: 'TN/PWD/2026/001',
  //     status: 'urgent',
  //     minutesUntil: 180
  //   },
  //   {
  //     id: 'M002',
  //     title: 'Clarification Meeting',
  //     time: '02:30 PM',
  //     location: 'Virtual Meeting',
  //     tenderRef: 'TN/HIGHWAYS/2026/045',
  //     status: 'upcoming'
  //   }
  // ];

  // const getTimeUntilText = (minutesUntil?: number) => {
  //   if (!minutesUntil) return '';
  //   if (minutesUntil < 60) return `In ${minutesUntil}m`;
  //   return `In ${Math.floor(minutesUntil / 60)}h`;
  // };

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

  const renderMeetingItem = ({ item }: { item: Meeting }) => {
    const isUrgent = item.status === 'urgent';

    return (
      <TouchableOpacity 
        activeOpacity={0.7}
        onPress={() => router.push({ pathname: '/(tender)/(my-meetings)/TenderMeetingDetail', params: { id: item.id } })}
        disabled={true}
        style={[styles.meetingCard, isUrgent ? styles.urgentBorder : styles.normalBorder]}
      >
        {isUrgent && (
          <LinearGradient
            colors={['rgba(254, 242, 242, 1)', 'rgba(255, 247, 237, 1)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        
        <View style={styles.cardHeader}>
          <View style={styles.flex1}>
            <View style={styles.titleRow}>
              <Text style={styles.meetingTitle}>{item.title}</Text>
              {item.minutesUntil && (
                <View style={styles.timeBadge}>
                  <Text style={styles.timeBadgeText}>{item.minutesUntil}</Text>
                </View>
              )}
            </View>
            <Text style={styles.tenderRef}>{item.tenderRef}</Text>
            
            <View style={styles.infoRow}>
              <View style={styles.iconTextGap}>
                <ClockIcon width={12} height={12} color="#666" />
                <Text style={styles.infoText}>{item.time}</Text>
              </View>
              <View style={styles.iconTextGap}>
                <MapPinIcon width={12} height={12} color="#666" />
                <Text style={styles.infoText} numberOfLines={1}>{item.location}</Text>
              </View>
            </View>
          </View>
          <ChevronRightIcon width={18} height={18} color="#999" />
        </View>

        {isUrgent && (
          <View style={styles.urgentFooter}>
            <AlertCircleIcon width={12} height={12} color="#b91c1c" />
            <Text style={styles.urgentFooterText}>Tap to add meeting notes & competitor data</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View>
      <LinearGradient
        colors={['#fff7ed', '#ffffff']}
        style={styles.mainCard}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <CalendarIcon width={20} height={20} color="#ea580c" />
            <Text style={styles.headerTitle}>My Meetings Today</Text>
          </View>
          {todayMeetings.length > 0 && (
            <View style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{todayMeetings.length}</Text>
            </View>
          )}
        </View>

        {todayMeetings.length === 0 ? (
          <View style={styles.emptyState}>
            <CalendarIcon width={40} height={40} color="#ea580c" />
            <Text style={styles.emptyStateText}>No meeting available</Text>
          </View>
        ) : (
          <>
            <FlatList
              data={todayMeetings.slice(0, 2)}
              keyExtractor={(item: Meeting, index: number) => item.id ?? `meeting-${index}`}
              renderItem={renderMeetingItem}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
            />
            {todayMeetings.length > 2 && (
              <TouchableOpacity style={styles.viewAllButton}>
                <Text style={styles.viewAllText}>View All {todayMeetings.length} Meetings</Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  mainCard: {
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f97316',
    elevation: 0.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  countBadge: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  countBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  emptyStateText: {
    marginTop: 10,
    fontSize: 14,
    color: '#ea580c',
    fontWeight: '500',
  },
  meetingCard: {
    borderRadius: 8,
    padding: 12,
    overflow: 'hidden',
  },
  urgentBorder: {
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  normalBorder: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: '#fff',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  flex1: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  meetingTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  timeBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  timeBadgeText: {
    color: '#b91c1c',
    fontSize: 10,
    fontWeight: '600',
  },
  tenderRef: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  iconTextGap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#4b5563',
    maxWidth: 100,
  },
  urgentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  urgentFooterText: {
    fontSize: 11,
    color: '#b91c1c',
    fontWeight: '500',
  },
  viewAllButton: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ea580c',
    borderRadius: 6,
    paddingVertical: 8,
    alignItems: 'center',
  },
  viewAllText: {
    color: '#ea580c',
    fontSize: 14,
    fontWeight: '500',
  },
});