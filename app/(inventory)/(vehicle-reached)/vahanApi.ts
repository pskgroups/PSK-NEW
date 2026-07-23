// Mock Vahan API Service for Vehicle Verification

export interface VahanVehicleInfo {
  registrationNumber: string;
  registrationDate: string;
  ownerName: string;
  vehicleClass: string;
  vehicleClassDescription: string;
  fuelType: string;
  makerModel: string;
  makerDescription: string;
  bodyType: string;
  color: string;
  numberOfCylinders: number;
  cubicCapacity: string;
  seatCapacity: number;
  standingCapacity: number;
  wheelbase: string;
  unladenWeight: string;
  grossVehicleWeight: string;
  rcStatus: 'Active' | 'Suspended' | 'Inactive';
  registeredAt: string;
  fitnessUpto: string;
  insuranceUpto: string;
  puccNumber: string;
  puccUpto: string;
  taxUpto: string;
  taxMode: string;
  nationalPermitNumber?: string;
  nationalPermitUpto?: string;
  statePermitNumber?: string;
  financed: boolean;
  financier?: string;
  blacklistStatus: boolean;
  nocDetails?: string;
  status: 'verified' | 'not-found' | 'pending';
}

// Mock vehicle database
const mockVehicleDatabase: { [key: string]: Partial<VahanVehicleInfo> } = {
  'TN01AB1234': {
    registrationNumber: 'TN 01 AB 1234',
    registrationDate: '15-Mar-2020',
    ownerName: 'Sample Transport Pvt Ltd',
    vehicleClass: 'HGV',
    vehicleClassDescription: 'Heavy Goods Vehicle',
    fuelType: 'Diesel',
    makerModel: 'TATA LPT 1613',
    makerDescription: 'TATA MOTORS LIMITED',
    bodyType: 'Truck (Closed Body)',
    color: 'White',
    numberOfCylinders: 4,
    cubicCapacity: '5883 CC',
    seatCapacity: 2,
    standingCapacity: 0,
    wheelbase: '4150 MM',
    unladenWeight: '3850 KG',
    grossVehicleWeight: '16500 KG',
    rcStatus: 'Active',
    registeredAt: 'CHENNAI CENTRAL RTO',
    fitnessUpto: '14-Mar-2026',
    insuranceUpto: '20-Jun-2025',
    puccNumber: 'PUC/TN01/2024/12345',
    puccUpto: '15-Mar-2025',
    taxUpto: '31-Mar-2025',
    taxMode: 'Annual',
    nationalPermitNumber: 'NP/TN/2020/5678',
    nationalPermitUpto: '14-Mar-2025',
    financed: false,
    blacklistStatus: false,
    status: 'verified'
  },
  'KA05MN9876': {
    registrationNumber: 'KA 05 MN 9876',
    registrationDate: '10-Jan-2019',
    ownerName: 'BuildTrans Logistics Pvt Ltd',
    vehicleClass: 'MGV',
    vehicleClassDescription: 'Medium Goods Vehicle',
    fuelType: 'Diesel',
    makerModel: 'ASHOK LEYLAND 1616',
    makerDescription: 'ASHOK LEYLAND LIMITED',
    bodyType: 'Truck (Open Body)',
    color: 'Blue',
    numberOfCylinders: 4,
    cubicCapacity: '5660 CC',
    seatCapacity: 2,
    standingCapacity: 0,
    wheelbase: '3800 MM',
    unladenWeight: '3200 KG',
    grossVehicleWeight: '14000 KG',
    rcStatus: 'Active',
    registeredAt: 'BANGALORE EAST RTO',
    fitnessUpto: '09-Jan-2026',
    insuranceUpto: '15-May-2025',
    puccNumber: 'PUC/KA05/2024/98765',
    puccUpto: '20-Feb-2025',
    taxUpto: '31-Mar-2025',
    taxMode: 'Annual',
    financed: true,
    financier: 'HDFC Bank Ltd',
    blacklistStatus: false,
    status: 'verified'
  },
  'MH02EF5432': {
    registrationNumber: 'MH 02 EF 5432',
    registrationDate: '22-Jul-2021',
    ownerName: 'Maharashtra Transport Corporation',
    vehicleClass: 'HGV',
    vehicleClassDescription: 'Heavy Goods Vehicle',
    fuelType: 'Diesel',
    makerModel: 'EICHER PRO 6025',
    makerDescription: 'EICHER MOTORS LIMITED',
    bodyType: 'Tanker',
    color: 'Yellow',
    numberOfCylinders: 4,
    cubicCapacity: '4850 CC',
    seatCapacity: 2,
    standingCapacity: 0,
    wheelbase: '4200 MM',
    unladenWeight: '4100 KG',
    grossVehicleWeight: '17500 KG',
    rcStatus: 'Active',
    registeredAt: 'MUMBAI WEST RTO',
    fitnessUpto: '21-Jul-2026',
    insuranceUpto: '30-Aug-2025',
    puccNumber: 'PUC/MH02/2024/54321',
    puccUpto: '10-Apr-2025',
    taxUpto: '30-Jun-2025',
    taxMode: 'Quarterly',
    nationalPermitNumber: 'NP/MH/2021/3456',
    nationalPermitUpto: '21-Jul-2026',
    financed: false,
    blacklistStatus: false,
    status: 'verified'
  }
};

// Simulate API delay
const simulateApiDelay = (ms: number = 1500): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

// Normalize vehicle number (remove spaces and convert to uppercase)
const normalizeVehicleNumber = (vehicleNumber: string): string => {
  return vehicleNumber.replace(/\s+/g, '').toUpperCase();
};

// Generate random vehicle data if not found
const generateMockVehicleData = (vehicleNumber: string): VahanVehicleInfo => {
  const makers = [
    { model: 'TATA LPT 1613', description: 'TATA MOTORS LIMITED' },
    { model: 'ASHOK LEYLAND 1616', description: 'ASHOK LEYLAND LIMITED' },
    { model: 'EICHER PRO 6025', description: 'EICHER MOTORS LIMITED' },
    { model: 'MAHINDRA BLAZO 35', description: 'MAHINDRA & MAHINDRA' },
    { model: 'BHARAT BENZ 1617', description: 'DAIMLER INDIA' }
  ];

  const bodyTypes = ['Truck (Closed Body)', 'Truck (Open Body)', 'Tanker', 'Tipper', 'Container'];
  const colors = ['White', 'Blue', 'Yellow', 'Grey', 'Red'];
  const rtos = ['CHENNAI CENTRAL RTO', 'BANGALORE EAST RTO', 'MUMBAI WEST RTO', 'DELHI SOUTH RTO', 'HYDERABAD EAST RTO'];
  const transportCompanies = [
    'Reliable Transport Pvt Ltd',
    'Swift Logistics Services',
    'Express Cargo Solutions',
    'Metro Transport Corporation',
    'City Freight Services'
  ];

  const maker = makers[Math.floor(Math.random() * makers.length)];
  
  return {
    registrationNumber: vehicleNumber,
    registrationDate: '15-Mar-2020',
    ownerName: transportCompanies[Math.floor(Math.random() * transportCompanies.length)],
    vehicleClass: 'HGV',
    vehicleClassDescription: 'Heavy Goods Vehicle',
    fuelType: 'Diesel',
    makerModel: maker.model,
    makerDescription: maker.description,
    bodyType: bodyTypes[Math.floor(Math.random() * bodyTypes.length)],
    color: colors[Math.floor(Math.random() * colors.length)],
    numberOfCylinders: 4,
    cubicCapacity: '5883 CC',
    seatCapacity: 2,
    standingCapacity: 0,
    wheelbase: '4150 MM',
    unladenWeight: `${3500 + Math.floor(Math.random() * 1000)} KG`,
    grossVehicleWeight: `${15000 + Math.floor(Math.random() * 3000)} KG`,
    rcStatus: 'Active',
    registeredAt: rtos[Math.floor(Math.random() * rtos.length)],
    fitnessUpto: '14-Mar-2026',
    insuranceUpto: '20-Jun-2025',
    puccNumber: `PUC/${vehicleNumber.substring(0, 4)}/2024/${Math.floor(Math.random() * 90000) + 10000}`,
    puccUpto: '15-Mar-2025',
    taxUpto: '31-Mar-2025',
    taxMode: 'Annual',
    nationalPermitNumber: `NP/${vehicleNumber.substring(0, 2)}/2020/${Math.floor(Math.random() * 9000) + 1000}`,
    nationalPermitUpto: '14-Mar-2025',
    financed: Math.random() > 0.5,
    financier: Math.random() > 0.5 ? 'HDFC Bank Ltd' : undefined,
    blacklistStatus: false,
    status: 'verified'
  };
};

/**
 * Verify vehicle details via Vahan API (Mock Implementation)
 * @param vehicleNumber Vehicle registration number (e.g., "TN 01 AB 1234" or "TN01AB1234")
 * @returns Promise with vehicle information
 */
export const verifyVehicle = async (vehicleNumber: string): Promise<VahanVehicleInfo> => {
  // Simulate API call delay
  await simulateApiDelay(1500);

  // Normalize input
  const normalizedNumber = normalizeVehicleNumber(vehicleNumber);

  // Check if vehicle exists in mock database
  const mockData = mockVehicleDatabase[normalizedNumber];

  if (mockData) {
    return { ...mockData, status: 'verified' } as VahanVehicleInfo;
  }

  // If not found, generate mock data for demo purposes
  const generatedData = generateMockVehicleData(vehicleNumber.toUpperCase());
  
  // Add to mock database for consistency
  mockVehicleDatabase[normalizedNumber] = generatedData;

  return generatedData;
};

/**
 * Quick vehicle validation (faster check without full details)
 * @param vehicleNumber Vehicle registration number
 * @returns Promise with basic validation status
 */
export const quickValidateVehicle = async (vehicleNumber: string): Promise<{
  valid: boolean;
  registrationNumber: string;
  message: string;
}> => {
  await simulateApiDelay(500);

  const normalizedNumber = normalizeVehicleNumber(vehicleNumber);

  // Basic format validation
  const vehicleRegex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,2}[0-9]{1,4}$/;
  
  if (!vehicleRegex.test(normalizedNumber)) {
    return {
      valid: false,
      registrationNumber: vehicleNumber,
      message: 'Invalid vehicle number format'
    };
  }

  return {
    valid: true,
    registrationNumber: vehicleNumber.toUpperCase(),
    message: 'Vehicle number format is valid'
  };
};

/**
 * Get RC status for vehicle
 * @param vehicleNumber Vehicle registration number
 * @returns Promise with RC status
 */
export const getRCStatus = async (vehicleNumber: string): Promise<{
  status: 'Active' | 'Suspended' | 'Inactive' | 'Not Found';
  reason?: string;
}> => {
  await simulateApiDelay(800);

  const normalizedNumber = normalizeVehicleNumber(vehicleNumber);
  const mockData = mockVehicleDatabase[normalizedNumber];

  if (mockData && mockData.rcStatus) {
    return {
      status: mockData.rcStatus
    };
  }

  return {
    status: 'Active'
  };
};
