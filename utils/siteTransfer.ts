/**
 * Shared helpers for the Site-to-Site Transfer flow
 * (Inter Project Request → Inter Project Issues → Inter Project Receipt).
 */

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen',
  'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const twoDigits = (n: number): string => {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
};

const threeDigits = (n: number): string => {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return `${h ? ONES[h] + ' Hundred' : ''}${h && rest ? ' ' : ''}${rest ? twoDigits(rest) : ''}`;
};

/**
 * Amount in words using the Indian numbering system, matching the web app's
 * "Amount In Words" field — e.g. 242459 → "Rs. Two Lakh Forty Two Thousand
 * Four Hundred Fifty Nine Only".
 */
export const amountInWords = (amount: number): string => {
  const n = Math.round(Math.abs(amount));
  if (!isFinite(n)) return '';
  if (n === 0) return 'Rs. Zero Only';

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundredRest = n % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundredRest) parts.push(threeDigits(hundredRest));

  return `Rs. ${parts.join(' ')} Only`;
};

/** Financial year fragment like "26" for FY 2026-27 (Apr–Mar). */
const fyShort = (): string => {
  const d = new Date();
  const fyStartYear = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return String(fyStartYear).slice(-2);
};

/**
 * Local document numbers mirroring the web app's patterns:
 *   Request: IPRO/26/00000074 · Issue: IPI/26/PT/000095 · Receipt: IPR/26/PX/00000070
 * A millisecond-based sequence keeps locally generated numbers unique until the
 * server assigns the real sequence on sync.
 */
export const nextIstDocNo = (kind: 'request' | 'issue' | 'receipt'): string => {
  const seq = Date.now().toString().slice(-8);
  switch (kind) {
    case 'request':
      return `IPRO/${fyShort()}/${seq}`;
    case 'issue':
      return `IPI/${fyShort()}/PT/${seq.slice(-6)}`;
    case 'receipt':
      return `IPR/${fyShort()}/PX/${seq}`;
  }
};

/** Today as YYYY-MM-DD (DatePickerModal format). */
export const todayIso = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** YYYY-MM-DD → DD/MM/YYYY for display. */
export const isoToDisplay = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-');
  if (!y || !m || !d) return String(iso);
  return `${d}/${m}/${y}`;
};

/** Current date + time for CREATED_ON style fields: "dd-mm-yyyy HH:MM:SS". */
export const nowStamp = (): string => {
  const d = new Date();
  const date = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  return `${date} ${time}`;
};

export const IST_MATERIAL_TYPES = ['CONSUME MATERIAL', 'RENTAL MATERIAL'] as const;
export const IST_REQUEST_TYPES = ['GENERAL', 'RMC', 'JOB WORK'] as const;
export const IST_APPROVAL_TYPES = ['OTHERS', 'RMC'] as const;
export const IST_TRANSPORT_MODES = ['OWN VEHICLE', 'HIRED VEHICLE', 'COURIER', 'BY HAND'] as const;
export const IST_VEHICLE_TYPES = ['TRUCK', 'TIPPER', 'VAN', 'TRACTOR', 'AUTO', 'TWO WHEELER', 'OTHER'] as const;

export interface IstSite {
  projectmastid: string;
  projid: string;
  projectdesc: string;
  branchmastid: string;
  branchid: string;
}

export interface IstItem {
  ITEMMASTERID: string;
  ITEMID: string;
  ITEMDESC: string;
  UNITID: string;
}
