// Approval workflow configurations based on expense category

export type ApprovalRole = 'pm' | 'agm' | 'technical_gm' | 'project_gm' | 'erp_auditor' | 'ho_admin' | 'ho_accountant';

export interface ApprovalStep {
  role: ApprovalRole;
  title: string;
  status: 'pending' | 'approved' | 'rejected' | 'not_reached';
  approvedBy?: string;
  approvedAt?: string;
  remarks?: string;
  modifiedAmount?: number;
  isMainApprover?: boolean; // Indicates if this is the main/key approver
  canSkipWithRemarks?: boolean; // Indicates if this role can skip approval with remarks
  selfieData?: string; // Base64 selfie image for approval/rejection verification
}

export interface ApprovalWorkflow {
  category: string;
  steps: ApprovalRole[];
  team: 'Technical' | 'Machinery' | 'Administrative';
  mainApprover: ApprovalRole;
}

// EXPENSE APPROVAL WORKFLOW (After spending - for reimbursement)
// Simple 2-tier: Executive → PM → HO Accountant
export const EXPENSE_APPROVAL_WORKFLOW: ApprovalRole[] = [
  'pm',           // Project Manager (first tier)
  'ho_accountant' // H.O. Accountant (final tier for payment)
];

// 3-TEAM APPROVAL GROUPS FOR BUDGET REQUESTS
// Team 1: Technical Material Approval (CONSTRUCTION EXPENSES)
// Team 2: Machinery Expense Approval (MACHINERY EXP)
// Team 3: Administrative Team (ESTABLISHMENT EXP, OFFICERS EXPENSES, LABOUR EXPENSES, ASSOCIATES)

export const APPROVAL_TEAMS = {
  TECHNICAL: {
    name: 'Technical Material Approval',
    categories: ['CONSTRUCTION EXPENSES'],
    mainApprover: 'technical_gm' as ApprovalRole,
    workflow: [
      'pm',           // Approval-1: Project Manager
      'agm',          // Approval-2: AGM
      'technical_gm', // Approval-3: Technical GM (MAIN APPROVER)
      'ho_admin',     // Approval-4: Administrative Officer (can skip with remarks)
      'ho_accountant' // Payment: Accounts team (updates Happay Card)
    ]
  },
  MACHINERY: {
    name: 'Machinery Expense Approval',
    categories: ['MACHINERY EXP'],
    mainApprover: 'project_gm' as ApprovalRole,
    workflow: [
      'pm',           // Approval-1: PM Role
      'agm',          // Approval-2: AGM Role
      'project_gm',   // Approval-3: Plant & Machinery Manager (MAIN APPROVER)
      'ho_admin',     // Approval-4: Administrative Officer (can skip with remarks)
      'ho_accountant' // Payment: Accounts team (updates Happay Card)
    ]
  },
  ADMINISTRATIVE: {
    name: 'Establishment Expense Approval',
    categories: ['ESTABLISHMENT EXP', 'OFFICERS EXPENSES', 'LABOUR EXPENSES', 'ASSOCIATES'],
    mainApprover: 'erp_auditor' as ApprovalRole,
    workflow: [
      'pm',           // Approval-1: Project Manager
      'agm',          // Approval-2: AGM
      'erp_auditor',  // Approval-3: ERP Audit Role (MAIN APPROVER)
      'ho_admin',     // Approval-4: Administrative Officer (can skip with remarks)
      'ho_accountant' // Payment: Accounts team (updates Happay Card)
    ]
  }
};

// BUDGET REQUEST APPROVAL WORKFLOWS (Before spending - for budget allocation)
// Define approval workflows for each category
export const APPROVAL_WORKFLOWS: Record<string, ApprovalRole[]> = {
  // Team 1: Technical Material Approval (Construction Expenses)
  'CONSTRUCTION EXPENSES': APPROVAL_TEAMS.TECHNICAL.workflow as ApprovalRole[],
  
  // Team 2: Machinery Expense Approval
  'MACHINERY EXP': APPROVAL_TEAMS.MACHINERY.workflow as ApprovalRole[],
  
  // Team 3: Administrative Team - Establishment Expenses
  'ESTABLISHMENT EXP': APPROVAL_TEAMS.ADMINISTRATIVE.workflow as ApprovalRole[],
  
  // Team 3: Administrative Team - Officers Expenses
  'OFFICERS EXPENSES': APPROVAL_TEAMS.ADMINISTRATIVE.workflow as ApprovalRole[],
  
  // Team 3: Administrative Team - Labour Expenses
  'LABOUR EXPENSES': APPROVAL_TEAMS.ADMINISTRATIVE.workflow as ApprovalRole[],
  
  // Team 3: Administrative Team - Associates
  'ASSOCIATES': APPROVAL_TEAMS.ADMINISTRATIVE.workflow as ApprovalRole[],
};

// Get workflow for a specific category
export function getWorkflowForCategory(category: string): ApprovalRole[] {
  return APPROVAL_WORKFLOWS[category] || APPROVAL_WORKFLOWS['ESTABLISHMENT EXP'];
}

// Get role display name
export function getRoleDisplayName(role: ApprovalRole): string {
  const roleNames: Record<ApprovalRole, string> = {
    pm: 'Project Manager',
    agm: 'AGM',
    technical_gm: 'Technical GM',
    project_gm: 'Project GM (P&M)',
    erp_auditor: 'ERP Auditor',
    ho_admin: 'H.O. Admin',
    ho_accountant: 'H.O. Accountant',
  };
  return roleNames[role];
}

// Initialize approval steps for a budget request
export function initializeApprovalSteps(category: string): ApprovalStep[] {
  const workflow = getWorkflowForCategory(category);
  
  return workflow.map((role, index) => ({
    role,
    title: getRoleDisplayName(role),
    status: index === 0 ? 'pending' : 'not_reached',
    isMainApprover: role === APPROVAL_TEAMS[getTeamForCategory(category)].mainApprover,
    canSkipWithRemarks: role === 'ho_admin',
  }));
}

// Get current approval step index
export function getCurrentStepIndex(steps: ApprovalStep[]): number {
  return steps.findIndex(step => step.status === 'pending');
}

// Check if request is fully approved
export function isFullyApproved(steps: ApprovalStep[]): boolean {
  return steps.every(step => step.status === 'approved');
}

// Check if request is rejected
export function isRejected(steps: ApprovalStep[]): boolean {
  return steps.some(step => step.status === 'rejected');
}

// Get overall status
export function getOverallStatus(steps: ApprovalStep[]): 'pending' | 'approved' | 'rejected' {
  if (isRejected(steps)) return 'rejected';
  if (isFullyApproved(steps)) return 'approved';
  return 'pending';
}

// Approve current step and move to next
export function approveStep(
  steps: ApprovalStep[],
  currentRole: ApprovalRole,
  approverName: string,
  remarks?: string,
  modifiedAmount?: number,
  selfieData?: string
): ApprovalStep[] {
  const currentIndex = getCurrentStepIndex(steps);
  
  if (currentIndex === -1 || steps[currentIndex].role !== currentRole) {
    return steps; // No change if not current approver
  }
  
  const newSteps = [...steps];
  
  // Mark current step as approved
  newSteps[currentIndex] = {
    ...newSteps[currentIndex],
    status: 'approved',
    approvedBy: approverName,
    approvedAt: new Date().toISOString(),
    remarks,
    modifiedAmount,
    selfieData,
  };
  
  // Move next step to pending if exists
  if (currentIndex + 1 < newSteps.length) {
    newSteps[currentIndex + 1] = {
      ...newSteps[currentIndex + 1],
      status: 'pending',
    };
  }
  
  return newSteps;
}

// Reject current step
export function rejectStep(
  steps: ApprovalStep[],
  currentRole: ApprovalRole,
  approverName: string,
  remarks: string,
  selfieData?: string
): ApprovalStep[] {
  const currentIndex = getCurrentStepIndex(steps);
  
  if (currentIndex === -1 || steps[currentIndex].role !== currentRole) {
    return steps; // No change if not current approver
  }
  
  const newSteps = [...steps];
  
  // Mark current step as rejected
  newSteps[currentIndex] = {
    ...newSteps[currentIndex],
    status: 'rejected',
    approvedBy: approverName,
    approvedAt: new Date().toISOString(),
    remarks,
    selfieData,
  };
  
  // Mark all subsequent steps as not_reached
  for (let i = currentIndex + 1; i < newSteps.length; i++) {
    newSteps[i] = {
      ...newSteps[i],
      status: 'not_reached',
    };
  }
  
  return newSteps;
}

// Check if user can approve at current step
export function canUserApprove(steps: ApprovalStep[], userRole: ApprovalRole): boolean {
  const currentIndex = getCurrentStepIndex(steps);
  if (currentIndex === -1) return false;
  return steps[currentIndex].role === userRole;
}

// Get pending count for a specific role
export function getPendingCountForRole(
  allRequests: Array<{ approvalSteps: ApprovalStep[] }>,
  role: ApprovalRole
): number {
  return allRequests.filter(request => {
    const currentIndex = getCurrentStepIndex(request.approvalSteps);
    if (currentIndex === -1) return false;
    return request.approvalSteps[currentIndex].role === role;
  }).length;
}

// Initialize approval steps for expense approvals (fixed 2-tier workflow)
export function initializeExpenseApprovalSteps(): ApprovalStep[] {
  return EXPENSE_APPROVAL_WORKFLOW.map((role, index) => ({
    role,
    title: getRoleDisplayName(role),
    status: index === 0 ? 'pending' : 'not_reached',
  }));
}

// Get team for a specific category
export function getTeamForCategory(category: string): 'TECHNICAL' | 'MACHINERY' | 'ADMINISTRATIVE' {
  if (APPROVAL_TEAMS.TECHNICAL.categories.includes(category)) {
    return 'TECHNICAL';
  }
  if (APPROVAL_TEAMS.MACHINERY.categories.includes(category)) {
    return 'MACHINERY';
  }
  return 'ADMINISTRATIVE';
}

// Get team name for display
export function getTeamNameForCategory(category: string): string {
  const teamKey = getTeamForCategory(category);
  return APPROVAL_TEAMS[teamKey].name;
}

// Get main approver for a category
export function getMainApproverForCategory(category: string): ApprovalRole {
  const teamKey = getTeamForCategory(category);
  return APPROVAL_TEAMS[teamKey].mainApprover;
}

// Check if role is main approver for this category
export function isMainApprover(category: string, role: ApprovalRole): boolean {
  return getMainApproverForCategory(category) === role;
}