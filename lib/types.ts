export type PrintFontOption = 'times' | 'arial';
export type PrintScope = 'both' | 'kwitansi' | 'lampiran';
export type PrintPaperSize = 'a4' | 'f4';

export type UserRole = 'admin' | 'operator';
export type UserStatus = 'pending' | 'active' | 'disabled';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface SchoolProfile {
  schoolName: string;
  addressRegion: string;
  principalName: string;
  principalNip: string;
  treasurerName: string;
  treasurerNip: string;
  letterheadLine1: string;
  letterheadLine2: string;
  letterheadLine3: string;
  letterheadSize1: number;
  letterheadSize2: number;
  letterheadSize3: number;
  logoLeftDataUrl: string;
  logoRightDataUrl: string;
  updatedAt?: string;
}

export interface MasterActivity {
  id: string;
  activityCode: string;
  activityName: string;
  arkasCode: string;
  accountNumber: string;
  accountName: string;
  accountCode: string;
  paymentDescription: string;
}

export interface MasterRecipient {
  id: string;
  fullName: string;
  roleStatus: string;
  nipOrNuptk: string;
  bankAccount: string;
}

export interface ReportLineItem {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientNip: string;
  recipientRoleStatus: string;
  recipientBank: string;
  executionDates: string;
  activityType: string;
  volumeUnit: string;
  unitHonor: number;
  adminFee?: number;
  pph21: number;
}

export interface ComputedLineItem extends ReportLineItem {
  adminFee: number;
  quantity: number;
  grossAmount: number;
  netAmount: number;
}

export interface SpjReportDraft {
  id: string;
  activityId: string;
  activityCode: string;
  activityName: string;
  arkasCode: string;
  accountNumber: string;
  accountName: string;
  accountCode: string;
  paymentDescription: string;
  fiscalYear: string;
  fundingSource: string;
  periodStage: string;
  placeAndDate: string;
  attachmentTitle: string;
  printFont: PrintFontOption;
  items: ReportLineItem[];
}

export interface ArchivedSpjReport extends SpjReportDraft {
  totalGross: number;
  totalPph21: number;
  totalNet: number;
  terbilangText: string;
  savedAt: string;
}

export interface AppBackupPayload {
  version: number;
  exportedAt: string;
  schoolProfile: SchoolProfile;
  activities: MasterActivity[];
  recipients: MasterRecipient[];
  archives: ArchivedSpjReport[];
}

export type ActiveTab = 'report' | 'activities' | 'recipients' | 'profile' | 'users';
