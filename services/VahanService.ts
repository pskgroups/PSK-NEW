// Vahan API Service - Vehicle verification and details
// React Native compatible version

export interface VehicleDetails {
  registrationNumber: string;
  owner: string;
  vehicleClass: string;
  vehicleType: string;
  model: string;
  manufacturer: string;
  registrationDate: string;
  fitnessUpto: string;
  insuranceUpto: string;
  pucUpto: string;
  fuelType: string;
  cubicCapacity: string;
  seatingCapacity: string;
  vehicleColor: string;
  status: 'active' | 'expired' | 'blacklisted';
  verified: boolean;
  rcStatus: 'VALID' | 'EXPIRED' | 'SUSPENDED';
  taxValidity: string;
  permitUpto: string;
  bodyType: string;
  unladenWeight: string;
  grossWeight: string;
  engineNumber: string;
  chassisNumber: string;
}

class VahanServiceClass {
  private cache: Map<string, VehicleDetails> = new Map();

  /**
   * Verify vehicle registration via Vahan API
   * In production, this would make actual API call to Vahan/Parivahan API
   */
  async verifyVehicle(registrationNumber: string): Promise<VehicleDetails> {
    // Check cache first
    const cached = this.cache.get(registrationNumber);
    if (cached) {
      return cached;
    }

    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Mock response - In production, replace with actual Vahan API call
    const mockData: VehicleDetails = {
      registrationNumber: registrationNumber.toUpperCase(),
      owner: this.generateOwnerName(),
      vehicleClass: 'GOODS CARRIER',
      vehicleType: 'HEAVY GOODS VEHICLE',
      model: this.generateModel(),
      manufacturer: this.generateManufacturer(),
      registrationDate: this.generateDate(-3, -1),
      fitnessUpto: this.generateDate(0, 2),
      insuranceUpto: this.generateDate(0, 1),
      pucUpto: this.generateDate(0, 0.5),
      fuelType: 'DIESEL',
      cubicCapacity: '5880 CC',
      seatingCapacity: '2',
      vehicleColor: this.generateColor(),
      status: this.generateStatus(),
      verified: true,
      rcStatus: this.generateRCStatus(),
      taxValidity: this.generateDate(0, 1),
      permitUpto: this.generateDate(0, 2),
      bodyType: 'OPEN BODY',
      unladenWeight: '3500 KG',
      grossWeight: '16200 KG',
      engineNumber: this.generateEngineNumber(),
      chassisNumber: this.generateChassisNumber(),
    };

    // Cache the result
    this.cache.set(registrationNumber, mockData);

    return mockData;
  }

  /**
   * Check if vehicle is valid for material delivery
   */
  isVehicleValid(vehicle: VehicleDetails): { valid: boolean; issues: string[] } {
    const issues: string[] = [];
    const today = new Date();

    // Check fitness
    if (new Date(vehicle.fitnessUpto) < today) {
      issues.push('Fitness certificate expired');
    }

    // Check insurance
    if (new Date(vehicle.insuranceUpto) < today) {
      issues.push('Insurance expired');
    }

    // Check PUC
    if (new Date(vehicle.pucUpto) < today) {
      issues.push('PUC certificate expired');
    }

    // Check RC status
    if (vehicle.rcStatus !== 'VALID') {
      issues.push('RC is not valid');
    }

    // Check vehicle status
    if (vehicle.status === 'blacklisted') {
      issues.push('Vehicle is blacklisted');
    }

    // Check tax validity
    if (new Date(vehicle.taxValidity) < today) {
      issues.push('Road tax expired');
    }

    return {
      valid: issues.length === 0,
      issues
    };
  }

  /**
   * Get vehicle info from cache
   */
  getCachedVehicle(registrationNumber: string): VehicleDetails | null {
    return this.cache.get(registrationNumber) || null;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // Helper methods for generating mock data
  private generateOwnerName(): string {
    const names = [
      'Transport Corporation Ltd',
      'Logistics Solutions Pvt Ltd',
      'ABC Freight Carriers',
      'Express Transport Services',
      'National Logistics Co.',
      'Rajesh Kumar',
      'Suresh Transport',
      'Mahindra Logistics',
    ];
    return names[Math.floor(Math.random() * names.length)];
  }

  private generateModel(): string {
    const models = [
      'TATA LPT 2518',
      'ASHOK LEYLAND ECOMET 1215',
      'MAHINDRA BLAZO X 28',
      'EICHER PRO 6031',
      'BHARAT BENZ 1617R',
      'TATA ULTRA 1518',
    ];
    return models[Math.floor(Math.random() * models.length)];
  }

  private generateManufacturer(): string {
    const manufacturers = ['TATA', 'ASHOK LEYLAND', 'MAHINDRA', 'EICHER', 'BHARAT BENZ'];
    return manufacturers[Math.floor(Math.random() * manufacturers.length)];
  }

  private generateColor(): string {
    const colors = ['WHITE', 'YELLOW', 'BLUE', 'RED', 'GREEN'];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  private generateStatus(): 'active' | 'expired' | 'blacklisted' {
    const statuses: ('active' | 'expired' | 'blacklisted')[] = ['active', 'active', 'active', 'expired'];
    return statuses[Math.floor(Math.random() * statuses.length)];
  }

  private generateRCStatus(): 'VALID' | 'EXPIRED' | 'SUSPENDED' {
    const statuses: ('VALID' | 'EXPIRED' | 'SUSPENDED')[] = ['VALID', 'VALID', 'VALID', 'EXPIRED'];
    return statuses[Math.floor(Math.random() * statuses.length)];
  }

  private generateEngineNumber(): string {
    return `ENG${Math.random().toString(36).substr(2, 12).toUpperCase()}`;
  }

  private generateChassisNumber(): string {
    return `CHN${Math.random().toString(36).substr(2, 14).toUpperCase()}`;
  }

  private generateDate(minYears: number, maxYears: number): string {
    const today = new Date();
    const years = minYears + Math.random() * (maxYears - minYears);
    const date = new Date(today.getTime() + years * 365 * 24 * 60 * 60 * 1000);
    return date.toISOString().split('T')[0];
  }
}

export const VahanService = new VahanServiceClass();
