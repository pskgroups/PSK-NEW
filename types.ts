// Module type
export type ModuleType = 'BILL' | 'INVENTORY' | 'WORKFORCE' | 'SITE EXPENSES' | 'TENDER' | 'EMPLOYEE_SELF_SERVICE';

// Selectable module (used by mock/auth data)
export interface Module {
  id: string;
  name: string;
  enabled: boolean;
}

// User roles in the application
// export type UserRole = 'md' | 'bill-in-charge' | 'liaison';

// Bill status types
export type BillStatus = 'INITIATED' | 'BILL PREPARATION' | 'BILL SUBMISSION & PASSING' | 'BILL REALISATION' | 'PAYMENT';

// Task status types
export type TaskStatus = 'PENDING' | 'IN-PROGRESS' | 'COMPLETED';

// Task status types
export type HindranceTaskStatus = 'COMPLETED' | 'IN-PROGRESS' | 'RE-ASSIGN' | 'PENDING';

// Task priority types
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type NewTaskPriority = 'Priority' | 'Regular' | 'Legal';

// Hindrance Task priority types
export type HindranceTaskPriority = 'Priority' | 'Regular' | 'Legal';

// Delay category types
export type DelayCategory = 'documentation' | 'approval' | 'financial' | 'technical' | 'audit';

// User interface
export interface User {
    id: string;
    name: string;
    rolename: string;
    email: string;
}

// Login user interface
export interface LoginUser {
  id: string;
  firstname?: string;
  lastname?: string;
  mailid?: string;
  rolename?: string;
  mobilenumber?: string;
  enabled?: boolean;
  erprole?: string;
  module?: string;
  email?: string;
}

// Login API Response
export interface LoginResponse {
    access_token: string;
    token_type: string;
    issued_at: string;
    expire_in: string;
    userid: string;
    firstname: string;
    lastname: string;
    mailid: string;
    rolename: string;
    mobilenumber: string;
    enabled: boolean;
    erprole: string;
}

// Auth tokens interface
export interface AuthTokens {
    accessToken: string;
    refreshToken?: string;
    tokenType: string;
    issuedAt: string;
    expiresIn: string;
    expiresAt: number; // Timestamp when token expires
    userId: string;
    userInfo: {
        firstname: string;
        lastname: string;
        mailid: string;
    };
}

// Document types
export interface Document {
    id: string;
    billId: string;
    name: string;
    type: 'image' | 'pdf' | 'measurement-book' | 'certificate';
    uploadedBy: string;
    uploadedDate: string;
    fileUrl: string;
    size: string;
}

// Notification types
export interface Notification {
    id: string;
    type:  'task' | 'adhoc' | 'escalation' | 'expense' | 'budget';
    title: string;
    message: string;
    date: string;
    isRead: string;
    relatedId?: string;
    isCancelled: string;
    syncStatus: string;
    lastSynced: string;
    createdOn: string;
    recordId?: string;
    billNo?: string;
    tablename?: string;
    TABLENAME?: string;
    status?: string;
    firstname?: string;
    originalType?: string;
}

// Scanned bill data from OCR
export interface ScannedBillData {
    billNumber: string;
    projectName: string;
    department: string;
    amount: number;
    date: string;
    contractor?: string;
    workDescription?: string;
    confidence: number;
}

// Contact information
export interface ContactInfo {
    id?: string;
    name: string | null;
    designation: string;
    department: string;
    phone: string;
    status?: string;
    taskId?: string;
}

// Bill processing stage
export interface BillStage {
    id: string;
    status: string;
    taskdescription: string;
    assignedto?: string;
    assignedby?: string;
    duedate?: string;
    lastactionon?: string;
    mobilenumber?: string;
    iscurrentstage?: boolean;
    completeddate?: string;
}

// Bill followup update
export interface BillFollowupUpdate {
    id: string;
    taskId: string;
    createdBy: string;
    createdOn: string;
    taskStatus: string;
    taskComment: string;
}

// Department-wise Performance
export interface DepartmentData {
    id: string;
    department: string;
    pending: number;
    cleared: number;
}

// Project-wise Bill Status
export interface ProjectWiseData {
    id: string;
    project: string;
    pending: number;
    cleared: number;
}

// Top Delay Reasons
export interface TopDelayReason {
    id: string;
    reason: string;
    count: number;
}


// Direct Bills Details
export interface DirectBills {
    id: string;
    projectname: string;
    agreementvalue: number;
    realisationamt: number;
    workdonevalue: number;
    balaceworkdone: number;
}

// Followup Details
export interface Followup {
    billfollowup: number;
    legalfollowupamount: number;
    oldbillsfollowupamount: number;
    rasfollowupamount: number;
}

// Project Wise Followup Details
export interface ProjectWiseFollowup {
    id: string;
    projectname: string;
    followuptype: string;
    followupamount: number;
}

export interface RefundsRow1 {
    totalrefamt: number;
    acccreditamt: number;
}

export interface RefundsRow2 {
    tobereceivedamt: number;
    overdueamt: number;
}

export interface ProjectWiseRefundsRow1 {
    projid: string;
    totalrefamt: number;
    acccreditamt: number;
    tobereceivedamt: number;
    overdueamt: number;
}

export interface ProjectWiseRefundsRow2 {
    projid: string;
    tobereceivedamt: number;
    overdueamt: number;
}


// Bill details
export interface Bill {
    id: string;
    billNumber: string;
    projectName: string;
    projectmastid: string;
    department: string;
    amount: number;
    hindrances: number;
    hindrancesCompleted: number;
    hindrancebasicid: number;
    hindrancesequence: number;
    hindrancedetailrow: number;
    status: BillStatus;
    submittedDate: string;
    realisationDate: string;
    dueDate: string;
    lastFollowUpDate: string;
    isOverdue: String;
    overdueDays: number;
    assignedTocnt: number;
    assignedTo: String[];
    stages: BillStage[];
    followupUpdates: BillFollowupUpdate[];
}

// Bill task details
export interface BillTask {
    id: string;
    taskId: string;
    taskStatus: string;
    taskSequence: string;
    taskFullName: string;
    taskMobileNumber: string;
    dueDate?: string;
    billId: string;
    taskAllocatedTo: string;
    taskAllocatedBy: string;
}

// Project-wise Pending Amount
export interface billwisePendingAmount {
    id: string;
    projectName: string;
    pending: number;
    total: number;
    followupamount: number;
}

// Task details  
export interface AdhocTask {
    id: string;
    title: string;
    description: string;
    billId: string;
    status: TaskStatus;
    dueDate: string;
    assignedTo: string;
    assignedBy: string;
    createdDate: string;
    projectId: string;
}

// Task details  
export interface Task {
    id: string;
    title: string;
    description: string;
    billId: string;
    status: TaskStatus;
    priority: NewTaskPriority;
    dueDate: string;
    assignedTo: string;
    assignedBy: string;
    createdDate: string;
    projectId: string;
    projectmastid: string;
    billno: string;
    projid: string;
}

// Task detail comments
export interface TaskDetailComment {
    id: string;
    assignedTo: string;
    createdDate: string;
    taskComment: string;
}

// Task details
export interface HindranceTask {
    id: string;
    title: string;
    description: string;
    billId: string;
    status: string;
    priority: string;
    dueDate: string;
    assignedTo: string;
    assignedBy: string;
    createdDate: string;
}

// Bill update/activity
export interface BillUpdate {
    id: string;
    billId: string;
    user: string;
    date: string;
    type: 'status' | 'remark' | 'document';
    content: string;
}

// Dashboard statistics
export interface DashboardStats {
    totalBills?: number;
    pendingBills?: number;
    pendingApproval?: number;
    pendingAmount?: number;
    clearedBills?: number;
    clearedAmount?: number;
    pendingAdhoc?: number;
    completedAdhoc?: number;
    escalatedCases?: number;
    overdueCount?: number;
    totalAmount?: number;
    hindrances?: number;
    preambles?: number;
    officersinfield?: number;
    absentOfficers?: number;
}

// Chart data types
export interface ChartDataItem {
    name: string;
    value: number;
    color?: string;
    fill?: string;
    count?: number;
}

// Delay analytics
export interface DelayAnalytics {
    category: string;
    count?: number;
    avgDays: number;
}

// Task allocation row for hindrance form
export interface HindranceTaskAllocation {
    id: string;
    taskid: string;
    taskcategory: string;
    sequence: string;
    taskduedays: string;
    fromdate: string;
    todate: string;
    fullname: string;
    mobilenumber: string;
    status: string;
}

// Hindrance form data
export interface HindranceFormData {
    projectid: string;
    priority: TaskPriority | '';
    jobdetails: string;
    duedate: string;
    hindrancetype: string;
    billid: string;
    billamount: number;
    taskallocations: HindranceTaskAllocation[];
}

// Absent Officers
export interface AbsentOfficer {
    id: string;
    empid: string;
    empname: string;
    date: string;
    firstname: string;
    docdate: string;
    taskdetails: string;
    allocatedby: string;
    duedate: string;
}

//Inventory Vendor list
export interface vendorList {
    PARTYMASTID: string;
    PARTYID: string;
    PARTYNAME: string;
}

//Inventory site list
export interface siteList {
    PROJECTDESC: string;
    PROJECTMASTID: string;
    PROJID: string;
}