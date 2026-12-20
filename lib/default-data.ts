import {
  DEFAULT_KWITANSI_CONFIG,
  readStoredKwitansiDefaults,
  splitAccountCode,
} from './formatters';
import {
  MasterActivity,
  MasterRecipient,
  SchoolProfile,
  SpjReportDraft,
} from './types';

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  schoolName: 'SD NEGERI TAMBAKAN I',
  addressRegion: 'Kecamatan Jalancagak, Kabupaten Subang',
  principalName: 'Asep Hidayat, S.Pd., M.Pd.',
  principalNip: '19751014 201001 1 008',
  treasurerName: 'Dian Novitasari, S.S.',
  treasurerNip: '19811107 202221 2 033',
  letterheadLine1: 'PEMERINTAH KABUPATEN SUBANG',
  letterheadLine2: 'DINAS PENDIDIKAN DAN KEBUDAYAAN',
  letterheadLine3: 'SD NEGERI TAMBAKAN I',
  letterheadSize1: 11.5,
  letterheadSize2: 12,
  letterheadSize3: 14,
  logoLeftDataUrl: '',
  logoRightDataUrl: '',
  principalSignatureDataUrl: '',
  treasurerSignatureDataUrl: '',
  principalSignatureConfig: { visible: true, scale: 1, offsetX: 0, offsetY: 0 },
  treasurerSignatureConfig: { visible: true, scale: 1, offsetX: 0, offsetY: 0 },
};

export const DEFAULT_ACTIVITIES: MasterActivity[] = [
  {
    id: 'act-pramuka-01',
    activityCode: '03.03.06',
    activityName: 'Pelaksanaan Ekstrakurikuler Kepramukaan',
    arkasCode: '03.03.06 Pelaksanaan Ekstrakurikuler Kepramukaan',
    accountNumber: '5.1.02.02.01.0003',
    accountName: 'Honorarium Instruktur dari Luar Pemda Subang',
    accountCode: '5.1.02.02.01.0003 - Honorarium Instruktur dari Luar Pemda Subang',
    paymentDescription:
      'Honorarium Instruktur-Honorarium Instruktur dari Luar Pemda Subang/Vertikal',
  },
];

export const DEFAULT_RECIPIENTS: MasterRecipient[] = [
  {
    id: 'rec-budiman-01',
    fullName: 'Budiman',
    roleStatus: 'Instruktur Luar',
    nipOrNuptk: '-',
    bankAccount: '-',
  },
];

export function createInitialReportDraft(
  activities: MasterActivity[] = DEFAULT_ACTIVITIES,
  recipients: MasterRecipient[] = DEFAULT_RECIPIENTS
): SpjReportDraft {
  const firstAct = activities[0] ?? DEFAULT_ACTIVITIES[0];
  const firstRec = recipients[0] ?? DEFAULT_RECIPIENTS[0];
  const initialActivityType =
    firstAct.accountName || splitAccountCode(firstAct.accountCode).accountName;
  const savedKwitansiDefaults = readStoredKwitansiDefaults();

  return {
    id: `spj-${Date.now()}`,
    activityId: firstAct.id,
    activityCode: firstAct.activityCode,
    activityName: firstAct.activityName,
    arkasCode: firstAct.arkasCode,
    accountNumber: firstAct.accountNumber,
    accountName: firstAct.accountName,
    accountCode: firstAct.accountCode,
    paymentDescription: firstAct.paymentDescription,
    fiscalYear: '2026',
    fundingSource: 'BOSP Reguler',
    periodStage: 'Desember / Tahap II Tahun 2026',
    placeAndDate: 'Subang, 08 Desember 2026',
    attachmentTitle: firstAct.paymentDescription || '',
    printFont: 'times',
    kwitansiConfig: savedKwitansiDefaults
      ? { ...savedKwitansiDefaults }
      : { ...DEFAULT_KWITANSI_CONFIG },
    items: [
      {
        id: 'item-initial-1',
        recipientId: firstRec.id,
        recipientName: firstRec.fullName,
        recipientNip: firstRec.nipOrNuptk,
        recipientRoleStatus: firstRec.roleStatus,
        recipientBank: firstRec.bankAccount,
        executionDates: '5, 12, 19, 26 November 2026',
        activityType: initialActivityType,
        volumeUnit: '4 Orang/hari',
        unitHonor: 70000,
        adminFee: 0,
        pph21: 0,
      },
    ],
  };
}
