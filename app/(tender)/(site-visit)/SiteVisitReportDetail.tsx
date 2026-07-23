import React, { useEffect } from 'react';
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
    MapPinIcon,
    CameraIcon,
    CalendarIcon,
    ClockIcon,
    UserIcon,
    FileTextIcon,
    AlertCircleIcon,
    CheckCircle2Icon,
    CloudOffIcon,
    UsersIcon,
    DownloadIcon,
    ShareIcon,
    ImageIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

interface Observation {
    id: string;
    category: string;
    description: string;
    photos: string[];
    location: { latitude: number; longitude: number; address: string };
    date: string;
    observedBy: string;
}

interface VisitDetails {
    id: string;
    visitDate: string;
    visitTime: string;
    siteAddress: string;
    attendees: string[];
    weatherCondition: string;
    tenderTitle: string;
    observations: Observation[];
    siteCondition: string;
    accessRoads: string;
    nearbyLandmarks: string;
    remarks: string;
    createdBy: string;
    createdOn: string;
    lastModified: string;
    status: 'Draft' | 'Completed';
}

const visitDetails: VisitDetails = {
    id: 'SVR001',
    visitDate: '2024-02-20',
    visitTime: '10:30 AM',
    siteAddress: 'TIDEL Park Phase 2, Taramani, Chennai - 600113',
    attendees: ['Rajesh Kumar', 'Priya Sharma', 'Arun Patel'],
    weatherCondition: 'Clear',
    tenderTitle: 'Construction of Multi-Storey Government Office Complex',
    siteCondition:
        'Site is relatively flat terrain with some minor undulations. Current land use is vacant plot with minimal vegetation. Fencing exists on 3 sides. Good visibility and accessibility for construction activities.',
    accessRoads:
        'Main access road is 12m wide paved road in good condition. Secondary access from north side is 8m wide. Both roads can accommodate heavy machinery and material delivery trucks. No overhead restrictions or weight limitations observed.',
    nearbyLandmarks:
        'Located 500m from TIDEL Park main building, 1km from Taramani bus depot, and 2km from main highway. Power substation available within 200m. Water pipeline runs along eastern boundary.',
    remarks:
        'Site conditions are favorable for construction. Access is excellent. Minor site preparation will be needed. Recommend early mobilization of survey team to confirm exact boundaries and levels.',
    createdBy: 'Rajesh Kumar',
    createdOn: '2024-02-20',
    lastModified: '2024-02-20',
    status: 'Completed',
    observations: [
        {
            id: 'OBS001',
            category: 'Site Access',
            description:
                'Main entrance gate is 6m wide with concrete paving. Can accommodate large trucks and equipment. Gate security hut present. Internal circulation area is approximately 25m x 30m, sufficient for material storage and equipment staging.',
            photos: ['photo1.jpg', 'photo2.jpg', 'photo3.jpg'],
            location: { latitude: 13.0827, longitude: 80.2707, address: 'Main Gate Area, TIDEL Park Phase 2' },
            date: '2024-02-20',
            observedBy: 'Rajesh Kumar',
        },
        {
            id: 'OBS002',
            category: 'Soil Condition',
            description:
                'Surface soil appears to be red clay with medium consistency. No visible signs of water logging or marshy conditions. Three trial pits observed from previous surveys - soil appears stable. Recommend detailed soil investigation for foundation design.',
            photos: ['photo4.jpg', 'photo5.jpg'],
            location: { latitude: 13.0825, longitude: 80.2709, address: 'Central Plot Area, TIDEL Park Phase 2' },
            date: '2024-02-20',
            observedBy: 'Priya Sharma',
        },
        {
            id: 'OBS003',
            category: 'Existing Utilities',
            description:
                'Overhead power lines (11 KV) running along western boundary at 8m height. Underground water pipeline (diameter approx 300mm) along eastern side - exact depth to be confirmed. Telecom cables visible near northern access. Utility mapping required before excavation.',
            photos: ['photo6.jpg', 'photo7.jpg', 'photo8.jpg'],
            location: { latitude: 13.0823, longitude: 80.2705, address: 'Western Boundary, TIDEL Park Phase 2' },
            date: '2024-02-20',
            observedBy: 'Arun Patel',
        },
        {
            id: 'OBS004',
            category: 'Material Availability',
            description:
                'Visited 3 local suppliers within 5km radius. All major construction materials (cement, steel, aggregates) readily available. Concrete batching plant located 3km away can supply RMC. Brick kilns operational 8km from site. Material costs appear competitive.',
            photos: ['photo9.jpg'],
            location: { latitude: 13.0828, longitude: 80.2704, address: 'Near Material Supplier Area, Taramani' },
            date: '2024-02-20',
            observedBy: 'Rajesh Kumar',
        },
        {
            id: 'OBS005',
            category: 'Safety Concerns',
            description:
                'Site currently has minimal boundary fencing on south side - security risk during construction. No overhead hazards except power lines on west. Adjacent building is 50m away, noise and dust control measures will be required. Safe working zone can be established.',
            photos: ['photo13.jpg', 'photo14.jpg'],
            location: { latitude: 13.0829, longitude: 80.2706, address: 'Southern Boundary, TIDEL Park Phase 2' },
            date: '2024-02-20',
            observedBy: 'Rajesh Kumar',
        },
        {
            id: 'OBS006',
            category: 'Measurements & Dimensions',
            description:
                'Site dimensions verified with tape measure: Approx 85m x 110m (measured between boundary markers). Total area approximately 9,350 sqm. Site levels vary by max 1.2m from corner to corner. Detailed survey required for exact contours and boundaries.',
            photos: ['photo15.jpg', 'photo16.jpg'],
            location: { latitude: 13.0822, longitude: 80.2707, address: 'Site Boundary Markers, TIDEL Park Phase 2' },
            date: '2024-02-20',
            observedBy: 'Priya Sharma',
        },
    ],
};

const categoryColorMap: Record<string, { bg: string; text: string; border: string }> = {
    'Site Access': { bg: Colors.blue100, text: Colors.blue700, border: Colors.blue200 },
    'Soil Condition': { bg: Colors.orange100, text: Colors.orange700, border: Colors.orange200 },
    'Existing Utilities': { bg: Colors.purple100, text: Colors.purple700, border: Colors.purple200 },
    'Material Availability': { bg: Colors.green100, text: Colors.green700, border: Colors.green200 },
    'Labor Availability': { bg: Colors.teal100, text: Colors.teal600, border: Colors.teal100 },
    'Equipment Requirements': { bg: '#fefce8', text: '#b45309', border: '#fde68a' },
    'Safety Concerns': { bg: Colors.red100, text: Colors.red700, border: Colors.red200 },
    'Measurements & Dimensions': { bg: '#fffbeb', text: '#92400e', border: '#fde68a' },
    'General Observation': { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray300 },
};

const getCategoryStyle = (category: string) =>
    categoryColorMap[category] ?? { bg: Colors.gray100, text: Colors.gray700, border: Colors.gray300 };

export default function SiteVisitReportDetailScreen() {
    const router = useRouter();
    const { visitId } = useLocalSearchParams<{ visitId: string }>();

    const issuesCount = visitDetails.observations.filter(
        (o) => o.category === 'Safety Concerns' || o.category === 'Quality Concern'
    ).length;
    const totalPhotos = visitDetails.observations.reduce((acc, obs) => acc + obs.photos.length, 0);

    const handleExport = () => Alert.alert('Export', 'Report exported as PDF');
    const handleShare = () => Alert.alert('Share', 'Report shared successfully');

    const statusStyle =
        visitDetails.status === 'Completed'
            ? { bg: Colors.green100, text: Colors.green700, border: Colors.green200 }
            : { bg: '#fef3c7', text: '#b45309', border: '#fde68a' };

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
                <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                        <Text style={styles.headerTitle}>Site Visit Report</Text>
                        <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
                            <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>{visitDetails.status}</Text>
                        </View>
                    </View>
                    <Text style={styles.headerSub}>#{visitId ?? visitDetails.id}</Text>
                </View>
            </View>

            {/* Quick Stats */}
            <View style={styles.statsRow}>
                {[
                    { label: 'Observations', value: visitDetails.observations.length.toString() },
                    { label: 'Photos', value: totalPhotos.toString() },
                    { label: 'Issues', value: issuesCount.toString(), highlight: true },
                ].map((s, i) => (
                    <View key={i} style={styles.statItem}>
                        <Text style={[styles.statNum, s.highlight && { color: '#fca5a5' }]}>{s.value}</Text>
                        <Text style={styles.statLabel}>{s.label}</Text>
                    </View>
                ))}
            </View>

            {/* Action Buttons */}
            <View style={styles.actionRow}>
                <TouchableOpacity style={styles.actionBtn} onPress={handleExport} activeOpacity={0.8}>
                    <DownloadIcon width={16} height={16} color={Colors.white} />
                    <Text style={styles.actionBtnText}>Export PDF</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={handleShare} activeOpacity={0.8}>
                    <ShareIcon width={16} height={16} color={Colors.white} />
                    <Text style={styles.actionBtnText}>Share</Text>
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Visit Information */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <FileTextIcon width={18} height={18} color={Colors.blue600} />
                        <Text style={styles.sectionTitle}>Visit Information</Text>
                    </View>

                    {/* Date & Time */}
                    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
                        <View style={[styles.infoBox, { flex: 1 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                <CalendarIcon width={14} height={14} color={Colors.gray500} />
                                <Text style={styles.infoLabel}>Visit Date</Text>
                            </View>
                            <Text style={styles.infoValue}>{visitDetails.visitDate}</Text>
                        </View>
                        <View style={[styles.infoBox, { flex: 1 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                                <ClockIcon width={14} height={14} color={Colors.gray500} />
                                <Text style={styles.infoLabel}>Visit Time</Text>
                            </View>
                            <Text style={styles.infoValue}>{visitDetails.visitTime}</Text>
                        </View>
                    </View>

                    {/* Location */}
                    <View style={[styles.infoBox, { backgroundColor: Colors.blue50, borderColor: Colors.blue200, marginBottom: 10 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                            <MapPinIcon width={14} height={14} color={Colors.blue600} />
                            <View style={{ flex: 1 }}>
                                <Text style={[styles.infoLabel, { color: Colors.blue600 }]}>Site Location</Text>
                                <Text style={styles.infoValue}>{visitDetails.siteAddress}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Weather */}
                    <View style={[styles.infoBox, { backgroundColor: Colors.cyan50, borderColor: '#a5f3fc', marginBottom: 10 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <CloudOffIcon width={14} height={14} color={Colors.teal600} />
                            <View>
                                <Text style={[styles.infoLabel, { color: Colors.teal600 }]}>Weather Condition</Text>
                                <Text style={styles.infoValue}>{visitDetails.weatherCondition}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Attendees */}
                    <View style={[styles.infoBox, { backgroundColor: Colors.green50, borderColor: Colors.green200 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                            <UsersIcon width={14} height={14} color={Colors.green600} />
                            <Text style={[styles.infoLabel, { color: Colors.green600 }]}>
                                Attendees ({visitDetails.attendees.length})
                            </Text>
                        </View>
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                            {visitDetails.attendees.map((attendee, idx) => (
                                <View key={idx} style={styles.attendeeBadge}>
                                    <UserIcon width={11} height={11} color={Colors.gray600} />
                                    <Text style={styles.attendeeText}>{attendee}</Text>
                                </View>
                            ))}
                        </View>
                    </View>
                </View>

                {/* Site Observations */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <CameraIcon width={18} height={18} color={Colors.blue600} />
                        <Text style={styles.sectionTitle}>Site Observations ({visitDetails.observations.length})</Text>
                    </View>

                    {visitDetails.observations.map((obs, index) => {
                        const catStyle = getCategoryStyle(obs.category);
                        return (
                            <View key={obs.id} style={[styles.obsCard, index > 0 && { marginTop: 12 }]}>
                                {/* Obs Header */}
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                                    <Text style={styles.obsNum}>#{index + 1}</Text>
                                    <View style={[styles.catBadge, { backgroundColor: catStyle.bg, borderColor: catStyle.border }]}>
                                        <Text style={[styles.catBadgeText, { color: catStyle.text }]}>{obs.category}</Text>
                                    </View>
                                </View>
                                <Text style={styles.obsId}>{obs.id}</Text>

                                {/* Description */}
                                <View style={styles.descBox}>
                                    <Text style={styles.descText}>{obs.description}</Text>
                                </View>

                                {/* Photos */}
                                {obs.photos.length > 0 && (
                                    <View style={{ marginBottom: 10 }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                                            <ImageIcon width={14} height={14} color={Colors.gray600} />
                                            <Text style={styles.obsLabel}>
                                                {obs.photos.length} Photo{obs.photos.length > 1 ? 's' : ''}
                                            </Text>
                                        </View>
                                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                                            {obs.photos.map((_, photoIdx) => (
                                                <View key={photoIdx} style={styles.photoBox}>
                                                    <CameraIcon width={22} height={22} color={Colors.gray400} />
                                                </View>
                                            ))}
                                        </View>
                                    </View>
                                )}

                                {/* Location */}
                                <View style={[styles.infoBox, { backgroundColor: Colors.blue50, borderColor: Colors.blue200, marginBottom: 10 }]}>
                                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6 }}>
                                        <MapPinIcon width={13} height={13} color={Colors.blue600} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={[styles.infoLabel, { color: Colors.blue700 }]}>Location</Text>
                                            <Text style={[styles.infoValue, { fontSize: 12 }]}>{obs.location.address}</Text>
                                            <Text style={{ fontSize: 11, color: Colors.gray500, marginTop: 2 }}>
                                                📍 {obs.location.latitude.toFixed(4)}, {obs.location.longitude.toFixed(4)}
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                {/* Footer */}
                                <View style={styles.obsFooter}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <UserIcon width={13} height={13} color={Colors.gray500} />
                                        <Text style={styles.obsFooterText}>{obs.observedBy}</Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                        <CalendarIcon width={13} height={13} color={Colors.gray500} />
                                        <Text style={styles.obsFooterText}>{obs.date}</Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })}
                </View>

                {/* Site Assessment */}
                <View style={styles.card}>
                    <View style={styles.sectionHeader}>
                        <CheckCircle2Icon width={18} height={18} color={Colors.blue600} />
                        <Text style={styles.sectionTitle}>Site Assessment</Text>
                    </View>
                    {[
                        { label: 'Overall Site Condition', text: visitDetails.siteCondition },
                        { label: 'Access Roads & Connectivity', text: visitDetails.accessRoads },
                        { label: 'Nearby Landmarks & Utilities', text: visitDetails.nearbyLandmarks },
                    ].map((item, i) => (
                        <View key={i} style={[styles.assessBox, i < 2 && { marginBottom: 10 }]}>
                            <Text style={styles.assessLabel}>{item.label}</Text>
                            <Text style={styles.assessText}>{item.text}</Text>
                        </View>
                    ))}
                    <View style={[styles.assessBox, { backgroundColor: '#fffbeb', borderColor: '#fde68a', marginTop: 10 }]}>
                        <Text style={[styles.assessLabel, { color: '#b45309' }]}>Additional Remarks</Text>
                        <Text style={styles.assessText}>{visitDetails.remarks}</Text>
                    </View>
                </View>

                {/* Report Metadata */}
                <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                    {[
                        { label: 'Created By', value: visitDetails.createdBy },
                        { label: 'Created On', value: visitDetails.createdOn },
                        { label: 'Last Modified', value: visitDetails.lastModified },
                    ].map((item, i) => (
                        <View key={i} style={[styles.metaRow, i > 0 && { borderTopWidth: 1, borderTopColor: Colors.blue200, paddingTop: 8, marginTop: 8 }]}>
                            <Text style={styles.metaLabel}>{item.label}</Text>
                            <Text style={styles.metaValue}>{item.value}</Text>
                        </View>
                    ))}
                </View>

                {/* Issues Summary */}
                {issuesCount > 0 && (
                    <View style={[styles.card, { backgroundColor: Colors.red50, borderColor: Colors.red200 }]}>
                        <View style={{ flexDirection: 'row', gap: 10 }}>
                            <AlertCircleIcon width={18} height={18} color={Colors.red600} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.issueTitle}>
                                    {issuesCount} Issue{issuesCount > 1 ? 's' : ''} Identified
                                </Text>
                                <Text style={styles.issueDesc}>
                                    This report contains safety or quality issues that require immediate attention. Review the observations above for details.
                                </Text>
                            </View>
                        </View>
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: 12,
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        backgroundColor: 'rgba(255,255,255,0.15)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: { fontSize: 18, fontWeight: '700', color: Colors.white },
    headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)' },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 8,
        borderWidth: 1,
    },
    statusBadgeText: { fontSize: 11, fontWeight: '700' },
    statsRow: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        paddingBottom: 12,
        gap: 10,
    },
    statItem: {
        flex: 1,
        backgroundColor: 'rgba(255,255,255,0.12)',
        borderRadius: 12,
        paddingVertical: 10,
        alignItems: 'center',
    },
    statNum: { fontSize: 22, fontWeight: '700', color: Colors.white },
    statLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
    actionRow: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
    actionBtn: {
        flex: 1,
        height: 40,
        backgroundColor: 'rgba(255,255,255,0.15)',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.25)',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    actionBtnText: { fontSize: 13, fontWeight: '600', color: Colors.white },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 14 },
    card: {
        backgroundColor: Colors.white,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: Colors.gray200,
        padding: 16,
        shadowColor: Colors.black,
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
        elevation: 2,
    },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    sectionTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800 },
    infoBox: {
        backgroundColor: Colors.gray50,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.gray200,
        padding: 12,
    },
    infoLabel: { fontSize: 11, color: Colors.gray500, fontWeight: '600', marginBottom: 2 },
    infoValue: { fontSize: 13, fontWeight: '600', color: Colors.gray800 },
    attendeeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: Colors.white,
        borderWidth: 1,
        borderColor: Colors.gray300,
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    attendeeText: { fontSize: 12, color: Colors.gray700, fontWeight: '500' },
    obsCard: {
        backgroundColor: Colors.gray50,
        borderRadius: 12,
        borderWidth: 1.5,
        borderColor: Colors.gray200,
        padding: 14,
    },
    obsNum: { fontSize: 16, fontWeight: '700', color: Colors.gray400 },
    catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
    catBadgeText: { fontSize: 11, fontWeight: '700' },
    obsId: { fontSize: 11, color: Colors.gray500, marginBottom: 8 },
    descBox: {
        backgroundColor: Colors.white,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: Colors.gray200,
        padding: 10,
        marginBottom: 10,
    },
    descText: { fontSize: 13, color: Colors.gray800, lineHeight: 20 },
    obsLabel: { fontSize: 12, fontWeight: '600', color: Colors.gray700 },
    photoBox: {
        width: 70,
        height: 70,
        borderRadius: 10,
        backgroundColor: Colors.gray200,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: Colors.gray300,
    },
    obsFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: Colors.gray200,
    },
    obsFooterText: { fontSize: 11, color: Colors.gray600, fontWeight: '500' },
    assessBox: {
        backgroundColor: Colors.gray50,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: Colors.gray200,
        padding: 12,
    },
    assessLabel: { fontSize: 12, fontWeight: '700', color: Colors.gray600, marginBottom: 6 },
    assessText: { fontSize: 13, color: Colors.gray800, lineHeight: 20 },
    metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    metaLabel: { fontSize: 12, color: Colors.gray500 },
    metaValue: { fontSize: 13, fontWeight: '600', color: Colors.gray800 },
    issueTitle: { fontSize: 14, fontWeight: '700', color: Colors.red700, marginBottom: 4 },
    issueDesc: { fontSize: 12, color: Colors.red700, lineHeight: 18 },
});
