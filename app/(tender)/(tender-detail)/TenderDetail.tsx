import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Alert,
    BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
    ArrowLeftIcon,
    FileTextIcon,
    DownloadIcon,
    CalendarIcon,
    IndianRupeeIcon,
    MapPinIcon,
    ClockIcon,
    Building2Icon,
    CheckCircle2Icon,
    UploadIcon,
    UsersIcon,
    AlertCircleIcon,
    ExternalLinkIcon,
    VideoIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

const tenderData: Record<string, any> = {
    T001: {
        id: 'T001',
        title: 'Construction of Multi-Storey Government Office Complex',
        referenceNo: 'TN/PWD/2026/001',
        department: 'Public Works Department',
        category: 'Building Construction',
        estimatedValue: '₹85.5 Cr',
        earnestMoney: '₹1.71 Cr',
        publishDate: '2026-01-15',
        submissionDeadline: '2026-02-15',
        technicalBidOpening: '2026-02-16',
        financialBidOpening: '2026-02-20',
        status: 'active',
        daysLeft: 25,
        location: 'Chennai, Tamil Nadu',
        projectDuration: '24 months',
        tenderType: 'Open Tender',
        bidSecurity: 'Bank Guarantee / Demand Draft',
        description: 'Construction of a modern 12-storey government office complex with basement parking, green building features, and state-of-the-art amenities. The project includes civil, electrical, plumbing, HVAC, fire safety, and landscaping works.',
        scope: ['Civil & Structural Works', 'Electrical & Lighting Systems', 'Plumbing & Drainage', 'HVAC & Ventilation', 'Fire Safety Systems', 'Interior Finishes', 'Landscaping & External Works'],
        eligibilityCriteria: ['Average annual turnover of ₹50 Cr in last 3 years', 'Experience in at least 2 similar projects worth ₹40 Cr each', 'Valid contractor license and registration', 'ISO 9001:2015 certification', 'PAN, GST registration mandatory'],
        ourBidStatus: { prepared: 45, documentsUploaded: 12, totalDocuments: 18, teamAssigned: true, estimateCompleted: false },
    },
};

const tenderDocuments = [
    { id: '1', name: 'Tender Notice (NIT)', type: 'PDF', size: '245 KB' },
    { id: '2', name: 'Detailed Specifications', type: 'PDF', size: '5.2 MB' },
    { id: '3', name: 'Bill of Quantities (BOQ)', type: 'Excel', size: '892 KB' },
    { id: '4', name: 'General Conditions of Contract', type: 'PDF', size: '1.8 MB' },
    { id: '5', name: 'Technical Drawings - Part 1', type: 'PDF', size: '12.5 MB' },
];

const milestones = [
    { id: '1', title: 'Tender Published', date: '2026-01-15', status: 'completed' },
    { id: '2', title: 'Pre-Bid Meeting', date: '2026-01-25', status: 'upcoming' },
    { id: '3', title: 'Last Date for Queries', date: '2026-02-05', status: 'upcoming' },
    { id: '4', title: 'Bid Submission Deadline', date: '2026-02-15', status: 'upcoming' },
    { id: '5', title: 'Technical Bid Opening', date: '2026-02-16', status: 'upcoming' },
    { id: '6', title: 'Financial Bid Opening', date: '2026-02-20', status: 'upcoming' },
];

const ourDocuments = [
    { id: '1', name: 'Technical Proposal', type: 'PDF', size: '3.2 MB', uploadDate: '2026-01-18' },
    { id: '2', name: 'Company Profile', type: 'PDF', size: '2.5 MB', uploadDate: '2026-01-18' },
    { id: '3', name: 'Financial Statements (3 Years)', type: 'PDF', size: '1.8 MB', uploadDate: '2026-01-19' },
];

export default function TenderDetailScreen() {
    const router = useRouter();
    const { tenderId } = useLocalSearchParams<{ tenderId: string }>();
    const [activeTab, setActiveTab] = useState('overview');

    const tender = tenderData[tenderId] || tenderData['T001'];

    const tabs = [
        { label: 'Overview', value: 'overview' },
        { label: 'Meetings', value: 'meetings' },
        { label: 'Docs', value: 'documents' },
        { label: 'Timeline', value: 'timeline' },
        { label: 'Our Bid', value: 'our-bid' },
    ];     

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
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle} numberOfLines={2}>{tender.title}</Text>
                    <Text style={styles.headerRef}>{tender.referenceNo}</Text>
                </View>

                {/* Quick Stats */}
                <View style={styles.statsRow}>
                    {[
                        { label: 'Est. Value', value: tender.estimatedValue },
                        { label: 'Days Left', value: tender.daysLeft },
                        { label: 'Bid Status', value: `${tender.ourBidStatus.prepared}%` },
                    ].map((stat, idx) => (
                        <View key={idx} style={styles.statCard}>
                            <Text style={styles.statLabel}>{stat.label}</Text>
                            <Text style={styles.statValue}>{stat.value}</Text>
                        </View>
                    ))}
                </View>
            </View>

            <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    {/* Action Buttons */}
                    <View style={styles.actionGrid}>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.primaryAction]}
                            onPress={() => router.push('/(tender)/(bid-preparation)/BidPreparation')}
                            activeOpacity={0.85}
                        >
                            <FileTextIcon width={20} height={20} color={Colors.primary} />
                            <Text style={styles.primaryActionText}>Prepare Bid</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, styles.outlineAction]}
                            activeOpacity={0.85}
                        >
                            <ExternalLinkIcon width={20} height={20} color={Colors.primary} />
                            <Text style={styles.outlineActionText}>Portal Link</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Quick Actions */}
                    <View style={styles.quickActionsGrid}>
                        {[
                            { icon: <IndianRupeeIcon width={16} height={16} color={Colors.gray700} />, label: 'BOQ & Costing', route: '/(app)/boq-estimation' },
                            { icon: <FileTextIcon width={16} height={16} color={Colors.gray700} />, label: 'Queries', route: '/(app)/query-management' },
                            { icon: <MapPinIcon width={16} height={16} color={Colors.gray700} />, label: 'Site Visit', route: '/(app)/site-visit-management' },
                            { icon: <CheckCircle2Icon width={16} height={16} color={Colors.gray700} />, label: 'Compliance', route: '/(app)/compliance-checklist' },
                            { icon: <ClockIcon width={16} height={16} color={Colors.gray700} />, label: 'Meetings', route: '/(app)/tender-meeting-scheduler' },
                        ].map((action, idx) => (
                            <TouchableOpacity
                                key={idx}
                                style={styles.quickActionBtn}
                                onPress={() => router.push(action.route as any)}
                                activeOpacity={0.8}
                            >
                                {action.icon}
                                <Text style={styles.quickActionText}>{action.label}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Tabs */}
                    <View style={styles.tabs}>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
                            {tabs.map((tab) => (
                                <TouchableOpacity
                                    key={tab.value}
                                    style={[styles.tabBtn, activeTab === tab.value && styles.tabBtnActive]}
                                    onPress={() => setActiveTab(tab.value)}
                                    activeOpacity={0.8}
                                >
                                    <Text style={[styles.tabBtnText, activeTab === tab.value && styles.tabBtnTextActive]}>{tab.label}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>

                        {/* Overview Tab */}
                        {activeTab === 'overview' && (
                            <>
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Key Information</Text>
                                {[
                                    { icon: <Building2Icon width={16} height={16} color={Colors.gray400} />, label: 'Department', value: tender.department },
                                    { icon: <MapPinIcon width={16} height={16} color={Colors.gray400} />, label: 'Location', value: tender.location },
                                    { icon: <CalendarIcon width={16} height={16} color={Colors.gray400} />, label: 'Project Duration', value: tender.projectDuration },
                                    { icon: <FileTextIcon width={16} height={16} color={Colors.gray400} />, label: 'Tender Type', value: tender.tenderType },
                                ].map((item, idx) => (
                                    <View key={idx} style={styles.infoRow}>
                                        {item.icon}
                                        <View style={styles.infoText}>
                                            <Text style={styles.infoLabel}>{item.label}</Text>
                                            <Text style={styles.infoValue}>{item.value}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Financial Details</Text>
                                <View style={styles.finHighlight}>
                                    <Text style={styles.finHighlightLabel}>Estimated Project Value</Text>
                                    <View style={styles.finRow}>
                                        <IndianRupeeIcon width={18} height={18} color={Colors.primary} />
                                        <Text style={styles.finHighlightValue}>{tender.estimatedValue.replace('₹', '')}</Text>
                                    </View>
                                </View>
                                <View style={styles.finGrid}>
                                    <View style={styles.finGridItem}>
                                        <Text style={styles.finGridLabel}>Earnest Money</Text>
                                        <Text style={styles.finGridValue}>{tender.earnestMoney}</Text>
                                    </View>
                                    <View style={styles.finGridItem}>
                                        <Text style={styles.finGridLabel}>Bid Security</Text>
                                        <Text style={styles.finGridValue}>{tender.bidSecurity}</Text>
                                    </View>
                                </View>
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Project Description</Text>
                                <Text style={styles.descText}>{tender.description}</Text>
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Scope of Work</Text>
                                {tender.scope.map((item: string, idx: number) => (
                                    <View key={idx} style={styles.scopeItem}>
                                        <CheckCircle2Icon width={16} height={16} color={Colors.success} />
                                        <Text style={styles.scopeText}>{item}</Text>
                                    </View>
                                ))}
                            </View>

                            <View style={[styles.section, { marginBottom: 0 }]}>
                                <Text style={styles.sectionTitle}>Eligibility Criteria</Text>
                                {tender.eligibilityCriteria.map((item: string, idx: number) => (
                                    <View key={idx} style={styles.scopeItem}>
                                        <AlertCircleIcon width={16} height={16} color={Colors.blue600} />
                                        <Text style={styles.scopeText}>{item}</Text>
                                    </View>
                                ))}
                            </View>
                            </>
                        )}

                        {/* Meetings Tab */}
                        {activeTab === 'meetings' && (
                            <>
                            <TouchableOpacity
                                style={styles.scheduleMeetingBtn}
                                onPress={() => router.push({ pathname: '/(tender)/(tender-meeting-scheduler)/TenderMeetingScheduler' })}
                                activeOpacity={0.85}
                            >
                                <ClockIcon width={20} height={20} color={Colors.primary} />
                                <Text style={styles.scheduleMeetingText}>Schedule New Meeting</Text>
                            </TouchableOpacity>

                            <Text style={styles.meetingGroupTitle}>Today's Meetings</Text>
                            <TouchableOpacity
                                style={styles.meetingCard}
                                onPress={() => router.push({ pathname: '/(tender)/(my-meetings)/TenderMeetingDetail', params: { meetingId: 'M001' } })}
                                activeOpacity={0.85}    
                            >
                                <View style={styles.meetingCardHeader}>
                                    <View>
                                        <Text style={styles.meetingTitle}>Pre-Bid Meeting</Text>
                                        <Text style={styles.meetingStage}>Pre-Bid Stage</Text>
                                    </View>
                                    <View style={styles.timeBadge}>
                                        <Text style={styles.timeBadgeText}>In 3h</Text>
                                    </View>
                                </View>
                                <View style={styles.meetingMeta}>
                                    <View style={styles.metaItem}>
                                        <ClockIcon width={14} height={14} color={Colors.gray500} />
                                        <Text style={styles.metaText}>10:00 AM</Text>
                                    </View>
                                    <View style={styles.metaItem}>
                                        <MapPinIcon width={14} height={14} color={Colors.gray500} />
                                        <Text style={styles.metaText}>PWD Head Office</Text>
                                    </View>
                                </View>
                            </TouchableOpacity>
                            </>
                        )}

                        {/* Documents Tab */}
                        {activeTab === 'documents' && (
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Tender Documents</Text>
                                {tenderDocuments.map((doc) => (
                                    <TouchableOpacity
                                        key={doc.id}
                                        style={styles.docItem}
                                        onPress={() => router.push({ pathname: '/(tender)/(tender-detail)/(tender-documents)/TenderDocuments', params: { docId: doc.id, docName: doc.name } })}
                                        activeOpacity={0.8}
                                    >
                                        <View style={styles.docIconContainer}>
                                            <FileTextIcon width={20} height={20} color={Colors.blue600} />
                                        </View>
                                        <View style={styles.docInfo}>
                                            <Text style={styles.docName} numberOfLines={1}>{doc.name}</Text>
                                            <Text style={styles.docMeta}>{doc.type} • {doc.size}</Text>
                                        </View>
                                        <TouchableOpacity
                                            onPress={() => Alert.alert('Download', `Downloading ${doc.name}...`)}
                                            style={styles.downloadBtn}
                                        >
                                            <DownloadIcon width={18} height={18} color={Colors.gray500} />
                                        </TouchableOpacity>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        )}

                        {/* Timeline Tab */}
                        {activeTab === 'timeline' && (
                            <View>
                            {milestones.map((milestone: { id: string; title: string; date: string; status: string }, index: number) => (
                                <View key={milestone.id} style={styles.milestoneItem}>
                                    <View style={styles.milestoneIconCol}>
                                        <View style={[styles.milestoneIcon, { backgroundColor: milestone.status === 'completed' ? Colors.green100 : Colors.blue100 }]}>
                                            {milestone.status === 'completed' ? (
                                                <CheckCircle2Icon width={18} height={18} color={Colors.success} />
                                            ) : (
                                                <ClockIcon width={18} height={18} color={Colors.blue600} />
                                            )}
                                        </View>
                                        {index < milestones.length - 1 && <View style={styles.milestoneLine} />}
                                    </View>
                                    <View style={styles.milestoneContent}>
                                        <Text style={styles.milestoneTitle}>{milestone.title}</Text>
                                        <Text style={styles.milestoneDate}>
                                            {new Date(milestone.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}
                                        </Text>
                                        {milestone.status === 'completed' && (
                                            <View style={styles.completedBadge}>
                                                <Text style={styles.completedBadgeText}>Completed</Text>
                                            </View>
                                        )}
                                    </View>
                                </View>
                            ))}
                            </View>
                        )}

                        {/* Our Bid Tab */}
                        {activeTab === 'our-bid' && (
                            <>
                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Bid Preparation Progress</Text>
                                <View style={styles.progressRow}>
                                    <Text style={styles.progressLabel}>Overall Completion</Text>
                                    <Text style={styles.progressValue}>{tender.ourBidStatus.prepared}%</Text>
                                </View>
                                <View style={styles.progressTrack}>
                                    <View style={[styles.progressFill, { width: `${tender.ourBidStatus.prepared}%` }]} />
                                </View>

                                {[
                                    { icon: <CheckCircle2Icon width={20} height={20} color={Colors.success} />, label: 'Team Assigned', badge: 'Done', color: Colors.success, bg: Colors.green50 },
                                    { icon: <UploadIcon width={20} height={20} color={Colors.blue600} />, label: 'Documents Uploaded', badge: `${tender.ourBidStatus.documentsUploaded}/${tender.ourBidStatus.totalDocuments}`, color: Colors.blue600, bg: Colors.blue50 },
                                    { icon: <IndianRupeeIcon width={20} height={20} color={Colors.orange500} />, label: 'Cost Estimate', badge: 'In Progress', color: Colors.orange500, bg: Colors.orange50 },
                                ].map((item, idx) => (
                                    <View key={idx} style={[styles.bidStatusItem, { backgroundColor: item.bg }]}>
                                        {item.icon}
                                        <Text style={styles.bidStatusLabel}>{item.label}</Text>
                                        <View style={[styles.bidStatusBadge, { backgroundColor: item.color }]}>
                                            <Text style={styles.bidStatusBadgeText}>{item.badge}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>

                            <View style={styles.section}>
                                <Text style={styles.sectionTitle}>Assigned Team</Text>
                                {[
                                    { initials: 'AV', name: 'Arun Venkat', role: 'Project Manager - Lead' },
                                    { initials: 'SK', name: 'Suresh Kumar', role: 'Site Supervisor' },
                                ].map((member, idx) => (
                                    <View key={idx} style={styles.teamMember}>
                                        <View style={styles.teamAvatar}>
                                            <Text style={styles.teamAvatarText}>{member.initials}</Text>
                                        </View>
                                        <View>
                                            <Text style={styles.teamName}>{member.name}</Text>
                                            <Text style={styles.teamRole}>{member.role}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>

                            <View style={[styles.section, { marginBottom: 0 }]}>
                                <View style={styles.sectionHeaderRow}>
                                    <Text style={styles.sectionTitle}>Uploaded Documents</Text>
                                    <TouchableOpacity style={styles.addDocBtn}>
                                        <UploadIcon width={14} height={14} color={Colors.white} />
                                        <Text style={styles.addDocText}>Add</Text>
                                    </TouchableOpacity>
                                </View>
                                {ourDocuments.map((doc) => (
                                    <View key={doc.id} style={styles.uploadedDocItem}>
                                        <FileTextIcon width={18} height={18} color={Colors.blue600} />
                                        <View style={styles.uploadedDocInfo}>
                                            <Text style={styles.uploadedDocName} numberOfLines={1}>{doc.name}</Text>
                                            <Text style={styles.uploadedDocMeta}>{doc.uploadDate} • {doc.size}</Text>
                                        </View>
                                        <CheckCircle2Icon width={16} height={16} color={Colors.success} />
                                    </View>
                                ))}
                            </View>
                            </>
                        )}
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 },
    backBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
    headerInfo: { marginBottom: 12 },
    headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.white, lineHeight: 24 },
    headerRef: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 4 },
    statsRow: { flexDirection: 'row', gap: 8 },
    statCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
    statLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginBottom: 2 },
    statValue: { fontSize: 14, fontWeight: '700', color: Colors.white },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40 },
    actionGrid: { flexDirection: 'row', gap: 12, marginBottom: 12 },
    actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12 },
    primaryAction: { backgroundColor: Colors.amber },
    primaryActionText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
    outlineAction: { borderWidth: 2, borderColor: Colors.primary },
    outlineActionText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
    quickActionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
    quickActionBtn: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.white },
    quickActionText: { fontSize: 12, fontWeight: '600', color: Colors.gray700 },
    tabs: { backgroundColor: Colors.white, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: Colors.gray200 },
    tabRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
    tabBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: Colors.gray100 },
    tabBtnActive: { backgroundColor: Colors.primary },
    tabBtnText: { fontSize: 13, fontWeight: '600', color: Colors.gray600 },
    tabBtnTextActive: { color: Colors.white },
    section: { marginTop: 16 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 12 },
    sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
    infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 12 },
    infoText: { flex: 1 },
    infoLabel: { fontSize: 11, color: Colors.gray500, marginBottom: 2 },
    infoValue: { fontSize: 14, fontWeight: '600', color: Colors.gray800 },
    finHighlight: { backgroundColor: Colors.blue50, borderRadius: 10, padding: 14, marginBottom: 12 },
    finHighlightLabel: { fontSize: 12, color: Colors.gray600, marginBottom: 4 },
    finRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    finHighlightValue: { fontSize: 22, fontWeight: '800', color: Colors.primary },
    finGrid: { flexDirection: 'row', gap: 12 },
    finGridItem: { flex: 1, backgroundColor: Colors.gray50, borderRadius: 10, padding: 12 },
    finGridLabel: { fontSize: 11, color: Colors.gray500, marginBottom: 4 },
    finGridValue: { fontSize: 13, fontWeight: '700', color: Colors.gray800 },
    descText: { fontSize: 14, color: Colors.gray600, lineHeight: 22 },
    scopeItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 10 },
    scopeText: { fontSize: 13, color: Colors.gray700, flex: 1, lineHeight: 20 },
    scheduleMeetingBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 50, borderRadius: 12, backgroundColor: Colors.amber, marginBottom: 20 },
    scheduleMeetingText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
    meetingGroupTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 10 },
    meetingCard: { backgroundColor: Colors.red50, borderLeftWidth: 4, borderLeftColor: Colors.red500, borderRadius: 12, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: Colors.red100 },
    meetingCardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
    meetingTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    meetingStage: { fontSize: 12, color: Colors.gray500, marginTop: 2 },
    timeBadge: { backgroundColor: Colors.red100, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    timeBadgeText: { fontSize: 12, fontWeight: '700', color: Colors.red700 },
    meetingMeta: { flexDirection: 'row', gap: 16 },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    metaText: { fontSize: 12, color: Colors.gray600 },
    docItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.gray50, borderRadius: 10, padding: 12, marginBottom: 8 },
    docIconContainer: { width: 40, height: 40, backgroundColor: Colors.blue100, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    docInfo: { flex: 1 },
    docName: { fontSize: 13, fontWeight: '600', color: Colors.gray800, marginBottom: 2 },
    docMeta: { fontSize: 11, color: Colors.gray500 },
    downloadBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.gray100, alignItems: 'center', justifyContent: 'center' },
    milestoneItem: { flexDirection: 'row', gap: 12, marginBottom: 4 },
    milestoneIconCol: { alignItems: 'center' },
    milestoneIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
    milestoneLine: { width: 2, flex: 1, backgroundColor: Colors.gray200, marginVertical: 4, minHeight: 24 },
    milestoneContent: { flex: 1, paddingBottom: 16 },
    milestoneTitle: { fontSize: 14, fontWeight: '700', color: Colors.gray800, marginBottom: 4 },
    milestoneDate: { fontSize: 13, color: Colors.gray600 },
    completedBadge: { marginTop: 6, backgroundColor: Colors.green100, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start' },
    completedBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.green700 },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
    progressLabel: { fontSize: 13, color: Colors.gray600 },
    progressValue: { fontSize: 14, fontWeight: '700', color: Colors.primary },
    progressTrack: { height: 8, backgroundColor: Colors.gray200, borderRadius: 8, overflow: 'hidden', marginBottom: 14 },
    progressFill: { height: '100%', backgroundColor: Colors.primary, borderRadius: 8 },
    bidStatusItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 8, gap: 10 },
    bidStatusLabel: { flex: 1, fontSize: 14, fontWeight: '600', color: Colors.gray700 },
    bidStatusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    bidStatusBadgeText: { fontSize: 12, fontWeight: '700', color: Colors.white },
    teamMember: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.gray50, borderRadius: 10, padding: 12, marginBottom: 8 },
    teamAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
    teamAvatarText: { fontSize: 14, fontWeight: '700', color: Colors.white },
    teamName: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
    teamRole: { fontSize: 12, color: Colors.gray500 },
    addDocBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
    addDocText: { fontSize: 13, fontWeight: '700', color: Colors.white },
    uploadedDocItem: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.gray50, borderRadius: 10, padding: 12, marginBottom: 8 },
    uploadedDocInfo: { flex: 1 },
    uploadedDocName: { fontSize: 13, fontWeight: '600', color: Colors.gray800, marginBottom: 2 },
    uploadedDocMeta: { fontSize: 11, color: Colors.gray500 },
});
