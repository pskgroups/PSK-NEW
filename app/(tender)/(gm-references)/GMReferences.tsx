import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import {
    ArrowLeftIcon, PlusIcon, FileTextIcon, Trash2Icon, CheckIcon, MessageSquareIcon,
    IndianRupeeIcon, MapPinIcon, CalendarIcon, EyeIcon,SaveIcon
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface Reference {
    id: string;
    title: string;
    content: string;
    category: string;
    date: string;
    isStarred: boolean;
}

interface TenderReference {
    id: string;
    title: string;
    department: string;
    estimatedValue: number;
    location: string;
    receivedDate: string;
    deadline: string;
    sentBy: string;
    sentDate: string;
    status: string;
    priority: string;
    mdNotes: string;
}

const initialRefs: Reference[] = [
    { id: '1', title: 'Pricing Strategy - Government Infrastructure', content: 'For government building projects, bid at 94-96% of estimated value. Never go below 88% to maintain margins.', category: 'Pricing', date: '2026-01-15', isStarred: true },
    { id: '2', title: 'PWD Preference Notes', content: 'PWD gives preference to contractors with Class AA license. Ensure our license copy is up to date in document set.', category: 'Department Tips', date: '2026-01-20', isStarred: true },
    { id: '3', title: 'EMD Strategy', content: 'Always submit EMD through demand draft, not bank guarantee, for tenders below 10 Cr. Faster processing.', category: 'Process', date: '2025-12-10', isStarred: false },
];

const referenceTenders: TenderReference[] = [
    {
        id: 'T001',
        title: 'Construction of Multi-Storey Government Office Complex',
        department: 'Public Works Department',
        estimatedValue: 25000000,
        location: 'TIDEL Park, Chennai',
        receivedDate: '2024-02-15',
        deadline: '2024-03-25',
        sentBy: 'Dr. Rajesh Kumar (MD)',
        sentDate: '2024-02-18',
        status: 'Active',
        priority: 'High',
        mdNotes: 'Strategic project. Excellent opportunity for government sector expansion. Review feasibility.'
    },
    {
        id: 'T002',
        title: 'Smart City Infrastructure Development - Phase 2',
        department: 'Chennai Smart City Limited',
        estimatedValue: 45000000,
        location: 'Chennai Central',
        receivedDate: '2024-02-10',
        deadline: '2024-03-15',
        sentBy: 'Dr. Rajesh Kumar (MD)',
        sentDate: '2024-02-16',
        status: 'Active',
        priority: 'High',
        mdNotes: 'High value project with potential for future phases. Requires strong technical team.'
    },
    {
        id: 'T003',
        title: 'Renovation of District Collectorate Building',
        department: 'District Administration',
        estimatedValue: 8500000,
        location: 'Coimbatore',
        receivedDate: '2024-02-12',
        deadline: '2024-03-20',
        sentBy: 'Dr. Rajesh Kumar (MD)',
        sentDate: '2024-02-17',
        status: 'Active',
        priority: 'Medium',
        mdNotes: 'Good project for maintaining government relationships. Manageable scope.'
    },
    {
        id: 'T004',
        title: 'Construction of Primary Health Center',
        department: 'Health & Family Welfare',
        estimatedValue: 12000000,
        location: 'Madurai',
        receivedDate: '2024-01-28',
        deadline: '2024-03-10',
        sentBy: 'Dr. Rajesh Kumar (MD)',
        sentDate: '2024-02-14',
        status: 'Submitted',
        priority: 'Medium',
        mdNotes: 'Social infrastructure project. Good for CSR angle.'
    },
    {
        id: 'T005',
        title: 'Metro Rail Station Development',
        department: 'Chennai Metro Rail Limited',
        estimatedValue: 65000000,
        location: 'Chennai',
        receivedDate: '2024-01-20',
        deadline: '2024-02-28',
        sentBy: 'Dr. Rajesh Kumar (MD)',
        sentDate: '2024-02-10',
        status: 'Submitted',
        priority: 'High',
        mdNotes: 'Prestigious project. Showcases our metro infrastructure capabilities.'
    }
];

const categories = ['All', 'Pricing', 'Department Tips', 'Process', 'Legal', 'Technical'];

export default function GMReferencesScreen() {
    const router = useRouter();
    const [mainTab, setMainTab] = useState<'md' | 'notes'>('md');
    const [refs, setRefs] = useState<Reference[]>(initialRefs);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [showAddForm, setShowAddForm] = useState(false);
    const [newRef, setNewRef] = useState({ title: '', content: '', category: 'Pricing' });

    // MD References State
    const [activeTenderTab, setActiveTenderTab] = useState<'all' | 'active' | 'submitted'>('all');

    const filteredNotes = selectedCategory === 'All' ? refs : refs.filter(r => r.category === selectedCategory);

    const filteredTenders = referenceTenders.filter(tender => {
        if (activeTenderTab === 'all') return true;
        if (activeTenderTab === 'active') return tender.status === 'Active';
        if (activeTenderTab === 'submitted') return tender.status === 'Submitted';
        return true;
    });

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    };

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case 'High': return { bg: Colors.red100, text: Colors.red700, border: Colors.red200 };
            case 'Medium': return { bg: Colors.orange100, text: Colors.orange700, border: Colors.orange200 };
            case 'Low': return { bg: Colors.green100, text: Colors.green700, border: Colors.green200 };
            default: return { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray200 };
        }
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Active': return { bg: Colors.blue100, text: Colors.blue700 };
            case 'Submitted': return { bg: Colors.green100, text: Colors.green700 };
            default: return { bg: Colors.gray100, text: Colors.gray700 };
        }
    };

    const handleAdd = () => {
        if (!newRef.title || !newRef.content) { Alert.alert('Error', 'Please fill in title and content'); return; }
        setRefs([{ id: Date.now().toString(), ...newRef, date: new Date().toISOString().split('T')[0], isStarred: false }, ...refs]);
        setNewRef({ title: '', content: '', category: 'Pricing' });
        setShowAddForm(false);
    };

    const toggleStar = (id: string) => setRefs(refs.map(r => r.id === id ? { ...r, isStarred: !r.isStarred } : r));
    const deleteRef = (id: string) => setRefs(refs.filter(r => r.id !== id));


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
                    <Text style={styles.titleText}>GM References</Text>
                    <Text style={styles.subtitleText}>Management notes & guidelines</Text>
                </View>
                <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddForm(!showAddForm)}>
                    <PlusIcon width={20} height={20} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Category Filter */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                    {categories.map((cat) => (
                        <TouchableOpacity
                            key={cat}
                            style={[styles.catBtn, selectedCategory === cat && styles.catBtnActive]}
                            onPress={() => setSelectedCategory(cat)}
                        >
                            <Text style={[styles.catBtnText, selectedCategory === cat && styles.catBtnTextActive]}>{cat}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Add Form */}
                {showAddForm && (
                    <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200, borderWidth: 2 }]}>
                        <Text style={styles.cardTitle}>Add New Reference</Text>
                        <TextInput style={styles.input} value={newRef.title} onChangeText={(v) => setNewRef({ ...newRef, title: v })} placeholder="Reference title..." placeholderTextColor={Colors.gray400} />
                        <TextInput style={[styles.input, { height: 80, textAlignVertical: 'top', paddingTop: 10, marginTop: 8 }]} value={newRef.content} onChangeText={(v) => setNewRef({ ...newRef, content: v })} placeholder="Reference content / notes..." placeholderTextColor={Colors.gray400} multiline />
                        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                            <TouchableOpacity style={[styles.outlineBtn, { flex: 1 }]} onPress={() => setShowAddForm(false)}>
                                <Text style={styles.outlineBtnText}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.primaryBtn, { flex: 1 }]} onPress={handleAdd}>
                                <SaveIcon width={14} height={14} color={Colors.primary} />
                                <Text style={styles.primaryBtnText}>Save</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}

                {/* References */}
                {filteredNotes.map((ref) => (
                    <View key={ref.id} style={[styles.card, ref.isStarred && { borderColor: Colors.amber, borderWidth: 2 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 }}>
                            <FileTextIcon width={16} height={16} color={Colors.primary} />
                            <View style={{ flex: 1, marginLeft: 8 }}>
                                <Text style={styles.refTitle}>{ref.title}</Text>
                                <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
                                    <View style={styles.catTag}>
                                        <Text style={styles.catTagText}>{ref.category}</Text>
                                    </View>
                                    <Text style={styles.refDate}>{ref.date}</Text>
                                </View>
                            </View>
                            <TouchableOpacity onPress={() => toggleStar(ref.id)}>
                                <View style={[styles.starBtn, ref.isStarred && { backgroundColor: Colors.amber }]}>
                                    <Text style={styles.starBtnText}>{ref.isStarred ? '★' : '☆'}</Text>
                                </View>
                            </TouchableOpacity>
                        </View>
                        <Text style={styles.refContent}>{ref.content}</Text>
                        <TouchableOpacity style={styles.deleteBtn} onPress={() => deleteRef(ref.id)}>
                            <Trash2Icon width={14} height={14} color={Colors.error} />
                            <Text style={styles.deleteBtnText}>Delete</Text>
                        </TouchableOpacity>
                    </View>
                ))}

                {filteredNotes.length === 0 && (
                    <View style={styles.emptyBox}>
                        <MessageSquareIcon width={40} height={40} color={Colors.gray300} />
                        <Text style={styles.emptyText}>No references in this category</Text>
                    </View>
                )}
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
    content: { padding: 16, paddingBottom: 40 },
    catScroll: { marginBottom: 14 },
    catBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.gray300, marginRight: 8 },
    catBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    catBtnText: { fontSize: 13, fontWeight: '600', color: Colors.gray600 },
    catBtnTextActive: { color: Colors.white },
    card: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.gray200, padding: 16, marginBottom: 12, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 12 },
    input: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, color: Colors.gray800, backgroundColor: Colors.white },
    outlineBtn: { height: 42, borderWidth: 2, borderColor: Colors.gray300, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    outlineBtnText: { fontSize: 13, fontWeight: '600', color: Colors.gray700 },
    primaryBtn: { height: 42, backgroundColor: Colors.amber, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
    primaryBtnText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
    refTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    catTag: { backgroundColor: Colors.blue100, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
    catTagText: { fontSize: 11, fontWeight: '600', color: Colors.blue700 },
    refDate: { fontSize: 11, color: Colors.gray500 },
    refContent: { fontSize: 13, color: Colors.gray600, lineHeight: 20 },
    starBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.gray200, alignItems: 'center', justifyContent: 'center' },
    starBtnText: { fontSize: 14, color: Colors.gray600 },
    deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 10, alignSelf: 'flex-start' },
    deleteBtnText: { fontSize: 12, color: Colors.error },
    emptyBox: { alignItems: 'center', paddingVertical: 48 },
    emptyText: { fontSize: 14, color: Colors.gray500, marginTop: 10 },
});
