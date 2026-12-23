import {
  ArchivedSpjReport,
  ComputedLineItem,
  KwitansiConfig,
  KwitansiDensity,
  KwitansiHeaderMode,
  KwitansiSignatureLayout,
  KwitansiStyle,
  ReportLineItem,
  SignatureTransform,
  SpjReportDraft,
} from './types';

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

const INDONESIAN_MONTH_PATTERNS: { month: number; pattern: RegExp }[] = [
  { month: 1, pattern: /\b(?:januari|jan)\b/i },
  { month: 2, pattern: /\b(?:februari|pebruari|feb|peb)\b/i },
  { month: 3, pattern: /\b(?:maret|mar)\b/i },
  { month: 4, pattern: /\b(?:april|apr)\b/i },
  { month: 5, pattern: /\bmei\b/i },
  { month: 6, pattern: /\b(?:juni|jun)\b/i },
  { month: 7, pattern: /\b(?:juli|jul)\b/i },
  { month: 8, pattern: /\b(?:agustus|agu|agt|ags)\b/i },
  { month: 9, pattern: /\b(?:september|sept|sep)\b/i },
  { month: 10, pattern: /\b(?:oktober|okt)\b/i },
  { month: 11, pattern: /\b(?:november|nopember|nov|nop)\b/i },
  { month: 12, pattern: /\b(?:desember|des)\b/i },
];

function extractMonthAndYearFromText(text: string): {
  month: number | null;
  year: string | null;
} {
  const clean = (text || '').trim();
  if (!clean) return { month: null, year: null };

  const yearMatch = clean.match(/\b(20\d{2}|19\d{2})\b/);
  const year = yearMatch ? yearMatch[1] : null;

  for (const entry of INDONESIAN_MONTH_PATTERNS) {
    if (entry.pattern.test(clean)) {
      return { month: entry.month, year };
    }
  }

  const dmyMatch = clean.match(/\b\d{1,2}[/-](\d{1,2})[/-](20\d{2})\b/);
  if (dmyMatch) {
    const parsedMonth = Number(dmyMatch[1]);
    if (parsedMonth >= 1 && parsedMonth <= 12) {
      return { month: parsedMonth, year: dmyMatch[2] };
    }
  }

  const ymdMatch = clean.match(/\b(20\d{2})[/-](\d{1,2})[/-]\d{1,2}\b/);
  if (ymdMatch) {
    const parsedMonth = Number(ymdMatch[2]);
    if (parsedMonth >= 1 && parsedMonth <= 12) {
      return { month: parsedMonth, year: ymdMatch[1] };
    }
  }

  return { month: null, year };
}

export function extractReportMonthKey(
  report: Pick<SpjReportDraft, 'periodStage' | 'placeAndDate' | 'fiscalYear'>
): string {
  const fromPeriod = extractMonthAndYearFromText(report.periodStage);
  const fromDate = extractMonthAndYearFromText(report.placeAndDate);

  const month = fromPeriod.month ?? fromDate.month;
  const year =
    fromPeriod.year ??
    fromDate.year ??
    (report.fiscalYear || '').trim().slice(0, 10);

  if (month !== null) {
    const monthStr = String(month).padStart(2, '0');
    return `${year || '0000'}-${monthStr}`;
  }

  const fallbackPeriod = (report.periodStage || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return `raw:${year || '0000'}:${fallbackPeriod}`;
}

const INDONESIAN_MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatReportMonthLabel(monthKey: string): string {
  const ymMatch = monthKey.match(/^(\d{4})-(\d{2})$/);
  if (ymMatch) {
    const year = ymMatch[1];
    const monthIdx = Number(ymMatch[2]) - 1;
    const monthName = INDONESIAN_MONTH_NAMES[monthIdx];
    if (monthName) {
      return year === '0000' ? monthName : `${monthName} ${year}`;
    }
  }
  if (monthKey.startsWith('raw:')) {
    const parts = monthKey.split(':');
    const year = parts[1] && parts[1] !== '0000' ? parts[1] : '';
    const period = parts.slice(2).join(':').trim();
    if (period && year) return `${period} (${year})`;
    return period || year || 'Periode Lainnya';
  }
  return monthKey || 'Periode Lainnya';
}

export function isSameArchiveActivity(
  a: Pick<
    SpjReportDraft,
    'activityId' | 'activityCode' | 'activityName' | 'arkasCode'
  >,
  b: Pick<
    SpjReportDraft,
    'activityId' | 'activityCode' | 'activityName' | 'arkasCode'
  >
): boolean {
  const codeA = (a.activityCode || '').trim().toLowerCase();
  const codeB = (b.activityCode || '').trim().toLowerCase();
  const nameA = (a.activityName || '').trim().toLowerCase();
  const nameB = (b.activityName || '').trim().toLowerCase();
  const arkasA = (a.arkasCode || '').trim().toLowerCase();
  const arkasB = (b.arkasCode || '').trim().toLowerCase();

  if (codeA && codeB && nameA && nameB) {
    return codeA === codeB && nameA === nameB;
  }
  if (arkasA && arkasB) {
    return arkasA === arkasB;
  }
  if (nameA && nameB) {
    return nameA === nameB;
  }
  return Boolean(a.activityId && b.activityId && a.activityId === b.activityId);
}

export function findMatchingSameMonthArchive(
  draft: SpjReportDraft,
  archives: ArchivedSpjReport[]
): ArchivedSpjReport | null {
  const draftMonthKey = extractReportMonthKey(draft);

  const exactIdSameMonth = archives.find(
    (arc) =>
      arc.id === draft.id &&
      extractReportMonthKey(arc) === draftMonthKey &&
      (isSameArchiveActivity(draft, arc) ||
        (Boolean(draft.activityId) && draft.activityId === arc.activityId))
  );
  if (exactIdSameMonth) {
    return exactIdSameMonth;
  }

  const sameActivityAndMonth = archives.find(
    (arc) =>
      extractReportMonthKey(arc) === draftMonthKey &&
      isSameArchiveActivity(draft, arc)
  );
  return sameActivityAndMonth ?? null;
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

type SupportedRasterMime = 'image/png' | 'image/jpeg' | 'image/webp';

function encodeIfSupported(
  canvas: HTMLCanvasElement,
  mimeType: SupportedRasterMime,
  quality?: number
): { dataUrl: string; mimeType: SupportedRasterMime } | null {
  const dataUrl =
    typeof quality === 'number'
      ? canvas.toDataURL(mimeType, quality)
      : canvas.toDataURL(mimeType);
  if (!dataUrl.startsWith(`data:${mimeType};`)) {
    return null;
  }
  return { dataUrl, mimeType };
}

function pickSmallerCandidate<T extends { dataUrl: string }>(
  current: T | null,
  next: T | null
): T | null {
  if (!next) return current;
  if (!current) return next;
  return next.dataUrl.length < current.dataUrl.length ? next : current;
}

const TARGET_LOGO_DATA_URL_LENGTH = 80_000;
const MAX_LOGO_DATA_URL_LENGTH = 160_000;

export function compressImageToDataUrl(file: File, maxDimension = 200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Berkas bukan gambar yang valid.'));
      img.onload = () => {
        const dims = Array.from(
          new Set([maxDimension, Math.min(maxDimension, 160)])
        );
        let best: { dataUrl: string; mimeType: SupportedRasterMime } | null =
          null;

        for (const dim of dims) {
          const scale = Math.min(1, dim / Math.max(img.width, img.height));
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

          // Compare transparent WebP and PNG to preserve crest transparency while minimizing size
          const webpCandidate = encodeIfSupported(canvas, 'image/webp', 0.82);
          const pngCandidate = encodeIfSupported(canvas, 'image/png');
          best = pickSmallerCandidate(best, webpCandidate);
          best = pickSmallerCandidate(best, pngCandidate);

          if (best && best.dataUrl.length <= TARGET_LOGO_DATA_URL_LENGTH) {
            resolve(best.dataUrl);
            return;
          }
        }

        if (best && best.dataUrl.length <= MAX_LOGO_DATA_URL_LENGTH) {
          resolve(best.dataUrl);
          return;
        }

        // Last-resort JPEG fallback on white background to keep Firestore doc compact
        const fallbackDim = Math.min(maxDimension, 160);
        const scale = Math.min(
          1,
          fallbackDim / Math.max(img.width, img.height)
        );
        const targetWidth = Math.max(1, Math.round(img.width * scale));
        const targetHeight = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const jpegCandidate = encodeIfSupported(canvas, 'image/jpeg', 0.8);
          best = pickSmallerCandidate(best, jpegCandidate);
        }

        if (best) {
          resolve(best.dataUrl);
          return;
        }
        reject(new Error('Gagal mengompresi gambar logo.'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const TARGET_SIGNATURE_DATA_URL_LENGTH = 80_000;
export const MAX_SIGNATURE_DATA_URL_LENGTH = 150_000;

export function compressSignatureToDataUrl(
  file: File,
  maxDimension = 360
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas tanda tangan.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () =>
        reject(new Error('Berkas tanda tangan bukan gambar yang valid.'));
      img.onload = () => {
        const dims = Array.from(new Set([maxDimension, 280, 220]));
        let bestTransparent: {
          dataUrl: string;
          mimeType: SupportedRasterMime;
        } | null = null;
        let bestJpeg: { dataUrl: string; mimeType: SupportedRasterMime } | null =
          null;

        for (const dim of dims) {
          const scale = Math.min(1, dim / Math.max(img.width, img.height));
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

          const webpCandidate = encodeIfSupported(canvas, 'image/webp', 0.82);
          const pngCandidate = encodeIfSupported(canvas, 'image/png');
          bestTransparent = pickSmallerCandidate(bestTransparent, webpCandidate);
          bestTransparent = pickSmallerCandidate(bestTransparent, pngCandidate);

          if (
            bestTransparent &&
            bestTransparent.dataUrl.length <= TARGET_SIGNATURE_DATA_URL_LENGTH
          ) {
            resolve(bestTransparent.dataUrl);
            return;
          }

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
          const jpegCandidate = encodeIfSupported(canvas, 'image/jpeg', 0.78);
          bestJpeg = pickSmallerCandidate(bestJpeg, jpegCandidate);
        }

        const bestOverall = pickSmallerCandidate(bestTransparent, bestJpeg);
        if (
          bestOverall &&
          bestOverall.dataUrl.length <= MAX_SIGNATURE_DATA_URL_LENGTH
        ) {
          resolve(bestOverall.dataUrl);
          return;
        }

        reject(
          new Error(
            'Ukuran gambar tanda tangan terlalu besar. Gunakan gambar PNG/JPG yang lebih ringkas.'
          )
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const DEFAULT_SIGNATURE_CONFIG: SignatureTransform = {
  visible: true,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function normalizeSignatureConfig(
  raw?: Partial<SignatureTransform> | null
): SignatureTransform {
  return {
    visible: typeof raw?.visible === 'boolean' ? raw.visible : true,
    scale: Number(clampNumber(raw?.scale, 0.4, 2.5, 1).toFixed(2)),
    offsetX: Math.round(clampNumber(raw?.offsetX, -100, 100, 0)),
    offsetY: Math.round(clampNumber(raw?.offsetY, -80, 80, 0)),
  };
}

export const KWITANSI_TITLE_PRESETS = [
  'KWITANSI PENGELUARAN',
  'KWITANSI',
  'BUKTI PENGELUARAN KAS',
] as const;

export const DEFAULT_KWITANSI_CONFIG: KwitansiConfig = {
  title: 'KWITANSI PENGELUARAN',
  receiptNumber: '',
  style: 'standard',
  headerMode: 'school_only',
  density: 'normal',
  signatureLayout: 'kepsek_bendahara',
  customReceivedFrom: '',
  principalHeading: 'Mengetahui,',
  treasurerHeading: '',
  recipientHeading: 'Yang Menerima,',
  customRecipientName: '',
  customRecipientNip: '',
  showArkasCode: true,
  showAccountCode: true,
  showFiscalMeta: false,
  showTaxBreakdown: false,
  showMateraiBox: false,
  showCutLine: false,
};

export const STORAGE_KEY_KWITANSI_DEFAULTS = 'bosp_kwitansi_defaults_v1';

export function normalizeKwitansiConfig(
  raw?: Partial<KwitansiConfig> | null
): KwitansiConfig {
  const validStyle = (v: unknown): KwitansiStyle =>
    v === 'framed' || v === 'compact' ? v : 'standard';
  const validHeader = (v: unknown): KwitansiHeaderMode =>
    v === 'letterhead' ? 'letterhead' : 'school_only';
  const validDensity = (v: unknown): KwitansiDensity =>
    v === 'compact' || v === 'spacious' ? v : 'normal';
  const validSigLayout = (v: unknown): KwitansiSignatureLayout =>
    v === 'three_columns' || v === 'kepsek_penerima' ? v : 'kepsek_bendahara';

  const cleanStr = (v: unknown, maxLen: number, fallback: string): string =>
    typeof v === 'string' ? v.slice(0, maxLen) : fallback;

  return {
    title: cleanStr(raw?.title, 100, DEFAULT_KWITANSI_CONFIG.title),
    receiptNumber: cleanStr(raw?.receiptNumber, 80, ''),
    style: validStyle(raw?.style),
    headerMode: validHeader(raw?.headerMode),
    density: validDensity(raw?.density),
    signatureLayout: validSigLayout(raw?.signatureLayout),
    customReceivedFrom: cleanStr(raw?.customReceivedFrom, 200, ''),
    principalHeading: cleanStr(
      raw?.principalHeading,
      80,
      DEFAULT_KWITANSI_CONFIG.principalHeading
    ),
    treasurerHeading: cleanStr(raw?.treasurerHeading, 80, ''),
    recipientHeading: cleanStr(
      raw?.recipientHeading,
      80,
      DEFAULT_KWITANSI_CONFIG.recipientHeading
    ),
    customRecipientName: cleanStr(raw?.customRecipientName, 150, ''),
    customRecipientNip: cleanStr(raw?.customRecipientNip, 80, ''),
    showArkasCode:
      typeof raw?.showArkasCode === 'boolean' ? raw.showArkasCode : true,
    showAccountCode:
      typeof raw?.showAccountCode === 'boolean' ? raw.showAccountCode : true,
    showFiscalMeta:
      typeof raw?.showFiscalMeta === 'boolean' ? raw.showFiscalMeta : false,
    showTaxBreakdown:
      typeof raw?.showTaxBreakdown === 'boolean' ? raw.showTaxBreakdown : false,
    showMateraiBox:
      typeof raw?.showMateraiBox === 'boolean' ? raw.showMateraiBox : false,
    showCutLine:
      typeof raw?.showCutLine === 'boolean' ? raw.showCutLine : false,
  };
}

export function readStoredKwitansiDefaults(): KwitansiConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_KWITANSI_DEFAULTS);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<KwitansiConfig>;
    return normalizeKwitansiConfig(parsed);
  } catch {
    return null;
  }
}

export function writeStoredKwitansiDefaults(config: KwitansiConfig): void {
  if (typeof window === 'undefined') return;
  try {
    // Store layout/style defaults without per-receipt number or custom payer/recipient override
    const template: KwitansiConfig = {
      ...normalizeKwitansiConfig(config),
      receiptNumber: '',
      customReceivedFrom: '',
      customRecipientName: '',
      customRecipientNip: '',
    };
    window.localStorage.setItem(
      STORAGE_KEY_KWITANSI_DEFAULTS,
      JSON.stringify(template)
    );
  } catch {
    // ignore storage errors
  }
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

export const MAX_ATTACHMENTS_PER_REPORT = 10;
export const MAX_PDF_ATTACHMENT_BYTES = 350 * 1024; // 350 KB raw (~470 KB base64)
export const MAX_ATTACHMENT_DATA_URL_LENGTH = 650_000;

export function formatFileSize(bytes: number): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe < 1024) return `${safe} B`;
  if (safe < 1024 * 1024) return `${Math.round(safe / 1024)} KB`;
  return `${(safe / (1024 * 1024)).toFixed(1)} MB`;
}

export function stripFileExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').trim();
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.max(1, Math.round((base64.length * 3) / 4));
}

export const TARGET_ATTACHMENT_DATA_URL_LENGTH = 220_000; // ~160 KB raw

export function compressAttachmentImage(file: File): Promise<{
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/webp';
  sizeBytes: number;
  originalSizeBytes: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Berkas gambar tidak valid.'));
      img.onload = () => {
        const attempts = [
          { maxDim: 1100, quality: 0.72 },
          { maxDim: 960, quality: 0.62 },
          { maxDim: 820, quality: 0.54 },
          { maxDim: 720, quality: 0.48 },
        ];

        let best: {
          dataUrl: string;
          mimeType: 'image/jpeg' | 'image/webp';
        } | null = null;

        for (const attempt of attempts) {
          const scale = Math.min(
            1,
            attempt.maxDim / Math.max(img.width, img.height)
          );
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
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, targetWidth, targetHeight);
          ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

          const jpegCandidate = encodeIfSupported(
            canvas,
            'image/jpeg',
            attempt.quality
          );
          if (jpegCandidate && jpegCandidate.mimeType === 'image/jpeg') {
            best = pickSmallerCandidate(best, {
              dataUrl: jpegCandidate.dataUrl,
              mimeType: 'image/jpeg',
            });
          }

          const webpCandidate = encodeIfSupported(
            canvas,
            'image/webp',
            attempt.quality
          );
          if (webpCandidate && webpCandidate.mimeType === 'image/webp') {
            best = pickSmallerCandidate(best, {
              dataUrl: webpCandidate.dataUrl,
              mimeType: 'image/webp',
            });
          }

          if (best && best.dataUrl.length <= TARGET_ATTACHMENT_DATA_URL_LENGTH) {
            resolve({
              dataUrl: best.dataUrl,
              mimeType: best.mimeType,
              sizeBytes: estimateDataUrlBytes(best.dataUrl),
              originalSizeBytes: file.size,
            });
            return;
          }
        }

        if (best && best.dataUrl.length <= MAX_ATTACHMENT_DATA_URL_LENGTH) {
          resolve({
            dataUrl: best.dataUrl,
            mimeType: best.mimeType,
            sizeBytes: estimateDataUrlBytes(best.dataUrl),
            originalSizeBytes: file.size,
          });
          return;
        }

        reject(
          new Error(
            'Ukuran gambar masih terlalu besar setelah dikompresi. Gunakan foto beresolusi lebih kecil.'
          )
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function readPdfAttachment(file: File): Promise<{
  dataUrl: string;
  sizeBytes: number;
}> {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_PDF_ATTACHMENT_BYTES) {
      reject(
        new Error(
          `Ukuran PDF "${file.name}" (${formatFileSize(file.size)}) melebihi batas 350 KB. Kompres PDF atau unggah sebagai foto JPG/PNG.`
        )
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas PDF.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (!result.startsWith('data:application/pdf;base64,')) {
        reject(new Error('Format berkas PDF tidak valid.'));
        return;
      }
      if (result.length > MAX_ATTACHMENT_DATA_URL_LENGTH) {
        reject(
          new Error(
            `Berkas PDF "${file.name}" terlalu besar untuk disimpan di Cloud.`
          )
        );
        return;
      }
      resolve({
        dataUrl: result,
        sizeBytes: file.size || estimateDataUrlBytes(result),
      });
    };
    reader.readAsDataURL(file);
  });
}
