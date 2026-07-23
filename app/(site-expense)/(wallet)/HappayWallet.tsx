import {  useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, BackHandler } from 'react-native';
import {
  ChevronLeftIcon,
  WalletIcon,
  ChevronRightIcon,
  TrendingUpIcon,
  ClockIcon,
  CreditCardIcon,
  ArrowUpCircleIcon,
  ReceiptTextIcon,
} from '@/components/svg';
import { LinearGradient } from 'expo-linear-gradient';
const HappayLogoBG = require('../../../assets/images/HappayLogoBG.png');
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import { refundAmount } from '@/utils/currency';
import {  useRouter } from 'expo-router';

interface HappayCardBalanceList {
  ACCNAME: string;
  LASTUPDATE: string;
  PENDING: number;
  RECEIVED: number;
  SPENDING: number;
}

const formatFullAmount = (amount?: number | string | null) => {
  const n = typeof amount === 'string' ? Number(amount) : amount;
  const safe = typeof n === 'number' && Number.isFinite(n) ? n : 0;
  return `₹${safe.toLocaleString('en-IN')}`;
};

export default function HappayWalletScreen() {
  const router = useRouter();
  const { user } = useUserContext();

  const initialList = {
    ACCNAME: '',
    LASTUPDATE: '',
    PENDING: 0,
    RECEIVED: 0,
    SPENDING: 0,
  };
  const [happyCardList, setHappyCardList] = useState<HappayCardBalanceList>(initialList);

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
    getHappayCardBalance();
  }, []);

  const getHappayCardBalance = () => {
    const data = [
      user?.mailid,
      user?.mailid,
      user?.rolename,
      user?.rolename,
      user?.mailid,
    ]
    const resultCardCount: HappayCardBalanceList[] = selectSiteExpenseByKey("Select_HappayCardBalance", data) as HappayCardBalanceList[];
    const first = resultCardCount[0];
    setHappyCardList(first ?? initialList)
  }

  return (
    <View style={styles.screen}>
      {/* Header */}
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
              <Text style={styles.headerTitle}>Happay Wallet</Text>
              <Text style={styles.headerSubtitle}>Site Expense Card</Text>
            </View>
          </View>
        </View>
      </LinearGradient>
        <View style={styles.mainScroll}>
          <View style={styles.cardContainer}>
            <LinearGradient
              colors={['#0f766e', '#0d9488', '#0369a1']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.happayCard}
            >
              <View style={styles.cardPatternCircleLarge} />
              <View style={styles.cardPatternCircleSmall} />

              <View style={styles.happayCardContent}>
                <View style={styles.happayTopRow}>
                  <View style={styles.logoRow}>
                    <Image source={HappayLogoBG} style={styles.logoImage} resizeMode="contain" />
                    <Text style={styles.logoSub}>Corporate Card</Text>
                  </View>
                  <CreditCardIcon width={24} height={24} color="rgba(255,255,255,0.8)" />
                </View>

                <View style={styles.balanceSection}>
                  <Text style={styles.balanceLabel}>Available Balance</Text>
                  <Text style={styles.balanceValue}>
                    {formatFullAmount(happyCardList.PENDING)}
                  </Text>
                  <View style={styles.lastUpdatedRow}>
                    <ClockIcon width={10} height={10} color="rgba(255,255,255,0.8)" />
                    <Text style={styles.lastUpdatedText}>
                      Last updated: {happyCardList.LASTUPDATE}
                    </Text>
                  </View>
                </View>

                <Text style={styles.cardName}>{happyCardList.ACCNAME}</Text>
              </View>
            </LinearGradient>
            <View style={styles.quickStatsRow}>
              <TouchableOpacity
                style={styles.quickStatCard}
                onPress={() => router.push({
                  pathname: '/(site-expense)/(wallet)/FundTransfer',
                  params: {
                    site: '',
                  },
                })}
                activeOpacity={0.8}
              >
                <Text style={styles.quickStatLabel}>Received</Text>
                <Text style={[styles.quickStatValue, { color: '#0f766e' }]}>
                  {refundAmount(happyCardList.RECEIVED)}
                </Text>
                <ChevronRightIcon width={10} height={10} color="#0f766e" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickStatCard}
                onPress={() => router.push({
                  pathname: '/(site-expense)/(wallet)/SpendingHistory',
                  params: {
                    site: '',
                  },
                })}
                activeOpacity={0.8}
              >
                <Text style={styles.quickStatLabel}>Spent</Text>
                <Text style={[styles.quickStatValue, { color: '#b91c1c' }]}>
                  {refundAmount(happyCardList.SPENDING)}
                </Text>
                <ChevronRightIcon width={10} height={10} color="#b91c1c" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickStatCard}
                onPress={() => router.push('/(site-expense)/(wallet)/TransactionOverview')}
                activeOpacity={0.8}
              >
                <Text style={styles.quickStatLabel}>Pending</Text>
                <Text style={[styles.quickStatValue, { color: '#EA580C' }]}>
                  {refundAmount(happyCardList.PENDING)}
                </Text>
                <ChevronRightIcon width={10} height={10} color="#EA580C" />
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.actionsSection}>
            <Text style={styles.actionsTitle}>View Details</Text>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push('/(site-expense)/(wallet)/TransactionOverview')}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconBoxBlue}>
                <TrendingUpIcon width={24} height={24} color="#ffffff" />
              </View>
              <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>Transaction Overview</Text>
                <Text style={styles.actionSubtitle}>View recent activity summary</Text>
              </View>
              <ChevronRightIcon width={18} height={18} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push({
                pathname: '/(site-expense)/(wallet)/FundTransfer',
                params: {
                  site: '',
                },
              })}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconBoxGreen}>
                <ArrowUpCircleIcon width={24} height={24} color="#ffffff" />
              </View>
              <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>Fund Transfers</Text>
                <Text style={styles.actionSubtitle}>All credit transactions from H.O.</Text>
                <Text style={styles.actionHighlight}>
                  +{formatFullAmount(happyCardList.RECEIVED)} received
                </Text>
              </View>
              <ChevronRightIcon width={18} height={18} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => router.push({
                pathname: '/(site-expense)/(wallet)/SpendingHistory',
                params: {
                  site: '',
                },
              })}
              activeOpacity={0.85}
            >
              <View style={styles.actionIconBoxRed}>
                <ReceiptTextIcon width={24} height={24} color="#ffffff" />
              </View>
              <View style={styles.actionTextCol}>
                <Text style={styles.actionTitle}>Spending History</Text>
                <Text style={styles.actionSubtitle}>All debit transactions &amp; expenses</Text>
                <Text style={[styles.actionHighlight, { color: '#b91c1c' }]}>
                  -{formatFullAmount(happyCardList.SPENDING)} spent
                </Text>
              </View>
              <ChevronRightIcon width={18} height={18} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        </View>
    </View>
  );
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