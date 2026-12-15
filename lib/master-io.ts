'use client';

import { readSheet, type Row as ReadRow } from 'read-excel-file/browser';
import writeXlsxFile, { type Row as WriteRow } from 'write-excel-file/browser';
import {
  combineAccountCode,
  combineArkasCode,
  splitAccountCode,
  splitArkasCode,
} from './formatters';
import { MasterActivity, MasterRecipient } from './types';

export type MasterFileFormat = 'xlsx' | 'csv';
export type DownloadScope = 'data' | 'template';
export type UploadMergeMode = 'append' | 'replace';

export interface ParsedUploadResult<T> {
  items: T[];
  skippedCount: number;
  warnings: string[];
}

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function makeSafeId(prefix: string, idx: number): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${idx}-${rand}`;
}

function sanitizeFileName(raw: string, fallback: string): string {
  const cleaned = raw
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\.(xlsx|csv)$/i, '');
  return cleaned || fallback;
}

function detectCsvDelimiter(text: string): ',' | ';' {
  const firstLine = text.split(/\r?\n/)[0] || '';
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas++;
      if (ch === ';') semicolons++;
    }
  }
  return semicolons > commas ? ';' : ',';
}

function parseCsvText(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectCsvDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell !== '' || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }

  return rows;
}

async function readSpreadsheetRows(file: File): Promise<ReadRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || file.type === 'text/csv') {
    const text = await file.text();
    return parseCsvText(text);
  }
  if (name.endsWith('.xlsx')) {
    return await readSheet(file);
  }
  throw new Error(
    'Format berkas tidak didukung. Gunakan berkas Excel (.xlsx) atau CSV (.csv).'
  );
}

function escapeCsvCell(value: string): string {
  const needsQuote = /[",\n\r;]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuote ? `"${escaped}"` : escaped;
}

function triggerCsvDownload(rows: string[][], fileName: string) {
  const csvContent =
    '\uFEFF' + rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

// ============================================================================
// MASTER KEGIATAN ARKAS: UPLOAD & DOWNLOAD
// ============================================================================

const ACTIVITY_TEMPLATE_ROWS: Omit<MasterActivity, 'id'>[] = [
  {
    activityCode: '03.03.06',
    activityName: 'Pelaksanaan Ekstrakurikuler Kepramukaan',
    arkasCode: '03.03.06 Pelaksanaan Ekstrakurikuler Kepramukaan',
    accountNumber: '5.1.02.02.01.0003',
    accountName: 'Honorarium Instruktur dari Luar Pemda Subang',
    accountCode:
      '5.1.02.02.01.0003 - Honorarium Instruktur dari Luar Pemda Subang',
    paymentDescription:
      'Honorarium Instruktur-Honorarium Instruktur dari Luar Pemda Subang/Vertikal',
  },
  {
    activityCode: '03.03.07',
    activityName: 'Pelaksanaan Ekstrakurikuler Olahraga/Kesenian',
    arkasCode: '03.03.07 Pelaksanaan Ekstrakurikuler Olahraga/Kesenian',
    accountNumber: '5.1.02.02.01.0003',
    accountName: 'Honorarium Narasumber / Pembina Ekstrakurikuler',
    accountCode:
      '5.1.02.02.01.0003 - Honorarium Narasumber / Pembina Ekstrakurikuler',
    paymentDescription: 'Honorarium Pembina Ekstrakurikuler Sekolah Dasar',
  },
];

export async function downloadActivitiesFile(params: {
  activities: MasterActivity[];
  scope: DownloadScope;
  format: MasterFileFormat;
  customFileName?: string;
}): Promise<number> {
  const sourceRows =
    params.scope === 'template'
      ? ACTIVITY_TEMPLATE_ROWS
      : params.activities;

  const baseName = sanitizeFileName(
    params.customFileName || '',
    params.scope === 'template'
      ? 'template-master-kegiatan-arkas'
      : 'data-master-kegiatan-arkas'
  );

  const headers = [
    'Kode Kegiatan',
    'Nama Kegiatan',
    'Kode Rekening Belanja',
    'Nama Rekening Belanja',
    'Uraian Pembayaran Default',
  ];

  const mappedRows = sourceRows.map((a) => {
    const arkasSplit = splitArkasCode(a.arkasCode);
    const accSplit = splitAccountCode(a.accountCode);
    return {
      activityCode: a.activityCode || arkasSplit.activityCode,
      activityName: a.activityName || arkasSplit.activityName,
      accountNumber: a.accountNumber || accSplit.accountNumber,
      accountName: a.accountName || accSplit.accountName,
      paymentDescription: a.paymentDescription,
    };
  });

  if (params.format === 'csv') {
    const csvRows = [
      headers,
      ...mappedRows.map((a) => [
        a.activityCode,
        a.activityName,
        a.accountNumber,
        a.accountName,
        a.paymentDescription,
      ]),
    ];
    triggerCsvDownload(csvRows, `${baseName}.csv`);
    return mappedRows.length;
  }

  const sheetData: WriteRow[] = [
    headers.map((h) => ({
      value: h,
      fontWeight: 'bold' as const,
      backgroundColor: '#E2E8F0',
    })),
    ...mappedRows.map((a) => [
      { value: a.activityCode, type: String },
      { value: a.activityName, type: String },
      { value: a.accountNumber, type: String },
      { value: a.accountName, type: String },
      { value: a.paymentDescription, type: String },
    ]),
  ];

  await writeXlsxFile(sheetData, {
    sheet: 'Master Kegiatan',
    columns: [
      { width: 18 },
      { width: 38 },
      { width: 24 },
      { width: 40 },
      { width: 52 },
    ],
  }).toFile(`${baseName}.xlsx`);

  return mappedRows.length;
}

export async function parseActivitiesUploadFile(
  file: File
): Promise<ParsedUploadResult<MasterActivity>> {
  const rows = await readSpreadsheetRows(file);
  if (rows.length === 0) {
    throw new Error('Berkas kosong atau tidak memiliki baris data.');
  }

  const firstHeaders = rows[0].map(normalizeHeader);
  const startsWithNo =
    firstHeaders[0] === 'no' ||
    firstHeaders[0] === 'no.' ||
    firstHeaders[0] === 'nomor';
  const offset = startsWithNo ? 1 : 0;

  let colActCode = firstHeaders.findIndex(
    (h) => h.includes('kode kegiatan') || h === 'activitycode' || h === 'arkascode'
  );
  let colActName = firstHeaders.findIndex(
    (h) => h.includes('nama kegiatan') || h === 'activityname'
  );
  let colAccNum = firstHeaders.findIndex(
    (h) => h.includes('kode rekening') || h === 'accountnumber' || h === 'accountcode'
  );
  let colAccName = firstHeaders.findIndex(
    (h) => h.includes('nama rekening') || h === 'accountname'
  );
  let colDesc = firstHeaders.findIndex(
    (h) =>
      h.includes('uraian') ||
      h.includes('pembayaran') ||
      h.includes('keterangan') ||
      h === 'paymentdescription'
  );

  const hasRecognizedHeader =
    colActCode !== -1 ||
    colActName !== -1 ||
    colAccNum !== -1 ||
    colAccName !== -1 ||
    colDesc !== -1;

  let startRow = 1;
  let isLegacyThreeCol = false;

  if (!hasRecognizedHeader) {
    startRow = startsWithNo ? 1 : 0;
    if (startRow >= rows.length) {
      throw new Error('Berkas tidak memiliki baris data kegiatan.');
    }
    const dataColsCount = rows[startRow].length - offset;
    if (dataColsCount >= 5) {
      colActCode = offset;
      colActName = offset + 1;
      colAccNum = offset + 2;
      colAccName = offset + 3;
      colDesc = offset + 4;
    } else {
      isLegacyThreeCol = true;
      colActCode = offset;
      colAccNum = offset + 1;
      colDesc = offset + 2;
    }
  } else if (colActName === -1 && colAccName === -1) {
    isLegacyThreeCol = true;
    if (colActCode === -1) colActCode = offset;
    if (colAccNum === -1) colAccNum = offset + 1;
    if (colDesc === -1) colDesc = offset + 2;
  } else {
    if (colActCode === -1) colActCode = offset;
    if (colActName === -1) colActName = offset + 1;
    if (colAccNum === -1) colAccNum = offset + 2;
    if (colAccName === -1) colAccName = offset + 3;
    if (colDesc === -1) colDesc = offset + 4;
  }

  const items: MasterActivity[] = [];
  let skippedCount = 0;
  const warnings: string[] = [];

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    let activityCode = '';
    let activityName = '';
    let accountNumber = '';
    let accountName = '';
    const paymentDescription = cellToString(row[colDesc]).slice(0, 500);

    if (isLegacyThreeCol) {
      const rawArkas = cellToString(row[colActCode]);
      const rawAccount = cellToString(row[colAccNum]);
      if (!rawArkas && !rawAccount && !paymentDescription) continue;
      const arkasSplit = splitArkasCode(rawArkas);
      const accSplit = splitAccountCode(rawAccount);
      activityCode = arkasSplit.activityCode.slice(0, 100);
      activityName = arkasSplit.activityName.slice(0, 250);
      accountNumber = accSplit.accountNumber.slice(0, 100);
      accountName = accSplit.accountName.slice(0, 250);
    } else {
      activityCode = cellToString(row[colActCode]).slice(0, 100);
      activityName = cellToString(row[colActName]).slice(0, 250);
      accountNumber = cellToString(row[colAccNum]).slice(0, 100);
      accountName = cellToString(row[colAccName]).slice(0, 250);
      if (
        !activityCode &&
        !activityName &&
        !accountNumber &&
        !accountName &&
        !paymentDescription
      ) {
        continue;
      }
    }

    const arkasCode = combineArkasCode(activityCode, activityName).slice(0, 300);
    const accountCode = combineAccountCode(accountNumber, accountName).slice(
      0,
      300
    );

    if (!arkasCode || !accountCode || !paymentDescription) {
      skippedCount++;
      if (warnings.length < 3) {
        warnings.push(
          `Baris ${i + 1} dilewati karena Kode/Nama Kegiatan, Kode/Nama Rekening, atau Uraian belum lengkap.`
        );
      }
      continue;
    }

    items.push({
      id: makeSafeId('act', i),
      activityCode,
      activityName,
      arkasCode,
      accountNumber,
      accountName,
      accountCode,
      paymentDescription,
    });
  }

  if (items.length === 0) {
    throw new Error(
      'Tidak ada baris Master Kegiatan yang valid. Pastikan kolom berisi Kode Kegiatan, Nama Kegiatan, Kode Rekening Belanja, Nama Rekening Belanja, dan Uraian Pembayaran.'
    );
  }

  return { items, skippedCount, warnings };
}

// ============================================================================
// MASTER PENERIMA (GURU / INSTRUKTUR): UPLOAD & DOWNLOAD
// ============================================================================

const RECIPIENT_TEMPLATE_ROWS: Omit<MasterRecipient, 'id'>[] = [
  {
    fullName: 'Budiman',
    roleStatus: 'Instruktur Luar',
    nipOrNuptk: '-',
    bankAccount: '-',
  },
  {
    fullName: 'Siti Aminah, S.Pd.',
    roleStatus: 'PNS',
    nipOrNuptk: '19840512 201001 2 015',
    bankAccount: '001234567890 (BJB)',
  },
];

export async function downloadRecipientsFile(params: {
  recipients: MasterRecipient[];
  scope: DownloadScope;
  format: MasterFileFormat;
  roleFilter?: string;
  customFileName?: string;
}): Promise<number> {
  const filtered =
    params.scope === 'template'
      ? RECIPIENT_TEMPLATE_ROWS
      : params.recipients.filter(
          (r) =>
            !params.roleFilter ||
            params.roleFilter === 'Semua' ||
            r.roleStatus.toLowerCase() === params.roleFilter.toLowerCase()
        );

  const baseName = sanitizeFileName(
    params.customFileName || '',
    params.scope === 'template'
      ? 'template-master-penerima'
      : 'data-master-penerima'
  );

  const headers = [
    'Nama Lengkap & Gelar',
    'Jabatan / Status',
    'NIP / NUPTK',
    'Nomor Rekening',
  ];

  if (params.format === 'csv') {
    const csvRows = [
      headers,
      ...filtered.map((r) => [
        r.fullName,
        r.roleStatus,
        r.nipOrNuptk,
        r.bankAccount,
      ]),
    ];
    triggerCsvDownload(csvRows, `${baseName}.csv`);
    return filtered.length;
  }

  const sheetData: WriteRow[] = [
    headers.map((h) => ({
      value: h,
      fontWeight: 'bold' as const,
      backgroundColor: '#E2E8F0',
    })),
    ...filtered.map((r) => [
      { value: r.fullName, type: String },
      { value: r.roleStatus, type: String },
      { value: r.nipOrNuptk, type: String },
      { value: r.bankAccount, type: String },
    ]),
  ];

  await writeXlsxFile(sheetData, {
    sheet: 'Master Penerima',
    columns: [{ width: 34 }, { width: 20 }, { width: 28 }, { width: 28 }],
  }).toFile(`${baseName}.xlsx`);

  return filtered.length;
}

export async function parseRecipientsUploadFile(
  file: File
): Promise<ParsedUploadResult<MasterRecipient>> {
  const rows = await readSpreadsheetRows(file);
  if (rows.length === 0) {
    throw new Error('Berkas kosong atau tidak memiliki baris data.');
  }

  const firstHeaders = rows[0].map(normalizeHeader);
  let colName = firstHeaders.findIndex(
    (h) =>
      h.includes('nama') ||
      h === 'fullname'
  );
  let colRole = firstHeaders.findIndex(
    (h) =>
      h.includes('jabatan') ||
      h.includes('status') ||
      h === 'rolestatus'
  );
  let colNip = firstHeaders.findIndex(
    (h) =>
      h.includes('nip') ||
      h.includes('nuptk') ||
      h === 'nipornuptk'
  );
  let colBank = firstHeaders.findIndex(
    (h) =>
      h.includes('rekening') ||
      h.includes('bank') ||
      h === 'bankaccount'
  );

  const hasRecognizedHeader =
    colName !== -1 || colRole !== -1 || colNip !== -1 || colBank !== -1;

  let startRow = 1;
  const startsWithNo =
    firstHeaders[0] === 'no' ||
    firstHeaders[0] === 'no.' ||
    firstHeaders[0] === 'nomor';
  const offset = startsWithNo ? 1 : 0;

  if (!hasRecognizedHeader) {
    startRow = startsWithNo ? 1 : 0;
    colName = offset;
    colRole = offset + 1;
    colNip = offset + 2;
    colBank = offset + 3;
  } else {
    if (colName === -1) colName = offset;
    if (colRole === -1) colRole = offset + 1;
    if (colNip === -1) colNip = offset + 2;
    if (colBank === -1) colBank = offset + 3;
  }

  const items: MasterRecipient[] = [];
  let skippedCount = 0;
  const warnings: string[] = [];

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    const fullName = cellToString(row[colName]).slice(0, 200);
    const rawRole = cellToString(row[colRole]).slice(0, 100);
    const rawNip = cellToString(row[colNip]).slice(0, 100);
    const rawBank = cellToString(row[colBank]).slice(0, 100);

    if (!fullName && !rawRole && !rawNip && !rawBank) {
      continue;
    }

    if (!fullName) {
      skippedCount++;
      if (warnings.length < 3) {
        warnings.push(`Baris ${i + 1} dilewati karena Nama Lengkap kosong.`);
      }
      continue;
    }

    items.push({
      id: makeSafeId('rec', i),
      fullName,
      roleStatus: rawRole || 'Honorer',
      nipOrNuptk: rawNip || '-',
      bankAccount: rawBank || '-',
    });
  }

  if (items.length === 0) {
    throw new Error(
      'Tidak ada baris Master Penerima yang valid. Pastikan minimal kolom Nama Lengkap & Gelar terisi.'
    );
  }

  return { items, skippedCount, warnings };
}
