// Master data for the Machinery Inventory (Machine In/Out) screen.

export interface MachineMaster {
  id: string;
  code: string;
  name: string;
  category: string;
  capacity: string;
  unit: string;
}

export const MACHINE_CATEGORIES = [
  'Earthmoving',
  'Concrete',
  'Lifting',
  'Compaction',
  'Power & Welding',
  'Transport',
];

export const MACHINERY_MASTER: MachineMaster[] = [
  { id: 'M001', code: 'EXC-001', name: 'Excavator - JCB 3DX', category: 'Earthmoving', capacity: '0.9', unit: 'CuM' },
  { id: 'M002', code: 'EXC-002', name: 'Excavator - Tata Hitachi EX 210', category: 'Earthmoving', capacity: '1.2', unit: 'CuM' },
  { id: 'M003', code: 'DOZ-001', name: 'Bulldozer - CAT D6', category: 'Earthmoving', capacity: '-', unit: 'HP' },
  { id: 'M004', code: 'LDR-001', name: 'Wheel Loader - L&T Komatsu WA200', category: 'Earthmoving', capacity: '2.0', unit: 'CuM' },
  { id: 'M005', code: 'TMX-001', name: 'Transit Mixer - 6 CuM', category: 'Concrete', capacity: '6', unit: 'CuM' },
  { id: 'M006', code: 'BPM-001', name: 'Concrete Boom Pump - Schwing Stetter', category: 'Concrete', capacity: '36', unit: 'Mtr' },
  { id: 'M007', code: 'BMX-001', name: 'Batching Plant - RMC 30', category: 'Concrete', capacity: '30', unit: 'CuM/hr' },
  { id: 'M008', code: 'TCR-001', name: 'Tower Crane - Potain MC 85', category: 'Lifting', capacity: '5', unit: 'Ton' },
  { id: 'M009', code: 'MCR-001', name: 'Mobile Crane - ACE 14XW', category: 'Lifting', capacity: '14', unit: 'Ton' },
  { id: 'M010', code: 'HYD-001', name: 'Hydra Crane - 12 Ton', category: 'Lifting', capacity: '12', unit: 'Ton' },
  { id: 'M011', code: 'VBR-001', name: 'Plate Compactor - Wacker Neuson', category: 'Compaction', capacity: '-', unit: 'Nos' },
  { id: 'M012', code: 'RLR-001', name: 'Road Roller - JCB VM 116D', category: 'Compaction', capacity: '10', unit: 'Ton' },
  { id: 'M013', code: 'GEN-001', name: 'DG Set - 125 KVA', category: 'Power & Welding', capacity: '125', unit: 'KVA' },
  { id: 'M014', code: 'WLD-001', name: 'Welding Machine - Lincoln Electric', category: 'Power & Welding', capacity: '-', unit: 'Nos' },
  { id: 'M015', code: 'TRK-001', name: 'Tipper Truck - Tata 2518', category: 'Transport', capacity: '16', unit: 'Ton' },
];

export type MachineDirection = 'IN' | 'OUT';

/**
 * A single Machine In / Machine Out movement record.
 * IN captures work order, e-way bill, delivery challan, vehicle photo and start meter reading.
 * OUT captures end meter reading, exit photo and the computed usage (end - start).
 */
export interface MachineLogEntry {
  id: string;
  machineId: string;
  machineName: string;
  machineCode: string;
  direction: MachineDirection;
  date: string; // YYYY-MM-DD
  createdAt: string; // ISO timestamp, used to find the latest movement per machine

  // Machine IN
  workOrderNo?: string;
  ewayBillNo?: string;
  deliveryChallanNo?: string;
  vehiclePhotoUri?: string;
  startReading?: string;

  // Machine OUT
  endReading?: string;
  exitPhotoUri?: string;
  usage?: string;
}
