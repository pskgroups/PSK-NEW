import  { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, BackHandler } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowDownCircleIcon, ChevronLeftIcon, ChevronRightIcon, MoveRightIcon, NoteBookPenIcon, WalletIcon } from '@/components/svg';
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

interface RecentFundTransfer {
    bcategory: string;
    transdate: string;
    status: string;
    dappamt: number;
    docid: string;
    transamt: number;

    BCATEGORY: string;
    BILLDESC: string;
    DOCDATE: string;
    DOCID: string;
    DPMASTID: string;
    MAMT: number;
    PAMT: number;
    PROJID: string;
    RUNNING_BALANCE: number;
    CREATED_ON: string;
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
    DPMASTID:string;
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
    const [selectedSite, setSelectedSite] = useState('');
    const [siteAutoScroll, setSiteAutoScroll] = useState(false);

    const [fileredfundTransferList, setFileredfundTransferList] = useState<RecentFundTransfer[]>([]);  
    const [fileredSpendingList, setFileredSpendingList] = useState<RecentSpending[]>([]);

    const sites: Sites[] = selectByKey('select_inventory_allsite', [user?.mailid]);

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

    const handleSiteChange = (item: any) => {
        setSelectedSite(item.PROJID);
        RecentFundTransferList(item.PROJID);
        RecentSpendingList(item.PROJID);
    }

    const RecentFundTransferList = (projvalue: string) => {
      const dataval = [
        user?.mailid,
        projvalue,
        user?.rolename,
        user?.rolename,
        user?.mailid,
      ]
      const resultCardCountval = selectSiteExpenseByKey("Select_Recent_Fund_Transfer", dataval);
      setFileredfundTransferList(resultCardCountval);
      console.log('Select_Recent_Fund_Transfer', resultCardCountval);
      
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
      setFileredSpendingList(resultCardCount);
      console.log('Select_Recent_Spending_List', resultCardCount);
      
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
                    <Text style={styles.headerTitle}>Transaction Overview</Text>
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
          data={fileredSpendingList.slice(0, 3)}
          keyExtractor={(txn, index) => index.toString()}
          ListHeaderComponent={
            <View>
              {fileredfundTransferList.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Recent Fund Transfers</Text>
                    {fileredfundTransferList.length > 0 && (
                      <TouchableOpacity
                        onPress={() => router.push({
                          pathname: '/(site-expense)/(wallet)/FundTransfer',
                          params: {
                            site: selectedSite,
                          },
                        })}
                        activeOpacity={0.7}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Text style={styles.linkText}>View All</Text>
                          <MoveRightIcon width={18} height={18} color="#0d9488" />
                        </View>
                      </TouchableOpacity>
                    )}
                  </View>
                  {fileredfundTransferList.slice(0, 3).map((t, index) => (
                    <View
                      key={
                        t.docid
                          ? `${t.DOCID}-${index}`
                          : `recent-transfer-${index}`
                      }
                      style={styles.transferCard}
                    >
                      <View style={styles.transferHeaderRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.transferTitle}>{t.BCATEGORY}</Text>
                          <Text style={styles.transferDate}>
                            {formatExpenseDate(t.CREATED_ON)}, {formatTime12h(t.CREATED_ON)}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={styles.transferAmount}>
                            +{formatFullAmount(t.PAMT)}
                          </Text>
                          {/* {t.status === 'Partial Payment' && t.dappamt != null && (
                            <Text style={styles.transferApprovedOf}>
                              of {formatFullAmount(t.dappamt)}
                            </Text>
                          )} */}
                        </View>
                      </View>
                      <View style={styles.transferMetaRow}>
                        {/* <View
                          style={[
                            styles.transferTag,
                            t.status === 'Partial Payment'
                              ? { backgroundColor: '#fef9c3' }
                              : { backgroundColor: '#dcfce7' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.transferTagText,
                              t.status === 'Partial Payment'
                                ? { color: '#92400e' }
                                : { color: '#166534' },
                            ]}
                          >
                            {t.status === 'Partial Payment'
                              ? 'Partial Payment'
                              : 'Full Payment'}
                          </Text>
                        </View>
                        <Text style={styles.transferMetaDot}>•</Text> */}
                        <Text style={styles.transferMetaText}>{t.DOCID}</Text>
                        <Text style={styles.transferMetaDot}>•</Text>
                        <Text style={styles.transferMetaText}>
                            Balance: {formatFullAmount(t.RUNNING_BALANCE)}
                        </Text>
                      </View>
                      {t.BILLDESC && (
                          <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4 }, styles.partialReasonText]}>
                          <View style={{ marginTop: 8 }}>
                              <NoteBookPenIcon width={15} height={15} color="#0f766e" />
                          </View>
                          <Text style={styles.partialReasonText}>{t.BILLDESC}</Text>
                          </View>
                      )}
                    </View>
                  ))}
                </View>
              )}

              {fileredSpendingList.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={styles.sectionTitle}>Recent Spending</Text>
                    <TouchableOpacity
                    onPress={() => router.push({
                      pathname: '/(site-expense)/(wallet)/SpendingHistory',
                      params: {
                        site: selectedSite,
                      },
                    })}
                      activeOpacity={0.7}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text style={styles.linkText}>View All</Text>
                        <MoveRightIcon width={18} height={18} color="#0d9488" />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              {(fileredSpendingList.length === 0 && fileredfundTransferList.length === 0) && (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyStateText}>No Data Found</Text>
                </View>
              )}
            </View>
          }
          renderItem={({ item: txn, index }) => (
            <TouchableOpacity
              key={index.toString()}
              onPress={() => router.push({
                pathname: '/(site-expense)/(wallet)/SpendingHistory',
                params: {
                  site: selectedSite,
                },
              })}
              style={styles.spendingCard}
              activeOpacity={0.8}
            >
              <View style={styles.spendingTopRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.spendingTitle}>{txn.BCATEGORY}</Text>
                  <Text style={styles.spendingDate}>{formatDate(txn.DOCDATE)}</Text>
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
                <ChevronRightIcon width={14} height={14} color="#9ca3af" />
              </View>
            </TouchableOpacity>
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