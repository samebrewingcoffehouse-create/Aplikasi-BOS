import { ComputedLineItem, ReportLineItem } from './types';

export function formatRupiah(amount: number, withPrefix = true): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  const sign = safe < 0 ? '-' : '';
  return withPrefix ? `${sign}Rp${formatted}` : `${sign}${formatted}`;
}

const SATUAN = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function convertBelowTrillion(n: number): string {
  const num = Math.floor(Math.abs(n));
  if (num === 0) return '';
  if (num < 12) return SATUAN[num];
  if (num < 20) return `${convertBelowTrillion(num - 10)} Belas`;
  if (num < 100) {
    const tens = Math.floor(num / 10);
    const rem = num % 10;
    return `${SATUAN[tens]} Puluh${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 200) {
    const rem = num - 100;
    return `Seratus${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1000) {
    const hundreds = Math.floor(num / 100);
    const rem = num % 100;
    return `${SATUAN[hundreds]} Ratus${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 2000) {
    const rem = num - 1000;
    return `Seribu${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1_000_000) {
    const thousands = Math.floor(num / 1000);
    const rem = num % 1000;
    return `${convertBelowTrillion(thousands)} Ribu${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1_000_000_000) {
    const millions = Math.floor(num / 1_000_000);
    const rem = num % 1_000_000;
    return `${convertBelowTrillion(millions)} Juta${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  if (num < 1_000_000_000_000) {
    const billions = Math.floor(num / 1_000_000_000);
    const rem = num % 1_000_000_000;
    return `${convertBelowTrillion(billions)} Miliar${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
  }
  const trillions = Math.floor(num / 1_000_000_000_000);
  const rem = num % 1_000_000_000_000;
  return `${convertBelowTrillion(trillions)} Triliun${rem ? ` ${convertBelowTrillion(rem)}` : ''}`;
}

export function terbilangIndonesia(amount: number): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  if (safe === 0) return 'Nol Rupiah';
  const prefix = safe < 0 ? 'Minus ' : '';
  const words = convertBelowTrillion(Math.abs(safe)).replace(/\s+/g, ' ').trim();
  return `${prefix}${words} Rupiah`;
}

export function extractVolumeQuantity(volumeUnit: string): number {
  if (!volumeUnit) return 1;
  const trimmed = volumeUnit.trim();
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?)/);
  if (!match) return 1;
  const parsed = parseFloat(match[1].replace(',', '.'));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 1;
}

export function isUtilityAdminFeeActivity(fields: {
  activityName?: string;
  accountName?: string;
  arkasCode?: string;
  accountCode?: string;
  paymentDescription?: string;
}): boolean {
  const combined = [
    fields.activityName,
    fields.accountName,
    fields.arkasCode,
    fields.accountCode,
    fields.paymentDescription,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!combined) return false;
  return /\binternet\b|\bwifi\b|\bindihome\b|\b(?:langganan|rekening|pembayaran|tagihan|pemakaian|iuran|jasa)\s+air\b|\bair\s+(?:bersih|minum|pdam|pam)\b|\bpdam\b|\blistrik\b|\bpln\b|\bdaya\s*(?:dan\s*)?jasa\b/i.test(
    combined
  );
}

export function computeLineItem(
  item: ReportLineItem,
  includeAdminFee = true
): ComputedLineItem {
  const quantity = extractVolumeQuantity(item.volumeUnit);
  const unitHonor = Number.isFinite(item.unitHonor) ? Math.max(0, item.unitHonor) : 0;
  const rawAdminFee = Number(item.adminFee);
  const adminFee =
    includeAdminFee && Number.isFinite(rawAdminFee) ? Math.max(0, rawAdminFee) : 0;
  const pph21 = Number.isFinite(item.pph21) ? Math.max(0, item.pph21) : 0;
  const grossAmount = Math.round(quantity * unitHonor);
  const netAmount = Math.max(0, grossAmount + adminFee - pph21);
  return {
    ...item,
    adminFee,
    quantity,
    grossAmount,
    netAmount,
  };
}

export function splitArkasCode(raw: string): {
  activityCode: string;
  activityName: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { activityCode: '', activityName: '' };
  const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)*)\s*(?:[-–]\s*)?(.*)$/);
  if (match && match[1]) {
    return {
      activityCode: match[1].trim(),
      activityName: (match[2] || '').trim(),
    };
  }
  const dashSplit = trimmed.match(/^([^\s-–]+)\s+[-–]\s+(.+)$/);
  if (dashSplit) {
    return {
      activityCode: dashSplit[1].trim(),
      activityName: dashSplit[2].trim(),
    };
  }
  return { activityCode: '', activityName: trimmed };
}

export function combineArkasCode(
  activityCode: string,
  activityName: string
): string {
  const code = (activityCode || '').trim();
  const name = (activityName || '').trim();
  return [code, name].filter(Boolean).join(' ');
}

export function splitAccountCode(raw: string): {
  accountNumber: string;
  accountName: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { accountNumber: '', accountName: '' };
  const numDash = trimmed.match(/^([0-9]+(?:\.[0-9]+)*)\s*[-–]\s*(.+)$/);
  if (numDash) {
    return {
      accountNumber: numDash[1].trim(),
      accountName: numDash[2].trim(),
    };
  }
  const numSpace = trimmed.match(/^([0-9]+(?:\.[0-9]+)+)\s+(.+)$/);
  if (numSpace) {
    return {
      accountNumber: numSpace[1].trim(),
      accountName: numSpace[2].trim(),
    };
  }
  const anyDash = trimmed.match(/^(.+?)\s+[-–]\s+(.+)$/);
  if (anyDash) {
    return {
      accountNumber: anyDash[1].trim(),
      accountName: anyDash[2].trim(),
    };
  }
  return { accountNumber: '', accountName: trimmed };
}

export function combineAccountCode(
  accountNumber: string,
  accountName: string
): string {
  const code = (accountNumber || '').trim();
  const name = (accountName || '').trim();
  if (code && name) return `${code} - ${name}`;
  return code || name;
}

export function deriveActivityShortName(arkasCode: string): string {
  const { activityName } = splitArkasCode(arkasCode);
  return activityName || arkasCode.trim();
}

export function compressImageToDataUrl(file: File, maxDimension = 200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Berkas bukan gambar yang valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia di browser.'));
          return;
        }
        ctx.clearRect(0, 0, targetWidth, targetHeight);
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        // Prefer PNG to preserve transparent backgrounds on official crests/logos
        let dataUrl = canvas.toDataURL('image/png');
        // Fallback to WebP if PNG exceeds ~120KB so Firestore doc stays lightweight
        if (dataUrl.length > 160_000) {
          dataUrl = canvas.toDataURL('image/webp', 0.85);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const LETTERHEAD_FONT_SIZES = [
  8, 9, 10, 10.5, 11, 11.5, 12, 13, 14, 15, 16, 18, 20, 22, 24,
] as const;

export const DEFAULT_LETTERHEAD_SIZES = {
  line1: 11.5,
  line2: 12,
  line3: 14,
} as const;

export function normalizeLetterheadFontSize(
  value: unknown,
  fallback: number
): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 8 || num > 24) {
    return fallback;
  }
  let closest: number = LETTERHEAD_FONT_SIZES[0];
  let minDiff = Math.abs(num - closest);
  for (const candidate of LETTERHEAD_FONT_SIZES) {
    const diff = Math.abs(num - candidate);
    if (diff < minDiff) {
      minDiff = diff;
      closest = candidate;
    }
  }
  return closest;
}

const LETTERHEAD_PRINT_SIZE_CLASSES: Record<number, string> = {
  8: 'text-[8pt]',
  9: 'text-[9pt]',
  10: 'text-[10pt]',
  10.5: 'text-[10.5pt]',
  11: 'text-[11pt]',
  11.5: 'text-[11.5pt]',
  12: 'text-[12pt]',
  13: 'text-[13pt]',
  14: 'text-[14pt]',
  15: 'text-[15pt]',
  16: 'text-[16pt]',
  18: 'text-[18pt]',
  20: 'text-[20pt]',
  22: 'text-[22pt]',
  24: 'text-[24pt]',
};

const LETTERHEAD_MINI_SIZE_CLASSES: Record<number, string> = {
  8: 'text-[7.5px]',
  9: 'text-[8px]',
  10: 'text-[9px]',
  10.5: 'text-[9.5px]',
  11: 'text-[10px]',
  11.5: 'text-[10px]',
  12: 'text-[11px]',
  13: 'text-[11.5px]',
  14: 'text-[12.5px]',
  15: 'text-[13.5px]',
  16: 'text-[14.5px]',
  18: 'text-[16px]',
  20: 'text-[18px]',
  22: 'text-[19.5px]',
  24: 'text-[21px]',
};

export function getLetterheadPrintClass(
  value: unknown,
  fallback: number
): string {
  const normalized = normalizeLetterheadFontSize(value, fallback);
  return LETTERHEAD_PRINT_SIZE_CLASSES[normalized] || 'text-[12pt]';
}

export function getLetterheadMiniClass(
  value: unknown,
  fallback: number
): string {
  const normalized = normalizeLetterheadFontSize(value, fallback);
  return LETTERHEAD_MINI_SIZE_CLASSES[normalized] || 'text-[11px]';
}
