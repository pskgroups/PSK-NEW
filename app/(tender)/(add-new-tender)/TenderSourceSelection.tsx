import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeftIcon, NewspaperIcon, Building2Icon, GlobeIcon, LayoutGridIcon, ChevronRightIcon } 
from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

const SOURCES = [
    {
        key: 'newspaper',
        title: 'Newspaper Advertisement',
        desc: 'Tender notice found in newspapers like The Hindu, Times of India, Business Line, or other print media',
        tags: ['Newspaper Name', 'Publication Date', 'Photo Upload'],
        icon: NewspaperIcon,
        iconColor: Colors.blue600,
        iconBg: Colors.blue100,
        borderColor: Colors.blue200,
        backgroundColor: Colors.blue50,
        route: '/(tender)/(add-new-tender)/(newspaper)/Newspaper',
    },
    {
        key: 'department',
        title: 'Department News / Circular',
        desc: 'Direct information from government department through official circular, notice board, or department communication',
        tags: ['Department Name', 'Circular Number', 'Received Date'],
        icon: Building2Icon,
        iconColor: Colors.green600,
        iconBg: Colors.green100,
        borderColor: Colors.green200,
        backgroundColor: Colors.green50,
        route: '/(tender)/(add-new-tender)/(department)/Department',
    },
    {
        key: 'internet',
        title: 'Internet Advertisement',
        desc: 'Tender found on websites, social media, email newsletters, or general internet sources (not official portals)',
        tags: ['Website/Source', 'URL Link', 'Screenshot'],
        icon: GlobeIcon,
        iconColor: Colors.purple600,
        iconBg: Colors.purple100,
        borderColor: Colors.purple200,
        backgroundColor: Colors.purple50,
        route: '/(tender)/(add-new-tender)/(internet)/Internet',
    },
    {
        key: 'portal',
        title: 'Portal Information',
        desc: 'Official e-Procurement portals like GeM, e-Procurement TN, CPPP, or other government tender portals',
        tags: ['Portal Name', 'Tender ID', 'Auto-Fill Data'],
        icon: LayoutGridIcon,
        iconColor: Colors.orange600,
        iconBg: Colors.orange100,
        borderColor: Colors.orange200,
        backgroundColor: Colors.orange50,
        route: '/(tender)/(add-new-tender)/(portal)/Portal',
    },
];

export default function TenderSourceSelectionScreen() {
    const router = useRouter();   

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
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={styles.headerTitle}>Add New Tender</Text>
                    <Text style={styles.headerSub}>Select Information Source</Text>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.question}>Where did you find this tender?</Text>
                <Text style={styles.questionSub}>Select the source where you discovered this tender opportunity</Text>

                {SOURCES.map(src => {
                    const Icon = src.icon;
                    return (
                        <TouchableOpacity
                            key={src.key}
                            style={[styles.sourceCard, { borderColor: src.borderColor }]}
                            onPress={() => router.push(src.route as Parameters<typeof router.push>[0])}
                            activeOpacity={0.8}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
                                <View style={[styles.iconBox, { backgroundColor: src.iconBg }]}>
                                    <Icon width={28} height={28} color={src.iconColor} />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                                        <Text style={styles.sourceTitle}>{src.title}</Text>
                                        <ChevronRightIcon width={18} height={18} color={Colors.gray400} />
                                    </View>
                                    <Text style={styles.sourceDesc}>{src.desc}</Text>
                                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                                        {src.tags.map(tag => (
                                            <View key={tag} style={[styles.tag, { backgroundColor: src.iconBg }]}>
                                                <Text style={[styles.tagText, { color: src.iconColor }]}>{tag}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                })}

                {/* Help Box */}
                <View style={[styles.helpCard]}>
                    <Text style={styles.helpTitle}>💡 Why do we ask?</Text>
                    {[
                        '• Helps track the effectiveness of different information sources',
                        '• Maintains proper documentation and verification trail',
                        '• Each source requires specific reference details for audit purposes',
                        '• Improves our tender discovery and tracking process',
                    ].map((tip, i) => (
                        <Text key={i} style={styles.helpTip}>{tip}</Text>
                    ))}
                </View>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 16, backgroundColor: '#004080' },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { fontSize: 20, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 8, gap: 8 },
    question: { fontSize: 18, fontWeight: '700', color: Colors.gray800 },
    questionSub: { fontSize: 13, color: Colors.gray600, marginBottom: 4 },
    sourceCard: { backgroundColor: Colors.white, borderRadius: 16, borderWidth: 2, padding: 16, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 1 },
    iconBox: { width: 64, height: 64, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
    sourceTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, flex: 1 },
    sourceDesc: { fontSize: 13, color: Colors.gray600, lineHeight: 18 },
    tag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    tagText: { fontSize: 11, fontWeight: '600' },
    helpCard: { backgroundColor: Colors.blue50, borderRadius: 14, borderWidth: 1, borderColor: Colors.blue200, padding: 14 },
    helpTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, marginBottom: 8 },
    helpTip: { fontSize: 12, color: Colors.gray600, marginBottom: 4 },
});
