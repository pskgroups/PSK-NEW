import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet, Alert, BackHandler } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeftIcon, CameraIcon, MapPinIcon, SaveIcon, PlusIcon, CheckCheckIcon, ClockIcon } from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';

export default function SiteVisitReportScreen() {
    const router = useRouter();
    const { tenderId } = useLocalSearchParams<{ tenderId: string }>();
    const [formData, setFormData] = useState({
        visitDate: '', visitTime: '', location: '', visitedBy: '',
        siteDescription: '', accessibilityNotes: '', soilConditions: '', existingStructures: '',
        utilityConnections: '', environmentalFactors: '', challengesObserved: '', recommendations: ''
    });
    const [photoCount, setPhotoCount] = useState(0);
    const [checklist, setChecklist] = useState([
        { label: 'Site sketch/map taken', checked: false },
        { label: 'GPS coordinates recorded', checked: false },
        { label: 'Soil condition observed', checked: false },
        { label: 'Water table assessed', checked: false },
        { label: 'Access road noted', checked: false },
        { label: 'Utility lines mapped', checked: false },
    ]);

    const toggleCheck = (idx: number) => {
        const copy = [...checklist];
        copy[idx].checked = !copy[idx].checked;
        setChecklist(copy);
    };

    const handleSave = () => {
        if (!formData.visitDate || !formData.location) {
            Alert.alert('Error', 'Please fill in date and location'); return;
        }
        Alert.alert('Saved', 'Site visit report saved successfully!', [{ text: 'OK', onPress: () => router.back() }]);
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
                    <Text style={styles.titleText}>Site Visit Report</Text>
                    <Text style={styles.subtitleText}>Record your site visit findings</Text>
                </View>
                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <SaveIcon width={18} height={18} color={Colors.primary} />
                </TouchableOpacity>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* Basic Info */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                        <MapPinIcon width={18} height={18} color={Colors.blue600} />
                        <Text style={styles.cardTitle}>Visit Information</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1 }}>
                            <Field label="Visit Date" required>
                                <TextInput style={styles.input} value={formData.visitDate} onChangeText={(v) => setFormData({ ...formData, visitDate: v })} placeholder="YYYY-MM-DD" placeholderTextColor={Colors.gray400} />
                            </Field>
                        </View>
                        <View style={{ flex: 1 }}>
                            <Field label="Visit Time">
                                <TextInput style={styles.input} value={formData.visitTime} onChangeText={(v) => setFormData({ ...formData, visitTime: v })} placeholder="HH:MM" placeholderTextColor={Colors.gray400} />
                            </Field>
                        </View>
                    </View>
                    <Field label="Site Location" required>
                        <TextInput style={styles.input} value={formData.location} onChangeText={(v) => setFormData({ ...formData, location: v })} placeholder="Full address or GPS coordinates" placeholderTextColor={Colors.gray400} />
                    </Field>
                    <Field label="Visited By">
                        <TextInput style={styles.input} value={formData.visitedBy} onChangeText={(v) => setFormData({ ...formData, visitedBy: v })} placeholder="Team members who visited" placeholderTextColor={Colors.gray400} />
                    </Field>
                </View>

                {/* Photo Upload */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <CameraIcon width={18} height={18} color={Colors.blue600} />
                        <Text style={styles.cardTitle}>Site Photos</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                        {Array.from({ length: photoCount }).map((_, idx) => (
                            <View key={idx} style={styles.photoThumb}>
                                <CameraIcon width={20} height={20} color={Colors.gray400} />
                            </View>
                        ))}
                        <TouchableOpacity style={styles.addPhotoBtn} onPress={() => setPhotoCount(photoCount + 1)}>
                            <PlusIcon width={24} height={24} color={Colors.blue600} />
                            <Text style={{ fontSize: 11, color: Colors.blue600, marginTop: 2 }}>Add Photo</Text>
                        </TouchableOpacity>
                    </View>
                    {photoCount > 0 && <Text style={{ fontSize: 12, color: Colors.gray500, marginTop: 8 }}>{photoCount} photo(s) added</Text>}
                </View>

                {/* Site Observations */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Site Observations</Text>
                    {[
                        { key: 'siteDescription', label: 'Site Description', ph: 'Describe the site condition and general observations...' },
                        { key: 'soilConditions', label: 'Soil Conditions', ph: 'Soil type, bearing capacity, water table...' },
                        { key: 'existingStructures', label: 'Existing Structures', ph: 'Describe any existing structures on site...' },
                        { key: 'utilityConnections', label: 'Utility Connections', ph: 'Water, electricity, drainage availability...' },
                        { key: 'accessibilityNotes', label: 'Accessibility & Roads', ph: 'Access road conditions, material delivery feasibility...' },
                        { key: 'environmentalFactors', label: 'Environmental Factors', ph: 'Any environmental concerns, tree clearance, etc...' },
                        { key: 'challengesObserved', label: 'Challenges Observed', ph: 'Potential construction challenges...' },
                        { key: 'recommendations', label: 'Recommendations', ph: 'Your recommendations based on site visit...' },
                    ].map((f) => (
                        <Field key={f.key} label={f.label}>
                            <TextInput style={[styles.input, { height: 70, textAlignVertical: 'top', paddingTop: 10 }]} value={formData[f.key as keyof typeof formData]} onChangeText={(v) => setFormData({ ...formData, [f.key]: v })} placeholder={f.ph} placeholderTextColor={Colors.gray400} multiline />
                        </Field>
                    ))}
                </View>

                {/* Checklist */}
                <View style={styles.card}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <CheckCheckIcon width={18} height={18} color={Colors.success} />
                        <Text style={styles.cardTitle}>Site Visit Checklist</Text>
                    </View>
                    {checklist.map((item, idx) => (
                        <TouchableOpacity key={idx} style={styles.checkItem} onPress={() => toggleCheck(idx)}>
                            <View style={[styles.checkbox, item.checked && { backgroundColor: Colors.success, borderColor: Colors.success }]}>
                                {item.checked && <CheckCheckIcon width={14} height={14} color={Colors.white} />}
                            </View>
                            <Text style={[styles.checkLabel, item.checked && { color: Colors.success }]}>{item.label}</Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <TouchableOpacity style={styles.saveFullBtn} onPress={handleSave} activeOpacity={0.85}>
                    <SaveIcon width={18} height={18} color={Colors.primary} />
                    <Text style={styles.saveBtnText}>Save Site Visit Report</Text>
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
    saveBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.amber, alignItems: 'center', justifyContent: 'center' },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 14 },
    card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.gray200, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800 },
    field: { marginBottom: 12 },
    label: { fontSize: 13, fontWeight: '600', color: Colors.gray700, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: 10, paddingHorizontal: 12, height: 44, fontSize: 14, color: Colors.gray800, backgroundColor: Colors.white },
    photoThumb: { width: 68, height: 68, borderRadius: 10, backgroundColor: Colors.gray100, alignItems: 'center', justifyContent: 'center' },
    addPhotoBtn: { width: 68, height: 68, borderRadius: 10, borderWidth: 2, borderColor: Colors.blue200, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
    checkItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
    checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: Colors.gray300, alignItems: 'center', justifyContent: 'center' },
    checkLabel: { fontSize: 13, color: Colors.gray700, flex: 1 },
    saveFullBtn: { height: 52, backgroundColor: Colors.amber, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
    saveBtnText: { fontSize: 15, fontWeight: '700', color: Colors.primary },
});
