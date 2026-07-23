import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    FlatList,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ChevronDownIcon } from "@/components/svg";
import { DropdownModal } from "@/components/ui/dropdown-modal";
import { selectByKey, selectSiteExpenseByKey } from "@/services/sqlitedb/db";
import { useUserContext } from "@/context/UserContext";

type ExpenseStatus = "Pending" | "Approved" | "Rejected";
type ExpenseType = "Budget" | "Expense";

interface ExpenseRecord {
    DOCID: string | number | (string | number)[] | null | undefined;
    id: string;
    vendorName: string;
    expenseTypeName: string;
    amount: number;
    status: ExpenseStatus;
    type: ExpenseType;
    date: string;
    time: string;
    partyid: string;
    UNPLANEXPBASICID: string;
    DPBASICID: string;
    docid: string;
}


const sortItems = [
    {
        id: "Latest",
        label: "Latest",
        value: "Latest",
    },
    {
        id: "Oldest",
        label: "Oldest",
        value: "Oldest",
    },
];
interface Project {
    projectmastid: string;
    projid: string;
}
export default function SiteExpenseLifecycleRegister() {
    const [selectedProjectName, setSelectedProjectName] = useState("");
    const [showProjectDropdown, setShowProjectDropdown] = useState(false);
    const [selectedBillId, setSelectedBillId] = useState("");
    const [selectedProjBillMastId, setSelectedProjBillMastId] = useState("");
    const [showSortDropdown, setShowSortDropdown] = useState(false);
    const [statusFilter, setStatusFilter] = useState<
        "Pending" | "Approved" | "Rejected" | "All"
    >("Pending");

    const [typeFilter, setTypeFilter] = useState<
        "Budget" | "Expense" | "All"
    >("Expense");

    const [sortBy, setSortBy] = useState<"Latest" | "Oldest">("Latest");


    const [loading, setLoading] = useState(false);
    const [allExpenses, setAllExpenses] = useState<ExpenseRecord[]>([]);
    const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);

    const { user } = useUserContext();

    const statusCounts = useMemo(() => {
        let filtered = [...allExpenses];

        // Filter based on selected type
        if (typeFilter !== "All") {
            filtered = filtered.filter(
                item => item.type === typeFilter
            );
        }

        return {
            Pending: filtered.filter(
                item => item.status === "Pending"
            ).length,

            Approved: filtered.filter(
                item => item.status === "Approved"
            ).length,

            Rejected: filtered.filter(
                item => item.status === "Rejected"
            ).length,

            All: filtered.length,
        };
    }, [allExpenses, typeFilter]);

    const fetchExpenseData = useCallback(async () => {
        try {
            setLoading(true);

            const selectedProject =
                selectedProjectName || "All Projects";

            /**
             * EXPENSE LIST
             */
            const expenseResults =
                selectSiteExpenseByKey(
                    "select_site_expense_lifeline_register_list",
                    [
                        user?.mailid,
                        selectedProject,
                        selectedProject,
                        user?.rolename,
                        user?.rolename,
                        user?.mailid,
                    ]
                ) || [];


            console.log(expenseResults, "??????????????????????")
            /**
             * BUDGET LIST
             */


            const budgetResults =
                selectSiteExpenseByKey(
                    "select_site_expense_budget_lifeline_register_list",
                    [
                        user?.mailid,
                        selectedProject,
                        selectedProject,
                        user?.rolename,
                        user?.rolename,
                        user?.mailid,
                    ]
                )
            // console.log(budgetResults, "111111111111111")
            /**
             * EXPENSE MAPPING
             */
            const mappedExpenseData = expenseResults.map((item: any) => {
                const status = item.APPROVALSTATUS?.toUpperCase()?.trim();

                const approvalStatus: ExpenseStatus =
                    status === "APPROVED"
                        ? "Approved"
                        : status === "REJECTED"
                            ? "Rejected"
                            : "Pending";

                const createdDate = new Date(item.submittedon);

                return {
                    id: item.DPBASICID?.toString(),

                    vendorName:
                        item.partyid?.replace(/\s+/g, " ").trim() || "N/A",

                    partyid:
                        item.partyid?.replace(/\s+/g, " ").trim() || "N/A",

                    expenseTypeName:
                        item.SUBCATEGORY || "-",

                    amount: Number(item.amount || 0),

                    status: approvalStatus,

                    type: "Expense" as ExpenseType,

                    date: createdDate.toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    }),

                    time: createdDate.toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                    }),

                    workflow: item.workflow_str,
                    accountant: item.accountant,
                    typesofpay: item.TYPESOFPAY,
                    projectId: item.PROJID,
                    docid: item.DOCID,
                    UNPLANEXPBASICID:
                        item.UNPLANEXPBASICID?.toString() || "",
                };
            });

            /**
             * BUDGET MAPPING
             */
            const mappedBudgetData = budgetResults.map((item: any) => {
                const status = item.appstatus?.toUpperCase()?.trim();

                const approvalStatus: ExpenseStatus =
                    status === "APPROVED"
                        ? "Approved"
                        : status === "REJECTED"
                            ? "Rejected"
                            : "Pending";

                const createdDate = new Date(item.created_on);

                return {
                    id: (
                        item.unplanexpbasicid ||
                        item.UNPLANEXPBASICID
                    )?.toString(),
                    vendorName:
                        item.bcategory?.trim(),
                    partyid:
                        item.partyid?.trim() || "N/A",
                    expenseTypeName:
                        item.exppurpose || "N/A",

                    // expenseTypeName:
                    //     item.bcategory || "-",

                    amount: Number(item.reqamt || 0),

                    status: approvalStatus,

                    type: "Budget" as ExpenseType,

                    date: createdDate.toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                    }),

                    time: createdDate.toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                    }),

                    workflow: item.workflow_str,
                    projectId: item.projid,
                    docid: item.docid,
                    UNPLANEXPBASICID:
                        (item.unplanexpbasicid ||
                            item.UNPLANEXPBASICID
                        )?.toString() || "",
                };
            });

            /**
             * MERGE BOTH
             */
            const fullData = [
                ...mappedExpenseData,
                ...mappedBudgetData,
            ];

            let filteredData = [...fullData];

            /**
             * STATUS FILTER
             */
            if (statusFilter !== "All") {
                filteredData = filteredData.filter(
                    item => item.status === statusFilter
                );
            }

            if (typeFilter !== "All") {
                filteredData = filteredData.filter(
                    item => item.type === typeFilter
                );
            }

            /**
             * SORTING
             */
            filteredData.sort((a, b) => {
                const first = new Date(
                    `${a.date} ${a.time}`
                ).getTime();

                const second = new Date(
                    `${b.date} ${b.time}`
                ).getTime();

                return sortBy === "Latest"
                    ? second - first
                    : first - second;
            });

            setAllExpenses(fullData as unknown as ExpenseRecord[]);
            setExpenses(filteredData as unknown as ExpenseRecord[]);

        } catch (error) {
            console.log(
                "❌ Expense/Budget fetch error:",
                error
            );
        } finally {
            setLoading(false);
        }
    }, [
        user,
        selectedProjectName,
        statusFilter,
        typeFilter,
        sortBy,
    ]);

    useEffect(() => {
        fetchExpenseData();
    }, [fetchExpenseData,]);


    const handleOpenExpense = (item: ExpenseRecord) => {

        console.log(item,"&&&&&&&&&&&&&&&&&&&&&&&")
        router.push({
            pathname: "/(site-expense)/(reports)/ExpenseLifelineDetail",
            params: {
                item: JSON.stringify(item),
                type: item.type,

                budgetId:
                    item.type === "Budget"
                        ? item.UNPLANEXPBASICID
                        : "",

                expenseId:
                    item.type === "Expense"
                        ? item.id
                        : "",
            },
        });
    };
    const renderExpenseCard = ({
        item,
        index,
    }: {
        item: ExpenseRecord;
        index: number;
    }) => {
        const isApproved = item.status === "Approved";
        const isRejected = item.status === "Rejected";

        const statusColor = isApproved
            ? "#10B981"
            : isRejected
                ? "#EF4444"
                : "#F59E0B";

        const statusBg = isApproved
            ? "#ECFDF5"
            : isRejected
                ? "#FEF2F2"
                : "#FFF7ED";

        return (
            <Pressable
                style={styles.timelineRow}
                onPress={() => handleOpenExpense(item)}
            >
                {/* LEFT TREE */}
                <View
                    style={[
                        styles.timelineIconContainer,
                        { backgroundColor: statusBg },
                    ]}
                >
                    <Ionicons
                        name={
                            item.type === "Budget"
                                ? "wallet-outline"
                                : "receipt-outline"
                        }
                        size={14}
                        color={statusColor}
                    />
                </View>
                {/* RIGHT CONTENT */}
                <View style={styles.timelineContent}>

                    {/* STATUS ROW */}
                    <View style={styles.statusRow}>
                        <Text style={styles.vendorName}>
                            {item.vendorName}
                        </Text>
                        <View
                            style={[
                                styles.statusBadge,
                                { backgroundColor: statusBg },
                            ]}
                        >
                            <Text
                                style={[
                                    styles.statusText,
                                    { color: statusColor },
                                ]}
                            >
                                {item.status}
                            </Text>
                        </View>
                    </View>

                    {/* VENDOR */}


                    {/* EXPENSE TYPE */}
                    <Text style={styles.expenseType}>
                        {item.expenseTypeName}
                    </Text>

                    {/* AMOUNT */}
                    <Text style={styles.amount}>
                        ₹ {item.amount.toLocaleString()}
                    </Text>
                    <Text style={styles.dateText}>
                        Created_On :{item.date}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        {/* DATE */}
                        <Text style={styles.dateText}>
                            Requested Date & Time:  {item.date}
                        </Text>

                        {/* TIME */}
                        <Text style={styles.dateText}>
                            {item.time}
                        </Text>
                    </View>

                </View>
            </Pressable>
        );
    };

    const projects: Project[] =
        selectSiteExpenseByKey("SELECT_MY_EXPENSE_PROJECTS", [
            user?.mailid,
            user?.rolename,
            user?.rolename,
            user?.mailid,
        ]) || [];

    // console.log(projects, "XXXXXXXXXXXX")

    const projectItems = useMemo(() => {
        return projects.map((project) => ({
            id: project.projectmastid?.toString(),
            label: project.projid,
            value: project.projid,
        }));
    }, [projects]);
    const handleProjectSelect = (projectName: string) => {
        setSelectedProjectName(projectName);
        // Always clear bill selection when project changes
        setSelectedBillId("");
        setSelectedProjBillMastId("");
    };
    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Pressable
                    onPress={() => router.back()}
                >
                    <Ionicons
                        name="arrow-back"
                        size={26}
                        color="#fff"
                    />
                </Pressable>

                <Text style={styles.headerTitle}>
                    Site Expense Lifecycle Register
                </Text>

                <Ionicons
                    name="filter"
                    size={24}
                    color="#fff"
                />
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.content}>
                    <View style={styles.filterRow}>
                        {["Budget", "Expense"].map(item => (
                            <Pressable
                                key={item}
                                style={[
                                    styles.filterButton,
                                    typeFilter === item &&
                                    styles.activeButton,
                                ]}
                                onPress={() =>
                                    setTypeFilter(item as any)
                                }
                            >
                                <Text
                                    style={[
                                        styles.filterButtonText,
                                        typeFilter === item &&
                                        styles.activeText,
                                    ]}
                                >
                                    {item}
                                </Text>
                            </Pressable>
                        ))}
                    </View>

                    {/* PROJECT */}
                    {/* <Pressable style={styles.projectBox}>
                        <View style={styles.projectLeft}>
                            <Ionicons
                                name="briefcase-outline"
                                size={16}
                                color="#0f2b6b"
                            />

                            <Text style={styles.projectText}>
                                {selectedProject || "Select Project"}
                            </Text>
                        </View>

                        <Ionicons
                            name="chevron-down"
                            size={16}
                            color="#0f2b6b"
                        />
                    </Pressable> */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Project Name:</Text>
                        <TouchableOpacity
                            onPress={() => setShowProjectDropdown(true)}
                            style={styles.dropdownTrigger}
                        >
                            <Text
                                style={[
                                    styles.dropdownText,
                                    !selectedProjectName && styles.dropdownPlaceholder,
                                ]}
                            >
                                {selectedProjectName || "Select project"}
                            </Text>
                            <ChevronDownIcon width={16} height={16} color="#6B7280" />
                        </TouchableOpacity>
                    </View>


                    {/* STATUS FILTER */}
                    {/* <Text style={styles.filterTitle}>
                        Filter by Status
                    </Text> */}

                    <View style={styles.filterGrid}>
                        {["Pending", "Approved", "Rejected", "All"].map(
                            item => {
                                const active = statusFilter === item;

                                return (
                                    <Pressable
                                        key={item}
                                        style={[
                                            styles.gridChip,
                                            active &&
                                            (item === "Pending"
                                                ? styles.chipActivePending
                                                : item === "Approved"
                                                    ? styles.chipActiveApproved
                                                    : item === "Rejected"
                                                        ? styles.chipActiveRejected
                                                        : styles.chipActiveAll),
                                        ]}
                                        onPress={() =>
                                            setStatusFilter(item as any)
                                        }
                                    >
                                        <Text
                                            style={[
                                                styles.gridChipText,
                                                active && styles.chipTextActive,
                                            ]}
                                        >
                                            {item} ({statusCounts[item as keyof typeof statusCounts]})
                                        </Text>
                                    </Pressable>
                                );
                            }
                        )}
                    </View>

                    {/* TYPE FILTER */}
                    {/* <Text style={styles.filterTitle}>
                        Filter by Type
                    </Text> */}



                    {/* SORT */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Sort By</Text>

                        <TouchableOpacity
                            onPress={() => setShowSortDropdown(true)}
                            style={styles.dropdownTrigger}
                        >
                            <Text style={styles.dropdownText}>
                                {sortBy}
                            </Text>

                            <ChevronDownIcon
                                width={16}
                                height={16}
                                color="#6B7280"
                            />
                        </TouchableOpacity>
                    </View>

                    {/* EMPTY */}
                    {!loading && expenses.length === 0 ? (
                        <View style={styles.emptyContainer}>
                            <MaterialCommunityIcons
                                name="file-document-outline"
                                size={60}
                                color="#9ca3af"
                            />

                            <Text style={styles.emptyTitle}>
                                No Expenses Found
                            </Text>

                            <Text style={styles.emptySubTitle}>
                                Try changing filters
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            data={expenses}
                            renderItem={({ item, index }) =>
                                renderExpenseCard({ item, index })
                            }
                            keyExtractor={item => item.id}
                            scrollEnabled={false}
                            contentContainerStyle={{
                                paddingBottom: 40,
                            }}
                        />
                    )}
                </View>
                <DropdownModal
                    visible={showProjectDropdown}
                    onClose={() => setShowProjectDropdown(false)}
                    items={projectItems}
                    selectedValue={selectedProjectName}
                    onSelect={(item) => {
                        if (item && typeof item !== "string") {
                            handleProjectSelect(item.value || item.id);
                        } else if (typeof item === "string") {
                            handleProjectSelect(item);
                        } else if (item === null) {
                            handleProjectSelect("");
                        }
                        setShowProjectDropdown(false);
                    }}
                    title="Select Project"
                />

                <DropdownModal
                    visible={showSortDropdown}
                    onClose={() => setShowSortDropdown(false)}
                    items={sortItems}
                    selectedValue={sortBy}
                    onSelect={(item) => {
                        if (item && typeof item !== "string") {
                            setSortBy(item.value as "Latest" | "Oldest");
                        }

                        setShowSortDropdown(false);
                    }}
                    title="Sort By"
                />

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f3f4f6",
    },

    header: {
        height: 70,
        backgroundColor: "#002B5B",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
    },

    headerTitle: {
        color: "#fff",
        fontSize: 16,
        fontWeight: "700",
        flex: 1,
        marginLeft: 16,
    },

    content: {
        padding: 16,
    },

    projectBox: {
        // height: 70,
        backgroundColor: "#fff",
        borderRadius: 16,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginTop: 20,
        // marginBottom: 24,
        padding: 8
    },

    projectLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },

    projectText: {
        fontSize: 16,
        color: "#111827",
        fontWeight: "500",
    },

    filterTitle: {
        // fontSize: 16,
        fontWeight: "600",
        color: "#374151",
        marginBottom: 10,
    },

    filterRow: {
        flexDirection: "row",
        // marginBottom: 24,
        marginTop: 12,
        borderRadius: 12,
        // overflow: "hidden",
        borderWidth: 1,
        borderColor: "#d1d5db",
    },

    filterButton: {
        flex: 1,
        padding: 8,
        paddingHorizontal: 20,
        // height: 56,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
        borderRadius: 12
    },

    activeButton: {
        backgroundColor: "#002B5B",
    },

    filterButtonText: {
        // fontSize: 16,
        color: "#374151",
        fontWeight: "500",
    },

    activeText: {
        color: "#fff",
    },

    sortContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 18,
        // marginBottom: 24,
    },

    sortTitle: {
        fontWeight: "600",
        marginRight: 16,
    },

    sortButton: {
        // width: 160,
        // height: 52,
        backgroundColor: "#fff",
        borderRadius: 14,
        paddingHorizontal: 16,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        borderWidth: 1,
        borderColor: "#e5e7eb",
        padding: 8,
    },

    sortText: {
        // fontSize: 18,
        color: "#111827",
    },

    card: {
        padding: 12,
        marginBottom: 8,
        elevation: 2,
        backgroundColor: "#fff",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#e5e7eb",
    },

    cardTop: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 14,
    },



    pendingBadge: {
        backgroundColor: "#fff7ed",
    },

    approvedBadge: {
        backgroundColor: "#ecfdf5",
    },

    rejectedBadge: {
        backgroundColor: "#fef2f2",
    },

    badgeText: {
        fontWeight: "600",
        // fontSize: 16,
    },

    dateSection: {
        gap: 10,
    },

    metaRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },

    metaText: {
        color: "#111827",
        // fontSize: 16,
    },




    divider: {
        borderBottomWidth: 1,
        borderBottomColor: "#e5e7eb",
        borderStyle: "dashed",
        marginBottom: 18,
    },

    bottomRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    amountLabel: {
        color: "#6b7280",
        // fontSize: 18,
        marginBottom: 8,
    },

    amountText: {
        // fontSize: 24,
        fontWeight: "700",
    },

    arrowButton: {
        width: 30,
        height: 30,
        borderRadius: 999,
        backgroundColor: "#f3f4f6",
        justifyContent: "center",
        alignItems: "center",
    },

    emptyContainer: {
        marginTop: 80,
        alignItems: "center",
    },

    emptyTitle: {
        marginTop: 16,
        fontSize: 20,
        fontWeight: "700",
        color: "#374151",
    },

    emptySubTitle: {
        marginTop: 8,
        color: "#6b7280",
        fontSize: 15,
    },

    filterContainer: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
        marginTop: 12,
        marginBottom: 10,
    },

    chip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: "#F3F4F6",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },

    chipText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#4B5563",
    },

    chipTextActive: {
        color: "#FFFFFF",
    },

    chipActivePending: {
        backgroundColor: "#F59E0B",
        borderColor: "#F59E0B",
    },

    chipActiveApproved: {
        backgroundColor: "#10B981",
        borderColor: "#10B981",
    },

    chipActiveRejected: {
        backgroundColor: "#EF4444",
        borderColor: "#EF4444",
    },

    chipActiveAll: {
        backgroundColor: "#2563EB",
        borderColor: "#2563EB",
    },
    filterGrid: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 18,
        // marginBottom: 18,
        gap: 8,
    },

    gridChip: {
        flex: 1,
        height: 38,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },

    gridChipText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#374151",
    },
    statusRow: {
        flexDirection: "row",
        justifyContent: "flex-start",
        gap: 8
        // marginBottom: 10,
    },

    statusBadge: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 20,
    },

    timelineRow: {
        flexDirection: "row",
        paddingBottom: 18,
        marginTop: 16,
    },

    timelineLeft: {
        width: 24,
        alignItems: "center",
    },

    timelineDot: {
        width: 12,
        height: 12,
        borderRadius: 999,
        marginTop: 8,
    },

    timelineLine: {
        flex: 1,
        width: 2,
        backgroundColor: "#D1D5DB",
        marginTop: 4,
    },

    timelineContent: {
        flex: 1,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: "#E5E7EB",
    },

    vendorName: {
        fontSize: 15,
        fontWeight: "700",
        color: "#111827",
        marginBottom: 4,
    },

    expenseType: {
        fontSize: 13,
        color: "#6B7280",
        marginBottom: 10,
    },

    statusText: {
        fontSize: 11,
        fontWeight: "700",
    },

    amount: {
        fontSize: 17,
        fontWeight: "700",
        color: "#0F172A",
        marginBottom: 8,
    },

    dateText: {
        fontSize: 12,
        color: "#6B7280",
        marginBottom: 2,
    },

    timeText: {
        fontSize: 11,
        color: "#9CA3AF",
    },
    field: {
        marginTop: 20,
        marginBottom: 5,
    },
    label: {
        fontSize: 14,
        fontWeight: "500",
        color: "#374151",
        marginBottom: 6,
    },
    required: {
        color: "#DC2626",
        fontWeight: "600",
    },
    inputError: {
        borderColor: "#DC2626",
        // borderWidth: 1.5,
    },
    errorText: {
        fontSize: 12,
        color: "#DC2626",
        marginTop: 4,
    },
    dropdownTrigger: {
        height: 48,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 8,
        paddingHorizontal: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "#FFFFFF",
    },
    dropdownText: {
        fontSize: 14,
        color: "#1F2937",
        flex: 1,
    },
    dropdownPlaceholder: {
        color: "#9CA3AF",
    },
    timelineIconContainer: {
        width: 26,
        height: 26,
        borderRadius: 999,
        justifyContent: "center",
        alignItems: "center",
        marginTop: 2,
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
});