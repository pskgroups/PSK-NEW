import React, { useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
    ArrowLeftIcon,
    FileTextIcon,
    DownloadIcon,
    ZoomInIcon,
    ZoomOutIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ShareIcon,
    BookmarkIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

export default function TenderDocumentViewerScreen() {
    const router = useRouter();
    const { docId, docName } = useLocalSearchParams<{ docId: string; docName: string }>();
    const [currentPage, setCurrentPage] = useState(1);
    const [zoom, setZoom] = useState(100);
    const totalPages = 42;

    return (
        <SafeAreaView style={styles.safe} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.titleText} numberOfLines={1}>{docName || 'Document Viewer'}</Text>
                        <Text style={styles.subtitleText}>Page {currentPage} of {totalPages}</Text>
                    </View>
                </View>
                <View style={styles.actionBtns}>
                    <TouchableOpacity
                        style={styles.downloadBtn}
                        onPress={() => Alert.alert('Download', 'Document downloaded successfully')}
                        activeOpacity={0.85}
                    >
                        <DownloadIcon width={16} height={16} color={Colors.primary} />
                        <Text style={styles.downloadBtnText}>Download</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => Alert.alert('Share', 'Share link copied to clipboard')}
                    >
                        <ShareIcon width={18} height={18} color={Colors.white} />
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => Alert.alert('Bookmark', 'Page bookmarked')}
                    >
                        <BookmarkIcon width={18} height={18} color={Colors.white} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Document Preview */}
                <View style={styles.docCard}>
                    <View style={styles.docPreview}>
                        <FileTextIcon width={80} height={80} color={Colors.gray300} />
                        <Text style={styles.previewText}>PDF Document Preview</Text>
                        <View style={styles.zoomBadge}>
                            <Text style={styles.zoomBadgeText}>Zoom: {zoom}%</Text>
                        </View>
                    </View>

                    {/* Zoom Controls */}
                    <View style={styles.zoomControls}>
                        <TouchableOpacity
                            style={[styles.zoomBtn, zoom <= 50 && styles.zoomBtnDisabled]}
                            onPress={() => { if (zoom > 50) setZoom(zoom - 25); }}
                            disabled={zoom <= 50}
                        >
                            <ZoomOutIcon width={18} height={18} color={zoom <= 50 ? Colors.gray400 : Colors.gray700} />
                        </TouchableOpacity>
                        <Text style={styles.zoomText}>{zoom}%</Text>
                        <TouchableOpacity
                            style={[styles.zoomBtn, zoom >= 200 && styles.zoomBtnDisabled]}
                            onPress={() => { if (zoom < 200) setZoom(zoom + 25); }}
                            disabled={zoom >= 200}
                        >
                            <ZoomInIcon width={18} height={18} color={zoom >= 200 ? Colors.gray400 : Colors.gray700} />
                        </TouchableOpacity>
                    </View>
                </View>

                {/* Page Navigation */}
                <View style={styles.pageNavCard}>
                    <TouchableOpacity
                        style={[styles.pageNavBtn, currentPage === 1 && styles.pageNavBtnDisabled]}
                        onPress={() => setCurrentPage(Math.max(1, currentPage - 1))}
                        disabled={currentPage === 1}
                    >
                        <ChevronLeftIcon width={18} height={18} color={currentPage === 1 ? Colors.gray400 : Colors.gray700} />
                        <Text style={[styles.pageNavText, currentPage === 1 && { color: Colors.gray400 }]}>Previous</Text>
                    </TouchableOpacity>
                    <View style={styles.pageInput}>
                        <TextInput
                            style={styles.pageInputText}
                            value={String(currentPage)}
                            keyboardType="numeric"
                            onChangeText={(val) => {
                                const page = parseInt(val);
                                if (page >= 1 && page <= totalPages) setCurrentPage(page);
                            }}
                            textAlign="center"
                        />
                        <Text style={styles.pageTotal}>of {totalPages}</Text>
                    </View>
                    <TouchableOpacity
                        style={[styles.pageNavBtn, currentPage === totalPages && styles.pageNavBtnDisabled]}
                        onPress={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                        disabled={currentPage === totalPages}
                    >
                        <Text style={[styles.pageNavText, currentPage === totalPages && { color: Colors.gray400 }]}>Next</Text>
                        <ChevronRightIcon width={18} height={18} color={currentPage === totalPages ? Colors.gray400 : Colors.gray700} />
                    </TouchableOpacity>
                </View>

                {/* Document Info */}
                <View style={styles.infoCard}>
                    <Text style={styles.infoTitle}>Document Information</Text>
                    {[
                        { label: 'File Size', value: '5.2 MB' },
                        { label: 'Pages', value: String(totalPages) },
                        { label: 'Last Updated', value: '18 Jan 2026' },
                        { label: 'Document Type', value: 'Technical Specifications' },
                    ].map((item, idx) => (
                        <View key={idx} style={[styles.infoRow, idx < 3 && styles.infoRowBorder]}>
                            <Text style={styles.infoLabel}>{item.label}:</Text>
                            <Text style={styles.infoValue}>{item.value}</Text>
                        </View>
                    ))}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.primary },
    header: { backgroundColor: Colors.primary, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
    headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
    backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
    headerTitle: { flex: 1 },
    titleText: { fontSize: 18, fontWeight: '700', color: Colors.white },
    subtitleText: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
    actionBtns: { flexDirection: 'row', gap: 8 },
    downloadBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: Colors.amber, height: 40, borderRadius: 10 },
    downloadBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
    iconBtn: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
    container: { flex: 1, backgroundColor: '#1a1a2e' },
    content: { padding: 16, paddingBottom: 40 },
    docCard: { backgroundColor: Colors.white, borderRadius: 16, overflow: 'hidden', marginBottom: 16 },
    docPreview: { backgroundColor: Colors.gray100, height: 360, alignItems: 'center', justifyContent: 'center', gap: 12 },
    previewText: { fontSize: 14, color: Colors.gray500 },
    zoomBadge: { backgroundColor: Colors.blue600, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20 },
    zoomBadgeText: { fontSize: 13, fontWeight: '600', color: Colors.white },
    zoomControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 12, borderTopWidth: 1, borderTopColor: Colors.gray200 },
    zoomBtn: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: Colors.gray300, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
    zoomBtnDisabled: { opacity: 0.5 },
    zoomText: { fontSize: 14, fontWeight: '600', color: Colors.gray700, minWidth: 48, textAlign: 'center' },
    pageNavCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
    pageNavBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: Colors.gray300, borderRadius: 8 },
    pageNavBtnDisabled: { opacity: 0.4 },
    pageNavText: { fontSize: 13, fontWeight: '600', color: Colors.gray700 },
    pageInput: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    pageInputText: { width: 48, borderWidth: 1, borderColor: Colors.gray300, borderRadius: 8, padding: 8, fontSize: 14, color: Colors.gray800, textAlign: 'center' },
    pageTotal: { fontSize: 13, color: Colors.gray600 },
    infoCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 16 },
    infoTitle: { fontSize: 16, fontWeight: '700', color: Colors.gray800, marginBottom: 12 },
    infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
    infoRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
    infoLabel: { fontSize: 13, color: Colors.gray600 },
    infoValue: { fontSize: 13, fontWeight: '600', color: Colors.gray800 },
});
