// Master/reference data for the Rental Materials feature
// (Rental Work Order, Material Receipt / MRP, Material Return / CMR).

export interface RentalCategory {
  id: string;
  name: string;
}

export const RENTAL_CATEGORIES: RentalCategory[] = [
  { id: 'shuttering', name: 'Shuttering & Formwork' },
  { id: 'scaffolding', name: 'Scaffolding' },
  { id: 'centering', name: 'Centering Material' },
  { id: 'tools', name: 'Power Tools' },
  { id: 'safety', name: 'Safety Equipment' },
  { id: 'generator', name: 'Generators & DG Sets' },
];

export interface RentalItem {
  id: string;
  name: string;
  category: string; // RentalCategory id
  unit: string;
  ratePerDay: number;
  missingReplacementCost: number;
}

export const RENTAL_ITEMS: RentalItem[] = [
  { id: 'RI001', name: 'Shuttering Plate - 2x2 ft', category: 'shuttering', unit: 'Nos', ratePerDay: 4, missingReplacementCost: 650 },
  { id: 'RI002', name: 'Shuttering Plate - 2x3 ft', category: 'shuttering', unit: 'Nos', ratePerDay: 5, missingReplacementCost: 850 },
  { id: 'RI003', name: 'Prop / Jack (Adjustable)', category: 'centering', unit: 'Nos', ratePerDay: 6, missingReplacementCost: 1200 },
  { id: 'RI004', name: 'H-Frame Scaffolding', category: 'scaffolding', unit: 'Nos', ratePerDay: 8, missingReplacementCost: 2200 },
  { id: 'RI005', name: 'Cross Brace', category: 'scaffolding', unit: 'Nos', ratePerDay: 3, missingReplacementCost: 450 },
  { id: 'RI006', name: 'Base Plate', category: 'scaffolding', unit: 'Nos', ratePerDay: 2, missingReplacementCost: 300 },
  { id: 'RI007', name: 'Ply Sheet - 12mm', category: 'shuttering', unit: 'Nos', ratePerDay: 10, missingReplacementCost: 1400 },
  { id: 'RI008', name: 'Steel Span / Centering Sheet', category: 'centering', unit: 'Nos', ratePerDay: 7, missingReplacementCost: 1600 },
  { id: 'RI009', name: 'Concrete Vibrator (Needle)', category: 'tools', unit: 'Nos', ratePerDay: 350, missingReplacementCost: 9500 },
  { id: 'RI010', name: 'Diesel Generator - 62.5 KVA', category: 'generator', unit: 'Nos', ratePerDay: 2200, missingReplacementCost: 850000 },
  { id: 'RI011', name: 'Full Body Safety Harness', category: 'safety', unit: 'Nos', ratePerDay: 25, missingReplacementCost: 2800 },
  { id: 'RI012', name: 'Safety Net', category: 'safety', unit: 'SqM', ratePerDay: 4, missingReplacementCost: 550 },
];

export const RENTAL_PARTY_NAMES: string[] = [
  'Shree Balaji Scaffolding & Shuttering',
  'Rajlaxmi Centering Rentals',
  'Om Sai Construction Equipments',
  'Metro Formwork Solutions',
  'Ganesh Rental Services',
];

export interface RentalWorkOrderLineItem {
  itemId: string;
  category: string;
  approxQty: number;
  ratePerDay: number;
  missingReplacementCost: number;
}

export interface RentalWorkOrder {
  id: string;
  woNumber: string;
  date: string; // YYYY-MM-DD
  party: string;
  project: string;
  siteAddress: string;
  contactPerson: string;
  contactNumber: string;
  rentDurationDays: number;
  items: RentalWorkOrderLineItem[];
}

export const SAMPLE_RENTAL_WORK_ORDERS: RentalWorkOrder[] = [
  {
    id: 'RWO001',
    woNumber: 'RWO-2026-001',
    date: '2026-06-15',
    party: 'Shree Balaji Scaffolding & Shuttering',
    project: 'Skyline Residency - Tower B',
    siteAddress: 'Plot 14, Sector 21, Kharghar, Navi Mumbai',
    contactPerson: 'Vikas Patil',
    contactNumber: '9820011234',
    rentDurationDays: 90,
    items: [
      { itemId: 'RI001', category: 'shuttering', approxQty: 500, ratePerDay: 4, missingReplacementCost: 650 },
      { itemId: 'RI004', category: 'scaffolding', approxQty: 200, ratePerDay: 8, missingReplacementCost: 2200 },
      { itemId: 'RI003', category: 'centering', approxQty: 150, ratePerDay: 6, missingReplacementCost: 1200 },
    ],
  },
  {
    id: 'RWO002',
    woNumber: 'RWO-2026-002',
    date: '2026-07-01',
    party: 'Rajlaxmi Centering Rentals',
    project: 'Greenfield IT Park - Block C',
    siteAddress: 'Hinjewadi Phase 2, Pune',
    contactPerson: 'Suresh Deshmukh',
    contactNumber: '9822045678',
    rentDurationDays: 60,
    items: [
      { itemId: 'RI007', category: 'shuttering', approxQty: 300, ratePerDay: 10, missingReplacementCost: 1400 },
      { itemId: 'RI008', category: 'centering', approxQty: 120, ratePerDay: 7, missingReplacementCost: 1600 },
    ],
  },
  {
    id: 'RWO003',
    woNumber: 'RWO-2026-003',
    date: '2026-07-10',
    party: 'Om Sai Construction Equipments',
    project: 'Riverside Mall Extension',
    siteAddress: 'NH-48, near Toll Plaza, Vadodara',
    contactPerson: 'Ashok Rana',
    contactNumber: '9925567890',
    rentDurationDays: 45,
    items: [
      { itemId: 'RI010', category: 'generator', approxQty: 2, ratePerDay: 2200, missingReplacementCost: 850000 },
      { itemId: 'RI011', category: 'safety', approxQty: 40, ratePerDay: 25, missingReplacementCost: 2800 },
    ],
  },
];
