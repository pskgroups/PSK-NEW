// Master/reference data for the Agency Based Inventory feature
// (Agency Material Receipt — Item / Document / Vehicle / Approval details).
//
// This is sample/mock data used to drive the Agency Material Receipt screen
// until the real backend queries are wired up.

/* ============================================================
   COMPANY / SUPPLIER-AGENCY / WAREHOUSE / CURRENCY (header)
============================================================ */

export interface Company {
  id: string;
  name: string;
  gstin: string;
}

export const COMPANIES: Company[] = [
  { id: 'C001', name: 'PSK Constructions Pvt Ltd', gstin: '27AABCP1234K1Z5' },
  { id: 'C002', name: 'PSK Infra Developers Ltd', gstin: '24AABCP9876L1Z2' },
  { id: 'C003', name: 'PSK Realty & Estates LLP', gstin: '29AABCP4567M1Z8' },
];

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  companyId: string;
}

export const WAREHOUSES: Warehouse[] = [
  { id: 'WH001', name: 'Central Store - Kharghar', location: 'Sector 21, Navi Mumbai', companyId: 'C001' },
  { id: 'WH002', name: 'Site Store - Hinjewadi', location: 'Phase 2, Pune', companyId: 'C001' },
  { id: 'WH003', name: 'Main Godown - Vadodara', location: 'NH-48, Vadodara', companyId: 'C002' },
  { id: 'WH004', name: 'Yard Store - Ahmedabad', location: 'Sarkhej, Ahmedabad', companyId: 'C003' },
];

export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

export const CURRENCIES: Currency[] = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
];

/* ============================================================
   AGENCIES (suppliers)
============================================================ */

export interface Agency {
  id: string;
  name: string;
  code: string;
  contactPerson: string;
  contactNumber: string;
  gstin: string;
  address: string;
}

export const AGENCIES: Agency[] = [
  {
    id: 'AG001',
    name: 'Shree Manpower & Labour Services',
    code: 'AGN-001',
    contactPerson: 'Ramesh Gupta',
    contactNumber: '9820011234',
    gstin: '27AASFS1234N1Z9',
    address: 'Shop 12, APMC Market, Vashi, Navi Mumbai',
  },
  {
    id: 'AG002',
    name: 'Krishna Civil Contractors',
    code: 'AGN-002',
    contactPerson: 'Suresh Yadav',
    contactNumber: '9822045678',
    gstin: '27AAKCC5678P1Z4',
    address: 'Plot 8, MIDC, Chakan, Pune',
  },
  {
    id: 'AG003',
    name: 'Balaji Material Suppliers',
    code: 'AGN-003',
    contactPerson: 'Mahesh Patel',
    contactNumber: '9925567890',
    gstin: '24AABFB4567Q1Z1',
    address: 'GIDC Estate, Makarpura, Vadodara',
  },
  {
    id: 'AG004',
    name: 'Ganpati Handling & Logistics',
    code: 'AGN-004',
    contactPerson: 'Dinesh Sharma',
    contactNumber: '9909988776',
    gstin: '24AACFG7788R1Z6',
    address: 'Ring Road, Sarkhej, Ahmedabad',
  },
];

/* ============================================================
   AGENCY WORK ORDERS
============================================================ */

export interface AgencyWorkOrderLineItem {
  itemId: string;
  orderedQty: number;
  receivedQty: number; // already received so far
  rate: number;
}

export interface AgencyWorkOrder {
  id: string;
  woNumber: string;
  date: string; // YYYY-MM-DD
  agencyId: string;
  project: string;
  siteAddress: string;
  currency: string; // Currency code
  items: AgencyWorkOrderLineItem[];
}

export const AGENCY_WORK_ORDERS: AgencyWorkOrder[] = [
  {
    id: 'AWO001',
    woNumber: 'AWO-2026-001',
    date: '2026-06-20',
    agencyId: 'AG001',
    project: 'Skyline Residency - Tower B',
    siteAddress: 'Plot 14, Sector 21, Kharghar, Navi Mumbai',
    currency: 'INR',
    items: [
      { itemId: 'IT001', orderedQty: 500, receivedQty: 120, rate: 385 },
      { itemId: 'IT002', orderedQty: 300, receivedQty: 0, rate: 62 },
      { itemId: 'IT005', orderedQty: 80, receivedQty: 20, rate: 245 },
    ],
  },
  {
    id: 'AWO002',
    woNumber: 'AWO-2026-002',
    date: '2026-07-02',
    agencyId: 'AG002',
    project: 'Greenfield IT Park - Block C',
    siteAddress: 'Hinjewadi Phase 2, Pune',
    currency: 'INR',
    items: [
      { itemId: 'IT003', orderedQty: 1000, receivedQty: 400, rate: 48 },
      { itemId: 'IT004', orderedQty: 250, receivedQty: 50, rate: 520 },
    ],
  },
  {
    id: 'AWO003',
    woNumber: 'AWO-2026-003',
    date: '2026-07-12',
    agencyId: 'AG003',
    project: 'Riverside Mall Extension',
    siteAddress: 'NH-48, near Toll Plaza, Vadodara',
    currency: 'INR',
    items: [
      { itemId: 'IT006', orderedQty: 150, receivedQty: 0, rate: 1250 },
      { itemId: 'IT007', orderedQty: 60, receivedQty: 10, rate: 2800 },
    ],
  },
];

/* ============================================================
   ITEMS
============================================================ */

export interface AgencyItem {
  id: string;
  name: string;
  code: string;
  unit: string;
  hsnCode: string;
  gstPercent: number;
}

export const AGENCY_ITEMS: AgencyItem[] = [
  { id: 'IT001', name: 'OPC Cement 53 Grade', code: 'CEM-53', unit: 'Bags', hsnCode: '2523', gstPercent: 28 },
  { id: 'IT002', name: 'River Sand (fine)', code: 'SND-RV', unit: 'CFT', hsnCode: '2505', gstPercent: 5 },
  { id: 'IT003', name: 'Red Bricks - Class A', code: 'BRK-RA', unit: 'Nos', hsnCode: '6904', gstPercent: 12 },
  { id: 'IT004', name: 'TMT Steel Bar 12mm', code: 'STL-12', unit: 'Kg', hsnCode: '7214', gstPercent: 18 },
  { id: 'IT005', name: 'Crushed Aggregate 20mm', code: 'AGG-20', unit: 'CFT', hsnCode: '2517', gstPercent: 5 },
  { id: 'IT006', name: 'Ready Mix Concrete M25', code: 'RMC-25', unit: 'CuM', hsnCode: '3824', gstPercent: 18 },
  { id: 'IT007', name: 'Structural Steel Section', code: 'STL-ST', unit: 'Kg', hsnCode: '7216', gstPercent: 18 },
];

/* ============================================================
   VEHICLE REGISTRY
============================================================ */

export interface VehicleRegistryEntry {
  id: string;
  registrationNumber: string;
  vehicleType: string;
  ownerName: string;
  driverName: string;
  driverPhone: string;
  capacity: string;
}

export const VEHICLE_REGISTRY: VehicleRegistryEntry[] = [
  {
    id: 'VR001',
    registrationNumber: 'MH12 AB 3456',
    vehicleType: 'Tipper (10 Wheeler)',
    ownerName: 'Shree Manpower & Labour Services',
    driverName: 'Prakash More',
    driverPhone: '9876500011',
    capacity: '16 Ton',
  },
  {
    id: 'VR002',
    registrationNumber: 'MH14 CD 7890',
    vehicleType: 'Truck (6 Wheeler)',
    ownerName: 'Krishna Civil Contractors',
    driverName: 'Sunil Jadhav',
    driverPhone: '9876500022',
    capacity: '9 Ton',
  },
  {
    id: 'VR003',
    registrationNumber: 'GJ06 EF 1234',
    vehicleType: 'Transit Mixer',
    ownerName: 'Balaji Material Suppliers',
    driverName: 'Amit Chauhan',
    driverPhone: '9876500033',
    capacity: '6 CuM',
  },
  {
    id: 'VR004',
    registrationNumber: 'GJ01 GH 5678',
    vehicleType: 'Trailer',
    ownerName: 'Ganpati Handling & Logistics',
    driverName: 'Vijay Solanki',
    driverPhone: '9876500044',
    capacity: '25 Ton',
  },
];

/* ============================================================
   APPROVAL LEVELS
============================================================ */

export interface ApprovalLevel {
  level: number;
  role: string;
  approverName: string;
  status: 'pending' | 'approved' | 'rejected';
}

export const APPROVAL_LEVELS: ApprovalLevel[] = [
  { level: 1, role: 'Site Store Keeper', approverName: 'Nitin Kulkarni', status: 'approved' },
  { level: 2, role: 'Project Engineer', approverName: 'Rahul Deshpande', status: 'pending' },
  { level: 3, role: 'Project Manager', approverName: 'Anil Mehta', status: 'pending' },
  { level: 4, role: 'Head - Procurement', approverName: 'Sanjay Verma', status: 'pending' },
];
