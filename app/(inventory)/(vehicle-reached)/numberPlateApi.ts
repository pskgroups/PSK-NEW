// Number Plate Camera/OCR API Service

export interface NumberPlateDetection {
  registrationNumber: string;
  vehicleType: '2-wheeler' | '4-wheeler';
  confidence: number;
  detectedAt: string;
}

/**
 * Simulate number plate camera detection via API
 * In production, this would call the actual camera/OCR API endpoint
 * @param imageData Base64 encoded image or image file
 * @returns Promise with detected vehicle information
 */
export const detectNumberPlate = async (imageData: string | File): Promise<NumberPlateDetection> => {
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Mock detection results for demo
  const mockDetections: Array<{ number: string; type: '2-wheeler' | '4-wheeler' }> = [
    { number: 'TN 01 AB 1234', type: '4-wheeler' },
    { number: 'TN 09 CD 5678', type: '2-wheeler' },
    { number: 'KA 05 MN 9876', type: '4-wheeler' },
    { number: 'MH 02 EF 5432', type: '4-wheeler' },
    { number: 'DL 01 XY 2345', type: '2-wheeler' },
    { number: 'TN 22 BC 7890', type: '4-wheeler' },
    { number: 'KA 03 PQ 4567', type: '2-wheeler' },
  ];

  // Randomly select a mock detection for demo purposes
  const detection = mockDetections[Math.floor(Math.random() * mockDetections.length)];

  return {
    registrationNumber: detection.number,
    vehicleType: detection.type,
    confidence: 0.85 + Math.random() * 0.14, // Random confidence between 85-99%
    detectedAt: new Date().toISOString()
  };
};

/**
 * Validate number plate format
 * @param plateNumber Registration number to validate
 * @returns boolean indicating if format is valid
 */
export const validatePlateFormat = (plateNumber: string): boolean => {
  // Indian vehicle registration format: XX DD XX DDDD or XX DD XXX DDDD
  const regex = /^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{1,4}$/;
  return regex.test(plateNumber.toUpperCase().trim());
};

/**
 * Format number plate to standard format
 * @param plateNumber Raw registration number
 * @returns Formatted registration number
 */
export const formatPlateNumber = (plateNumber: string): string => {
  const cleaned = plateNumber.replace(/\s+/g, '').toUpperCase();
  
  // Extract parts using regex
  const match = cleaned.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/);
  
  if (match) {
    const [, state, district, series, number] = match;
    return `${state} ${district} ${series} ${number}`;
  }
  
  return plateNumber.toUpperCase();
};
