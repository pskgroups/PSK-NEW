import React, { createContext, useContext, useState, ReactNode } from 'react';

export type UserRole = 'SITE ACCOUNTANT ROLE' | 'PM ROLE' | 'AGM ROLE' | 'GMT ROLE' | 'P & M ROLE' | 'ERP AUDIT ROLE' | 'ADMINSTRATIVE ROLE' | 'ACCOUNTS ROLE';

export interface UserSession {
    userId: string;
    role: UserRole;
    userName: string;
}

interface AppContextType {
    userSession: UserSession | null;
    setUserSession: (session: UserSession | null) => void;
    currentTab: string;
    setCurrentTab: (tab: string) => void;
    approvalStatusFilter: 'pending' | 'approved' | 'rejected';
    setApprovalStatusFilter: (filter: 'pending' | 'approved' | 'rejected') => void;
    selectedExpenseId: string;
    setSelectedExpenseId: (id: string) => void;
    selectedProjectName: string;
    setSelectedProjectName: (name: string) => void;
    selectedProjectId: string;
    setSelectedProjectId: (id: string) => void;
    projectSelectionMode: 'budget' | 'expense';
    setProjectSelectionMode: (mode: 'budget' | 'expense') => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export default function AppProvider({ children }: { children: ReactNode }) {
    const [userSession, setUserSession] = useState<UserSession | null>(null);
    const [currentTab, setCurrentTab] = useState('dashboard');
    const [approvalStatusFilter, setApprovalStatusFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
    const [selectedExpenseId, setSelectedExpenseId] = useState('');
    const [selectedProjectName, setSelectedProjectName] = useState('Tower A Construction');
    const [selectedProjectId, setSelectedProjectId] = useState('PROJ-001');
    const [projectSelectionMode, setProjectSelectionMode] = useState<'budget' | 'expense'>('expense');

    return (
        <AppContext.Provider value={{
            userSession,
            setUserSession,
            currentTab,
            setCurrentTab,
            approvalStatusFilter,
            setApprovalStatusFilter,
            selectedExpenseId,
            setSelectedExpenseId,
            selectedProjectName,
            setSelectedProjectName,
            selectedProjectId,
            setSelectedProjectId,
            projectSelectionMode,
            setProjectSelectionMode,
        }}>
            {children}
        </AppContext.Provider>
    );
}

export function useAppContext() {
    const context = useContext(AppContext);
    if (!context) throw new Error('useAppContext must be used within AppProvider');
    return context;
}

export function getRoleDisplayName(role: UserRole): string {
    switch (role) {
        case 'SITE ACCOUNTANT ROLE': return 'Executive';
        case 'PM ROLE': return 'Project Manager';
        case 'AGM ROLE': return 'AGM';
        case 'GMT ROLE': return 'Technical GM';
        case 'P & M ROLE': return 'P&M Manager';
        case 'ERP AUDIT ROLE': return 'ERP Auditor';
        case 'ADMINSTRATIVE ROLE': return 'HO Admin';
        case 'ACCOUNTS ROLE': return 'HO Accountant';
        default: return 'User';
    }
}
