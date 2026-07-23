import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, CalendarIcon, ClockIcon, MapPinIcon, UsersIcon, VideoIcon, SaveIcon, PlusIcon, Trash2Icon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import Dropdown from '@/components/ui/dropdown';

const MEETING_TEMPLATES = [
    { title: 'Pre-Bid Meeting', type: 'pre-bid', desc: 'Initial meeting before bid submission', color: Colors.blue600, bg: Colors.blue50 },
    { title: 'BOQ Discussion', type: 'boq', desc: 'Review and finalize BOQ items', color: Colors.orange600, bg: Colors.orange50 },
    { title: 'Internal Bid Review', type: 'review', desc: 'Internal team review of bid strategy', color: Colors.success, bg: Colors.green50 },
    { title: 'Client Presentation', type: 'client', desc: 'Presentation to client/department', color: Colors.purple600, bg: Colors.purple50 },
    { title: 'Post-Bid Analysis', type: 'post-bid', desc: 'Review after bid submission', color: Colors.teal600, bg: Colors.teal50 },
    { title: 'Custom Meeting', type: 'custom', desc: 'Create a custom meeting', color: Colors.gray600, bg: Colors.gray100 },
];

export default function TenderMeetingSchedulerScreen() {
    const router = useRouter();
    const { tenderId } = useLocalSearchParams<{ tenderId: string }>();
    const [selectedTemplate, setSelectedTemplate] = useState('');
    const [formData, setFormData] = useState({
        title: '', date: '', time: '', duration: '60', location: '', meetingLink: '',
        description: '', agenda: '', isVirtual: false, reminder: '30min',
    });
    const [attendees, setAttendees] = useState(['Arun Venkat']);

    const handleSchedule = () => {
        if (!formData.title || !formData.date || !formData.time) {
            Alert.alert('Error', 'Please fill in meeting title, date, and time.'); return;
        }
        Alert.alert('Scheduled!', 'Meeting scheduled successfully. Invites will be sent to all attendees.', [{ text: 'OK', onPress: () => router.back() }]);
    };

    const selectTemplate = (template: typeof MEETING_TEMPLATES[0]) => {
        setSelectedTemplate(template.type);
        setFormData({ ...formData, title: template.title });
    };

    const Field = ({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) => (
        <View style={styles.field}>
            <Text style={styles.label}>{label}{required && <Text style={{ color: Colors.error }}> *</Text>}</Text>
            {children}
        </View>
    );     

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
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerTitle}>
                    <Text style={styles.titleText}>Schedule Meeting</Text>
                    <Text style={styles.subtitleText}>Plan a tender-related meeting</Text>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Meeting Templates */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Meeting Type</Text>
                    <View style={{ gap: 8 }}>
                        {MEETING_TEMPLATES.map((tpl) => (
                            <TouchableOpacity
                                key={tpl.type}
                                style={[styles.templateCard, selectedTemplate === tpl.type && { borderColor: tpl.color, borderWidth: 2, backgroundColor: tpl.bg }]}
                                onPress={() => selectTemplate(tpl)}
                                activeOpacity={0.8}
                            >
                                <View style={[styles.templateDot, { backgroundColor: tpl.color }]} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.templateTitle, selectedTemplate === tpl.type && { color: tpl.color }]}>{tpl.title}</Text>
                                    <Text style={styles.templateDesc}>{tpl.desc}</Text>
                                </View>
                                {selectedTemplate === tpl.type && (
                                    <View style={[styles.selectedDot, { backgroundColor: tpl.color }]} />
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                {/* Meeting Details */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <CalendarIcon width={18} height={18} color={Colors.primary} />
                        <Text style={styles.cardTitle}>Meeting Details</Text>
                    </View>
                    <Field label="Meeting Title" required>
                        <TextInput style={styles.input} value={formData.title} onChangeText={(v) => setFormData({ ...formData, title: v })} placeholder="e.g., Pre-Bid Meeting" placeholderTextColor={Colors.gray400} />
                    </Field>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                            <Field label="Date" required>
                                <TextInput style={styles.input} value={formData.date} onChangeText={(v) => setFormData({ ...formData, date: v })} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.gray400} />
                            </Field>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Field label="Time" required>
                                <TextInput style={styles.input} value={formData.time} onChangeText={(v) => setFormData({ ...formData, time: v })} placeholder="HH:MM" placeholderTextColor={Colors.gray400} />
                            </Field>
                        </View>
                    </View>
                    <Field label="Duration">
                        <Dropdown
                            value={formData.duration}
                            data={[
                                { label: '30 minutes', value: '30' }, { label: '1 hour', value: '60' },
                                { label: '1.5 hours', value: '90' }, { label: '2 hours', value: '120' },
                                { label: '3 hours', value: '180' }, { label: 'Half Day', value: '240' },
                            ]}
                            placeholder="Select duration"
                            onSelect={(item) => setFormData({ ...formData, duration: String(item.value) })}
                        />
                    </Field>

                    {/* Location / Virtual Toggle */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Meeting Mode</Text>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <TouchableOpacity
                                style={[styles.modeBtn, !formData.isVirtual && styles.modeBtnActive]}
                                onPress={() => setFormData({ ...formData, isVirtual: false })}
                            >
                                <MapPinIcon width={16} height={16} color={!formData.isVirtual ? Colors.white : Colors.gray600} />
                                <Text style={[styles.modeBtnText, !formData.isVirtual && { color: Colors.white }]}>In-Person</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.modeBtn, formData.isVirtual && styles.modeBtnActive]}
                                onPress={() => setFormData({ ...formData, isVirtual: true })}
                            >
                                <VideoIcon width={16} height={16} color={formData.isVirtual ? Colors.white : Colors.gray600} />
                                <Text style={[styles.modeBtnText, formData.isVirtual && { color: Colors.white }]}>Virtual</Text>
                            </TouchableOpacity>
                        </View>
                    </View>

                    {formData.isVirtual ? (
                        <Field label="Meeting Link">
                            <TextInput style={styles.input} value={formData.meetingLink} onChangeText={(v) => setFormData({ ...formData, meetingLink: v })} placeholder="https://meet.google.com/..." placeholderTextColor={Colors.gray400} keyboardType="url" />
                        </Field>
                    ) : (
                        <Field label="Location">
                            <TextInput style={styles.input} value={formData.location} onChangeText={(v) => setFormData({ ...formData, location: v })} placeholder="Meeting room or address" placeholderTextColor={Colors.gray400} />
                        </Field>
                    )}
                </View>

                {/* Attendees */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <UsersIcon width={18} height={18} color={Colors.primary} />
                            <Text style={styles.cardTitle}>Attendees</Text>
                        </View>
                        <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.blue50, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 }}
                            onPress={() => setAttendees([...attendees, ''])}
                        >
                            <PlusIcon width={14} height={14} color={Colors.blue600} />
                            <Text style={{ fontSize: 12, fontWeight: '700', color: Colors.blue600 }}>Add</Text>
                        </TouchableOpacity>
                    </View>
                    {attendees.map((att, idx) => (
                        <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                            <View style={styles.attendeeAvatar}>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.white }}>{att ? att[0] : '?'}</Text>
                            </View>
                            <TextInput
                                style={[styles.input, { flex: 1 }]}
                                value={att}
                                onChangeText={(v) => {
                                    const copy = [...attendees];
                                    copy[idx] = v;
                                    setAttendees(copy);
                                }}
                                placeholder="Attendee name"
                                placeholderTextColor={Colors.gray400}
                            />
                            {idx > 0 && (
                                <TouchableOpacity onPress={() => setAttendees(attendees.filter((_, i) => i !== idx))}>
                                    <Trash2Icon width={18} height={18} color={Colors.error} />
                                </TouchableOpacity>
                            )}
                        </View>
                    ))}
                </View>

                {/* Agenda */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Agenda & Notes</Text>
                    <Field label="Meeting Agenda">
                        <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]} value={formData.agenda} onChangeText={(v) => setFormData({ ...formData, agenda: v })} placeholder="List agenda items..." placeholderTextColor={Colors.gray400} multiline />
                    </Field>
                    <Field label="Reminder">
                        <Dropdown
                            value={formData.reminder}
                            data={[
                                { label: '15 minutes before', value: '15min' }, { label: '30 minutes before', value: '30min' },
                                { label: '1 hour before', value: '1hr' }, { label: '1 day before', value: '1day' },
                            ]}
                            placeholder="Select reminder"
                            onSelect={(item) => setFormData({ ...formData, reminder: String(item.value) })}
                        />
                    </Field>
                </View>

                <TouchableOpacity style={styles.scheduleBtn} onPress={handleSchedule} activeOpacity={0.85}>
                    <SaveIcon width={20} height={20} color={Colors.primary} />
                    <Text style={styles.scheduleBtnText}>Schedule Meeting</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.cancelBtnFull} onPress={() => router.back()}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 18, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 14 },
    card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.gray200, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800 },
    templateCard: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.gray200, padding: 12, backgroundColor: Colors.gray50 },
    templateDot: { width: 10, height: 10, borderRadius: 5 },
    templateTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    templateDesc: { fontSize: 12, color: Colors.gray500, marginTop: 1 },
    selectedDot: { width: 12, height: 12, borderRadius: 6 },
    field: { marginBottom: 12 },
    label: { fontSize: 13, fontWeight: '600', color: Colors.gray700, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, color: Colors.gray800, backgroundColor: Colors.white },
    modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 10, borderWidth: 2, borderColor: Colors.gray300, backgroundColor: Colors.white },
    modeBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    modeBtnText: { fontSize: 14, fontWeight: '600', color: Colors.gray600 },
    attendeeAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    scheduleBtn: { height: 52, backgroundColor: Colors.amber, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    scheduleBtnText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
    cancelBtnFull: { height: 52, borderRadius: 12, borderWidth: 2, borderColor: Colors.gray300, alignItems: 'center', justifyContent: 'center' },
    cancelBtnText: { fontSize: 15, fontWeight: '600', color: Colors.gray600 },
});
