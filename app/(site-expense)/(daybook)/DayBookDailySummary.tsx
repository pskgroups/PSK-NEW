import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Platform,
  Dimensions,
  SafeAreaView,
  BackHandler
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  XIcon,
  CalendarIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  UsersIcon,
  PackageIcon,
  IndianRupeeIcon,
  DownloadIcon,
  ChevronRightIcon,
  TruckIcon,
  FileTextIcon,
  FilterIcon,
  ChevronDownIcon,
  ClipboardListIcon
} from '@/components/svg';
import { router, useLocalSearchParams, useRouter } from 'expo-router';
import { Card, CardContent } from '@/components/ui/card';
import { Dropdown } from 'react-native-element-dropdown';
import { DatePickerModal } from '@/components/ui/date-picker-modal';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { useUserContext } from '@/context/UserContext';

interface ProjectOption {
  label: string;
  value: string;
}
// name: 'Labor',
  //     icon: UsersIcon,
  //     amount: 125000,
  //     entries: 3,
  //     color: '#3b82f6', // blue-500
  //     bgColor: '#eff6ff', // blue-50
  //     percentage: 51,
  //     trend: '+12%',
  //     details: [
  //       { type: 'Skilled Workers', count: 8, amount: 45000 },
  //       { type: 'Unskilled Labor', count: 12, amount: 60000 },
  //       { type: 'Site Manager', count: 2, amount: 20000 },
  //     ]
  //   },

export interface DailySummaryRow {
  name: string;
  entries: number;
  amount: number;
  trend: string;
  percentage: number;
}

export interface ProjectBreakdownRow {
  project: string;
  amount: number;
  percentage: number;
  entries: number;
}

export interface HourlyBreakdownRow {
  time: string;
  amount: number;
  entries: number;
}

export interface BreakdownRow {
  id: string | number;
  name: string;
  subcategory: string;
  amount: number;
}

interface DailySummaryProps {
  date: string;
  project?: string;
  totalExpenses?: number;
  entriesCount?: number;
  projectDropdownData?: ProjectOption[];
  onFilterChange?: (date: string, project: string) => void;
}

const formatDateDisplay = (isoDate: string) => {
  const parts = isoDate.split(/[-/]/);
  if (parts.length >= 3) {
    const isYearFirst = parts[0].length === 4;
    const day = (isYearFirst ? parts[2] : parts[0]).padStart(2, '0');
    const month = (isYearFirst ? parts[1] : parts[1]).padStart(2, '0');
    const year = isYearFirst ? parts[0] : parts[2];
    return `${day}/${month}/${year}`;
  }
  return isoDate;
};

export default function DayBookDailySummary({
  onFilterChange,
}: DailySummaryProps) {
  const params = useLocalSearchParams<{ date?: string; project?: string; totalExpenses?: string; entriesCount?: string }>();
  // const totalExpenses = Number(params.totalExpenses) || 0;
  const entriesCount = parseInt(String(params.entriesCount ?? ''), 10) || 0;
  const router = useRouter();
  const { user } = useUserContext();
  // Local date state so date picker selection updates the UI and data; sync from params when screen is opened/navigated
  const [date, setDate] = useState(() => params.date ?? '');
  // Local project state so dropdown selection updates the UI and data; sync from params when screen is opened/navigated
  const [project, setProject] = useState(() => params.project ?? 'All Projects');
  const [selectedView, setSelectedView] = useState<'overview' | 'breakdown'>('overview');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Keep date and project in sync with route params when navigating to this screen with new params
  useEffect(() => {
    const paramDate = params.date ?? '';
    if (paramDate) setDate(paramDate);
  }, [params.date]);
  useEffect(() => {
    const paramProject = params.project ?? 'All Projects';
    if (paramProject) setProject(paramProject);
  }, [params.project]);
  const [dailySummary, setDailySummary] = useState<DailySummaryRow[]>([]);
  const [projectBreakdown, setProjectBreakdown] = useState<ProjectBreakdownRow[]>([]);
  const [hourlyBreakdown, setHourlyBreakdown] = useState<HourlyBreakdownRow[]>([]);
  const [breakdown, setBreakdown] = useState<BreakdownRow[]>([]);
  

  const projectDropdownData = React.useMemo(() => {
    if (!user?.mailid || !user?.rolename) return [];
    const projectsData = [user.mailid, user.rolename, user.rolename, user.mailid];
    const projRows = selectSiteExpenseByKey('select_pm_role_daybook_projid_filter', projectsData) as { projectmastid: string; projid: string }[];
    const projects = Array.isArray(projRows) ? projRows : [];
    return [
      { label: 'All Projects', value: 'All Projects' },
      ...projects.map((r) => ({ label: r.projid, value: r.projid })),
    ];
  }, [user?.mailid, user?.rolename]);
  
  console.log('date', date);
  console.log('project', project);

  useEffect(() => {
    if (!user?.mailid || !user?.rolename) return;
    const dailySummaryData = [date, date, date, date, user.mailid,date, user.rolename, user.rolename, user.mailid, project, project];
    const dailyRows = selectSiteExpenseByKey('select_pm_role_daybook_daily_summary_by_category', dailySummaryData) as DailySummaryRow[];
    setDailySummary(Array.isArray(dailyRows) ? dailyRows : []);
    const projectBreakdownData = [user.mailid, user.rolename, user.rolename, user.mailid, date, project, project];
    const projectBreakdownRows = selectSiteExpenseByKey('select_pm_role_daybook_daily_summary_by_project', projectBreakdownData) as ProjectBreakdownRow[];
    setProjectBreakdown(Array.isArray(projectBreakdownRows) ? projectBreakdownRows : []);
    const hourlyBreakdownData = [user.mailid, user.rolename, user.rolename, user.mailid, date, project, project];
    const hourlyBreakdownRows = selectSiteExpenseByKey('select_pm_role_daybook_daily_summary_hourly', hourlyBreakdownData) as HourlyBreakdownRow[];
    setHourlyBreakdown(Array.isArray(hourlyBreakdownRows) ? hourlyBreakdownRows : []);
    const breakdownData = [user.mailid, user.rolename, user.rolename, user.mailid, date, project, project];
    const breakdownRows = selectSiteExpenseByKey('select_pm_role_daybook_daily_summary_breakdown', breakdownData) as BreakdownRow[];
    setBreakdown(Array.isArray(breakdownRows) ? breakdownRows : []);
  }, [date, project, user?.mailid, user?.rolename]);

  // console.log('projectBreakdown', projectBreakdown);
  // console.log('hourlyBreakdown', hourlyBreakdown);

  const breakdownByCategory = React.useMemo(() => {
    const map = new Map<string, BreakdownRow[]>();
    breakdown.forEach((row) => {
      const key = (row.name || '').trim() || 'Other';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(row);
    });
    return Array.from(map.entries()).map(([name, items]) => ({
      name,
      items,
      subtotal: items.reduce((sum, r) => sum + (r.amount ?? 0), 0),
    }));
  }, [breakdown]);

  const totalExpenses = React.useMemo(() => {
    return dailySummary.reduce((sum, r) => sum + (r.amount ?? 0), 0);
  }, [dailySummary]);

  const handleClearProject = useCallback((e: any) => {
    e?.stopPropagation?.();
    setProject('All Projects');
    onFilterChange?.(date, 'All Projects');
  }, [date, onFilterChange]);
  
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
    <View style={{ flex: 1, backgroundColor: '#f9fafb' }}>
      <View style={styles.container}>
        {/* Header */}
        <LinearGradient
          colors={['#2563eb', '#1d4ed8']}
          style={styles.header}
        >
            <View style={styles.headerContent}>
              <View style={styles.headerTopRow}>
                <View>
                  <Text style={styles.headerTitle}>Daily Summary</Text>
                </View>
                <TouchableOpacity onPress={router.back} style={styles.closeBtn}>
                  <XIcon color="#fff" width={20} height={20} />
                </TouchableOpacity>
              </View>

              {/* Project filter - first */}
              {projectDropdownData.length > 0 && (
                <View style={styles.headerFilterRow}>
                  <Dropdown
                    style={styles.dropdownFilterHeader}
                    placeholderStyle={styles.placeholderStyleHeader}
                    selectedTextStyle={styles.selectedTextStyleHeader}
                    inputSearchStyle={styles.inputSearchStyle}
                    data={projectDropdownData}
                    value={project}
                    labelField="label"
                    valueField="value"
                    placeholder="Select Project"
                    search
                    searchPlaceholder="Search..."
                    maxHeight={300}
                    onChange={(item) => {
                      setProject(item.value);
                      onFilterChange?.(date, item.value);
                    }}
                    renderLeftIcon={() => (
                      <View style={styles.filterIconWrap}>
                        <FilterIcon color="rgba(255,255,255,0.9)" width={16} height={16} />
                      </View>
                    )}
                    renderRightIcon={(visible) =>
                      project !== 'All Projects' ? (
                        <TouchableOpacity onPress={handleClearProject} style={styles.clearButton} activeOpacity={0.7}>
                          <XIcon width={16} height={16} color="rgba(255,255,255,0.9)" />
                        </TouchableOpacity>
                      ) : (
                        <View style={{ transform: [{ rotate: visible ? '180deg' : '0deg' }] }}>
                          <ChevronDownIcon width={16} height={16} color="rgba(255,255,255,0.9)" />
                        </View>
                      )
                    }
                  />
                </View>
              )}

              {/* Date selector - second */}
              <TouchableOpacity style={styles.dateSelector} onPress={() => setShowDatePicker(true)}>
                <Text style={styles.dateSelectorText}>{formatDateDisplay(date)}</Text>
                <CalendarIcon color="#fff" width={16} height={16} />
              </TouchableOpacity>

              {/* Total Summary Card */}
              <View style={styles.summaryCard}>
                <View style={styles.summaryCardHeader}>
                  <Text style={styles.summaryCardLabel}>Total Expenses</Text>
                  <Text style={styles.summaryCardSubtitle}>{entriesCount} Entries</Text>
                </View>
                <View style={styles.summaryCardValueRow}>
                  <IndianRupeeIcon color="#fff" width={24} height={24} />
                  <Text style={styles.totalAmountText}>{Number(totalExpenses ?? 0).toLocaleString()}</Text>
                </View>
              </View>
            </View>
        </LinearGradient>

        {/* View Tabs */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            onPress={() => setSelectedView('overview')}
            style={[styles.tab, selectedView === 'overview' && styles.tabActive]}
          >
            <Text style={[styles.tabText, selectedView === 'overview' && styles.tabTextActive]}>Overview</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setSelectedView('breakdown')}
            style={[styles.tab, selectedView === 'breakdown' && styles.tabActive]}
          >
            <Text style={[styles.tabText, selectedView === 'breakdown' && styles.tabTextActive]}>Breakdown</Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={true}>
          {selectedView === 'overview' ? (
            <View style={styles.mainContent}>
              {/* Category Summary Cards */}
              <Text style={styles.sectionLabel}>By Category</Text>
              <View style={styles.categoryList}>
                {dailySummary.length === 0 ? (
                  <Card style={styles.breakdownCard}>
                    <CardContent style={styles.breakdownCardContent}>
                      <View style={styles.emptySection}>
                        <View style={styles.emptySectionIconWrap}>
                          <ClipboardListIcon color="#3b82f6" width={40} height={40} />
                        </View>
                        <Text style={styles.emptySectionTitle}>No data found</Text>
                        <Text style={styles.emptySectionDesc}>No category summary for the selected date and project.</Text>
                      </View>
                    </CardContent>
                  </Card>
                ) : (
                  dailySummary.map((category) => {
                    const iconColor = '#3b82f6';
                    return (
                      <TouchableOpacity
                        key={category.name}
                        // onPress={() => onViewCategoryDetails(category.name as string)}
                        onPress={() => router.push({
                          pathname: '/(site-expense)/(daybook)/DayBookCategoryDetail',
                          params: { category: category.name, date: date, project: project },
                        })}
                        activeOpacity={1}
                      >
                        <Card style={styles.categoryCard}>
                          <CardContent style={styles.categoryCardContent}>
                            {/* Row 1: icon, name, badge, chevron - same row */}
                            <View style={styles.categoryHeader}>
                              <View style={styles.categoryIconCircle}>
                                <TrendingDownIcon color={iconColor} width={20} height={20} />
                              </View>
                              <Text style={styles.categoryName} numberOfLines={3} ellipsizeMode="tail">
                                {category.name}
                              </Text>
                              <View style={styles.entryBadge}>
                                <Text style={styles.entryBadgeText}>{category.entries} entries</Text>
                              </View>
                              <View style={styles.categoryChevronWrap}>
                                <ChevronRightIcon color="#9ca3af" width={20} height={20} />
                              </View>
                            </View>

                            {/* Row 2: amount & trend - left aligned */}
                            <View style={styles.categoryValueRow}>
                              <View style={styles.amountRow}>
                                <IndianRupeeIcon color="#4b5563" width={16} height={16} />
                                <Text style={styles.categoryAmount}>{Number(category.amount ?? 0).toLocaleString()}</Text>
                              </View>
                              <Text style={[styles.trendText, { color: (() => {
                                const t = category.trend;
                                if (typeof t !== 'number') return '#16a34a';
                                return t > 0 ? '#16a34a' : t < 0 ? '#dc2626' : '#16a34a';
                              })() }]}>
                                {(() => {
                                const t = category.trend;
                                if (typeof t !== 'number') return `${t ?? '-'}% vs yesterday`;
                                if (t > 0) return `+${t}% vs yesterday`;
                                if (t < 0) return `${t}% vs yesterday`;
                                return `${t}% vs yesterday`;
                              })()}
                              </Text>
                            </View>

                            {/* Row 3: progress bar - left aligned */}
                            <View style={styles.progressContainer}>
                              <View style={styles.progressBarBg}>
                                <View
                                  style={[styles.progressBarFill, { width: `${category.percentage}%`, backgroundColor: iconColor }]}
                                />
                              </View>
                              <View style={styles.percentageTextWrap}>
                                <Text style={styles.percentageText} numberOfLines={1}>
                                  {category.percentage}%
                                </Text>
                              </View>
                            </View>
                          </CardContent>
                        </Card>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>

              {/* Project Breakdown */}
              <Text style={styles.sectionLabel}>By Project</Text>
              <Card style={styles.breakdownCard}>
                <CardContent style={styles.breakdownCardContent}>
                  {projectBreakdown.length === 0 ? (
                    <View style={styles.emptySection}>
                      <View style={styles.emptySectionIconWrap}>
                        <ClipboardListIcon color="#3b82f6" width={40} height={40} />
                      </View>
                      <Text style={styles.emptySectionTitle}>No data found</Text>
                      <Text style={styles.emptySectionDesc}>No project breakdown for the selected date and project.</Text>
                    </View>
                  ) : (
                    projectBreakdown.map((project, idx) => (
                      <View key={idx} style={[styles.breakdownItem, idx < projectBreakdown.length - 1 && styles.borderBottom]}>
                        <View style={styles.breakdownHeader}>
                          <Text style={styles.projectName} numberOfLines={3} ellipsizeMode="tail">
                            {project.project}
                          </Text>
                          <View style={styles.simpleBadge}>
                            <Text style={styles.simpleBadgeText}>{project.entries} entries</Text>
                          </View>
                        </View>
                        <View style={styles.breakdownValueRow}>
                          <Text style={styles.projectAmount}>₹{Number(project.amount ?? 0).toLocaleString()}</Text>
                          <Text style={styles.percentageSmall}>{project.percentage}%</Text>
                        </View>
                        <View style={styles.fullProgressBarBg}>
                          <View
                            style={[styles.fullProgressBarFill, { width: `${project.percentage}%` }]}
                          />
                        </View>
                      </View>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Hourly Activity */}
              <Text style={styles.sectionLabel}>Hourly Activity</Text>
              <Card style={styles.breakdownCard}>
                <CardContent style={styles.breakdownCardContent}>
                  {hourlyBreakdown.length === 0 ? (
                    <View style={styles.emptySection}>
                      <View style={styles.emptySectionIconWrap}>
                        <ClipboardListIcon color="#3b82f6" width={40} height={40} />
                      </View>
                      <Text style={styles.emptySectionTitle}>No data found</Text>
                      <Text style={styles.emptySectionDesc}>No hourly activity for the selected date and project.</Text>
                    </View>
                  ) : (
                    hourlyBreakdown.map((hour, idx) => (
                      <View key={idx} style={styles.hourlyItem}>
                        <View style={styles.hourlyInfo}>
                          <Text style={styles.hourlyTime}>{hour.time}</Text>
                          <View style={styles.entrySmallBadge}>
                            <Text style={styles.entrySmallBadgeText}>{hour.entries} entries</Text>
                          </View>
                        </View>
                        <Text style={styles.hourlyAmount}>₹{Number(hour.amount ?? 0).toLocaleString()}</Text>
                      </View>
                    ))
                  )}
                </CardContent>
              </Card>
            </View>
          ) : (
            <View style={styles.mainContent}>
              {/* Detailed Breakdown View: title = category name, under it = subcategory list */}
              {breakdownByCategory.length === 0 ? (
                <View style={styles.emptySection}>
                  <View style={styles.emptySectionIconWrap}>
                    <ClipboardListIcon color="#3b82f6" width={48} height={48} />
                  </View>
                  <Text style={styles.emptySectionTitle}>No data found</Text>
                  <Text style={styles.emptySectionDesc}>No breakdown data for the selected date and project.</Text>
                </View>
              ) : (
              breakdownByCategory.map((section) => (
                <View key={section.name} style={styles.categoryDetailSection}>
                  <View style={styles.categoryDetailHeader}>
                    <View style={[styles.smallIconCircle, { backgroundColor: '#3b82f6' }]}>
                      <TrendingDownIcon color="#fff" width={16} height={16} />
                    </View>
                    <Text style={styles.categoryDetailName}>{section.name}</Text>
                  </View>

                  <Card style={styles.detailListCard}>
                    <CardContent style={styles.detailListContent}>
                      {section.items.map((row, idx) => (
                        <View
                          key={row.id ?? idx}
                          style={[styles.detailItem, idx < section.items.length - 1 && styles.borderBottom]}
                        >
                          <Text style={styles.detailType} numberOfLines={3}>
                            {row.subcategory || '—'}
                          </Text>
                          <Text style={styles.detailAmount}>₹{(row.amount ?? 0).toLocaleString()}</Text>
                        </View>
                      ))}
                      <View style={styles.subtotalRow}>
                        <Text style={styles.subtotalLabel}>Subtotal</Text>
                        <Text style={styles.subtotalValue}>₹{Number(section.subtotal ?? 0).toLocaleString()}</Text>
                      </View>
                    </CardContent>
                  </Card>
                </View>
              ))
              )}
            </View>
          )}
        </ScrollView>

        {/* Bottom Actions */}
        {/* <View style={styles.footer}>
          <View style={styles.footerButtons}>
            <TouchableOpacity
              onPress={router.back}
              style={styles.closeFooterBtn}
            >
              <XIcon color="#374151" width={16} height={16} />
              <Text style={styles.closeFooterText}>Close</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.exportBtn}>
              <DownloadIcon color="#fff" width={16} height={16} />
              <Text style={styles.exportText}>Export PDF</Text>
            </TouchableOpacity>
          </View>
        </View> */}
      </View>

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onSelect={(d) => {
          setDate(d);
          setShowDatePicker(false);
          onFilterChange?.(d, project);
        }}
        selectedDate={date}
        maximumDate={new Date()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    padding: 12,
  },
  headerContent: {
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dateText: {
    fontSize: 14,
    color: '#dbeafe',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerFilterRow: {
    marginTop: 0,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownFilterHeader: {
    flex: 1,
    minWidth: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    height: 44,
    margin: 0,
  },
  placeholderStyleHeader: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  selectedTextStyleHeader: { color: '#fff', fontSize: 14, fontWeight: '500' },
  inputSearchStyle: { color: '#111827' },
  filterIconWrap: { marginRight: 8, justifyContent: 'center', alignItems: 'center' },
  clearButton: { padding: 2, marginLeft: 8 },
  dateSelector: {
    marginBottom: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  dateSelectorText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  summaryCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  summaryCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryCardLabel: {
    fontSize: 12,
    color: '#dbeafe',
  },
  summaryCardSubtitle: {
    fontSize: 12,
    color: '#dbeafe',
  },
  summaryCardValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalAmountText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  tabContainer: {
    flexDirection: 'row',
    gap: 12,
    padding: 12,
    backgroundColor: '#f9fafb',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  tabActive: {
    backgroundColor: '#2563eb',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4b5563',
  },
  tabTextActive: {
    color: '#fff',
  },
  scrollContent: {
    flex: 1,
  },
  mainContent: {
    padding: 8,
  },
  sectionLabel: {
    fontSize: 13,
    // fontWeight: 'bold',
    color: '#111827',
    marginBottom: 12,
    marginTop: 8,
  },
  categoryList: {
    gap: 8,
  },
  categoryCard: {
    borderWidth: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  categoryCardContent: {
    padding: 12,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  categoryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    color: '#111827',
  },
  entryBadge: {
    flexShrink: 0,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  categoryChevronWrap: {
    flexShrink: 0,
  },
  entryBadgeText: {
    fontSize: 11,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  categoryValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    alignSelf: 'stretch',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  categoryAmount: {
    fontSize: 20,
    // fontWeight: 'bold',
    color: '#111827',
  },
  trendText: {
    fontSize: 11,
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 8,
  },
  progressBarBg: {
    flex: 1,
    height: 6,
    backgroundColor: '#e5e7eb',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  percentageTextWrap: {
    flexShrink: 0,
    minWidth: 40,
  },
  percentageText: {
    fontSize: 11,
    color: '#6b7280',
  },
  breakdownCard: {
    borderWidth: 0,
    elevation: 1,
  },
  breakdownCardContent: {
    paddingVertical: 8,
  },
  emptySection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptySectionIconWrap: {
    marginBottom: 12,
  },
  emptySectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySectionDesc: {
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
  },
  breakdownItem: {
    paddingVertical: 12,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 8,
  },
  projectName: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  simpleBadge: {
    flexShrink: 0,
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  simpleBadgeText: {
    fontSize: 11,
    color: '#4b5563',
  },
  breakdownValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  projectAmount: {
    fontSize: 16,
    // fontWeight: '600',
    color: '#111827',
  },
  percentageSmall: {
    fontSize: 12,
    color: '#6b7280',
  },
  fullProgressBarBg: {
    height: 6,
    backgroundColor: '#e5e7eb',
    borderRadius: 3,
    overflow: 'hidden',
  },
  fullProgressBarFill: {
    height: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 3,
  },
  hourlyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    marginBottom: 8,
  },
  hourlyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hourlyTime: {
    fontSize: 12,
    color: '#6b7280',
    width: 70,
  },
  entrySmallBadge: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  entrySmallBadgeText: {
    fontSize: 10,
    color: '#1d4ed8',
    fontWeight: '600',
  },
  hourlyAmount: {
    fontSize: 14,
    // fontWeight: '600',
    color: '#111827',
  },
  categoryDetailSection: {
    marginBottom: 16,
  },
  categoryDetailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  smallIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryDetailName: {
    fontSize: 15,
    // fontWeight: 'bold',
    color: 'black',
  },
  detailListCard: {
    borderWidth: 0,
    elevation: 1,
  },
  detailListContent: {
    paddingVertical: 8,
  },
  detailItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
  },
  detailMain: {
    flex: 1,
  },
  detailType: {
    flex: 1,
    minWidth: 0,
    fontSize: 14,
    color: '#111827',
    fontWeight: '500',
  },
  detailSub: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 2,
  },
  detailAmount: {
    flexShrink: 0,
    marginLeft: 12,
    fontSize: 14,
    color: 'black',
  },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  subtotalLabel: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '500',
  },
  subtotalValue: {
    fontSize: 18,
    // fontWeight: 'bold',
    color: '#111827',
  },
  footer: {
    padding: 12,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  footerButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  closeFooterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
  },
  closeFooterText: {
    fontSize: 15,
    // fontWeight: 'bold',
    color: '#374151',
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#2563eb',
    borderRadius: 12,
  },
  exportText: {
    fontSize: 15,
    // fontWeight: 'bold',
    color: '#fff',
  },
});
