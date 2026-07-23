import  { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, BackHandler } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowDownCircleIcon, ChevronLeftIcon, WalletIcon } from '@/components/svg';
import { Dropdown } from "react-native-element-dropdown";
import { selectByKey, selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { Ionicons } from '@expo/vector-icons';
import { formatDate, formatExpenseDate, formatTime12h } from '@/utils/date';


interface Sites {
    projectmastid: string;
    PROJID: string;
    projectdesc: string;
}

interface RecentSpending {
    // BCATEGORY: string;
    // DOCDATE: string;
    expense: number;
    // DOCID: string;
    running_balance: number;
    partialReason: string;
    BCATEGORY:string;
    BILLDESC:string;
    DOCDATE:string;
    DOCID:string;
    PETTYBILLCOREID:string;
    MAMT:number;
    PAMT:number;
    PROJID:string;
    RUNNING_BALANCE:number;
    CREATED_ON:string;
    SUBCATEGORY: string;
    TYPEOFPAY: string;
}
export default function FundTransferScreen() {
    const router = useRouter();
    const { user } = useUserContext();


    const { site } = useLocalSearchParams();
    const [selectedSite, setSelectedSite] = useState(site);
    const [siteAutoScroll, setSiteAutoScroll] = useState(false);
    const [recentSpendingList, setRecentSpendingList] = useState<RecentSpending[]>([]);
    const [totalSpendingAmount, setTotalSpendingAmount] = useState(0);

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

    useEffect(() => {
        if (selectedSite) {
            RecentSpendingList(selectedSite as string);
        }
    }, []);

    const sites: Sites[] = selectByKey('select_inventory_allsite', [user?.mailid]);

    const handleSiteChange = (item: any) => {
        setSelectedSite(item.PROJID);
        RecentSpendingList(item.PROJID);
    }

    const RecentSpendingList = (projvalue: string) => {
        const data = [
          user?.mailid,
          projvalue,
          user?.rolename,
          user?.rolename,
          user?.mailid,
        ]
        const resultCardCount: RecentSpending[] = selectSiteExpenseByKey("Select_Recent_Spending_List", data) as RecentSpending[];
        setRecentSpendingList(resultCardCount);

        console.log("RecentSpending", resultCardCount);
        
    
        const totalSpendingAmount = resultCardCount.reduce(
          (acc, cat) => acc + parseFloat(cat.MAMT.toString()),
          0,
        );
        setTotalSpendingAmount(totalSpendingAmount);
      }

      const formatFullAmount = (amount?: number | string | null) => {
        const n = typeof amount === 'string' ? Number(amount) : amount;
        const safe = typeof n === 'number' && Number.isFinite(n) ? n : 0;
        return `₹${safe.toLocaleString('en-IN')}`;
      };


    return (
        <View style={styles.screen}>
            <LinearGradient
            colors={['#14b8a6', '#06b6d4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.header}
            >
            <View style={styles.headerRow}>
                <TouchableOpacity
                onPress={() => router.back()}
                style={styles.backBtn}
                activeOpacity={0.8}
                >
                <ChevronLeftIcon width={20} height={20} color="#ffffff" />
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                <View style={styles.headerIconBox}>
                    <WalletIcon width={24} height={24} color="#ffffff" />
                </View>
                <View>
                    <Text style={styles.headerTitle}>Spending History</Text>
                    <Text style={styles.headerSubtitle}>Site Expense Card</Text>
                </View>
                </View>
            </View>
                <View style={styles.headerfilterRow}>
                <View style={styles.dateRow}>
                    <View style={styles.dateInput}>
                    <Dropdown
                        style={styles.dropdown}
                        containerStyle={styles.dropdownContainer}
                        selectedTextStyle={styles.selectedText}
                        data={sites}
                        autoScroll={siteAutoScroll}
                        labelField="PROJID"
                        valueField="PROJID"
                        value={selectedSite}
                        placeholder="Select Sites"
                        searchField="PROJID"
                        search
                        searchPlaceholder="Search site..."
                        onChange={(item) => handleSiteChange(item)}
                        onFocus={() => {
                        setSiteAutoScroll(true);
                        setTimeout(() => {
                            setSiteAutoScroll(false);
                        }, 300);
                        }}
                        maxHeight={350}
                        dropdownPosition="bottom"
                        showsVerticalScrollIndicator={true}
                        flatListProps={{ showsVerticalScrollIndicator: true }}
                        renderRightIcon={() => (
                        <Ionicons name="chevron-down" size={18} color="#888" />
                        )}
                        renderItem={(item) => (
                        <View style={styles.item}>
                            <Text style={styles.itemLabel}>{item.PROJID}</Text>
                            {item.PROJID === selectedSite ? (
                            <Ionicons name="checkmark" size={18} color="#000" />
                            ) : null}
                        </View>
                        )} />
                    </View>
                </View>
                </View>
            </LinearGradient>
            <FlatList
            style={styles.detailScroll}
            showsVerticalScrollIndicator={false}
            data={recentSpendingList}
            keyExtractor={(txn, index) => index.toString()}
            ListHeaderComponent={
              recentSpendingList.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.infoBannerRed}>
                    <View style={styles.infoBannerRow}>
                    <ArrowDownCircleIcon width={18} height={18} color="#b91c1c" />
                    <Text style={styles.infoBannerTitle}>All Spending History</Text>
                    </View>
                    <Text style={styles.infoBannerText}>
                    Total spent: {formatFullAmount(totalSpendingAmount)}
                    </Text>
                </View>
              </View>
              ) : null
            }
            ListEmptyComponent={<View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No Data Found</Text>
            </View>}
            renderItem={({ item: txn }) => (
                <View style={styles.spendingDetailCard}>
                  <View style={styles.spendingTopRow}>
                      <View style={{ flex: 1 }}>
                      <Text style={styles.spendingTitle}>{txn.BCATEGORY}</Text>
                      <Text style={styles.spendingDate}>{formatExpenseDate(txn.CREATED_ON)}, {formatTime12h(txn.CREATED_ON)}</Text>
                      </View>
                      <Text style={styles.spendingAmount}>
                      -{formatFullAmount(txn.MAMT)}
                      </Text>
                  </View>
                  <View style={styles.spendingMetaRow}>
                      <View style={styles.spendingTagsRow}>
                      {txn.SUBCATEGORY ? (
                        <>
                          <View style={styles.spendingTag}>
                            <Text style={styles.spendingTagText}>{txn.SUBCATEGORY}</Text>
                          </View>
                          <Text style={styles.transferMetaDot}>•</Text>
                        </>
                      ) : null}
                      <Text style={styles.spendingMetaText}>{txn.TYPEOFPAY}</Text>
                      <Text style={styles.transferMetaDot}>•</Text>
                      <Text style={styles.spendingMetaText}>{txn.PROJID}</Text>
                      </View>
                  </View>
                  <Text style={styles.balanceAfterText}>
                      Balance after: {formatFullAmount(txn.RUNNING_BALANCE)}
                  </Text>
              </View>              
            )}
            />
        </View>
    )
}

const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: '#f9fafb',
    },
    header: {
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 4,
      elevation: 4,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    headerfilterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingTop: 12,
    },
    backBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerCenter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    headerIconBox: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.2)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: '#ffffff',
    },
    headerSubtitle: {
      // fontSize: 11,
      color: 'rgba(255,255,255,0.85)',
      fontSize: 12,
      opacity: 0.9,
    },
    mainScroll: {
      flex: 1,
    },
    cardContainer: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 4,
      backgroundColor: '#ecfeff',
    },
    happayCard: {
      borderRadius: 20,
      padding: 20,
      overflow: 'hidden',
    },
    cardPatternCircleLarge: {
      position: 'absolute',
      top: -60,
      right: -60,
      width: 130,
      height: 130,
      borderRadius: 65,
      backgroundColor: 'rgba(255,255,255,0.15)',
    },
    cardPatternCircleSmall: {
      position: 'absolute',
      bottom: -40,
      left: -40,
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: 'rgba(255,255,255,0.15)',
    },
    happayCardContent: {
      position: 'relative',
      zIndex: 1,
    },
    happayTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 16,
    },
    logoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    logoImage: {
      width: 70,
      height: 20,
    },
    logoSub: {
      fontSize: 10,
      color: 'rgba(255,255,255,0.85)',
    },
    balanceSection: {
      marginBottom: 12,
    },
    balanceLabel: {
      fontSize: 11,
      color: 'rgba(255,255,255,0.8)',
      marginBottom: 4,
    },
    balanceValue: {
      fontSize: 28,
      fontWeight: '700',
      color: '#ffffff',
    },
    lastUpdatedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: 6,
      backgroundColor: 'rgba(255,255,255,0.12)',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      alignSelf: 'flex-start',
    },
    lastUpdatedText: {
      fontSize: 10,
      color: 'rgba(255,255,255,0.85)',
    },
    cardName: {
      fontSize: 12,
      color: 'rgba(255,255,255,0.9)',
    },
    quickStatsRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 12,
    },
    quickStatCard: {
      flex: 1,
      borderRadius: 12,
      backgroundColor: '#ffffff',
      paddingVertical: 10,
      paddingHorizontal: 8,
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 3,
      elevation: 2,
    },
    quickStatLabel: {
      fontSize: 11,
      color: '#6b7280',
      marginBottom: 2,
    },
    quickStatValue: {
      fontSize: 14,
      fontWeight: '700',
    },
    actionsSection: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      paddingBottom: 24,
    },
    actionsTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#111827',
      marginBottom: 8,
    },
    actionCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#ffffff',
      borderRadius: 16,
      padding: 14,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: '#e5e7eb',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 3,
      elevation: 2,
    },
    actionIconBoxBlue: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#2563eb',
      marginRight: 12,
    },
    actionIconBoxGreen: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#059669',
      marginRight: 12,
    },
    actionIconBoxRed: {
      width: 48,
      height: 48,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#ef4444',
      marginRight: 12,
    },
    actionTextCol: {
      flex: 1,
    },
    actionTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#111827',
    },
    actionSubtitle: {
      fontSize: 11,
      color: '#6b7280',
      marginTop: 2,
    },
    actionHighlight: {
      fontSize: 11,
      color: '#059669',
      marginTop: 4,
      fontWeight: '600',
    },
    detailScroll: {
      flex: 1,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 24,
    },
    section: {
      marginBottom: 16,
    },
    sectionHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#111827',
    },
    linkText: {
      fontSize: 11,
      color: '#0d9488',
      fontWeight: '500',
    },
    transferCard: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#bbf7d0',
      backgroundColor: '#ecfdf5',
      padding: 10,
      marginBottom: 8,
    },
    transferHeaderRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    transferTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#111827',
    },
    transferDate: {
      fontSize: 11,
      color: '#6b7280',
      marginTop: 2,
    },
    transferAmount: {
      fontSize: 13,
      fontWeight: '700',
      color: '#047857',
    },
    transferApprovedOf: {
      fontSize: 11,
      color: '#92400e',
      marginTop: 2,
    },
    transferMetaRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 4,
      marginTop: 4,
    },
    transferTag: {
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    transferTagText: {
      fontSize: 11,
      fontWeight: '500',
    },
    transferMetaDot: {
      fontSize: 11,
      color: '#9ca3af',
    },
    transferMetaText: {
      fontSize: 11,
      color: '#4b5563',
    },
    partialReasonText: {
      fontSize: 11,
      color: '#92400e',
      borderTopWidth: 1,
      borderTopColor: '#bbf7d0',
      paddingTop: 4,
      marginTop: 4,
    },
    infoBannerGreen: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#a7f3d0',
      backgroundColor: '#ecfdf5',
      padding: 10,
      marginBottom: 8,
    },
    infoBannerRed: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#fecaca',
      backgroundColor: '#fef2f2',
      padding: 10,
      marginBottom: 8,
    },
    infoBannerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginBottom: 4,
    },
    infoBannerTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: "#7f1d1d",
    },
    infoBannerText: {
      fontSize: 11,
      color: '#b91c1c',
    },
    spendingCard: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e5e7eb',
      backgroundColor: '#f9fafb',
      padding: 10,
      marginBottom: 8,
    },
    spendingDetailCard: {
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#e5e7eb',
      backgroundColor: '#f9fafb',
      padding: 10,
      marginBottom: 8,
    },
    spendingTopRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    spendingTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#111827',
    },
    spendingDate: {
      fontSize: 11,
      color: '#6b7280',
      marginTop: 2,
    },
    spendingAmount: {
      fontSize: 13,
      fontWeight: '700',
      color: '#b91c1c',
    },
    spendingMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    spendingTagsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 4,
    },
    spendingTag: {
      backgroundColor: '#ffffff',
      borderRadius: 999,
      borderWidth: 1,
      borderColor: '#e5e7eb',
      paddingHorizontal: 8,
      paddingVertical: 3,
    },
    spendingTagText: {
      fontSize: 11,
      color: '#4b5563',
    },
    spendingMetaText: {
      fontSize: 11,
      color: '#6b7280',
    },
    balanceAfterText: {
      fontSize: 11,
      color: '#6b7280',
      borderTopWidth: 1,
      borderTopColor: '#e5e7eb',
      paddingTop: 4,
      marginTop: 4,
    },
    dateRow: { flexDirection: "row", gap: 8, position: "relative", zIndex: 1000 },
    dateInput: { flex: 1, position: 'relative', overflow: 'visible', zIndex: 1000 },
    dropdown: {
      borderWidth: 1,
      borderColor: "#d9d9d9",
      borderRadius: 8,
      minHeight: 44,        // not fixed height
      paddingVertical: 8,
      paddingHorizontal: 12,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: "#fff",
    },
    dropdownContainer: {
      width: "100%",        // ✅ IMPORTANT
      borderRadius: 10,
      marginTop: 6,
      paddingVertical: 6,
      maxHeight: 550,
      left: 0,
      right: 0,
      shadowColor: "#000",
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 6,
    },
    selectedText: {
      fontSize: 14,
      color: "#1F2937",
      flexWrap: "wrap",     // 👈 allow wrapping
      flexShrink: 1,
      lineHeight: 18,
    },
    item: {
      paddingVertical: 12,
      paddingHorizontal: 12,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    itemLabel: {
      fontSize: 14,
      color: "#1F2937",
    },
    emptyState: {
      padding: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyStateText: {
      fontSize: 14,
      color: "#6B7280",
    },
  });