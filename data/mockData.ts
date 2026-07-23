import { ModuleType } from '../types';


export interface ModuleConfig {
  id: ModuleType;
  name: string;
  iconName: string;
  color: string;
  bgColor: string;
}

export const modules: ModuleConfig[] = [
  {
    id: 'BILL',
    name: 'Bill Track',
    iconName: 'FileText',
    color: '#004080',
    bgColor: '#E6F2FF',
  },
  {
    id: 'INVENTORY',
    name: 'Inventory',
    iconName: 'Package',
    color: '#0066CC',
    bgColor: '#E0F2FE',
  },
  {
    id: 'WORKFORCE',
    name: 'Workforce',
    iconName: 'Users',
    color: '#00A86B',
    bgColor: '#E6F9F0',
  },
  {
    id: 'SITE EXPENSES',
    name: 'Expenses',
    iconName: 'Receipt',
    color: '#F5A623',
    bgColor: '#FFF4E6',
  },
  {
    id: 'TENDER',
    name: 'Tender',
    iconName: 'ClipboardList',
    color: '#9B59B6',
    bgColor: '#F4E6FF',
  },
  {
    id: 'EMPLOYEE_SELF_SERVICE',
    name: 'Employee Self Service',
    iconName: 'User',
    color: '#DC3545',
    bgColor: '#FFE5E5',
  },
];

export const escalationReasons = [
  'Excessive delay in processing',
  'Lack of response from department',
  'Urgent payment required',
  'Procedural issues',
  'Documentation problems',
  'Other'
];