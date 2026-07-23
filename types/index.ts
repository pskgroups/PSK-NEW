// Type definitions for BillTrack+

// Export API types (external APIs)
export * from './api';

// App-specific types
export type UserRole = 'md' | 'bill-in-charge' | 'liaison';

export type BillStatus = 'submitted' | 'verified' | 'approved' | 'cleared';

export type TaskStatus = 'pending' | 'ongoing' | 'completed';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type DelayCategory =
  | 'documentation'
  | 'approval'
  | 'financial'
  | 'technical'
  | 'audit';

export interface DelayReason {
  id: string;
  category: DelayCategory;
  reason: string;
  responsibleDept: string;
  nextAction: string;
  owner: string;
  expectedResolutionDate: string;
  addedDate: string;
  addedBy: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  avatar?: string;
}

export interface Bill {
  id: string;
  billNumber: string;
  projectName: string;
  department: string;
  amount: number;
  status: BillStatus;
  submittedDate: string;
  lastUpdated: string;
  assignedTo: string[];
  isOverdue: boolean;
  priority: TaskPriority;
  delayReason?: DelayReason;
  lastFollowUpDate?: string;
  stages?: BillStage[];
  tenderNumber?: string;
  bankGuaranteeNumber?: string;
}

export interface Task {
  id: string;
  title: string;
  billId: string;
  assignedTo: string;
  assignedBy: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  description: string;
  createdDate: string;
}

export interface BillUpdate {
  id: string;
  billId: string;
  user: string;
  date: string;
  type: 'status' | 'remark' | 'document' | 'assignment';
  content: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'task' | 'bill' | 'escalation';
  date: string;
  isRead: boolean;
}

export interface ScannedBillData {
  billNumber?: string;
  projectName?: string;
  department?: string;
  amount?: number;
  date?: string;
  contractor?: string;
  workDescription?: string;
  confidence: number;
}

export interface Document {
  id: string;
  billId: string;
  name: string;
  type: 'pdf' | 'image' | 'measurement-book' | 'certificate';
  uploadedBy: string;
  uploadedDate: string;
  fileUrl: string;
  size: string;
}

export interface DepartmentContact {
  name: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
  officeLocation?: string;
}

export interface BillStage {
  stage: BillStatus;
  departmentName: string;
  contact: DepartmentContact;
  isCurrentStage: boolean;
  completedDate?: string;
  requiredDocuments: string[];
  subTasks: string[];
}
export type ApprovalRole =
  | "executive"
  | "pm"
  | "agm"
  | "accounts"
  | "ho"
  | "site_engg"
  | "manager";

export type ApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "not_reached";

export interface ApprovalStep {
  role: ApprovalRole;
  title: string;
  status: ApprovalStatus;
  approvedBy?: string;
  approvedAt?: string;
  remarks?: string;
  selfieData?: string;
}

export interface Expense {
  id: string;
  category: string;
  subCategory?: string;
  amount: number;
  project: string;
  purpose: string;
  description: string;
  date: string;
  submittedBy: string;
  submittedByRole: string;
  submittedAt: string;
  billPhoto?: string;
  sitePhoto?: string | null;
  approvalSteps: ApprovalStep[];

  docid: string;     // ✅ keep consistent
  billId?: string;   // ✅ ADD THIS
}