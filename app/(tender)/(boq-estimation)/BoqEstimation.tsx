import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    StyleSheet,
    BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
    ArrowLeftIcon,
    IndianRupeeIcon,
    CalculatorIcon,
    AlertCircleIcon,
    DatabaseIcon,
    LockIcon,
} from '@/components/svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '@/constants/Colors';
import Dropdown from '@/components/ui/dropdown';

interface BOQItem {
    id: string;
    itemNo: string;
    description: string;
    quantity: string;
    unit: string;
    rate: string;
    amount: number;
    category: string;
}

const items: BOQItem[] = [
    { id: '1', itemNo: '1.1', description: 'Excavation for foundation in hard soil', quantity: '1250', unit: 'Cum', rate: '450', amount: 562500, category: 'Civil Works' },
    { id: '2', itemNo: '1.2', description: 'Plain Cement Concrete M15 for foundation', quantity: '85', unit: 'Cum', rate: '5200', amount: 442000, category: 'Civil Works' },
    { id: '3', itemNo: '2.1', description: 'RCC M25 for columns and beams', quantity: '450', unit: 'Cum', rate: '7800', amount: 3510000, category: 'Civil Works' },
    { id: '4', itemNo: '3.1', description: 'Brickwork in CM 1:6', quantity: '2500', unit: 'Sqm', rate: '1250', amount: 3125000, category: 'Masonry' },
    { id: '5', itemNo: '4.1', description: 'Internal plastering', quantity: '18500', unit: 'Sqm', rate: '185', amount: 3422500, category: 'Finishing' },
    { id: '6', itemNo: '5.1', description: 'Electrical wiring and fittings', quantity: '1', unit: 'LS', rate: '12500000', amount: 12500000, category: 'Electrical' },
    { id: '7', itemNo: '6.1', description: 'Plumbing and sanitary installations', quantity: '1', unit: 'LS', rate: '6800000', amount: 6800000, category: 'Plumbing' },
];

const categories = ['Civil Works', 'Masonry', 'Finishing', 'Electrical', 'Plumbing', 'HVAC', 'Others'];

export default function BOQEstimationScreen() {
    const router = useRouter();
    const { tenderId } = useLocalSearchParams<{ tenderId: string }>();
    const [selectedCategory, setSelectedCategory] = useState('all');

    const filteredItems = selectedCategory === 'all' ? items : items.filter(i => i.category === selectedCategory);
    const categoryTotals = categories.map(cat => ({
        category: cat,
        total: items.filter(i => i.category === cat).reduce((sum, i) => sum + i.amount, 0),
    }));
    const grandTotal = items.reduce((sum, i) => sum + i.amount, 0);
    const contingency = grandTotal * 0.05;
    const gst = (grandTotal + contingency) * 0.18;
    const finalTotal = grandTotal + contingency + gst;

    const fmt = (n: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(n);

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
                <View style={styles.headerTop}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                        <ArrowLeftIcon width={22} height={22} color={Colors.white} />
                    </TouchableOpacity>
                    <View style={styles.headerTitle}>
                        <Text style={styles.titleText}>BOQ & Cost Estimation</Text>
                        <Text style={styles.subtitleText}>Tender {tenderId || 'T001'}</Text>
                    </View>
                </View>
                <View style={styles.statsRow}>
                    <View style={styles.statCard}>
                        <Text style={styles.statLabel}>Total Items</Text>
                        <Text style={styles.statValue}>{items.length}</Text>
                    </View>
                    <View style={styles.statCard}>
                        <Text style={styles.statLabel}>Total Amount</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                            <IndianRupeeIcon width={14} height={14} color={Colors.white} />
                            <Text style={styles.statValue}>{fmt(finalTotal / 10000000)} Cr</Text>
                        </View>
                    </View>
                </View>
            </View>

            <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                {/* ERP Data Banner */}
                <View style={[styles.card, { backgroundColor: Colors.green50, borderColor: Colors.success, borderWidth: 2 }]}>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={styles.dbIcon}>
                            <DatabaseIcon width={20} height={20} color={Colors.white} />
                        </View>
                        <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.green700 }}>ERP Tender Data</Text>
                                <View style={styles.readOnlyBadge}>
                                    <LockIcon width={10} height={10} color={Colors.white} />
                                    <Text style={styles.readOnlyText}>Read Only</Text>
                                </View>
                            </View>
                            <Text style={{ fontSize: 12, color: Colors.green700, lineHeight: 18 }}>
                                This BOQ data has been imported from ERP. All rates and quantities are as per the tender document and cannot be modified.
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Category Filter */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Filter by Category</Text>
                    <Dropdown
                        value={selectedCategory}
                        data={[
                            { label: 'All Categories', value: 'all' },
                            ...categories.map(c => ({ label: c, value: c })),
                        ]}
                        placeholder="Select Category"
                        onSelect={(item) => setSelectedCategory(String(item.value))}
                    />
                </View>

                {/* Category Summary */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Category Summary</Text>
                    {categoryTotals.filter(ct => ct.total > 0).map(ct => (
                        <View key={ct.category} style={styles.catRow}>
                            <Text style={styles.catName}>{ct.category}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                <IndianRupeeIcon width={12} height={12} color={Colors.primary} />
                                <Text style={styles.catVal}>{fmt(ct.total)}</Text>
                            </View>
                        </View>
                    ))}
                </View>

                {/* BOQ Items */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                    <Text style={[styles.cardTitle, { marginBottom: 0 }]}>BOQ Items</Text>
                    <View style={styles.itemCountBadge}>
                        <Text style={styles.itemCountText}>{filteredItems.length} Items</Text>
                    </View>
                </View>
                {filteredItems.map((item, index) => (
                    <View key={item.id} style={[styles.boqItem, { marginBottom: 12 }]}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                            <View style={styles.itemBadge}>
                                <Text style={styles.itemBadgeText}>Item {index + 1}</Text>
                            </View>
                            <View style={styles.catBadge}>
                                <Text style={styles.catBadgeText}>{item.category}</Text>
                            </View>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 6 }}>
                            <View style={[styles.infoCell, { flex: 1 }]}>
                                <Text style={styles.infoCellLabel}>Item No.</Text>
                                <Text style={styles.infoCellValue}>{item.itemNo}</Text>
                            </View>
                            <View style={[styles.infoCell, { flex: 1 }]}>
                                <Text style={styles.infoCellLabel}>Unit</Text>
                                <Text style={styles.infoCellValue}>{item.unit}</Text>
                            </View>
                        </View>
                        <View style={[styles.infoCell, { marginBottom: 6 }]}>
                            <Text style={styles.infoCellLabel}>Description</Text>
                            <Text style={styles.infoCellValue}>{item.description}</Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                            <View style={[styles.infoCell, { flex: 1 }]}>
                                <Text style={styles.infoCellLabel}>Quantity</Text>
                                <Text style={styles.infoCellValue}>{item.quantity}</Text>
                            </View>
                            <View style={[styles.infoCell, { flex: 1 }]}>
                                <Text style={styles.infoCellLabel}>Rate</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                    <IndianRupeeIcon width={10} height={10} color={Colors.gray700} />
                                    <Text style={styles.infoCellValue}>{fmt(parseFloat(item.rate))}</Text>
                                </View>
                            </View>
                            <View style={[styles.amountCell, { flex: 1 }]}>
                                <Text style={styles.infoCellLabel}>Amount</Text>
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                    <IndianRupeeIcon width={10} height={10} color={Colors.primary} />
                                    <Text style={styles.amountValue}>{fmt(item.amount)}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                ))}

                {/* Cost Summary */}
                <View style={[styles.card, { borderWidth: 2, borderColor: Colors.primary }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                        <CalculatorIcon width={20} height={20} color={Colors.primary} />
                        <Text style={styles.cardTitle}>Cost Summary</Text>
                    </View>
                    {[
                        { label: 'Sub Total', value: grandTotal },
                        { label: 'Contingency (5%)', value: contingency },
                        { label: 'GST (18%)', value: gst },
                    ].map((row, idx) => (
                        <View key={idx} style={[styles.summaryRow, { borderBottomWidth: 1, borderBottomColor: Colors.gray100 }]}>
                            <Text style={styles.summaryLabel}>{row.label}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                <IndianRupeeIcon width={14} height={14} color={Colors.gray700} />
                                <Text style={styles.summaryVal}>{fmt(row.value)}</Text>
                            </View>
                        </View>
                    ))}
                    <View style={[styles.summaryRow, { backgroundColor: Colors.blue50, borderRadius: 10, padding: 12, marginTop: 8 }]}>
                        <Text style={{ fontWeight: '700', fontSize: 14, color: Colors.gray800 }}>Total Estimated Amount</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                            <IndianRupeeIcon width={18} height={18} color={Colors.primary} />
                            <Text style={[styles.summaryVal, { fontSize: 20, color: Colors.primary }]}>{fmt(finalTotal)}</Text>
                        </View>
                    </View>
                </View>

                {/* Info */}
                <View style={[styles.card, { backgroundColor: Colors.blue50, borderColor: Colors.blue200 }]}>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                        <AlertCircleIcon width={20} height={20} color={Colors.blue600} />
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: '700', color: Colors.blue700, marginBottom: 4 }}>Information</Text>
                            <Text style={{ fontSize: 12, color: Colors.blue700, lineHeight: 18 }}>
                                This BOQ data is directly from the ERP Tender Module. All rates and quantities are fixed as per tender specifications. Use the "Our Bid" tab to prepare your competitive bid.
                            </Text>
                        </View>
                    </View>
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
    statsRow: { flexDirection: 'row', gap: 10 },
    statCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
    statLabel: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
    statValue: { fontSize: 18, fontWeight: '700', color: Colors.white },
    container: { flex: 1, backgroundColor: Colors.gray50 },
    content: { padding: 16, paddingBottom: 40, gap: 14 },
    card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.gray200, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
    cardTitle: { fontSize: 15, fontWeight: '700', color: Colors.gray800, marginBottom: 10 },
    dbIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center' },
    readOnlyBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: Colors.success, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    readOnlyText: { fontSize: 10, fontWeight: '700', color: Colors.white },
    catRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, backgroundColor: Colors.gray50, borderRadius: 8, marginBottom: 6 },
    catName: { fontSize: 13, color: Colors.gray700 },
    catVal: { fontSize: 13, fontWeight: '700', color: Colors.primary },
    itemCountBadge: { backgroundColor: Colors.green100, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    itemCountText: { fontSize: 12, fontWeight: '700', color: Colors.green700 },
    boqItem: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 2, borderColor: Colors.green100, padding: 14, shadowColor: Colors.black, shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
    itemBadge: { backgroundColor: Colors.blue100, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    itemBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.blue700 },
    catBadge: { backgroundColor: Colors.gray100, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
    catBadgeText: { fontSize: 11, color: Colors.gray700 },
    infoCell: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.green100, borderRadius: 8, padding: 8 },
    infoCellLabel: { fontSize: 10, color: Colors.gray500, marginBottom: 2 },
    infoCellValue: { fontSize: 13, fontWeight: '600', color: Colors.gray800 },
    amountCell: { backgroundColor: Colors.blue50, borderWidth: 2, borderColor: Colors.blue200, borderRadius: 8, padding: 8 },
    amountValue: { fontSize: 13, fontWeight: '700', color: Colors.primary },
    summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10 },
    summaryLabel: { fontSize: 13, color: Colors.gray600 },
    summaryVal: { fontSize: 14, fontWeight: '700', color: Colors.gray800 },
});
