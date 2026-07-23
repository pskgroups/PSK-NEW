import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Modal,
    BackHandler,
    FlatList,
    ActivityIndicator,
    Platform
} from 'react-native';
import { SafeTouchableOpacity } from '@/components/ui/safe-touchable-opacity';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';


import {
    XIcon,
    ChevronRightIcon,
    FileTextIcon,
    CalendarIcon,
    UserIcon,
    FilterIcon,
    ChevronDownIcon,
    RefreshCwIcon
} from '@/components/svg';
import { ApprovalRole } from '@/types/index';
import ExpenseApprovalDetail from './ExpenseApprovalDetail';
import { useUserContext } from '@/context/UserContext';
import { DropdownModal } from '@/components/ui/dropdown-modal';
import { selectSiteExpenseByKey } from '@/services/sqlitedb/db';
import { formatDate } from '@/utils/date';
export interface Expense {
    overallStatus: string;
    id: string;
    category: string;
    subCategory?: string;
    amount: number;
    project: string;
    purpose?: string;
    description?: string;
    date: string;
    submittedBy: string;
    submittedByRole?: string;
    submittedAt?: string;
    billPhoto?: string;
    sitePhoto?: string | null;
    approvalSteps: ApprovalStep[];

    docId?: string;     // ✅ FIX (camelCase)
    docid?: string;     // for backward compatibility
    billId?: string;   // ✅ ADD THIS
}
export type ApprovalStatus =
    | "pending"
    | "approved"
    | "rejected"
    | "not_reached";   // ✅ add this

export interface ApprovalStep {
    role: ApprovalRole;
    title: string;
    status: 'pending' | 'approved' | 'rejected' | 'not_reached'; // ✅ added
    approvedBy?: string;
    approvedAt?: string;
    remarks?: string;
    modifiedAmount?: number;
    selfieData?: string;
}

interface ExpensesList {
    APPROVEDBY: string;
    APPROVEDON: string;
    APPTYPE: string;
    AROLENAME: string;
    BCATEGORY: string;
    DOCDATE: string;
    DOCID: string;
    DPBASICID: string;
    PROJID: string;
    SUBCATEGORY: string;
    TYPESOFPAY: string;
    accountant: string;
    amount: number;
    eitemids: string;
    itemremarks: string;
    status: string;
    submittedon: string;
    approvalarr: any[];
    workflow_str?: string;
}


// --- Component ---
export default function ExpenseApproval() {
    const router = useRouter();
    const { user } = useUserContext();
    const { role: roleParam, name: nameParam, status, userrole } = useLocalSearchParams<{
        role?: string;
        name?: string;
        status?: 'all' | 'pending' | 'approved' | 'rejected';
        userrole?: string;
    }>();

    const [projects, setProjects] = useState<string[]>([]);
    const [categories, setCategories] = useState<string[]>([]);
    const [executives, setExecutives] = useState<any[]>([]);
    const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
    const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
    const [selectedStatus, setSelectedStatus] = useState("all");
    // const [selectedStatus, setSelectedStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>(status || "all");
    const [allExpensesList, setAllExpensesList] = useState<ExpensesList[]>([]);
    const [filterOpen, setFilterOpen] = useState<boolean>(true);
    const [filterState, setFilterState] = useState({
        project: "",
        category: "",
        executive: "",          // ✅ only value
        executiveLabel: "",     // ✅ only for UI
        dateFrom: "",
        dateTo: ""
    });

    const [showProjectDropdown, setShowProjectDropdown] = useState(false);
    const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
    const [showExecutiveDropdown, setShowExecutiveDropdown] = useState(false);
    const [loading, setLoading] = useState(false);
    const uniqueProjects = useMemo(
        () => ["ALL PROJECTS", ...Array.from(new Set(projects))],
        [projects]
    );

    const uniqueCategories = useMemo(
        () => ["ALL CATEGORY", ...Array.from(new Set(categories))],
        [categories]
    );

    // const uniqueExecutives = useMemo(
    //     () => ["ALL EXECUTIVES", ...Array.from(new Set(executives))],
    //     [executives]
    // );
    const [showFromPicker, setShowFromPicker] = useState(false);
    const [showToPicker, setShowToPicker] = useState(false);
    const [isFilterApplied, setIsFilterApplied] = useState(false);
    const [activeTab, setActiveTab] = useState("pending");
    const rawRole = roleParam || user?.rolename || "";

    const userRole = rawRole;
    const userName = nameParam || user?.firstname || 'User';

    // --- BackHandler ---
    useEffect(() => {
        const backAction = () => {
            if (router.canGoBack()) {
                router.back();
                return true;
            }
            return false;
        };
        const backHandler = BackHandler.addEventListener("hardwareBackPress", backAction);
        return () => backHandler.remove();
    }, []);

    // --- Load Dropdown Data ---
    const loadProjects = async () => {
        if (!user?.mailid) return;
        const backendRole = user?.rolename;
        const result = await selectSiteExpenseByKey("select_pm_role_daybook_projid_filter", [
            user.mailid,
            backendRole,
            backendRole,
            user.mailid
        ]);
        const projList = result.map((r: any) => r.projid || r.PROJID).filter(Boolean);
        setProjects(projList);
    };

    const loadCategories = async () => {
        const result = await selectSiteExpenseByKey("select_category_AGM_Filter", []);
        const catList = result.map((r: any) => r.BCATEGORY || r.bcategory).filter(Boolean);
        setCategories(catList);
    };

    const loadExecutives = async (project?: string) => {
        const proj = project || filterState.project || "ALL";

        const result = await selectSiteExpenseByKey(
            "select_executive_Filter",
            [proj, proj]
        );

        // console.log("..........", result)

        const execList = [
            {
                label: "ALL EXECUTIVES",
                value: "ALL EXECUTIVES"
            },
            ...result
                .filter((r: any) => r.uname)
                .map((r: any) => {
                    const [name, mobile] = r.uname.split(" - ");

                    return {
                        label: `${name} - ${mobile}`,
                        value: `${name} - ${mobile}`,
                        name,
                        mobile,
                        email: r.username
                    };
                })
        ];

        setExecutives(execList);
    };
    useEffect(() => {
        // Reload executives automatically whenever project changes
        loadExecutives(filterState.project);
    }, [filterState.project]);
    useEffect(() => {
        loadProjects();
        loadCategories();
        loadExecutives();
        // loadExpenses1();
    }, []);

    const loadExpenseslist = async () => {
        const data = [
            user?.rolename, user?.rolename, user?.rolename, user?.mailid,
            user?.rolename, user?.rolename,
            filterState.project || 'ALL PROJECTS', filterState.project || 'ALL PROJECTS',
            filterState.category || 'ALL CATEGORY', filterState.category || 'ALL CATEGORY',
            filterState.executive || 'ALL EXECUTIVES', filterState.executive || 'ALL EXECUTIVES',
            formatDateForAPI(filterState.dateFrom), formatDateForAPI(filterState.dateTo),
            user?.rolename, user?.rolename, user?.mailid,
            user?.rolename, user?.rolename, user?.rolename, user?.rolename,
        ];

        const resultExpensesList: ExpensesList[] = await selectSiteExpenseByKey("select_list_all_expenses_by_role", data) as ExpensesList[];

        console.log(resultExpensesList,"11111111111111111")

        let newarr = [];
        for (let i = 0; i < resultExpensesList.length; i++) {
            const approvalarr = await selectSiteExpenseByKey("select_workflow_indicator", [resultExpensesList[i].DPBASICID]);
            let approvalarrData = [];
            for (let j = 0; j < approvalarr.length; j++) {
                const approvalData = approvalarr[j].rolename;
                if (approvalData === "SITE ACCOUNTANT ROLE") continue;
                approvalarrData.push(approvalarr[j]);
            }
            newarr.push({
                ...resultExpensesList[i],
                approvalarr: approvalarrData
            });
        }

        // const optimizedList = resultExpensesList.map(item => {
        //     const workflow_str = item.workflow_str || "";
        //     const approvalarrData = workflow_str.split(';').filter(Boolean).map(segment => {
        //         const [rolename, status] = segment.split('|');
        //         return { rolename, status };
        //     });

        //     // Pre-calculate displayStep to avoid doing it during render
        //     const expectedLabels = (user?.rolename || "").toUpperCase();
        //     const mySteps = approvalarrData.filter(s => expectedLabels.includes(s.rolename.toUpperCase()));
        //     let displayStep = mySteps.length > 0 ? mySteps[0] : approvalarrData.find(s => s.status === "PENDING");

        //     if (!displayStep && approvalarrData.length > 0) {
        //         displayStep = approvalarrData[approvalarrData.length - 1];
        //     }

        //     return {
        //         ...item,
        //         approvalarr: approvalarrData,
        //         displayStep // Optimized for rendering
        //     };
        // });

        setAllExpensesList(newarr);
    }

    const tabExpenses = useMemo(() => {
        if (selectedStatus === "all") return allExpensesList;

        return allExpensesList.filter(exp =>
            exp.status === selectedStatus
        );
    }, [allExpensesList, selectedStatus]);

    const hasActiveFilters = Boolean(filterState.project || filterState.category || filterState.executive || filterState.dateFrom || filterState.dateTo);

    const counts = useMemo(() => {
        const c = { all: allExpensesList.length, PENDING: 0, APPROVED: 0, REJECTED: 0 };
        for (let i = 0; i < allExpensesList.length; i++) {
            const s = allExpensesList[i].status;
            if (s === 'PENDING') c.PENDING++;
            else if (s === 'APPROVED') c.APPROVED++;
            else if (s === 'REJECTED') c.REJECTED++;
        }
        return c;
    }, [allExpensesList]);


    // For filter inputs (dd-MM-yyyy)
    const formatDateForInput = (date: Date): string => {
        const dd = String(date.getDate()).padStart(2, "0");
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const yyyy = date.getFullYear();
        return `${dd}-${mm}-${yyyy}`;
    };

    const formatDateForAPI = (dateStr: string) => {
        if (!dateStr) return "";

        const [dd, mm, yyyy] = dateStr.split("-");
        return `${yyyy}-${mm}-${dd}`;
    };
    // Safe date for DatePicker
    const safeDate = (dateStr: string) => {
        if (!dateStr) return new Date();
        const parts = dateStr.split("-"); // dd-MM-yyyy
        if (parts.length === 3) {
            const [dd, mm, yyyy] = parts;
            return new Date(Number(yyyy), Number(mm) - 1, Number(dd));
        }
        const d = new Date(dateStr);
        return isNaN(d.getTime()) ? new Date() : d;
    };

    const onFromDateChange = (event: any, selectedDate?: Date) => {
        if (event.type === "dismissed") {
            setShowFromPicker(false);
            return;
        }

        // On Android, close picker immediately after tapping OK.
        if (Platform.OS === 'android') {
            setShowFromPicker(false);
        }

        if (selectedDate) {
            setFilterState(prev => ({
                ...prev,
                dateFrom: formatDateForInput(selectedDate)
            }));
        }

        if (Platform.OS !== 'android') {
            requestAnimationFrame(() => setShowFromPicker(false));
        }
    };

    const onToDateChange = (event: any, selectedDate?: Date) => {
        if (event.type === "dismissed") {
            setShowToPicker(false);
            return;
        }

        // On Android, close picker immediately after tapping OK.
        if (Platform.OS === 'android') {
            setShowToPicker(false);
        }

        if (selectedDate) {
            setFilterState(prev => ({
                ...prev,
                dateTo: formatDateForInput(selectedDate)
            }));
        }

        if (Platform.OS !== 'android') {
            requestAnimationFrame(() => setShowToPicker(false));
        }
    };

    const SkeletonCard = () => {
        return (
            <View style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                    <View style={{ width: '60%', height: 14, backgroundColor: '#e5e7eb', borderRadius: 4 }} />
                    <View style={{ width: 60, height: 14, backgroundColor: '#e5e7eb', borderRadius: 4 }} />
                </View>

                <View style={{ width: '40%', height: 10, backgroundColor: '#e5e7eb', borderRadius: 4, marginBottom: 10 }} />

                <View style={{ height: 6, backgroundColor: '#e5e7eb', borderRadius: 4, marginBottom: 10 }} />

                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View style={{ width: 80, height: 10, backgroundColor: '#e5e7eb', borderRadius: 4 }} />
                    <View style={{ width: 80, height: 10, backgroundColor: '#e5e7eb', borderRadius: 4 }} />
                </View>
            </View>
        );
    };

    const keyExtractor = useCallback((item: any, index: number) => {
        return item.DPBASICID ? `${item.DPBASICID}-${index}` : `skeleton-${index}`;
    }, []);

    const renderExpenseItem = useCallback(({ item: expense }: any) => {
        if (loading) {
            return <SkeletonCard />;
        }

        const displayStep = expense.displayStep;

        return (
            <SafeTouchableOpacity
                onPress={() => {
                    router.push({
                        pathname: '/(site-expense)/(expenses)/ExpenseApprovalDetail',
                        params: { expenseId: expense.DPBASICID },
                    } as any);
                }}
                style={styles.card}
            >
                {/* Card Header */}
                <View style={styles.cardHeader}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.cardCategory}>{expense.BCATEGORY}</Text>
                        <Text style={styles.cardProject}>{expense.PROJID}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.cardAmount}>
                            ₹{Number(expense.amount || 0).toLocaleString('en-IN')}
                        </Text>
                        <Text style={styles.cardId}>{expense.DOCID || expense.DOCID}</Text>
                    </View>
                </View>

                {/* Status Badge */}
                {displayStep && (
                    <View style={[
                        styles.statusBadge,
                        displayStep.status === 'PENDING'
                            ? styles.badgePending
                            : displayStep.status === 'APPROVED'
                                ? styles.badgeApproved
                                : styles.badgeRejected
                    ]}>
                        <Text style={[
                            styles.statusBadgeText,
                            displayStep.status === 'PENDING'
                                ? styles.textPending
                                : displayStep.status === 'APPROVED'
                                    ? styles.textApproved
                                    : styles.textRejected
                        ]}>
                            {displayStep.status === 'PENDING' ? 'Pending : ' : displayStep.status === 'APPROVED' ? 'Approved : ' : 'Rejected : '}
                            {displayStep.rolename}
                        </Text>
                    </View>
                )}

                {/* Workflow Segments */}
                <View style={{ marginBottom: 10 }}>
                    <View style={styles.workflowBar}>
                        {expense.approvalarr?.map((step: any, index: number) => (
                            <View
                                key={`${step.rolename || 'step'}-${index}`}
                                style={[
                                    styles.workflowSegment,
                                    step.status === "APPROVED" && styles.segApproved,
                                    step.status === "REJECTED" && styles.segRejected,
                                    step.status === "PENDING" && step === displayStep && styles.segCurrent,
                                    step.status === "not_reached" && styles.segFuture
                                ]}
                            />
                        ))}
                    </View>

                    {/* Role Labels */}
                    <View style={styles.roleRow}>
                        {expense.approvalarr.map((step: any, index: number) => (
                            <Text key={`${step.rolename || 'label'}-${index}`} style={styles.roleText}>
                                {step.rolename}
                            </Text>
                        ))}
                    </View>
                </View>

                {/* Card Footer */}
                <View style={styles.cardFooter}>
                    <View style={styles.footerItem}>
                        <UserIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.footerText}>{expense.accountant}</Text>
                    </View>
                    <View style={[styles.footerItem, { right: 0 }]}>
                        <CalendarIcon width={12} height={12} color="#6b7280" />
                        <Text style={styles.footerText}>
                            {formatDate(expense.submittedon)}
                        </Text>
                    </View>
                    <ChevronRightIcon width={16} height={16} color="#9ca3af" />
                </View>
            </SafeTouchableOpacity>
        );
    }, [loading, router]);

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View style={styles.headerTop}>
                    <View>
                        <Text style={styles.headerTitle}>Expense Approvals</Text>
                        <Text style={styles.headerSub}>Review submitted expenses</Text>
                    </View>
                    <SafeTouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
                        <XIcon color="#fff" width={20} height={20} />
                    </SafeTouchableOpacity>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabScroll}>
                    {(['all', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => (
                        <SafeTouchableOpacity
                            key={status}
                            onPress={() => {
                                setSelectedStatus(status);
                                setActiveTab(status);   // 🔥 THIS IS MISSING
                            }}
                            style={[styles.tab, selectedStatus === status && styles.tabActive]}
                        >
                            <Text style={[styles.tabText, selectedStatus === status && styles.tabTextActive]}>
                                {status === 'PENDING' ? 'Pending' : status === 'APPROVED' ? 'Approved' : status === 'REJECTED' ? 'Rejected' : 'All'} ({counts[status]})
                            </Text>
                        </SafeTouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <View style={styles.workflowBanner}>
                <View style={styles.workflowRow}>
                    <FileTextIcon width={16} height={16} color="#581c87" />
                    <View>
                        <Text style={styles.workflowLabel}>Expense Approval Workflow</Text>
                        <Text style={styles.workflowPath}>Executive → Project Manager → H.O. Accountant</Text>
                    </View>
                </View>
            </View>

            <View style={styles.filterSection}>
                <View style={styles.filterHeader}>
                    <SafeTouchableOpacity
                        onPress={() => requestAnimationFrame(() => setFilterOpen(!filterOpen))}
                        style={[styles.filterBtn, hasActiveFilters && styles.filterBtnActive]}
                    >
                        <FilterIcon width={16} height={16} color={hasActiveFilters ? '#7e22ce' : '#4b5563'} />
                        <Text style={[styles.filterBtnText, hasActiveFilters && styles.filterBtnTextActive]}>Filters</Text>
                        {hasActiveFilters && (
                            <View style={styles.filterCountBadge}>
                                <Text style={styles.filterCountText}>
                                    {[filterState.project, filterState.category, filterState.executive, filterState.dateFrom, filterState.dateTo].filter(Boolean).length}
                                </Text>
                            </View>
                        )}
                        <ChevronDownIcon width={16} height={16} color="#4b5563" style={{ transform: [{ rotate: filterOpen ? '180deg' : '0deg' }] }} />
                    </SafeTouchableOpacity>
                    {/* {hasActiveFilters && (
                        <SafeTouchableOpacity onPress={() => setFilterState({ project: '', category: '', executive: '', dateFrom: '', dateTo: '' })}>
                            <Text style={styles.clearAllText}>Clear All</Text>
                        </SafeTouchableOpacity>
                    )} */}
                </View>
            </View>

            {filterOpen && (
                <View style={styles.filterForm}>
                    <View style={styles.filterGrid}>
                        <View style={styles.filterField}>
                            <Text style={styles.filterLabel}>Project</Text>
                            <SafeTouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => setShowProjectDropdown(true)}
                                style={styles.dropdownTrigger}
                            >
                                <Text
                                    style={[
                                        filterState.project
                                            ? styles.dropdownValueText
                                            : styles.dropdownPlaceholderText,
                                        { flexShrink: 1, flexWrap: 'wrap' }
                                    ]}
                                >
                                    {filterState.project || 'Select Project'}
                                </Text>
                                <ChevronDownIcon width={12} height={12} color="#9ca3af" />
                            </SafeTouchableOpacity>
                        </View>
                        <View style={styles.filterField}>
                            <Text style={styles.filterLabel}>Category</Text>
                            <SafeTouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => setShowCategoryDropdown(true)}
                                style={styles.dropdownTrigger}
                            >
                                <Text style={filterState.category ? styles.dropdownValueText : styles.dropdownPlaceholderText}>
                                    {filterState.category || 'Select Category'}
                                </Text>
                                <ChevronDownIcon width={12} height={12} color="#9ca3af" />
                            </SafeTouchableOpacity>
                        </View>
                        {/* Executive */}
                        <View style={styles.filterField}>
                            <Text style={styles.filterLabel}>Executive</Text>
                            <SafeTouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => setShowExecutiveDropdown(true)}
                                style={styles.dropdownTrigger}
                            >
                                <View style={{ flex: 1, paddingRight: 6 }}>
                                    <Text
                                        style={
                                            filterState.executive
                                                ? styles.dropdownValueText
                                                : styles.dropdownPlaceholderText
                                        }
                                    >
                                        {filterState.executiveLabel || 'Select Executive'}
                                    </Text>
                                </View>

                                <ChevronDownIcon width={12} height={12} color="#9ca3af" />
                            </SafeTouchableOpacity>
                        </View>

                        {/* From Date */}
                        {/* From Date */}
                        <View style={styles.filterField}>
                            <Text style={styles.filterLabel}>From Date</Text>
                            <SafeTouchableOpacity
                                style={[styles.filterInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                                onPress={() => setShowFromPicker(true)}
                            >
                                <Text style={{ fontSize: 12, color: filterState.dateFrom ? '#111827' : '#9ca3af' }}>{filterState.dateFrom ? (filterState.dateFrom) : "Select Date"}</Text>
                                <CalendarIcon width={16} height={16} color="grey" />
                            </SafeTouchableOpacity>

                            {showFromPicker && (
                                <DateTimePicker
                                    value={safeDate(filterState.dateFrom)}
                                    mode="date"
                                    display="default"
                                    // maximumDate={filterState.dateTo ? safeDate(filterState.dateTo) : undefined}
                                    maximumDate={new Date()} // ✅ disables future dates
                                    onChange={onFromDateChange}
                                />

                            )}
                        </View>

                        {/* To Date */}
                        {/* To Date */}
                        <View style={styles.filterField}>
                            <Text style={styles.filterLabel}>To Date</Text>
                            <SafeTouchableOpacity
                                style={[styles.filterInput, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                                onPress={() => setShowToPicker(true)}
                            >
                                <Text style={{ fontSize: 12, color: filterState.dateTo ? '#111827' : '#9ca3af' }}>
                                    {filterState.dateTo
                                        ? (filterState.dateTo)  // ✅ updated
                                        : "Select Date"}
                                </Text>
                                <CalendarIcon width={16} height={16} color="grey" />
                            </SafeTouchableOpacity>

                            {showToPicker && (
                                <DateTimePicker
                                    value={safeDate(filterState.dateTo)}
                                    mode="date"
                                    display="default"
                                    maximumDate={new Date()} // ✅ disables future dates
                                    minimumDate={filterState.dateFrom ? safeDate(filterState.dateFrom) : undefined}
                                    onChange={onToDateChange}
                                />
                            )}
                        </View>
                    </View>
                    <SafeTouchableOpacity
                        onPress={() => {
                            setFilterState({
                                project: '',
                                category: '',
                                executive: '',
                                executiveLabel: '',
                                dateFrom: '',
                                dateTo: ''
                            });
                            setAllExpenses([]);
                            setIsFilterApplied(false); // ✅ reset view
                        }}
                        style={styles.resetBtn}
                    >
                        <RefreshCwIcon width={14} height={14} color="#6b7280" />
                        <Text style={styles.resetBtnText}>Reset Filters</Text>
                    </SafeTouchableOpacity>
                    <SafeTouchableOpacity
                        style={{
                            backgroundColor: "#7e22ce",
                            padding: 10,
                            borderRadius: 6,
                            marginTop: 10,
                            alignItems: "center"
                        }}
                        onPress={async () => {
                            const isProjectValid = !!filterState.project;
                            const isCategoryValid = !!filterState.category;
                            const isExecutiveValid = !!filterState.executive;
                            const isFromDateValid = !!filterState.dateFrom;
                            const isToDateValid = !!filterState.dateTo;

                            if (
                                !isProjectValid ||
                                !isCategoryValid ||
                                !isExecutiveValid ||
                                !isFromDateValid ||
                                !isToDateValid
                            ) {
                                alert("Please select all filter fields");
                                return;
                            }

                            setIsFilterApplied(true);
                            setLoading(true);
                            try {
                                // Let React render spinner before starting DB-heavy work
                                await new Promise(resolve => setTimeout(resolve, 0));
                                await loadExpenseslist();
                            } finally {
                                setLoading(false);
                            }
                        }}
                    // onPress={() => {
                    //     setLoading(true);
                    //     try {
                    //         loadExpenseslist();
                    //     } finally {
                    //         setLoading(false);
                    //     }
                    // }}

                    >
                        {loading ? (
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                                <ActivityIndicator size="small" color="#fff" />
                                <Text style={{ color: "#fff", fontWeight: "bold" }}>
                                    Loading...
                                </Text>
                            </View>
                        ) : (
                            <Text style={{ color: "#fff", fontWeight: "bold" }}>
                                Apply Filters
                            </Text>
                        )}
                    </SafeTouchableOpacity>
                </View>
            )
            }

            <FlatList
                data={loading ? Array(6).fill({}) : tabExpenses}
                keyExtractor={keyExtractor}
                contentContainerStyle={{ padding: 12, paddingBottom: 40 }}
                removeClippedSubviews={true}
                initialNumToRender={10}
                maxToRenderPerBatch={10}
                windowSize={5}
                ListHeaderComponent={
                    <>
                        {!loading && hasActiveFilters && tabExpenses.length > 0 && (
                            <Text style={styles.resultsCount}>
                                Showing {tabExpenses.length} {tabExpenses.length === 1 ? 'expense' : 'expenses'}
                            </Text>
                        )}

                        {!loading && tabExpenses.length === 0 && (
                            <View style={styles.emptyCard}>
                                <Text style={styles.emptyText}>
                                    {!isFilterApplied
                                        ? 'Apply filters to view data'
                                        : hasActiveFilters
                                            ? 'No matches'
                                            : 'No expenses found'}
                                </Text>
                            </View>
                        )}
                    </>
                }
                renderItem={renderExpenseItem}
            />

            {/* Dropdown Modals */}
            <DropdownModal
                visible={showProjectDropdown}
                onClose={() => setShowProjectDropdown(false)}
                title="Select Project"
                items={uniqueProjects}
                selectedValue={filterState.project}
                onSelect={(item) => setFilterState({ ...filterState, project: (item as string) || '' })}
            />
            <DropdownModal
                visible={showCategoryDropdown}
                onClose={() => setShowCategoryDropdown(false)}
                title="Select Category"
                items={uniqueCategories}
                selectedValue={filterState.category}
                onSelect={(item) => setFilterState({ ...filterState, category: (item as string) || '' })}
            />
            <DropdownModal
                visible={showExecutiveDropdown}
                onClose={() => setShowExecutiveDropdown(false)}
                title="Select Executive"
                items={executives}   // already updated by useEffect
                selectedValue={filterState.executive}
                onSelect={(item) => {
                    if (!item) return; // ✅ prevent crash

                    const selectedExecutiveValue =
                        typeof item === 'string' ? item : (item.value ?? item.id);
                    const selectedExecutiveLabel =
                        typeof item === 'string' ? item : item.label;

                    setFilterState({
                        ...filterState,
                        executive: selectedExecutiveValue,
                        executiveLabel: selectedExecutiveLabel
                    });
                }}
            />
            {/* <Modal
                visible={!!selectedExpenseId}
                animationType="slide"
                onRequestClose={() => setSelectedExpenseId(null)}
            >
                <ExpenseApprovalDetail
                    expenseId={selectedExpenseId}
                    userRole={userRole}
                    userName={userName}
                    onClose={() => setSelectedExpenseId(null)}
                />
            </Modal> */}
        </View >
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f9fafb' },
    header: { backgroundColor: '#7e22ce', padding: 16, },
    headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
    headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
    headerSub: { fontSize: 12, color: '#e9d5ff' },
    closeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
    tabScroll: { flexDirection: 'row' },
    tab: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)', marginRight: 8 },
    tabActive: { backgroundColor: '#fff' },
    tabText: { fontSize: 11, color: '#fff', fontWeight: '500' },
    tabTextActive: { color: '#7e22ce', fontWeight: 'bold' },
    workflowBanner: { padding: 10, backgroundColor: '#f5f3ff', borderBottomWidth: 1, borderBottomColor: '#ddd6fe' },
    workflowRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    workflowLabel: { fontSize: 11, fontWeight: 'bold', color: '#4c1d95' },
    workflowPath: { fontSize: 10, color: '#6d28d9' },
    filterSection: { padding: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
    filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, backgroundColor: '#f9fafb', borderWidth: 1, borderColor: '#d1d5db' },
    filterBtnActive: { backgroundColor: '#f3e8ff', borderColor: '#c084fc' },
    filterBtnText: { fontSize: 12, color: '#4b5563' },
    filterBtnTextActive: { color: '#7e22ce', fontWeight: '600' },
    filterCountBadge: { backgroundColor: '#7e22ce', paddingHorizontal: 5, borderRadius: 10 },
    filterCountText: { fontSize: 9, color: '#fff' },
    clearAllText: { fontSize: 11, color: '#7e22ce', fontWeight: '600' },
    filterForm: { padding: 12, backgroundColor: '#f3f4f6' },
    filterGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    filterField: { width: '47%' },
    filterLabel: { fontSize: 10, color: '#6b7280', marginBottom: 2 },
    filterInput: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#d1d5db', borderRadius: 4, padding: 6, fontSize: 12, height: 34 },
    dropdownTrigger: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 4,
        padding: 6,
        minHeight: 34   // 🔥 allow height to grow
    },
    dropdownValueText: { fontSize: 12, color: '#111827' },
    dropdownPlaceholderText: { fontSize: 12, color: '#9ca3af' },
    resetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 12, padding: 8, backgroundColor: '#e5e7eb', borderRadius: 4 },
    resetBtnText: { fontSize: 12, color: '#4b5563' },
    content: { flex: 1, padding: 12 },
    resultsCount: { fontSize: 11, color: '#6b7280', marginBottom: 8 },
    emptyCard: { padding: 40, alignItems: 'center' },
    emptyText: { color: '#9ca3af', fontSize: 13 },
    card: { backgroundColor: '#fff', borderRadius: 10, padding: 12, marginBottom: 10, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
    cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
    cardCategory: { fontSize: 14, fontWeight: 'bold', color: '#111827' },
    cardProject: { fontSize: 11, color: '#6b7280' },
    cardAmount: { fontSize: 14, fontWeight: 'bold', color: '#111827' },
    cardId: { fontSize: 9, color: '#9ca3af' },
    statusBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 8 },
    badgePending: { backgroundColor: '#fff7ed' },
    badgeApproved: { backgroundColor: '#f0fdf4' },
    badgeRejected: { backgroundColor: '#fef2f2' },
    statusBadgeText: { fontSize: 10, fontWeight: '600' },
    textPending: { color: '#c2410c' },
    textApproved: { color: '#15803d' },
    textRejected: { color: '#b91c1c' },
    progressBar: { flexDirection: 'row', height: 3, gap: 2, marginBottom: 10 },
    progressSegment: { flex: 1, borderRadius: 2 },
    segmentApproved: { backgroundColor: '#22c55e' },
    segmentPending: { backgroundColor: '#f97316' },
    segmentRejected: { backgroundColor: '#ef4444' },
    segmentDefault: { backgroundColor: '#e5e7eb' },
    cardFooter: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 8 },
    footerItem: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 12 },
    footerText: { fontSize: 10, color: '#6b7280' },
    segmentCurrent: {
        backgroundColor: "#3b82f6"   // BLUE → current role
    },
    segmentFuture: {
        backgroundColor: "#e5e7eb"   // grey → upcoming
    },
    progressText: {
        fontSize: 10,
        color: "#6b7280",
        marginBottom: 4
    },

    workflowBar: {
        flexDirection: "row",
        height: 6,
        borderRadius: 10,
        overflow: "hidden"
    },

    workflowSegment: {
        flex: 1,
        marginRight: 2,
        borderRadius: 6,
        backgroundColor: "#e5e7eb"
    },

    segApproved: {
        backgroundColor: "#22c55e"
    },

    segRejected: {
        backgroundColor: "#ef4444"
    },

    segCurrent: {
        backgroundColor: "#F4A62A"
    },

    segFuture: {
        backgroundColor: "#e5e7eb"
    },

    roleRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 4
    },

    roleText: {
        fontSize: 8,
        color: "#6b7280",
        flex: 1,
        textAlign: "center"
    },
});