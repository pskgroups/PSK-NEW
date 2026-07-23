import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    Alert,
    BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
    ArrowLeftIcon,
    CalendarIcon,
    ClockIcon,
    UsersIcon,
    MapPinIcon,
    VideoIcon,
    FileTextIcon,
    PlusIcon,
    Trash2Icon,
    Building2Icon,
    UserIcon,
    CheckCircle2Icon,
    ChevronDownIcon,
    ChevronUpIcon,
} from '@/components/svg';
import { Colors } from '@/constants/Colors';
import { selectTenderByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';

interface Competitor {
    id: string;
    companyName: string;
    responsiblePerson: string;
    designation?: string;
    contactNumber?: string;
    notes: string;
}

interface CompetitorTips {
    id: string;
    meetingpoints: string;
}

// const meetingData = {
//     id: 'M001',
//     tenderId: 'T001',
//     tenderTitle: 'Construction of Multi-Storey Government Office Complex',
//     meetingType: 'Pre-Bid Meeting',
//     stage: 'Pre-Bid Stage',
//     date: '2026-01-28',
//     time: '10:00 AM',
//     duration: 120,
//     location: 'PWD Head Office, Conference Hall A',
//     isVirtual: false,
//     attendees: ['Arun Venkat - Tender Manager', 'Meera Reddy - Tender Executive', 'Technical Team Lead', 'Commercial Team Lead'],
//     organizer: 'Arun Venkat',
//     status: 'today',
//     agenda: [
//         'Technical clarifications',
//         'Commercial terms and conditions',
//         'BOQ review and queries',
//         'Submission process and requirements',
//         'Earnest Money Deposit details',
//     ],
//     actualStartTime: '10:05 AM',
//     actualEndTime: '12:20 PM',
//     isCompleted: false,
// };

interface attendees {
    id: string;
    name: string;
}

interface agenda {
    id: string;
    title: string;
}

interface MeetingData {
  id: string;
  tenderId: string;
  title: string;
  meetingType: string;
  stage: string;
  date: string; // or Date if you plan to store Date object
  time: string;
  duration: number; // in minutes
  location: string;
  isVirtual: boolean;
  organizer: string;
  status: 'today'; // better to restrict values
  actualStartTime?: string; // optional (may not exist before meeting starts)
  actualEndTime?: string;   // optional
  isCompleted: boolean;
  tenderbasicid: string;
  department: string;
}

export default function TenderMeetingDetailScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    // const [competitors, setCompetitors] = useState<Competitor[]>([
    //     { id: 'C1', companyName: 'Larsen & Toubro Ltd', responsiblePerson: 'Ramesh Kumar', designation: 'Project Manager', contactNumber: '+91 98765 43210', notes: 'Very competitive on pricing. Strong technical team. Previously won 3 government projects in Chennai.' },
    //     { id: 'C2', companyName: 'Shapoorji Pallonji', responsiblePerson: 'Anil Desai', designation: 'Tender Manager', contactNumber: '+91 98765 12345', notes: 'Known for quality work. Might quote higher. Has good relationships with PWD.' },
    // ]);
    const [newComp, setNewComp] = useState({ companyName: '', responsiblePerson: '', designation: '', contactNumber: '', notes: '' });
    const [showAddForm, setShowAddForm] = useState(false);
    const [showDetails, setShowDetails] = useState(true);
    const [showAgenda, setShowAgenda] = useState(true);
    const [meeting, setMeeting] = useState<MeetingData>({} as MeetingData);
    const [attendees, setAttendees] = useState<attendees[]>([]);
    const [agenda, setAgenda] = useState<agenda[]>([]);
    const [competitors, setCompetitors] = useState<Competitor[]>([]);
    const [competitorTips, setCompetitorTips] = useState<CompetitorTips[]>([]);
    const [loading, setLoading] = useState(true);

    // console.log('id', id);

    // const data: MeetingData = selectByKey('select_my_meetings_details', [id])[0] || [];
    // const attendeesData: attendees[] = selectByKey('select_my_meetings_attendees', [id]);
    // const agendaData: agenda[] = selectByKey('select_my_meetings_agenda', [id]);
    // const competitorsData: Competitor[] = selectByKey('select_my_meetings_competitors', [id]);
    // const competitorTipsData: CompetitorTips[] = selectByKey('select_my_meetings_competitors_tips', [id]);
    
    // console.log('data', data);
    // console.log('attendeesData', attendeesData);
    // console.log('agendaData', agendaData);
    // console.log('competitorsData', competitorsData);
    // console.log('competitorTipsData', competitorTipsData);

    // const meeting = useMemo((): MeetingData | null => {
    //     if (!meetingParam || typeof meetingParam !== 'string') return null;
    //     try {
    //         const parsed = JSON.parse(meetingParam) as MeetingData;
    //         const attendees: attendees[] = selectByKey('select_my_meetings_attendees',[parsed.tenderbasicid]);
    //         const agenda: agenda[] = selectByKey('select_my_meetings_agenda',[parsed.tenderbasicid]);
    //         return { ...parsed, attendees, agenda };
    //     } catch {
    //         return null;
    //     }
    // }, [meetingParam]);

    useFocusEffect(
        useCallback(() => {
            setLoading(true);
            try {
                const data: MeetingData = selectTenderByKey('select_my_meetings_details', [id])[0] || [];
                const attendees: attendees[] = selectTenderByKey('select_my_meetings_attendees', [id]);
                const agenda: agenda[] = selectTenderByKey('select_my_meetings_agenda', [id]);
                const competitors: Competitor[] = selectTenderByKey('select_my_meetings_competitors', [id]);
                const competitorTips: CompetitorTips[] = selectTenderByKey('select_my_meetings_competitors_tips', [id]);
                // console.log('data', data,id);
                setMeeting(data);
                setAttendees(attendees);
                setAgenda(agenda);
                setCompetitors(competitors);
                setCompetitorTips(competitorTips);
            } catch (_) {
                setMeeting({} as MeetingData);
                setAttendees([]);
                setAgenda([]);
                setCompetitors([]);
                setCompetitorTips([]);
            } finally {
                setLoading(false);
            }
        }, [])
    );

    const handleAddCompetitor = () => {
        if (!newComp.companyName || !newComp.responsiblePerson) {
            Alert.alert('Error', 'Please fill in company name and responsible person');
            return;
        }
        setCompetitors([...competitors, { id: `C${Date.now()}`, ...newComp }]);
        setNewComp({ companyName: '', responsiblePerson: '', designation: '', contactNumber: '', notes: '' });
        setShowAddForm(false);
        Alert.alert('Success', 'Competitor added successfully');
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
        <View style={styles.safe}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.titleText}>{meeting.meetingType}</Text>
                        <Text style={styles.subtitleText} numberOfLines={1}>{meeting.department}</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.updatesBtn}
                        onPress={() => router.push({ pathname: '/(tender)/(meeting-updates)/MeetingUpdates', params: { meetingId: meeting?.id } })}
                        activeOpacity={0.85}
                    >
                        <PlusIcon width={14} height={14} color={Colors.white} />
                        <Text style={styles.updatesBtnText}>Updates</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Meeting Status Card */}
                <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200, borderWidth: 2 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <View style={styles.calIcon}>
                            <CalendarIcon width={22} height={22} color={Colors.white} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: '700', fontSize: 14, color: Colors.gray800 }}>{meeting?.stage}</Text>
                            <Text style={{ fontSize: 12, color: Colors.gray600, marginTop: 2 }}>{formatDate(meeting.date)} • {meeting?.time}</Text>
                        </View>
                        <View style={styles.scheduledBadge}>
                            <Text style={styles.scheduledText}>{meeting?.isCompleted ? 'Completed' : 'Scheduled'}</Text>
                        </View>
                    </View>
                </View>

                {/* Meeting Details */}
                <View style={styles.card}>
                    <TouchableOpacity style={styles.sectionToggle} onPress={() => setShowDetails(!showDetails)}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <FileTextIcon width={18} height={18} color={Colors.blue600} />
                            <Text style={styles.cardTitle}>Meeting Details</Text>
                        </View>
                        {showDetails ? <ChevronUpIcon width={18} height={18} color={Colors.gray500} /> : <ChevronDownIcon width={18} height={18} color={Colors.gray500} />}
                    </TouchableOpacity>
                    {showDetails && (
                        <View style={{ gap: 12, marginTop: 12 }}>
                            <View style={styles.detailRow}>
                                <ClockIcon width={18} height={18} color={Colors.gray500} />
                                <View>
                                    <Text style={styles.detailLabel}>Duration</Text>
                                    <Text style={styles.detailValue}>{meeting?.duration} minutes</Text>
                                    {meeting?.actualStartTime && (
                                        <Text style={styles.detailSub}>Actual: {meeting?.actualStartTime} - {meeting?.actualEndTime}</Text>
                                    )}
                                </View>
                            </View>
                            <View style={styles.detailRow}>
                                {meeting?.isVirtual ? <VideoIcon width={18} height={18} color={Colors.blue600} /> : <MapPinIcon width={18} height={18} color={Colors.gray500} />}
                                <View>
                                    <Text style={styles.detailLabel}>{meeting?.isVirtual ? 'Virtual Meeting' : 'Location'}</Text>
                                    <Text style={styles.detailValue}>{meeting?.location || 'Online'}</Text>
                                </View>
                            </View>
                            <View style={styles.detailRow}>
                                <UsersIcon width={18} height={18} color={Colors.gray500} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.detailLabel}>Attendees ({attendees.length})</Text>
                                    {attendees.map((item, idx) => (
                                        <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.blue600 }} />
                                            <Text style={styles.detailValue}>{item.name}</Text>
                                        </View>
                                    ))}
                                </View>
                            </View>
                        </View>
                    )}
                </View>

                {/* Agenda */}
                <View style={styles.card}>
                    <TouchableOpacity style={styles.sectionToggle} onPress={() => setShowAgenda(!showAgenda)}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <FileTextIcon width={18} height={18} color={Colors.blue600} />
                            <Text style={styles.cardTitle}>Meeting Agenda</Text>
                        </View>
                        {showAgenda ? <ChevronUpIcon width={18} height={18} color={Colors.gray500} /> : <ChevronDownIcon width={18} height={18} color={Colors.gray500} />}
                    </TouchableOpacity>
                    {showAgenda && (
                        <View style={{ marginTop: 12, gap: 8 }}>
                            {agenda.map((item, idx) => (
                                <View key={idx} style={styles.agendaItem}>
                                    <View style={styles.agendaNum}>
                                        <Text style={styles.agendaNumText}>{idx + 1}</Text>
                                    </View>
                                    <Text style={styles.agendaText}>{item.title}</Text>
                                </View>
                            ))}
                        </View>
                    )}
                </View>

                {/* Competitor Intelligence */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Building2Icon width={18} height={18} color={Colors.orange500} />
                            <Text style={styles.cardTitle}>Competitor Intelligence</Text>
                            <View style={styles.countBadge}>
                                <Text style={styles.countBadgeText}>{competitors.length}</Text>
                            </View>
                        </View>
                        {/* <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddForm(!showAddForm)}>
                                <PlusIcon width={14} height={14} color={Colors.white} />
                            <Text style={styles.addBtnText}>Add</Text>
                        </TouchableOpacity> */}
                    </View>

                    {showAddForm && (
                        <View style={[styles.addForm, { marginBottom: 12 }]}>
                            <Text style={styles.addFormTitle}>Add New Competitor</Text>
                            {[
                                { key: 'companyName', placeholder: 'Company Name *' },
                                { key: 'responsiblePerson', placeholder: 'Responsible Person *' },
                                { key: 'designation', placeholder: 'Designation' },
                                { key: 'contactNumber', placeholder: 'Contact Number' },
                            ].map((field) => (
                                <TextInput
                                    key={field.key}
                                    style={styles.formInput}
                                    placeholder={field.placeholder}
                                    placeholderTextColor={Colors.gray400}
                                    value={newComp[field.key as keyof typeof newComp]}
                                    onChangeText={(v) => setNewComp({ ...newComp, [field.key]: v })}
                                />
                            ))}
                            <TextInput
                                style={[styles.formInput, styles.formTextArea]}
                                placeholder="Notes / Intelligence..."
                                placeholderTextColor={Colors.gray400}
                                value={newComp.notes}
                                onChangeText={(v) => setNewComp({ ...newComp, notes: v })}
                                multiline
                                numberOfLines={3}
                            />
                            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                                <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => setShowAddForm(false)}>
                                    <Text style={styles.outlineBtnText}>Cancel</Text>
                                </TouchableOpacity>
                                <TouchableOpacity style={[styles.greenBtn, { flex: 1 }]} onPress={handleAddCompetitor}>
                                    <CheckCircle2Icon width={14} height={14} color={Colors.white} />
                                    <Text style={styles.greenBtnText}>Add</Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {competitors.map((comp) => (
                        <View key={comp.id} style={styles.competitorCard}>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <Building2Icon width={14} height={14} color={Colors.orange500} />
                                        <Text style={styles.compName}>{comp.companyName}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                                        <UserIcon width={12} height={12} color={Colors.gray500} />
                                        <Text style={styles.compPerson}>{comp.responsiblePerson}</Text>
                                        {comp.designation && <Text style={styles.compDesig}>• {comp.designation}</Text>}
                                    </View>
                                    {comp.contactNumber && <Text style={styles.compPhone}>📞 {comp.contactNumber}</Text>}
                                </View>
                                <TouchableOpacity onPress={() => setCompetitors(competitors.filter(c => c.id !== comp.id))}>
                                    <Trash2Icon width={16} height={16} color={Colors.error} />
                                </TouchableOpacity>
                            </View>
                            {comp.notes && (
                                <View style={styles.notesBox}>
                                    <Text style={styles.notesLabel}>Intelligence Notes:</Text>
                                    <Text style={styles.notesText}>{comp.notes}</Text>
                                </View>
                            )}
                        </View>
                    ))}

                    {competitors.length === 0 && !showAddForm && (
                        <View style={{ alignItems: 'center', paddingVertical: 24 }}>
                            <Building2Icon width={40} height={40} color={Colors.orange500} />
                            <Text style={{ fontSize: 13, color: Colors.gray500, marginTop: 8 }}>No competitor information added yet</Text>
                        </View>
                    )}
                </View>

                {/* Tips */}
                <View style={[styles.card, { backgroundColor: Colors.orange50, borderColor: Colors.orange100 }]}>
                    <Text style={{ fontWeight: '700', fontSize: 13, color: Colors.gray800, marginBottom: 8 }}>💡 Competitor Intelligence Tips</Text>
                    {competitorTips.length > 0 ? (
                        competitorTips.map((item, idx) => (
                            <Text key={idx} style={{ fontSize: 12, color: Colors.gray600, marginBottom: 4 }}>• {item.meetingpoints}</Text>
                        ))
                    ) : (
                        <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                            <Text style={{ fontSize: 32, marginBottom: 4 }}>💡</Text>
                            <Text style={{ fontSize: 13, color: Colors.gray600, marginTop: 4 }}>No Competitor Intelligence Tips Found</Text>
                        </View>
                    )}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, padding: 16, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 18, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    updatesBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.success, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
    updatesBtnText: { fontSize: 12, fontWeight: '700', color: Colors.white },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    card: { backgroundColor: Colors.white, borderRadius: 14, padding: 8, borderWidth: 1, borderColor: Colors.gray200, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    calIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.blue600, alignItems: 'center', justifyContent: 'center' },
    scheduledBadge: { backgroundColor: Colors.blue600, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
    scheduledText: { fontSize: 11, fontWeight: '700', color: Colors.white },
    sectionToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800 },
    detailRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
    detailLabel: { fontSize: 12, color: Colors.gray500, marginBottom: 2 },
    detailValue: { fontSize: 13, fontWeight: '600', color: Colors.gray700 },
    detailSub: { fontSize: 11, color: Colors.gray500, marginTop: 2 },
    agendaItem: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.gray50, borderRadius: 8, padding: 10 },
    agendaNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: Colors.blue100, alignItems: 'center', justifyContent: 'center' },
    agendaNumText: { fontSize: 11, fontWeight: '700', color: Colors.blue700 },
    agendaText: { fontSize: 13, color: Colors.gray700, flex: 1 },
    countBadge: { backgroundColor: Colors.orange100, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
    countBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.orange500 },
    addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.orange500, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
    addBtnText: { fontSize: 12, fontWeight: '700', color: Colors.white },
    addForm: { backgroundColor: Colors.blue50, borderRadius: 12, borderWidth: 2, borderColor: Colors.blue200, borderStyle: 'dashed', padding: 14, gap: 8 },
    addFormTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, marginBottom: 4 },
    formInput: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 8, paddingHorizontal: 12, height: 42, fontSize: 13, color: Colors.gray800, backgroundColor: Colors.white },
    formTextArea: { height: 80, textAlignVertical: 'top', paddingTop: 10 },
    outlineBtn: { height: 42, borderWidth: 2, borderColor: Colors.gray300, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: Colors.gray700 },
    greenBtn: { height: 42, backgroundColor: Colors.success, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    greenBtnText: { fontSize: 13, fontWeight: '700', color: Colors.white },
    competitorCard: { backgroundColor: Colors.orange50, borderLeftWidth: 4, borderLeftColor: Colors.orange500, borderRadius: 10, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: Colors.orange100 },
    compName: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    compPerson: { fontSize: 12, color: Colors.gray600 },
    compDesig: { fontSize: 12, color: Colors.gray500 },
    compPhone: { fontSize: 11, color: Colors.gray500, marginTop: 4 },
    notesBox: { backgroundColor: Colors.white, borderRadius: 8, borderWidth: 1, borderColor: Colors.orange200, padding: 10, marginTop: 8 },
    notesLabel: { fontSize: 11, fontWeight: '700', color: Colors.gray700, marginBottom: 4 },
    notesText: { fontSize: 12, color: Colors.gray600, lineHeight: 18 },
});
