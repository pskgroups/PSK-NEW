import React, { useEffect, useLayoutEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, BackHandler, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { BarChart3Icon, XIcon, TrendingUpIcon, PieChart2Icon, CalendarIcon, IndianRupeeIcon, FilterIcon, SurfaceIcon } from '@/components/svg';
import Dropdown from '@/components/ui/dropdown';
import { Card, CardContent } from '@/components/ui/card';
import { DonutChart, MultiLineChart, defaultColors, getColor } from '@/components/charts';
import { HorizontalBarChartSiteExpense } from '@/components/charts/HorizontalBarchart';
import { refundAmount } from '@/utils/currency';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';
import ArrowUpIcon from '@/components/svg/ArrowUpIcon';
import ArrowDownIcon from '@/components/svg/ArrowDownIcon';
import { formatExpenseDate } from '@/utils/date';

interface OverViewCardDataList {
  lastmonthper: number;
  thismonthspent: number;
  totalexpenses: number;
}

interface CategoryDataList {
  bcategory: string;
  subcategory: string;
  sub_amount: number;
  percent_in_category: number;
}

interface ProjectDataList {
  totexpense: number;
  PROJID: string;
  TOTALEXPENSE: number;
  LASTEXPENSE: string;
}

interface OverviewChartList {
  metric: string;
  value1: number;
}

interface OverviewChartListData {
  BCATEGORY: string;
  sub_amount: number;
  expdate: string;
}

interface TrendCardList {
  avg_monthly_expense: number;
  avg_monthly_budget: number;
}

interface TrendChartList {
  month: string;
  expenses: number;
  budget: number;
  month_num: string;
}

export default function AnalyticsModal() {
  const formatDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };
  const today = new Date();
  const initialfromdate = new Date(today.getFullYear(), today.getMonth(), 1);
  const initialtodate = today;

  const { user } = useUserContext();
  const router = useRouter();
  const [reportType, setReportType] = useState<'overview' | 'category' | 'project' | 'trend'>('overview');
  const [timePeriod, setTimePeriod] = useState('thisMonth');
  const [fromdate, setFromdate] = useState(formatDate(initialfromdate));
  const [todate, setTodate] = useState(formatDate(initialtodate));
  const [overViewCardData, setOverViewCardData] = useState<OverViewCardDataList>({
    lastmonthper: 0,
    thismonthspent: 0,
    totalexpenses: 0,
  });
  const [categoryDataList, setCategoryDataList] = useState<CategoryDataList[]>([]);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [projectDataList, setProjectDataList] = useState<ProjectDataList[]>([]);
  const [projectLoading, setProjectLoading] = useState(false);
  const [trendLoading, setTrendLoading] = useState(false);
  const [overviewChartList, setOverviewChartList] = useState<OverviewChartList[]>([]);
  // Default tab is overview — start true so chart + top list never flash empty before first load
  const [overviewChartLoading, setOverviewChartLoading] = useState(true);
  const [overviewListData, setOverviewListData] = useState<OverviewChartListData[]>([]);
  const [trendCardData, setTrendCardData] = useState<TrendCardList>({
    avg_monthly_expense: 0,
    avg_monthly_budget: 0,
  });
  const [trendChartList, setTrendChartList] = useState<TrendChartList[]>([]);
  const [timePeriodlabel, setTimePeriodlabel] = useState('This Month');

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

  const Categorydata = [
    user?.mailid,
    fromdate,
    todate,
    user?.rolename,
    user?.rolename,
    user?.mailid,
  ]

  const Projectdata = [
    user?.mailid,
    fromdate,
    todate,
    user?.rolename,
    user?.rolename,
    user?.mailid
  ]

  const Trenddata = [
    // Expense subquery bindings: pu.usercreid, role, role, pu.usercreid
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
    // Budget subquery bindings: pu.usercreid, role, role, pu.usercreid
    user?.mailid,
    user?.rolename,
    user?.rolename,
    user?.mailid,
  ]

  // Run before paint so overview / category / project / trend never flash "No data" while loading is still false
  // (useEffect runs too late for the first frame after switching tabs or changing filters).
  useLayoutEffect(() => {
    if (reportType === 'overview') {
      setOverviewChartLoading(true);
      setOverviewChartList([]);
      setOverviewListData([]);
    }
    if (reportType === 'category') {
      setCategoryLoading(true);
      setCategoryDataList([]);
    }
    if (reportType === 'project') {
      setProjectLoading(true);
      setProjectDataList([]);
    }
    if (reportType === 'trend') {
      setTrendLoading(true);
      setTrendChartList([]);
      setTrendCardData({ avg_monthly_expense: 0, avg_monthly_budget: 0 });
    }
  }, [reportType, timePeriod, fromdate, todate, user?.mailid, user?.rolename]);

  useEffect(() => {
    const loadTimers: ReturnType<typeof setTimeout>[] = [];
    if (reportType === 'overview') {
      loadTimers.push(
        setTimeout(() => {
          onOverviewChartList();
          setOverviewChartLoading(false);
        }, 0)
      );
    } else {
      setOverviewChartLoading(false);
    }
    if (reportType === 'category') {
      loadTimers.push(
        setTimeout(() => {
          onCategoryChartlist(Categorydata);
          setCategoryLoading(false);
        }, 0)
      );
    } else {
      setCategoryLoading(false);
    }
    if (reportType === 'project') {
      loadTimers.push(
        setTimeout(() => {
          onProjectChartlist(Projectdata);
          setProjectLoading(false);
        }, 0)
      );
    } else {
      setProjectLoading(false);
    }
    if (reportType === 'trend') {
      loadTimers.push(
        setTimeout(() => {
          onTrendChartCard(Trenddata);
          setTrendLoading(false);
        }, 0)
      );
    } else {
      setTrendLoading(false);
    }
    return () => {
      loadTimers.forEach(clearTimeout);
    };
  }, [reportType, timePeriod, fromdate, todate, user?.mailid, user?.rolename]);



  const onOverviewChartList = () => {

    const parameters = [user?.mailid, user?.rolename, user?.rolename, user?.mailid];
    console.log("parameters", parameters);
    const weeklyparameters = [user?.mailid];
    if (timePeriod === 'today') {
      const resultChartListToday: OverviewChartList[] = selectSiteExpenseByKey("Select_OverviewChart_Today", parameters) as OverviewChartList[];
      setOverviewChartList(resultChartListToday ?? []);
      const resultOverviewListToday: OverviewChartListData[] = selectSiteExpenseByKey("Select_OverviewList_Today", parameters) as OverviewChartListData[];
      setOverviewListData(resultOverviewListToday ?? []);

      const resultCardTodayCount: OverViewCardDataList[] = selectSiteExpenseByKey("Select_OverviewCardList_Today", parameters) as OverViewCardDataList[];
      setOverViewCardData(resultCardTodayCount[0] ?? { lastmonthper: 0, thismonthspent: 0, totalexpenses: 0 });

    } else if (timePeriod === 'thisWeek') {
      const resultChartListWeek: OverviewChartList[] = selectSiteExpenseByKey("Select_OverviewChart_Week", weeklyparameters) as OverviewChartList[];
      setOverviewChartList(resultChartListWeek ?? []);
      const resultOverviewListWeek: OverviewChartListData[] = selectSiteExpenseByKey("Select_OverviewList_Week", parameters) as OverviewChartListData[];
      setOverviewListData(resultOverviewListWeek ?? []);

      const resultCardthisWeekCount: OverViewCardDataList[] = selectSiteExpenseByKey("Select_OverviewCardList_ThisWeek", parameters) as OverViewCardDataList[];
      setOverViewCardData(resultCardthisWeekCount[0] ?? { lastmonthper: 0, thismonthspent: 0, totalexpenses: 0 });

    } else if (timePeriod === 'thisMonth') {
      const resultChartListMonth: OverviewChartList[] = selectSiteExpenseByKey("Select_OverviewChart_Month", parameters) as OverviewChartList[];
      setOverviewChartList(resultChartListMonth ?? []);
      const resultOverviewListMonth: OverviewChartListData[] = selectSiteExpenseByKey("Select_OverviewList_Month", parameters) as OverviewChartListData[];
      setOverviewListData(resultOverviewListMonth ?? []);

      const resultCardthisMonthCount: OverViewCardDataList[] = selectSiteExpenseByKey("Select_OverviewCardList_ThisMonth", parameters) as OverViewCardDataList[];
      setOverViewCardData(resultCardthisMonthCount[0] ?? { lastmonthper: 0, thismonthspent: 0, totalexpenses: 0 });

    } else if (timePeriod === 'lastMonth') {
      const resultChartListLastMonth: OverviewChartList[] = selectSiteExpenseByKey("Select_OverviewChart_LastMonth", parameters) as OverviewChartList[];
      setOverviewChartList(resultChartListLastMonth ?? []);
      const resultOverviewListLastMonth: OverviewChartListData[] = selectSiteExpenseByKey("Select_OverviewList_LastMonth", parameters) as OverviewChartListData[];
      setOverviewListData(resultOverviewListLastMonth ?? []);

      const resultCardLastMonthCount: OverViewCardDataList[] = selectSiteExpenseByKey("Select_OverviewCardList_LastMonth", parameters) as OverViewCardDataList[];
      setOverViewCardData(resultCardLastMonthCount[0] ?? { lastmonthper: 0, thismonthspent: 0, totalexpenses: 0 });

    } else if (timePeriod === 'thisQuarter') {
      const resultChartListQuarter: OverviewChartList[] = selectSiteExpenseByKey("Select_OverviewChart_Quarter", parameters) as OverviewChartList[];
      setOverviewChartList(resultChartListQuarter ?? []);
      const resultOverviewListQuarter: OverviewChartListData[] = selectSiteExpenseByKey("Select_OverviewList_Quarter", parameters) as OverviewChartListData[];
      setOverviewListData(resultOverviewListQuarter ?? []);

      const resultCardQuarterCount: OverViewCardDataList[] = selectSiteExpenseByKey("Select_OverviewCardList_Quarter", parameters) as OverViewCardDataList[];
      setOverViewCardData(resultCardQuarterCount[0] ?? { lastmonthper: 0, thismonthspent: 0, totalexpenses: 0 });

    } else if (timePeriod === 'thisYear') {
      const resultChartListYear: OverviewChartList[] = selectSiteExpenseByKey("Select_OverviewChart_Year", parameters) as OverviewChartList[];
      setOverviewChartList(resultChartListYear ?? []);
      const resultOverviewListYear: OverviewChartListData[] = selectSiteExpenseByKey("Select_OverviewList_Year", parameters) as OverviewChartListData[];
      setOverviewListData(resultOverviewListYear ?? []);

      const resultCardYearCount: OverViewCardDataList[] = selectSiteExpenseByKey("Select_OverviewCardList_Year", parameters) as OverViewCardDataList[];
      setOverViewCardData(resultCardYearCount[0] ?? { lastmonthper: 0, thismonthspent: 0, totalexpenses: 0 });

    }
  }

  const onCategoryChartlist = (data: any) => {
    const resultCardCount: CategoryDataList[] = selectSiteExpenseByKey("Select_CategoryChart_Data", data) as CategoryDataList[];
    setCategoryDataList(resultCardCount ?? []);
  }

  const onProjectChartlist = (data: any) => {
    const resultCardCount: ProjectDataList[] = selectSiteExpenseByKey("Select_ProjectChart_Data", data) as ProjectDataList[];
    setProjectDataList(resultCardCount ?? []);
  }

  const onTrendChartCard = (data: any) => {
    const resultCardCount: TrendCardList[] = selectSiteExpenseByKey("Select_TrendChart_Card", data) as TrendCardList[];
    setTrendCardData(resultCardCount[0] ?? { avg_monthly_expense: 0, avg_monthly_budget: 0 });

    const resultChartList: TrendChartList[] = selectSiteExpenseByKey("Select_TrendChart_Graph", data) as TrendChartList[];
    setTrendChartList(resultChartList ?? []);
  }



  const timePeriodOptions = [
    { label: 'Today', value: 'today' },
    { label: 'This Week', value: 'thisWeek' },
    { label: 'This Month', value: 'thisMonth' },
    { label: 'Last Month', value: 'lastMonth' },
    { label: 'This Quarter', value: 'thisQuarter' },
    { label: 'This Year', value: 'thisYear' },
  ];

  const reportTabs = [
    { key: 'overview' as const, label: 'Overview', icon: TrendingUpIcon },
    { key: 'category' as const, label: 'By Category', icon: PieChart2Icon },
    { key: 'project' as const, label: 'By Project', icon: BarChart3Icon },
    { key: 'trend' as const, label: 'Trends', icon: CalendarIcon },
  ];


  const handleTimePeriodSelect = (item: any) => {
    setTimePeriod(String(item.value));
    setTimePeriodlabel(item.label);
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = today.getMonth();
    const dd = today.getDate();
    let from: Date = new Date();
    let to: Date = new Date();
    if (item.value === 'thisMonth') {
      from = new Date(yyyy, mm, 1);
      to = today;
    } else if (item.value === 'lastMonth') {
      from = new Date(yyyy, mm - 1, 1);
      to = new Date(yyyy, mm, 0);
    } else if (item.value === 'thisYear') {
      from = new Date(yyyy, 0, 1);
      to = today;
    } else if (item.value === 'thisQuarter') {
      const quarterStartMonth = Math.floor(mm / 3) * 3;
      from = new Date(yyyy, quarterStartMonth, 1);
      to = today;
    } else if (item.value === 'thisWeek') {
      const dayOfWeek = today.getDay(); // 0=Sun
      from = new Date(yyyy, mm, dd - dayOfWeek); // week starts on Sunday
      to = today; // up to current day
    } else if (item.value === 'today') {
      from = today;
      to = today;
    }
    setFromdate(formatDate(from));
    setTodate(formatDate(to));
  };

  const formatCurrency = (value: number) => {
    if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
    if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
    return `₹${(value / 1000).toFixed(0)}K`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#2563eb', '#1d4ed8']} style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <BarChart3Icon color="#fff" width={20} height={20} />
            <Text style={styles.headerTitle}>Analytics & Reports</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => router.back()} style={styles.headerIconBtn} activeOpacity={0.8}>
              <XIcon color="rgba(255,255,255,0.8)" width={20} height={20} />
            </TouchableOpacity>
            {/* <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.8}>
              <DownloadIcon color="rgba(255,255,255,0.8)" width={20} height={20} />
            </TouchableOpacity> */}
          </View>
        </View>

        {/* Time Period Selector */}
        <View style={styles.timePeriodWrap}>
          <Dropdown
            data={timePeriodOptions.map((o) => ({ label: o.label, value: o.value }))}
            value={timePeriod}
            onSelect={(item) => handleTimePeriodSelect(item)}
            placeholder="Select period"
            headerStyle={styles.timePeriodDropdownHeader}
            headerTextStyle={styles.timePeriodDropdownText}
            useModal
            disabled={reportType === 'trend'}
          />
        </View>
      </LinearGradient>

      {/* Report Type Tabs */}
      <View style={styles.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {reportTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = reportType === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setReportType(tab.key)}
                style={[styles.tab, isActive && styles.tabActive]}
                activeOpacity={0.8}
              >
                <Icon color={isActive ? '#fff' : '#4b5563'} width={16} height={16} />
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Content Area */}
      <ScrollView style={styles.contentScroll} contentContainerStyle={styles.contentScrollContent} showsVerticalScrollIndicator={false}>
        {reportType === 'overview' && (
          <>
            <View style={styles.summaryCardsRow}>
              <View style={[styles.summaryCard, styles.summaryCardBlue]}>
                <View style={styles.summaryCardIconWrap}><IndianRupeeIcon color="#2563eb" width={32} height={32} /></View>
                <Text style={styles.summaryCardLabel}>Total Spent</Text>
                <Text style={[styles.summaryCardValue, { color: '#2563eb' }]}>₹{refundAmount(overViewCardData.thismonthspent)}</Text>
                <Text style={styles.summaryCardSub}>{overViewCardData.lastmonthper > 0 ? <ArrowUpIcon color="#2563eb" width={10} height={10} /> : <ArrowDownIcon color="#2563eb" width={10} height={10} />} {Math.abs(overViewCardData.lastmonthper)}% from last {timePeriodlabel === 'This Month' ? 'month' : timePeriodlabel === 'Last Month' ? 'month' : timePeriodlabel === 'This Week' ? 'week' : timePeriodlabel === 'This Quarter' ? 'quarter' : timePeriodlabel === 'This Year' ? 'year' : 'day'}</Text>
              </View>
              <View style={[styles.summaryCard, styles.summaryCardPurple]}>
                <View style={styles.summaryCardIconWrap}><BarChart3Icon color="#7c3aed" width={32} height={32} /></View>
                <Text style={styles.summaryCardLabel}>Total Expenses</Text>
                <Text style={[styles.summaryCardValue, { color: '#7c3aed' }]}>{overViewCardData.totalexpenses}</Text>
                <Text style={styles.summaryCardSubMuted}>{timePeriodlabel}</Text>
              </View>
            </View>

            {/* <Card style={styles.contentCard}>
              <CardContent style={styles.contentCardContent}>
                <Text style={styles.contentCardTitle}>This Week&apos;s Expenses</Text>
                <View style={styles.barChartWrap}>
                  <VerticalBarChart
                    data={overviewChartList.map((d) => ({ label: d.metric, value: d.value1, color: '#3B82F6' }))}
                    width={320}
                    height={300}
                    padding={0}
                    showLabels
                    showGrid
                    borderRadius={8}
                    barSpacing={8}
                    barWidth={35}
                    colors={['#3B82F6']}
                  />                  
                </View>
              </CardContent>
            </Card> */}

            <Card style={styles.contentCard}>
              <CardContent style={styles.contentCardContent}>
                <Text style={styles.contentCardTitle}>{timePeriodlabel} Expenses</Text>
                {overviewChartLoading ? (
                  <View style={styles.categoryLoadingWrap}>
                    <ActivityIndicator size="large" color="#2563eb" />
                    <Text style={styles.categoryLoadingText}>Loading chart...</Text>
                  </View>
                ) : overviewChartList.length === 0 ? (
                  <View style={styles.emptyStateWrap}>
                    <BarChart3Icon color="#2563eb" width={22} height={22} />
                    <Text style={styles.emptyStateText}>No data found</Text>
                  </View>
                ) : (
                  <View style={styles.barChartWrap}>
                    <HorizontalBarChartSiteExpense
                      data={overviewChartList.map((d) => ({
                        label: d.metric,   // Mon, Tue, Wed
                        value: d.value1,
                        color: '#3B82F6',
                      }))}
                      showLabels
                      showGrid
                    />
                  </View>
                )}
              </CardContent>
            </Card>

            <Card style={styles.contentCard}>
              <CardContent style={styles.contentCardContent}>
                <Text style={styles.contentCardTitle}>Top Expenses {timePeriodlabel}</Text>
                {overviewChartLoading ? (
                  <View style={styles.categoryLoadingWrap}>
                    <ActivityIndicator size="large" color="#2563eb" />
                    <Text style={styles.categoryLoadingText}>Loading top expenses...</Text>
                  </View>
                ) : overviewListData.length === 0 ? (
                  <View style={styles.emptyStateWrap}>
                    <FilterIcon color="#2563eb" width={22} height={22} />
                    <Text style={styles.emptyStateText}>No data found</Text>
                  </View>
                ) : (
                  overviewListData.map((item, idx) => (
                    <View key={idx} style={styles.topExpenseRow}>
                      <View style={[styles.topExpenseBar, { backgroundColor: getColor(idx, defaultColors) }]} />
                      <View style={styles.topExpenseMain}>
                        <Text style={styles.topExpenseDesc}>{item.BCATEGORY}</Text>
                        <Text style={styles.topExpenseDate}>Last Updated : {formatExpenseDate(item.expdate)}</Text>
                      </View>
                      <Text style={styles.topExpenseAmount}>{refundAmount(item.sub_amount)}</Text>
                    </View>
                  ))
                )}
              </CardContent>
            </Card>
          </>
        )}

        {reportType === 'category' && (
          <Card style={styles.contentCard}>
            <CardContent style={styles.contentCardContent}>
              <Text style={styles.contentCardTitle}>Expense by Category</Text>
              {categoryLoading ? (
                <View style={styles.categoryLoadingWrap}>
                  <ActivityIndicator size="large" color="#2563eb" />
                  <Text style={styles.categoryLoadingText}>Loading categories...</Text>
                </View>
              ) : categoryDataList.length === 0 ? (
                <View style={styles.emptyStateWrap}>
                  <PieChart2Icon color="#2563eb" width={22} height={22} />
                  <Text style={styles.emptyStateText}>No data found</Text>
                </View>
              ) : (
                <>
                  <View style={styles.donutChartWrap}>
                    <DonutChart
                      data={categoryDataList.map((cat) => ({ label: cat.bcategory, value: cat.sub_amount }))}
                      size={220}
                      innerRadius={50}
                      showLabels={true}
                      showLegend={false}
                      labelsOutside={true}
                    />
                    <View style={styles.donutChartCenter}>
                      <Text style={styles.donutChartCenterValue}>
                        {formatCurrency(categoryDataList.reduce((s, c) => s + c.sub_amount, 0))}
                      </Text>
                      <Text style={styles.donutChartCenterLabel}>Total</Text>
                    </View>
                  </View>
                  {/* <View style={styles.categoryLegend}>
                {categoryDataList.map((cat, idx) => {
                  const color = getColor(idx);
                  return (
                    <View key={idx} style={styles.categoryLegendItem}>
                      <View style={[styles.categoryDot, { backgroundColor: color }]} />
                      <Text style={styles.categoryLegendText}>{cat.bcategory}</Text>
                    </View>
                  );
                })}
              </View> */}
                  {categoryDataList.map((cat, idx) => {
                    const color = getColor(idx);
                    return (
                      <View key={idx} style={styles.categoryProgressRow}>
                        <View style={styles.categoryProgressHeader}>
                          <View style={styles.categoryProgressNameRow}>
                            <View style={[styles.categoryDot, { backgroundColor: color }]} />
                            <Text style={styles.categoryName}>{cat.bcategory}</Text>
                          </View>
                          <Text style={styles.categoryValue}>
                            {cat.sub_amount < 1000 ? `₹${cat.sub_amount.toLocaleString('en-IN')}` : formatCurrency(cat.sub_amount)}
                          </Text>
                        </View>
                        <View style={styles.categoryProgressBarRow}>
                          <View style={styles.categoryProgressTrack}>
                            <View
                              style={[
                                styles.categoryProgressFill,
                                { width: `${cat.percent_in_category}%`, backgroundColor: color },
                              ]}
                            />
                          </View>
                          <Text style={styles.categoryPercent}>{cat.percent_in_category}%</Text>
                        </View>
                      </View>
                    );
                  })}
                </>
              )}
            </CardContent>
          </Card>
        )}

        {reportType === 'project' && (
          <Card style={styles.contentCard}>
            <CardContent style={styles.contentCardContent}>
              <Text style={styles.contentCardTitle}>Project Expense Breakdown</Text>
              {projectLoading ? (
                <View style={styles.categoryLoadingWrap}>
                  <ActivityIndicator size="large" color="#2563eb" />
                  <Text style={styles.categoryLoadingText}>Loading projects...</Text>
                </View>
              ) : projectDataList.length === 0 ? (
                <View style={styles.emptyStateWrap}>
                  <BarChart3Icon color="#2563eb" width={22} height={22} />
                  <Text style={styles.emptyStateText}>No data found</Text>
                </View>
              ) : (
                projectDataList.map((proj, idx) => (
                  <View key={idx} style={styles.projectCard}>
                    <View style={styles.projectCardRow}>
                      <View style={styles.projectNameCol}>
                        <Text style={styles.projectName}>{proj.PROJID}</Text>
                      </View>
                      <View style={styles.projectSpentCol}>
                        <Text style={styles.projectSpent}>{refundAmount(proj.totexpense)}</Text>
                      </View>
                    </View>
                    <View style={styles.projectMetaRow}>
                      <Text style={styles.projectMeta}>{proj.TOTALEXPENSE} expenses</Text>
                      <Text style={styles.projectMeta}>Last: {formatExpenseDate(proj.LASTEXPENSE)}</Text>
                    </View>
                    {/* <View style={styles.projectCategoriesWrap}>
                    <Text style={styles.projectCategoriesLabel}>Top Categories</Text>
                    <View style={styles.projectTags}>
                      {proj.topCategories.map((c, i) => (
                        <View key={i} style={styles.projectTag}>
                          <Text style={styles.projectTagText}>{c}</Text>
                        </View>
                      ))}
                    </View>
                  </View> */}
                  </View>
                ))
              )}
            </CardContent>
          </Card>
        )}

        {reportType === 'trend' && (
          <Card style={styles.contentCard}>
            <CardContent style={styles.contentCardContent}>
              <Text style={styles.contentCardTitle}>6-Month Expense Trend</Text>
              {trendLoading ? (
                <View style={styles.categoryLoadingWrap}>
                  <ActivityIndicator size="large" color="#2563eb" />
                  <Text style={styles.categoryLoadingText}>Loading trends...</Text>
                </View>
              ) : trendChartList.length === 0 ? (
                <View style={styles.emptyStateWrap}>
                  <TrendingUpIcon color="#2563eb" width={22} height={22} />
                  <Text style={styles.emptyStateText}>No data found</Text>
                </View>
              ) : (
                <>
                  <View style={styles.trendChartWrap}>
                    <MultiLineChart
                      data={trendChartList.map((row) => ({ label: row.month, values: [row.expenses, row.budget] }))}
                      width={320}
                      height={220}
                      padding={24}
                      showLabels={true}
                      showGrid={true}
                      colors={['#2563eb', '#16a34a']}
                      smooth={true}
                      showPoints={true}
                      lineDashArrays={['0', '6,4']}
                      yAxisFormatter={(v) => formatCurrency(v)}
                    />
                  </View>
                  <View style={styles.trendLegend}>
                    <View style={styles.trendLegendItem}>
                      {/* <View style={[styles.trendLegendDot, { backgroundColor: '#2563eb' }]} /> */}
                      <SurfaceIcon color="#2563eb" width={16} height={16} />
                      <Text style={styles.trendLegendText}>Expenses</Text>
                    </View>
                    <View style={styles.trendLegendItem}>
                      {/* <View style={[styles.trendLegendDot, { backgroundColor: '#16a34a' }]} /> */}
                      <SurfaceIcon color="#16a34a" width={16} height={16} />
                      <Text style={styles.trendLegendText}>Budget</Text>
                    </View>
                  </View>
                  <View style={styles.trendSummaryRow}>
                    <View style={styles.trendSummaryCard}>
                      <Text style={styles.trendSummaryLabel}>Avg. Monthly Spend</Text>
                      <Text style={[styles.trendSummaryValue, { color: '#2563eb' }]}>{refundAmount(trendCardData.avg_monthly_expense)}</Text>
                    </View>
                    <View style={styles.trendSummaryCard}>
                      <Text style={styles.trendSummaryLabel}>Avg. Budget</Text>
                      <Text style={[styles.trendSummaryValue, { color: '#16a34a' }]}>{refundAmount(trendCardData.avg_monthly_budget)}</Text>
                    </View>
                  </View>
                </>
              )}
            </CardContent>
          </Card>
        )}
      </ScrollView>

      {/* Bottom Actions */}
      {/* <View style={styles.bottomActions}>
        <TouchableOpacity style={styles.bottomBtnSecondary} activeOpacity={0.8}>
          <FilterIcon color="#374151" width={16} height={16} />
          <Text style={styles.bottomBtnSecondaryText}>Filters</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.bottomBtnPrimary} activeOpacity={0.8}>
          <DownloadIcon color="#fff" width={16} height={16} />
          <Text style={styles.bottomBtnPrimaryText}>Export</Text>
        </TouchableOpacity>
      </View> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    padding: 12,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerIconBtn: { padding: 6 },
  timePeriodWrap: { marginTop: 8 },
  timePeriodDropdownHeader: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  timePeriodDropdownText: { color: '#fff', fontSize: 14 },
  tabsWrap: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb', paddingHorizontal: 12, paddingVertical: 8 },
  tabsScroll: { flexDirection: 'row', gap: 8, paddingBottom: 4 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#f3f4f6',
  },
  tabActive: { backgroundColor: '#2563eb' },
  tabText: { fontSize: 14, color: '#4b5563', fontWeight: '500' },
  tabTextActive: { color: '#fff', fontWeight: '600' },
  contentScroll: { flex: 1 },
  contentScrollContent: { padding: 8 },
  summaryCardsRow: { flexDirection: 'row', gap: 12, marginBottom: 16 },
  summaryCard: { flex: 1, borderRadius: 12, padding: 16, alignItems: 'center', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 2 },
  summaryCardBlue: { backgroundColor: '#eff6ff' },
  summaryCardPurple: { backgroundColor: '#f5f3ff' },
  summaryCardIconWrap: { marginBottom: 8 },
  summaryCardLabel: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  summaryCardValue: { fontSize: 18, fontWeight: '700' },
  summaryCardSub: { fontSize: 12, color: '#16a34a', marginTop: 4 },
  summaryCardSubMuted: { fontSize: 12, color: '#6b7280', marginTop: 4 },
  contentCard: { marginBottom: 8, borderRadius: 12, overflow: 'hidden', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 2 },
  contentCardContent: { padding: 8 },
  contentCardTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12 },
  categoryLoadingWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    minHeight: 268,
    width: '100%',
    gap: 12,
  },
  categoryLoadingText: { fontSize: 13, color: '#6b7280', fontWeight: '500' },
  donutChartWrap: { position: 'relative', alignSelf: 'center', alignItems: 'center', justifyContent: 'center', marginBottom: 16, width: 268, height: 268 },
  donutChartCenter: { position: 'absolute', width: 268, height: 268, alignItems: 'center', justifyContent: 'center' },
  donutChartCenterValue: { fontSize: 18, fontWeight: '700', color: '#111827' },
  donutChartCenterLabel: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  barChartWrap: { alignItems: 'center' },
  emptyStateWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16, minHeight: 140, width: '100%', gap: 8 },
  emptyStateText: { color: '#2563eb', fontSize: 13, fontWeight: '600' },
  topExpenseRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  topExpenseBar: { width: 4, height: 40, borderRadius: 2 },
  topExpenseMain: { flex: 1 },
  topExpenseDesc: { fontSize: 14, color: '#111827', fontWeight: '500' },
  topExpenseDate: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  topExpenseAmount: { fontSize: 14, color: 'black' },
  categoryLegend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  categoryLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  categoryDot: { width: 10, height: 10, borderRadius: 5 },
  categoryLegendText: { fontSize: 12, color: '#374151' },
  categoryProgressRow: { marginBottom: 14 },
  categoryProgressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  categoryProgressNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryName: { fontSize: 14, color: '#374151' },
  categoryValue: { fontSize: 14, color: '#111827', fontWeight: '600' },
  categoryProgressBarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  categoryProgressTrack: { flex: 1, height: 8, backgroundColor: '#e5e7eb', borderRadius: 4, overflow: 'hidden' },
  categoryProgressFill: { height: '100%', borderRadius: 4 },
  categoryPercent: { fontSize: 12, color: '#6b7280', minWidth: 36, textAlign: 'right' },
  projectCard: { backgroundColor: '#f9fafb', borderRadius: 10, padding: 10, marginBottom: 8 },
  projectCardRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  projectNameCol: { flex: 3 },
  projectSpentCol: { flex: 1, alignItems: 'flex-end' },
  projectName: { fontSize: 14, color: '#111827', fontWeight: '600' },
  projectSpent: { fontSize: 14, color: '#111827', fontWeight: '600' },
  projectMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  projectMeta: { fontSize: 12, color: '#6b7280' },
  projectCategoriesWrap: { borderTopWidth: 1, borderTopColor: '#e5e7eb', paddingTop: 10 },
  projectCategoriesLabel: { fontSize: 12, color: '#6b7280', marginBottom: 6 },
  projectTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  projectTag: { backgroundColor: '#dbeafe', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  projectTagText: { fontSize: 12, color: '#1d4ed8', fontWeight: '500' },
  trendChartWrap: { alignItems: 'center', marginBottom: 12 },
  trendLegend: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginBottom: 16 },
  trendLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trendLegendDot: { width: 10, height: 10, borderRadius: 5 },
  trendLegendText: { fontSize: 12, color: '#374151' },
  trendTable: { marginBottom: 16 },
  trendRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  trendMonth: { fontSize: 14, color: '#374151' },
  trendAmount: { fontSize: 14, color: '#2563eb', fontWeight: '500' },
  trendBudget: { fontSize: 14, color: '#16a34a', fontWeight: '500' },
  trendSummaryRow: { flexDirection: 'row', gap: 12 },
  trendSummaryCard: { flex: 1, backgroundColor: '#f0f9ff', padding: 12, borderRadius: 10 },
  trendSummaryLabel: { fontSize: 12, color: '#6b7280', marginBottom: 4 },
  trendSummaryValue: { fontSize: 16, fontWeight: '700' },
  bottomActions: { flexDirection: 'row', gap: 8, padding: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  bottomBtnSecondary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, backgroundColor: '#f3f4f6', borderRadius: 10 },
  bottomBtnSecondaryText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  bottomBtnPrimary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, backgroundColor: '#2563eb', borderRadius: 10 },
  bottomBtnPrimaryText: { fontSize: 14, fontWeight: '600', color: '#fff' },
});
