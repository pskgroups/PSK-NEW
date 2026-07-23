import React, { useEffect, useState } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
    ArrowLeftIcon,
    CalendarIcon,
    ClockIcon,
    UsersIcon,
    FileTextIcon,
    PlusIcon,
    CheckCircle2Icon,
    MicrophoneIcon,
    UploadIcon,
    SaveIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface MeetingUpdate {
    id: string;
    timestamp: string;
    type: 'note' | 'action' | 'decision' | 'file';
    content: string;
    author: string;
}

const initialUpdates: MeetingUpdate[] = [
    { id: '1', timestamp: '10:15 AM', type: 'note', content: 'Department clarified that timeline for tender submission is fixed at Feb 15.', author: 'Arun Venkat' },
    { id: '2', timestamp: '10:32 AM', type: 'decision', content: 'BOQ quantities confirmed. No revisions expected before submission.', author: 'Meera Reddy' },
    { id: '3', timestamp: '11:05 AM', type: 'action', content: 'Technical team to prepare method statement by Jan 30.', author: 'Arun Venkat' },
];

const typeConfig = {
    note: { label: 'Note', color: Colors.blue600, bg: Colors.blue50 },
    action: { label: 'Action', color: Colors.orange500, bg: Colors.orange50 },
    decision: { label: 'Decision', color: Colors.success, bg: Colors.green50 },
    file: { label: 'File', color: Colors.gray600, bg: Colors.gray50 },
};

export default function MeetingUpdatesScreen() {
    const router = useRouter();
    const { meetingId } = useLocalSearchParams<{ meetingId: string }>();
    const [updates, setUpdates] = useState<MeetingUpdate[]>(initialUpdates);
    const [newNote, setNewNote] = useState('');
    const [selectedType, setSelectedType] = useState<'note' | 'action' | 'decision'>('note');

    const handleAddUpdate = () => {
        if (!newNote.trim()) { Alert.alert('Error', 'Please enter update text'); return; }
        const update: MeetingUpdate = {
            id: Date.now().toString(),
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            type: selectedType,
            content: newNote.trim(),
            author: 'You',
        };
        setUpdates([...updates, update]);
        setNewNote('');
        Alert.alert('Success', 'Update added');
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
                        <Text style={styles.titleText}>Meeting Updates</Text>
                        <Text style={styles.subtitleText}>Pre-Bid Meeting • {meetingId || 'M001'}</Text>
                    </View>
                    <TouchableOpacity
                        style={styles.saveBtn}
                        onPress={() => Alert.alert('Saved', 'Meeting updates saved successfully')}
                    >
                        <SaveIcon width={18} height={18} color={Colors.primary} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Meeting Context */}
                <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200, borderWidth: 2 }]}>
                    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                        <CalendarIcon width={20} height={20} color={Colors.blue600} />
                        <View>
                            <Text style={{ fontWeight: '700', color: Colors.gray800 }}>Pre-Bid Meeting</Text>
                            <Text style={{ fontSize: 12, color: Colors.gray600 }}>2026-01-28 • 10:00 AM • PWD Head Office</Text>
                        </View>
                    </View>
                </View>

                {/* Add Update */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Add Update</Text>

                    {/* Type Selector */}
                    <View style={styles.typeRow}>
                        {(['note', 'action', 'decision'] as const).map((t) => (
                            <TouchableOpacity
                                key={t}
                                style={[styles.typeBtn, selectedType === t && { backgroundColor: typeConfig[t].color }]}
                                onPress={() => setSelectedType(t)}
                            >
                                <Text style={[styles.typeBtnText, selectedType === t && { color: Colors.white }]}>
                                    {typeConfig[t].label}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    <TextInput
                        style={styles.updateInput}
                        placeholder={`Add a ${selectedType}...`}
                        placeholderTextColor={Colors.gray400}
                        value={newNote}
                        onChangeText={setNewNote}
                        multiline
                        numberOfLines={3}
                    />

                    <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
                        <TouchableOpacity style={styles.micBtn}>
                            <MicrophoneIcon width={16} height={16} color={Colors.gray600} />
                            <Text style={styles.micBtnText}>Voice</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.micBtn}>
                            <UploadIcon width={16} height={16} color={Colors.gray600} />
                            <Text style={styles.micBtnText}>Attach</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.addUpdateBtn, { flex: 1 }]} onPress={handleAddUpdate} activeOpacity={0.85}>
                            <PlusIcon width={16} height={16} color={Colors.primary} />
                            <Text style={styles.addUpdateText}>Add Update</Text>
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Updates Timeline */}
                <View>
                    <Text style={[styles.cardTitle, { marginBottom: 12 }]}>Meeting Timeline ({updates.length} updates)</Text>
                    {updates.map((update, idx) => {
                        const config = typeConfig[update.type];
                        return (
                            <View key={update.id} style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                                <View style={{ alignItems: 'center' }}>
                                    <View style={[styles.timelineDot, { backgroundColor: config.color }]} />
                                    {idx < updates.length - 1 && <View style={styles.timelineLine} />}
                                </View>
                                <View style={[styles.updateCard, { borderLeftColor: config.color }]}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                                        <View style={[styles.typePill, { backgroundColor: config.bg }]}>
                                            <Text style={[styles.typePillText, { color: config.color }]}>{config.label}</Text>
                                        </View>
                                        <Text style={styles.timestamp}>{update.timestamp}</Text>
                                    </View>
                                    <Text style={styles.updateContent}>{update.content}</Text>
                                    <Text style={styles.updateAuthor}>— {update.author}</Text>
                                </View>
                            </View>
                        );
                    })}
                </View>

                {/* Summary button */}
                <TouchableOpacity style={styles.generateBtn} activeOpacity={0.85}>
                    <FileTextIcon width={18} height={18} color={Colors.white} />
                    <Text style={styles.generateBtnText}>Generate Meeting Summary</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, padding: 16 },
    headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 18, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    saveBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.amber, alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    card: { backgroundColor: Colors.white, borderRadius: 14, padding: 8, borderWidth: 1, borderColor: Colors.gray200, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 0.5 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800 },
    typeRow: { flexDirection: 'row', gap: 8, marginVertical: 10 },
    typeBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.gray300, alignItems: 'center', backgroundColor: Colors.white },
    typeBtnText: { fontSize: 12, fontWeight: '600', color: Colors.gray600 },
    updateInput: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, paddingTop: 10, height: 80, textAlignVertical: 'top', fontSize: 13, color: Colors.gray800 },
    micBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: Colors.gray300 },
    micBtnText: { fontSize: 12, color: Colors.gray600 },
    addUpdateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10, backgroundColor: Colors.amber },
    addUpdateText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
    timelineDot: { width: 14, height: 14, borderRadius: 7, marginTop: 4 },
    timelineLine: { width: 2, flex: 1, backgroundColor: Colors.gray200, marginVertical: 4, alignSelf: 'center' },
    updateCard: { flex: 1, backgroundColor: Colors.white, borderRadius: 12, borderWidth: 1, borderColor: Colors.gray200, borderLeftWidth: 3, padding: 12 },
    typePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    typePillText: { fontSize: 11, fontWeight: '700' },
    timestamp: { fontSize: 11, color: Colors.gray500 },
    updateContent: { fontSize: 13, color: Colors.gray800, lineHeight: 18, marginBottom: 6 },
    updateAuthor: { fontSize: 11, color: Colors.gray500, fontStyle: 'italic' },
    generateBtn: { height: 52, backgroundColor: Colors.primary, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    generateBtnText: { fontSize: 15, fontWeight: '700', color: Colors.white },
});
