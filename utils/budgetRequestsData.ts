import { ApprovalStep, initializeApprovalSteps } from './approvalWorkflows';

export interface BudgetQuotation {
  vendorName: string;
  amount: string;
  file: string | null;
}

export interface BudgetRequest {
  id: string;
  executiveId: string;
  executiveName: string;
  category: string;
  subCategory: string;
  project: string;
  purpose: string;
  justification: string;
  estimatedAmount: number;
  finalAmount: number; // After modifications by approvers
  startDate: string;
  endDate?: string;
  duration?: string;
  paymentMode: 'cash' | 'happayCard' | 'rtgs';
  quotations: BudgetQuotation[];
  approvalSteps: ApprovalStep[];
  submittedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

// Mock budget requests data
export const mockBudgetRequests: BudgetRequest[] = [
  {
    id: 'BR001',
    executiveId: 'EXE001',
    executiveName: 'Rajesh Kumar',
    category: 'CONSTRUCTION EXPENSES',
    subCategory: 'ELECTRICAL MATERIAL PURCHASE',
    project: 'Tower A Construction',
    purpose: 'Electrical wiring and fixtures for 5th floor',
    justification: 'Need to complete electrical installation for 5th floor as per project timeline. Materials include wiring, switches, fixtures, and conduits.',
    estimatedAmount: 125000,
    finalAmount: 125000,
    startDate: '2026-02-10',
    duration: '3',
    paymentMode: 'happayCard',
    quotations: [
      {
        vendorName: 'Sharma Electricals',
        amount: '125000',
        file: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EQuote%3C/text%3E%3C/svg%3E',
      },
      {
        vendorName: 'Metro Electrical Supplies',
        amount: '118000',
        file: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EQuote%3C/text%3E%3C/svg%3E',
      },
      {
        vendorName: 'Elite Electricals',
        amount: '132000',
        file: null,
      },
    ],
    approvalSteps: initializeApprovalSteps('CONSTRUCTION EXPENSES'),
    submittedAt: '2026-02-09T10:30:00',
    status: 'pending',
  },
  {
    id: 'BR002',
    executiveId: 'EXE001',
    executiveName: 'Rajesh Kumar',
    category: 'MACHINERY EXP',
    subCategory: 'DIESEL',
    project: 'Tower A Construction',
    purpose: 'Diesel for excavator and generator',
    justification: 'Monthly diesel requirement for heavy machinery and backup generator operations. Essential for continuous construction activities.',
    estimatedAmount: 45000,
    finalAmount: 45000,
    startDate: '2026-02-10',
    duration: '30',
    paymentMode: 'cash',
    quotations: [
      {
        vendorName: 'Bharat Petroleum',
        amount: '45000',
        file: null,
      },
    ],
    approvalSteps: initializeApprovalSteps('MACHINERY EXP'),
    submittedAt: '2026-02-09T14:15:00',
    status: 'pending',
  },
  {
    id: 'BR003',
    executiveId: 'EXE002',
    executiveName: 'Priya Sharma',
    category: 'ESTABLISHMENT EXP',
    subCategory: 'FOOD EXP',
    project: 'Parking Complex',
    purpose: 'Monthly food supplies for site staff',
    justification: 'Monthly grocery and food supplies for 25 site staff members including cook, helpers, and security personnel.',
    estimatedAmount: 35000,
    finalAmount: 35000,
    startDate: '2026-02-10',
    duration: '30',
    paymentMode: 'cash',
    quotations: [],
    approvalSteps: initializeApprovalSteps('ESTABLISHMENT EXP'),
    submittedAt: '2026-02-08T09:20:00',
    status: 'pending',
  },
  {
    id: 'BR004',
    executiveId: 'EXE001',
    executiveName: 'Rajesh Kumar',
    category: 'MACHINERY EXP',
    subCategory: 'SERVICE EXPENSES',
    project: 'Tower A Construction',
    purpose: 'JCB maintenance and servicing',
    justification: 'Quarterly maintenance service for JCB loader including oil change, filter replacement, and general servicing to ensure optimal performance.',
    estimatedAmount: 28000,
    finalAmount: 25000,
    startDate: '2026-02-05',
    duration: '2',
    paymentMode: 'rtgs',
    quotations: [
      {
        vendorName: 'JCB Service Center',
        amount: '28000',
        file: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EQuote%3C/text%3E%3C/svg%3E',
      },
      {
        vendorName: 'Global Machinery Services',
        amount: '25000',
        file: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3Ctext x="50%25" y="50%25" text-anchor="middle" dy=".3em" fill="%23999"%3EQuote%3C/text%3E%3C/svg%3E',
      },
    ],
    approvalSteps: [
      {
        role: 'pm',
        title: 'Project Manager',
        status: 'approved',
        approvedBy: 'Vikram Mehta',
        approvedAt: '2026-02-06T11:00:00',
        remarks: 'Approved',
      },
      {
        role: 'agm',
        title: 'AGM',
        status: 'approved',
        approvedBy: 'Anil Kapoor',
        approvedAt: '2026-02-07T15:30:00',
        remarks: 'Approved with lower quote',
        modifiedAmount: 25000,
      },
      {
        role: 'project_gm',
        title: 'Project GM (P&M)',
        status: 'pending',
      },
      {
        role: 'ho_admin',
        title: 'H.O. Admin',
        status: 'not_reached',
      },
      {
        role: 'ho_accountant',
        title: 'H.O. Accountant',
        status: 'not_reached',
      },
    ],
    submittedAt: '2026-02-05T16:45:00',
    status: 'pending',
  },
];

// Helper function to get requests by status
export function getBudgetRequestsByStatus(status: 'pending' | 'approved' | 'rejected'): BudgetRequest[] {
  return mockBudgetRequests.filter(req => req.status === status);
}

// Helper function to get requests for specific role (where that role needs to approve)
export function getBudgetRequestsForRole(role: string): BudgetRequest[] {
  return mockBudgetRequests.filter(req => {
    if (req.status !== 'pending') return false;
    const currentStepIndex = req.approvalSteps.findIndex(step => step.status === 'pending');
    if (currentStepIndex === -1) return false;
    return req.approvalSteps[currentStepIndex].role === role;
  });
}

// Helper function to get request by ID
export function getBudgetRequestById(id: string): BudgetRequest | undefined {
  return mockBudgetRequests.find(req => req.id === id);
}

// Helper function to get requests by executive
export function getBudgetRequestsByExecutive(executiveId: string): BudgetRequest[] {
  return mockBudgetRequests.filter(req => req.executiveId === executiveId);
}
