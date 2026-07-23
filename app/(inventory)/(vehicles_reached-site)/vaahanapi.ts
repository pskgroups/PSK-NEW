// Mock Vahan API Service for Vehicle Verification (Expo/RN compatible)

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
    rcStatus: "Active" | "Suspended" | "Inactive";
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
    status: "verified" | "not-found" | "pending";
  }
  
  const mockVehicleDatabase: Record<string, Partial<VahanVehicleInfo>> = {
    TN01AB1234: {
      registrationNumber: "TN 01 AB 1234",
      registrationDate: "15-Mar-2020",
      ownerName: "Sample Transport Pvt Ltd",
      vehicleClass: "HGV",
      vehicleClassDescription: "Heavy Goods Vehicle",
      fuelType: "Diesel",
      makerModel: "TATA LPT 1613",
      makerDescription: "TATA MOTORS LIMITED",
      bodyType: "Truck (Closed Body)",
      color: "White",
      numberOfCylinders: 4,
      cubicCapacity: "5883 CC",
      seatCapacity: 2,
      standingCapacity: 0,
      wheelbase: "4150 MM",
      unladenWeight: "3850 KG",
      grossVehicleWeight: "16500 KG",
      rcStatus: "Active",
      registeredAt: "CHENNAI CENTRAL RTO",
      fitnessUpto: "14-Mar-2026",
      insuranceUpto: "20-Jun-2025",
      puccNumber: "PUC/TN01/2024/12345",
      puccUpto: "15-Mar-2025",
      taxUpto: "31-Mar-2025",
      taxMode: "Annual",
      nationalPermitNumber: "NP/TN/2020/5678",
      nationalPermitUpto: "14-Mar-2025",
      financed: false,
      blacklistStatus: false,
      status: "verified",
    },
  };
  
  const simulateApiDelay = (ms = 1500): Promise<void> =>
    new Promise((resolve) => setTimeout(resolve, ms));
  
  const normalizeVehicleNumber = (vehicleNumber: string): string =>
    vehicleNumber.replace(/\s+/g, "").toUpperCase();
  
  const generateMockVehicleData = (vehicleNumber: string): VahanVehicleInfo => {
    const makers = [
      { model: "TATA LPT 1613", description: "TATA MOTORS LIMITED" },
      { model: "ASHOK LEYLAND 1616", description: "ASHOK LEYLAND LIMITED" },
      { model: "EICHER PRO 6025", description: "EICHER MOTORS LIMITED" },
      { model: "MAHINDRA BLAZO 35", description: "MAHINDRA & MAHINDRA" },
    ];
  
    const maker = makers[Math.floor(Math.random() * makers.length)];
  
    return {
      registrationNumber: vehicleNumber,
      registrationDate: "15-Mar-2020",
      ownerName: "Reliable Transport Pvt Ltd",
      vehicleClass: "HGV",
      vehicleClassDescription: "Heavy Goods Vehicle",
      fuelType: "Diesel",
      makerModel: maker.model,
      makerDescription: maker.description,
      bodyType: "Truck (Closed Body)",
      color: "White",
      numberOfCylinders: 4,
      cubicCapacity: "5883 CC",
      seatCapacity: 2,
      standingCapacity: 0,
      wheelbase: "4150 MM",
      unladenWeight: `${3500 + Math.floor(Math.random() * 1000)} KG`,
      grossVehicleWeight: `${15000 + Math.floor(Math.random() * 3000)} KG`,
      rcStatus: "Active",
      registeredAt: "CHENNAI CENTRAL RTO",
      fitnessUpto: "14-Mar-2026",
      insuranceUpto: "20-Jun-2025",
      puccNumber: `PUC/${vehicleNumber.substring(0, 4)}/2024/12345`,
      puccUpto: "15-Mar-2025",
      taxUpto: "31-Mar-2025",
      taxMode: "Annual",
      nationalPermitNumber: `NP/${vehicleNumber.substring(0, 2)}/2020/5678`,
      nationalPermitUpto: "14-Mar-2025",
      financed: false,
      blacklistStatus: false,
      status: "verified",
    };
  };
  
  export const verifyVehicle = async (vehicleNumber: string): Promise<VahanVehicleInfo> => {
    await simulateApiDelay(1500);
    const normalizedNumber = normalizeVehicleNumber(vehicleNumber);
    const mockData = mockVehicleDatabase[normalizedNumber];
  
    if (mockData) {
      return { ...mockData, status: "verified" } as VahanVehicleInfo;
    }
  
    const generatedData = generateMockVehicleData(vehicleNumber.toUpperCase());
    mockVehicleDatabase[normalizedNumber] = generatedData;
    return generatedData;
  };
  
  export const quickValidateVehicle = async (
    vehicleNumber: string
  ): Promise<{
    valid: boolean;
    registrationNumber: string;
    message: string;
  }> => {
    await simulateApiDelay(500);
    const normalizedNumber = normalizeVehicleNumber(vehicleNumber);
    const vehicleRegex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,2}[0-9]{1,4}$/;
  
    if (!vehicleRegex.test(normalizedNumber)) {
      return {
        valid: false,
        registrationNumber: vehicleNumber,
        message: "Invalid vehicle number format",
      };
    }
  
    return {
      valid: true,
      registrationNumber: vehicleNumber.toUpperCase(),
      message: "Vehicle number format is valid",
    };
  };
  
  export const getRCStatus = async (
    vehicleNumber: string
  ): Promise<{
    status: "Active" | "Suspended" | "Inactive" | "Not Found";
    reason?: string;
  }> => {
    await simulateApiDelay(800);
    const normalizedNumber = normalizeVehicleNumber(vehicleNumber);
    const mockData = mockVehicleDatabase[normalizedNumber];
  
    if (mockData?.rcStatus) {
      return { status: mockData.rcStatus };
    }
  
    return { status: "Active" };
  };
  