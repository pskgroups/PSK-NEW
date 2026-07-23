import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, MessageSquareIcon, PlusIcon, SendIcon, CheckCircle2Icon, ClockIcon, AlertTriangleIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface Query {
    id: string;
    question: string;
    submittedBy: string;
    submittedDate: string;
    status: 'answered' | 'pending' | 'flagged';
    answer?: string;
    answeredBy?: string;
    category: string;
}

const initialQueries: Query[] = [
    { id: 'Q1', question: 'What is the minimum required manufacturing experience for this tender?', submittedBy: 'Arun Venkat', submittedDate: '2026-01-25', status: 'answered', answer: 'Minimum 5 years manufacturing experience is required as per clause 3.2 of the NIT.', answeredBy: 'Department Officer', category: 'Technical' },
    { id: 'Q2', question: 'Can joint ventures with foreign companies bid for this tender?', submittedBy: 'Meera Reddy', submittedDate: '2026-01-26', status: 'pending', category: 'Eligibility' },
    { id: 'Q3', question: 'What documents are required for EMD submission?', submittedBy: 'Arun Venkat', submittedDate: '2026-01-27', status: 'answered', answer: 'EMD to be submitted as DD from any national/scheduled bank. No bank guarantees accepted.', answeredBy: 'Department Officer', category: 'Financial' },
];

const statusConfig = {
    answered: { bg: Colors.green100, text: Colors.green700, icon: <CheckCircle2Icon width={14} height={14} color={Colors.green700} /> },
    pending: { bg: Colors.orange100, text: Colors.orange700, icon: <ClockIcon width={14} height={14} color={Colors.orange700} /> },
    flagged: { bg: Colors.red100, text: Colors.red700, icon: <AlertTriangleIcon width={14} height={14} color={Colors.red700} /> },
};

export default function QueryManagementScreen() {
    const router = useRouter();
    const { tenderId } = useLocalSearchParams<{ tenderId: string }>();
    const [queries, setQueries] = useState<Query[]>(initialQueries);
    const [showAddForm, setShowAddForm] = useState(false);
    const [newQuestion, setNewQuestion] = useState('');
    const [newCategory, setNewCategory] = useState('Technical');

    const handleSubmit = () => {
        if (!newQuestion.trim()) { Alert.alert('Error', 'Please enter your question'); return; }
        setQueries([{ id: Date.now().toString(), question: newQuestion.trim(), submittedBy: 'You', submittedDate: new Date().toISOString().split('T')[0], status: 'pending', category: newCategory }, ...queries]);
        setNewQuestion('');
        setShowAddForm(false);
        Alert.alert('Submitted', 'Your query has been submitted successfully');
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
        <SafeAreaView style={styles.safe} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerTitle}>
                    <Text style={styles.titleText}>Query Management</Text>
                    <Text style={styles.subtitleText}>{queries.length} queries for this tender</Text>
                </View>
                <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddForm(!showAddForm)}>
                    <PlusIcon width={20} height={20} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Stats */}
                <View style={styles.statsRow}>
                    {[
                        { label: 'Answered', value: queries.filter(q => q.status === 'answered').length, color: Colors.green700, bg: Colors.green100 },
                        { label: 'Pending', value: queries.filter(q => q.status === 'pending').length, color: Colors.orange700, bg: Colors.orange100 },
                        { label: 'Total', value: queries.length, color: Colors.primary, bg: Colors.blue100 },
                    ].map((s, i) => (
                        <View key={i} style={[styles.statCard, { backgroundColor: s.bg }]}>
                            <Text style={[styles.statNum, { color: s.color }]}>{s.value}</Text>
                            <Text style={styles.statLabel}>{s.label}</Text>
                        </View>
                    ))}
                </View>

                {/* Add Query Form */}
                {showAddForm && (
                    <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200, borderWidth: 2 }]}>
                        <Text style={styles.cardTitle}>Submit New Query</Text>
                        <TextInput
                            style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10 }]}
                            value={newQuestion}
                            onChangeText={setNewQuestion}
                            placeholder="Enter your question about this tender..."
                            placeholderTextColor={Colors.gray400}
                            multiline
                        />
                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                            <TouchableOpacity style={[styles.cancelBtn, { flex: 1 }]} onPress={() => setShowAddForm(false)}>
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.submitBtn, { flex: 1 }]} onPress={handleSubmit}>
                                <SendIcon width={14} height={14} color={Colors.primary} />
                                <Text style={styles.submitBtnText}>Submit</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* Queries */}
                {queries.map((query) => {
                    const sc = statusConfig[query.status];
                    return (
                        <View key={query.id} style={styles.card}>
                            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 8 }}>
                                <MessageSquareIcon width={16} height={16} color={Colors.primary} />
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.question}>{query.question}</Text>
                                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
                                        <View style={[styles.badge, { backgroundColor: sc.bg }]}>
                                            {sc.icon}
                                            <Text style={[styles.badgeText, { color: sc.text }]}>{query.status.charAt(0).toUpperCase() + query.status.slice(1)}</Text>
                                        </View>
                                        <View style={styles.catBadge}>
                                            <Text style={styles.catBadgeText}>{query.category}</Text>
                                        </View>
                                    </View>
                                    <Text style={styles.meta}>{query.submittedBy} • {query.submittedDate}</Text>
                                </View>
                            </View>
                            {query.answer && (
                                <View style={styles.answerBox}>
                                    <Text style={styles.answerLabel}>Answer ({query.answeredBy}):</Text>
                                    <Text style={styles.answer}>{query.answer}</Text>
                                </View>
                            )}
                        </View>
                    );
                })}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 20, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.amber, alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 12 },
    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
    statNum: { fontSize: 22, fontWeight: '700', marginBottom: 2 },
    statLabel: { fontSize: 11, color: Colors.gray600 },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 12 },
    input: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, fontSize: 14, color: Colors.gray800, backgroundColor: Colors.white },
    cancelBtn: { height: 42, borderWidth: 2, borderColor: Colors.gray300, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    cancelBtnText: { fontSize: 13, fontWeight: '600', color: Colors.gray700 },
    submitBtn: { height: 42, backgroundColor: Colors.amber, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    submitBtnText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
    question: { fontSize: 14, fontWeight: '600', color: Colors.gray800, lineHeight: 20 },
    badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    badgeText: { fontSize: 11, fontWeight: '700' },
    catBadge: { backgroundColor: Colors.gray100, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    catBadgeText: { fontSize: 11, color: Colors.gray600 },
    meta: { fontSize: 11, color: Colors.gray500, marginTop: 4 },
    answerBox: { backgroundColor: Colors.green50, borderRadius: 8, padding: 10, borderWidth: 1, borderColor: Colors.green200, marginTop: 8 },
    answerLabel: { fontSize: 11, fontWeight: '700', color: Colors.green700, marginBottom: 4 },
    answer: { fontSize: 13, color: Colors.gray700, lineHeight: 18 },
});
