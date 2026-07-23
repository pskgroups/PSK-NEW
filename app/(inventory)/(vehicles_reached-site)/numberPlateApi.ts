// Number Plate Camera/OCR API Service (Expo/RN compatible)

export interface NumberPlateDetection {
    registrationNumber: string;
    vehicleType: "2-wheeler" | "4-wheeler";
    confidence: number;
    detectedAt: string;
  }
  
  // Accept uri/base64/object for Expo compatibility
  type PlateImageInput = string | { uri: string };
  
  export const detectNumberPlate = async (_imageData: PlateImageInput): Promise<NumberPlateDetection> => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
  
    const mockDetections: Array<{ number: string; type: "2-wheeler" | "4-wheeler" }> = [
      { number: "TN 01 AB 1234", type: "4-wheeler" },
      { number: "TN 09 CD 5678", type: "2-wheeler" },
      { number: "KA 05 MN 9876", type: "4-wheeler" },
      { number: "MH 02 EF 5432", type: "4-wheeler" },
      { number: "DL 01 XY 2345", type: "2-wheeler" },
      { number: "TN 22 BC 7890", type: "4-wheeler" },
      { number: "KA 03 PQ 4567", type: "2-wheeler" },
    ];
  
    const detection = mockDetections[Math.floor(Math.random() * mockDetections.length)];
  
    return {
      registrationNumber: detection.number,
      vehicleType: detection.type,
      confidence: 0.85 + Math.random() * 0.14,
      detectedAt: new Date().toISOString(),
    };
  };
  
  export const validatePlateFormat = (plateNumber: string): boolean => {
    const regex = /^[A-Z]{2}\s?\d{1,2}\s?[A-Z]{1,3}\s?\d{1,4}$/;
    return regex.test(plateNumber.toUpperCase().trim());
  };
  
  export const formatPlateNumber = (plateNumber: string): string => {
    const cleaned = plateNumber.replace(/\s+/g, "").toUpperCase();
    const match = cleaned.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,4})$/);
  
    if (match) {
      const [, state, district, series, number] = match;
      return `${state} ${district} ${series} ${number}`;
    }
  
    return plateNumber.toUpperCase();
  };
  